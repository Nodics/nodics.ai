/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/** @module config/test/configurationBindingContract @description Exercises declarative bindings through real nConfig contribution loading, layering, selection and rejection paths. @layer test @owner config
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("node:fs");
const os = require("node:os");
const { captureTestProperties } = require("./helpers/propertyState.cjs");
const path = require("node:path");
const resolver = require("../src/service/defaultConfigurationBindingService");
const initializer = require("../src/service/DefaultFrameworkInitializerService");
const composition = {
  environmentVariable: "DOMAIN_SELECTION",
  domains: [
    {
      code: "warehouse",
      frameworkGroup: "warehouse",
      projectPack: "customer.warehouse",
    },
    {
      code: "shipping",
      frameworkGroup: "shipping",
      projectPack: "customer.shipping",
    },
  ],
  sharedModules: [{ module: "sharedOperations", minSelectedDomains: 2 }],
};
test("a projected subtree respects later replacements of its parent", () => {
  const property = ["owner", "observation"];
  const directory = __dirname;
  const context = { roots: { file: directory }, environmentVariables: {} };
  const earlier = { directory, properties: { owner: {
    observation: { enabled: true },
    unrelated: { $config: "env", name: "NODICS_PROJECTION_TEST_UNRELATED" },
  } } };
  assert.deepEqual(resolver.resolveLayeredProperty([earlier], property, context), { enabled: true });
  for (const owner of [null, false, [], { $config: "replace", value: {} }]) {
    const later = { directory, properties: { owner } };
    assert.throws(() => resolver.resolveLayeredProperty([earlier, later], property, context),
      /Configuration reference is unavailable: owner.observation/);
  }
});

test("short database group keys and reference paths merge under one registered identity", () => {
  const group = "vendor.rewards";
  const context = { resolveDatabaseGroup: name => name === "rewards" ? group : name };
  const earlier = { database: { [group]: { inheritToMembers: true, destination: "old" } } };
  const later = {
    database: {
      rewards: { destination: "new" },
      receiver: { destination: { $config: "ref", path: "database.rewards.destination" } },
    },
    unrelated: { rewards: "untouched" },
  };
  const effective = resolver.merge(earlier, resolver.resolve(later, earlier, context));
  assert.deepEqual(effective.database, {
    [group]: { inheritToMembers: true, destination: "new" },
    receiver: { destination: "new" },
  });
  assert.equal(effective.unrelated.rewards, "untouched");
  const layers = [earlier, later].map(properties => ({ properties, directory: __dirname }));
  assert.equal(resolver.resolveLayeredProperty(layers, "database.rewards.destination", context), "new");
  assert.equal(resolver.resolveLayeredProperty(layers, ["database", group, "destination"], context), "new");
  assert.equal(resolver.resolveLayeredProperty(layers, "database.receiver.destination", context), "new");
  const duplicate = { database: { [group]: {}, rewards: {} } };
  assert.throws(() => resolver.resolve(duplicate, {}, context), /Duplicate database group selector/);
});

test("authority module overrides use canonical keys and retain exact schema claims and denials", () => {
  const key = "partner.rewards";
  const context = { resolveConfigurationModule: name => name === "rewards" ? key : name };
  const base = { runtimeAuthorityContexts: { modules: { [key]: true }, schemas: { "rewards.item": "signed.scope" } } };
  const override = { runtimeAuthorityContexts: { modules: { rewards: false } } };
  const effective = resolver.merge(base, resolver.resolve(override, base, context));
  assert.deepEqual(effective.runtimeAuthorityContexts, { modules: { [key]: false }, schemas: { "rewards.item": "signed.scope" } });
  const layers = [base, override].map(properties => ({ directory: __dirname, properties }));
  assert.equal(resolver.resolveLayeredProperty(layers, "runtimeAuthorityContexts.modules.rewards", context), false);
  const bound = { choices: { rewards: false }, runtimeAuthorityContexts: {
    modules: { $config: "ref", path: "choices" } } };
  assert.deepEqual(resolver.resolve(bound, {}, context).runtimeAuthorityContexts.modules, { [key]: false });
  assert.equal(resolver.resolveLayeredProperty([{ directory: __dirname, properties: bound }],
    ["runtimeAuthorityContexts", "modules", key], context), false);
  const duplicates = { runtimeAuthorityContexts: { modules: { rewards: false, [key]: true } } };
  assert.throws(() => resolver.resolve(duplicates, {}, context), /Duplicate authority module selector/);
});

test("reference fallbacks resolve only when the effective layered value is absent", () => {
  const declaration = {
    exposed: {
      $config: "ref",
      path: "feature.enabled",
      fallback: { $config: "env", name: "FIXTURE_FEATURE", type: "boolean", fallback: false },
    },
  };
  const context = { environmentVariables: { FIXTURE_FEATURE: "true" } };
  assert.equal(resolver.resolve(declaration, {}, context).exposed, true);
  const omitted = { ...declaration, feature: {
    enabled: { $config: "env", name: "FIXTURE_MISSING" },
  } };
  assert.equal(resolver.resolve(omitted, {}, context).exposed, true);

  const earlier = { feature: { enabled: false } };
  const layers = [earlier, declaration].map(properties => ({ properties, directory: __dirname }));
  context.environmentVariables.FIXTURE_FEATURE = "invalid";
  assert.equal(resolver.resolve(declaration, earlier, context).exposed, false);
  assert.equal(resolver.resolveLayeredProperty(layers, "exposed", context), false);
  const intervening = Array.from({ length: 80 }, (_, n) => ({ directory: __dirname, properties: { ["other" + n]: {} } }));
  assert.equal(resolver.resolveLayeredProperty([layers[0], ...intervening, layers[1]], "exposed", context), false);
  assert.equal(resolver.resolve(declaration, { feature: { enabled: null } }, context).exposed, null);
  assert.throws(() => resolver.resolve(declaration, {}, context), /FIXTURE_FEATURE/);
  assert.throws(() => resolver.resolve({ exposed: { $config: "ref", path: "exposed", fallback: false } }), /reference cycle/);
});

test("the existing nConfig load sequence resolves references and preserves later overrides without shared mutations", (t) => {
  t.after(captureTestProperties(global, "CONFIG", "NODICS"));
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "configuration-binding-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const envRoot = path.join(root, "envs/qa"),
    serverRoot = path.join(envRoot, "jobsServer");
  const write = (file, data) => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, "module.exports = " + JSON.stringify(data) + ";");
  };
  write(path.join(root, "config/properties.js"), {
    connectionValues: { local: { host: "127.0.0.1", port: 4500 } },
  });
  write(path.join(envRoot, "config/properties.js"), {
    log: { level: "warn" },
    frontends: [{ code: "store", port: 4321, command: "not projected" }],
    activeModules: { compositions: { business: composition } },
  });
  write(path.join(serverRoot, "config/properties.js"), {
    browserEndpoints: {
      $config: "ref",
      path: "frontends",
      fields: ["code", "port"],
    },
    connection: { $config: "ref", path: ["connectionValues", "local"] },
    sourceRoot: { $config: "path", base: "project", relative: "docs/customer" },
    project: { $config: "context", name: "projectCode" },
    setup: {
      profiles: {
        independent: {
          target: { timeoutMs: 1000 },
          dataPackages: ["owner:core"],
        },
      },
    },
    activeModules: {
      modules: [
        "jobs",
        {
          $config: "composition",
          name: "business",
          field: "projectPacks",
          spread: true,
        },
      ],
    },
  });
  const node = path.join(serverRoot, "worker1");
  write(path.join(node, "config/properties.js"), {
    connection: { port: 4600 },
    setup: { profiles: { independent: { target: { timeoutMs: 9876 } } } },
    log: { level: "debug" },
  });
  global.NODICS = {
    getEnvironmentPath: () => root,
    getServerRootPath: () => envRoot,
    getServerPath: () => serverRoot,
    getNodePath: () => node,
    getNodicsHome: () => path.join(root, "framework/nodics.foundation"),
    getEnvironmentName: () => "customer.application",
    getSelectedEnvironmentName: () => "qa",
    getServerName: () => "jobsServer",
    getNodeName: () => "worker1",
  };
  const actual = initializer.loadServerProperties();
  assert.deepEqual(actual.connection, { host: "127.0.0.1", port: 4600 });
  assert.equal(actual.connectionValues.local.port, 4500);
  assert.equal(actual.project, "customer.application");
  assert.equal(actual.sourceRoot, path.join(root, "docs/customer"));
  assert.deepEqual(actual.activeModules.modules, [
    "jobs",
    "customer.warehouse",
    "customer.shipping",
  ]);
  assert.equal(actual.log.level, "debug");
  assert.equal(actual.setup.profiles.independent.target.timeoutMs, 9876);
  assert.deepEqual(actual.setup.profiles.independent.dataPackages, [
    "owner:core",
  ]);
  let loaded = {};
  global.CONFIG = {
    getProperties: () => loaded,
    setProperties: (values) => {
      loaded = values;
    },
  };
  const instance = { ...initializer, LOG: { debug() {} } };
  for (const file of [
    path.join(root, "config/properties.js"),
    path.join(envRoot, "config/properties.js"),
    path.join(serverRoot, "config/properties.js"),
    path.join(node, "config/properties.js"),
  ])
    instance.loadConfiguration(file);
  assert.deepEqual(loaded.connection, actual.connection);
  assert.deepEqual(loaded.browserEndpoints, [{ code: "store", port: 4321 }]);
  const environmentFile = path.join(envRoot, "config/properties.js");
  const changed = require(environmentFile);
  changed.frontends[0].port = 4422;
  write(environmentFile, changed);
  delete require.cache[require.resolve(environmentFile)];
  instance.loadConfiguration(environmentFile);
  assert.deepEqual(loaded.browserEndpoints, [{ code: "store", port: 4321 }]);
  const next = instance.readPropertyContribution(
    path.join(serverRoot, "config/properties.js"),
    loaded,
  );
  assert.deepEqual(next.browserEndpoints, [{ code: "store", port: 4422 }]);
  assert.equal(
    fs.existsSync(path.join(envRoot, "nodics.environment.json")),
    false,
  );
});
test("environment values, explicit empty selections and conditional contributions remain declarative", () => {
  const definition = {
    activeModules: { compositions: { business: composition } },
    secret: { $config: "env", name: "SERVICE_SECRET" },
    port: { $config: "env", name: "PORT", type: "number", fallback: 4500 },
    enabled: {
      $config: "all",
      values: [
        { $config: "env", name: "ENABLED", type: "boolean", fallback: true },
        true,
      ],
    },
    modules: [
      {
        $config: "selected",
        name: "business",
        field: "domains",
        includes: "warehouse",
        value: "warehouseModule",
      },
    ],
    contributors: {
      optional: {
        $config: "selected",
        name: "business",
        field: "domains",
        includes: "shipping",
        value: { required: true },
      },
    },
  };
  const context = {
    environmentVariables: {
      DOMAIN_SELECTION: "warehouse",
      ENABLED: "false",
      PORT: "4501",
      SERVICE_SECRET: "test-secret",
    },
  };
  const actual = resolver.resolve(definition, {}, context);
  assert.equal(actual.secret, "test-secret");
  assert.equal(actual.port, 4501);
  assert.equal(actual.enabled, false);
  assert.deepEqual(actual.modules, ["warehouseModule"]);
  assert.deepEqual(actual.contributors, {});
  assert.deepEqual(
    resolver.resolveDomainComposition(
      { ...composition, emptySelections: ["none", "foundation"] },
      "foundation",
    ).domains,
    [],
  );
  assert.throws(
    () => resolver.resolveDomainComposition(composition, "commerce"),
    /Unsupported/,
  );
  assert.throws(
    () =>
      resolver.resolve(
        definition,
        {},
        { ...context, environmentVariables: { ENABLED: "maybe" } },
      ),
    /boolean/,
  );
  assert.throws(
    () =>
      resolver.resolve(
        definition,
        {},
        { ...context, environmentVariables: { PORT: "Infinity" } },
      ),
    /finite/,
  );
  assert.equal(
    definition.enabled.$config,
    "all",
    "resolution never changes authoring objects",
  );
});
test("deployment context appends a literal suffix and uses a literal fallback when absent", () => {
  const value = { $config: "context", name: "environmentCode", suffix: "State", fallback: "legacyState" };
  assert.equal(resolver.resolve({ value }, {}, { environmentCode: "review-east" }).value, "review-eastState");
  assert.equal(resolver.resolve({ value }, {}, {}).value, "legacyState");
  assert.equal(resolver.resolve({ value }, {}, { environmentCode: "" }).value, "legacyState");
  assert.throws(() => resolver.resolve({ value: { ...value, name: "publication" } }), /Context suffix/);
  assert.throws(() => resolver.resolve({ value: { ...value, suffix: { $config: "env", name: "SUFFIX" } } }), /Context suffix/);
  assert.throws(() => resolver.resolve({ value }, {}, { environmentCode: true }), /coordinate must be a string/);
});

test("cycles, unavailable contexts, malformed bindings and unsafe reference paths fail before use", () => {
  assert.throws(
    () =>
      resolver.resolve({
        first: { $config: "ref", path: "second" },
        second: { $config: "ref", path: "first" },
      }),
    /cycle/,
  );
  assert.throws(
    () =>
      resolver.resolve({
        value: { $config: "ref", path: ["__proto__", "polluted"] },
      }),
    /Invalid.*path/,
  );
  assert.throws(
    () => resolver.resolve({ value: { $config: "ref", path: "missing" } }),
    /unavailable/,
  );
  assert.throws(
    () =>
      resolver.resolve({ value: { $config: "script", path: "/tmp/run.js" } }),
    /Invalid.*declaration/,
  );
  assert.throws(
    () => resolver.resolve({ value: { $config: "context", name: "process" } }),
    /Unknown/,
  );
  assert.throws(
    () =>
      resolver.resolve({
        value: { $config: "env", name: "SECRET", expression: "eval()" },
      }),
    /Invalid/,
  );
  assert.throws(
    () =>
      resolver.resolve({ value: { $config: "composition", name: "missing" } }),
    /unavailable/,
  );
  assert.throws(
    () =>
      resolver.resolve([
        { $config: "env", name: "PORT", fallback: 2, spread: true },
      ]),
    /requires an array/,
  );
  assert.throws(
    () =>
      resolver.resolve({
        value: { $config: "env", name: "PORT", spread: true },
      }),
    /only permitted/,
  );
});

test("retired role selectors reject instead of silently changing ordinary defaults", () => {
  const apply = (base, layer) => resolver.merge(base, resolver.resolve(layer, base));
  const defaults = { example: { enabled: true, packages: [{ code: "base" }] } };
  const effective = apply(defaults, { runtimeRole: { code: "CUSTOM" }, example: { enabled: false } });
  initializer.validateCapabilityConfiguration(effective);
  assert.equal(effective.example.enabled, false);
  assert.deepEqual(effective.example.packages, [{ code: "base" }]);
  assert.throws(() => initializer.validateCapabilityConfiguration(apply(effective, {
    example: { runtimeRoleProfiles: { CUSTOM: { enabled: true } } },
  })), /Retired runtimeRoleProfiles/);
  assert.throws(() => initializer.validateCapabilityConfiguration(apply(effective, {
    runtimeRole: { roles: ["CUSTOM"] },
  })), /runtimeRole.roles is retired/);
  assert.equal(effective.example.enabled, false);
});

test("explicit collection replacement and keyed changes preserve identity, nested scope and independent later layers", () => {
  const defaults = {
    sources: [
      { code: "first", paths: ["guide.md", "**/README.md"], enabled: false },
      { code: "second", paths: ["contracts.md"], enabled: false },
    ],
    legacy: ["a", "b"],
  };
  const apply = (base, change) =>
    resolver.merge(base, resolver.resolve(change, base));
  const customer = apply(defaults, {
    sources: {
      $config: "keyed",
      key: "code",
      remove: ["second"],
      entries: [
        { code: "third", paths: ["custom.md"], enabled: true },
        { code: "first", paths: { $config: "replace", value: ["guide.md"] } },
      ],
    },
    legacy: ["c"],
  });
  assert.deepEqual(
    customer.sources.map((item) => item.code),
    ["first", "third"],
  );
  assert.deepEqual(customer.sources[0], {
    code: "first",
    paths: ["guide.md"],
    enabled: false,
  });
  assert.deepEqual(
    customer.legacy,
    ["c", "b"],
    "ordinary arrays preserve compatibility",
  );
  const server = apply(customer, {
    sources: {
      $config: "replace",
      value: [customer.sources[1], customer.sources[0]],
    },
  });
  assert.deepEqual(
    server.sources.map((item) => item.code),
    ["third", "first"],
  );
  assert.deepEqual(
    apply(server, { sources: { $config: "replace", value: [] } }).sources,
    [],
  );
  const node = apply(server, {
    sources: {
      $config: "keyed",
      key: "code",
      entries: [{ code: "third", enabled: false }],
    },
  });
  assert.equal(node.sources[0].enabled, false);
  assert.equal(server.sources[0].enabled, true);
  assert.equal(defaults.sources.length, 2);
  assert.deepEqual(defaults.sources[0].paths, ["guide.md", "**/README.md"]);
  assert.deepEqual(
    apply(defaults, {
      sources: { $config: "keyed", key: "code", remove: ["absent"] },
    }),
    defaults,
  );
  const reference = apply(defaults, {
    sources: { $config: "replace", value: [] },
    copy: { $config: "ref", path: "sources" },
  });
  assert.deepEqual(reference.copy, []);
  const keyedReference = apply(defaults, {
    sources: {
      $config: "keyed",
      key: "code",
      entries: [{ code: "first", enabled: true }],
    },
    copy: { $config: "ref", path: "sources" },
  });
  assert.deepEqual(keyedReference.copy, keyedReference.sources);
  assert.deepEqual(
    keyedReference.copy.map((item) => item.code),
    ["first", "second"],
  );
});

test("collection declarations reject ambiguity before changing effective configuration", () => {
  const inherited = { entries: [{ code: "one", enabled: false }] };
  const apply = (change) =>
    resolver.merge(inherited, resolver.resolve({ entries: change }, inherited));
  for (const declaration of [
    { $config: "replace", value: "not a collection" },
    { $config: "keyed", key: "__proto__" },
    {
      $config: "keyed",
      key: "code",
      entries: [{ code: "one" }, { code: "one" }],
    },
    {
      $config: "keyed",
      key: "code",
      entries: [{ code: "one" }],
      remove: ["one"],
    },
    { $config: "keyed", key: "code", entries: [{ label: "missing identity" }] },
    { $config: "keyed", key: "code", remove: ["one", "one"] },
  ])
    assert.throws(() => apply(declaration), /[Cc]onfiguration/);
  assert.throws(
    () =>
      resolver.merge(
        { entries: [{ code: "one" }, { code: "one" }] },
        resolver.resolve({ entries: { $config: "keyed", key: "code" } }),
      ),
    /identities/,
  );
  assert.deepEqual(inherited, { entries: [{ code: "one", enabled: false }] });
});

test("tenant endpoint overrides preserve sibling fields and isolate other tenants", () => {
  const Config = require("../bin/config");
  const config = new Config();
  const baseline = {
    servers: {
      identity: { endpoint: { httpHost: "identity.example", httpPort: 5400 } },
    },
  };
  for (const tenant of ["default", "alpha", "beta"])
    config.setProperties(structuredClone(baseline), tenant);
  config.changeTenantProperties(
    { servers: { identity: { endpoint: { httpPort: 54322 } } } },
    "alpha",
  );
  assert.deepEqual(config.get("servers", "alpha").identity.endpoint, {
    httpHost: "identity.example",
    httpPort: 54322,
  });
  assert.deepEqual(config.get("servers", "beta"), baseline.servers);
  assert.deepEqual(config.get("servers"), baseline.servers);
});

test("normal, external and tenant configuration use the same explicit collection merge", (t) => {
  t.after(captureTestProperties(global, "CONFIG", "NODICS"));
  const root = fs.mkdtempSync(
    path.join(os.tmpdir(), "configuration-collection-"),
  );
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const Config = require("../bin/config");
  const config = new Config();
  global.CONFIG = config;
  global.NODICS = {
    getNodicsHome: () => root,
    getActiveTenants: () => ["alpha", "beta"],
  };
  config.setProperties({ methods: ["standard", "pickup"] });
  const file = path.join(root, "properties.js");
  fs.writeFileSync(
    file,
    "module.exports = " +
      JSON.stringify({ methods: { $config: "replace", value: ["courier"] } }) +
      ";",
  );
  const instance = { ...initializer, LOG: { debug() {} } };
  instance.loadConfiguration(file);
  assert.deepEqual(config.get("methods"), ["courier"]);
  config.setProperties({ methods: ["standard", "pickup"] }, "alpha");
  config.setProperties({ methods: ["standard", "pickup"] }, "beta");
  instance.loadExternalProperties([file], "alpha");
  assert.deepEqual(config.get("methods", "alpha"), ["courier"]);
  assert.deepEqual(config.get("methods", "beta"), ["standard", "pickup"]);
  config.changeTenantProperties(
    { methods: { $config: "replace", value: [] } },
    "alpha",
  );
  assert.deepEqual(config.get("methods", "alpha"), []);
  assert.deepEqual(config.get("methods", "beta"), ["standard", "pickup"]);
  config.setProperties({ methods: [{ code: "one" }] }, "alpha");
  config.setProperties({ methods: "invalid collection" }, "beta");
  assert.throws(
    () =>
      config.changeTenantProperties({
        methods: { $config: "keyed", key: "code", entries: [{ code: "two" }] },
      }),
    /inherited array/,
  );
  assert.deepEqual(
    config.get("methods", "alpha"),
    [{ code: "one" }],
    "validation precedes all tenant updates",
  );
});

test("property projections are independent, bounded and reject missing or unsafe selections", () => {
  const profile = {
    urls: { editor: "https://editor.example", shop: "https://shop.example" },
    frontends: [{ code: "editor", port: 4300, command: "ignored" }],
  };
  const context = {};
  const read = (binding) =>
    resolver.resolve(
      { value: { $config: "ref", ...binding } },
      profile,
      context,
    ).value;
  assert.deepEqual(read({ path: "urls", fields: ["editor"] }), {
    editor: "https://editor.example",
  });
  const ports = read({ path: "frontends", fields: ["code", "port"] });
  ports[0].port = 4500;
  assert.equal(profile.frontends[0].port, 4300);
  assert.throws(() => read({ path: "missing" }), /unavailable/);
  assert.throws(
    () => read({ path: "urls", fields: ["absent"] }),
    /unavailable/,
  );
  assert.throws(
    () => read({ path: "frontends", fields: ["absent"] }),
    /unavailable/,
  );
  assert.throws(
    () => read({ path: "urls", fields: ["editor", "editor"] }),
    /distinct/,
  );
  assert.throws(
    () => read({ path: "urls", fields: ["__proto__"] }),
    /reference/,
  );
  assert.throws(() => read({ path: "constructor.prototype" }), /reference/);
  assert.throws(
    () => read({ path: "urls", expression: "anything" }),
    /declaration/,
  );
  assert.throws(
    () => resolver.resolve({ value: { $config: "ref", path: "urls" } }),
    /unavailable/,
  );
  assert.throws(
    () => resolver.resolve({ value: { $config: "profile", path: "urls" } }),
    /declaration/,
  );
  profile.unsafe = JSON.parse('{"__proto__":{"polluted":true}}');
  assert.throws(
    () => read({ path: "unsafe" }),
    /Unsafe configuration property key/,
  );
  profile.deep = {};
  let cursor = profile.deep;
  for (let i = 0; i < 70; i++) {
    cursor.next = {};
    cursor = cursor.next;
  }
  assert.throws(() => read({ path: "deep" }), /bounded/);
});

test("named module default references use the installed hierarchy independently of runtime selectors", (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "configuration-module-reference-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const frameworkRoot = path.join(root, "framework");
  const projectRoot = path.join(root, "project");
  const environmentRoot = path.join(projectRoot, "envs", "qa");
  const serverRoot = path.join(environmentRoot, "receiver");
  const nodeRoot = path.join(serverRoot, "one");
  const write = (directory, file, value) => {
    const destination = path.join(directory, file);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.writeFileSync(destination, value);
  };
  const manifest = (directory, name, kind) =>
    write(directory, "package.json", JSON.stringify({ name, nodics: { kind, runtimeModule: true } }));
  const properties = (directory, value) =>
    write(directory, "config/properties.js", "module.exports = " + JSON.stringify(value));
  manifest(frameworkRoot, "fixtureFramework", "framework");
  manifest(projectRoot, "fixtureProject", "application");
  manifest(environmentRoot, "qa", "group");
  manifest(serverRoot, "receiver", "server");
  manifest(nodeRoot, "one", "node");
  const group = path.join(frameworkRoot, "accelerators");
  manifest(group, "accelerators", "group");

  const originEndpoints = {};
  for (let index = 1; index <= 33; index++) {
    const module = "store" + index;
    const owner = path.join(group, "modules", module);
    manifest(owner, module, "capability");
    properties(owner, {
      httpHardening: {
        cors: { originEndpointDefaults: { [module]: { port: { $config: "ref", path: "site.port" } } } },
      },
      site: { port: { $config: "env", name: "STOREFRONT_PORT", type: "number", fallback: 3300 } },
      activeModules: { modules: [module] },
    });
    originEndpoints[module] = {
      $config: "ref",
      module,
      path: ["httpHardening", "cors", "originEndpointDefaults", module],
    };
  }
  const unselected = path.join(group, "modules", "unselected");
  manifest(unselected, "unselected", "capability");
  write(unselected, "config/properties.js", 'throw new Error("Unselected properties were loaded");');
  properties(serverRoot, { httpHardening: { cors: { originEndpoints } } });
  properties(nodeRoot, { httpHardening: { cors: { originEndpoints: { store1: { host: "example.test" } } } } });
  const options = {
    projectRoot, frameworkRoot, environmentCode: "qa", serverCode: "receiver", nodeCode: "one",
    environmentVariables: { STOREFRONT_PORT: "4170" },
  };
  const actual = initializer.readDeploymentConfiguration(options);
  const endpoints = actual.httpHardening.cors.originEndpoints;
  assert.equal(Object.keys(endpoints).length, 33);
  assert.deepEqual(endpoints.store1, { port: 4170, host: "example.test" });
  assert.deepEqual(endpoints.store33, { port: 4170 });
  assert.equal(actual.activeModules, undefined);
  assert.equal(actual.site, undefined);
  assert.equal(actual.httpHardening.cors.originEndpointDefaults, undefined);
  endpoints.store33.port = 1;
  assert.equal(initializer.readDeploymentConfiguration(options).httpHardening.cors.originEndpoints.store33.port, 4170);

  const context = initializer.deploymentPropertyContext(options);
  assert.throws(() => context.readModuleProperty("missingOwner", "site.port"), /Missing installed source owner/);
  assert.throws(() => context.readModuleProperty("../store1", "site.port"), /Invalid installed source owner selection/);
  assert.throws(() => context.readModuleProperty("store1", "activeModules.modules"), /ordinary owner property/);
  assert.throws(() => context.readModuleProperty("store1", "httpHardening.cors.missing"), /property is unavailable/);
  const optional = (module, path, selectedContext = context) => resolver.resolve({
    value: { $config: "ref", module, path, fallback: false },
  }, {}, selectedContext).value;
  assert.equal(optional("missingOwner", "site.port"), false);
  assert.equal(optional("store1", "site.port"), 4170);
  assert.throws(() => optional("../store1", "site.port"), /Invalid installed source owner selection/);
  assert.throws(() => optional("store1", "activeModules.modules"), /ordinary owner property/);
  assert.throws(() => optional("store1", "site.missing"), /property is unavailable/);
  const invalidPortContext = initializer.deploymentPropertyContext({ ...options, environmentVariables: { STOREFRONT_PORT: "bad" } });
  assert.throws(() => optional("store1", "site.port", invalidPortContext), /STOREFRONT_PORT/);
  const cyclicOwner = path.join(group, "modules", "cyclic");
  manifest(cyclicOwner, "cyclic", "capability");
  properties(cyclicOwner, { site: { $config: "ref", module: "cyclic", path: "site" } });
  const newContext = initializer.deploymentPropertyContext(options);
  assert.throws(() => optional("cyclic", "site", newContext), /reference cycle/);
  const named = path.join(group, "modules", "terms");
  manifest(named, "partner.terms", "capability");
  properties(named, {
    terms: { enabled: true },
    fallbackDefinition: { path: "terms.enabled", fallbackModule: "terms" },
    cycle: { $config: "ref", module: "terms", path: "cycle" },
  });
  const selected = initializer.deploymentPropertyContext(options);
  const fallback = { enabled: { $config: "ref",
    definition: { $config: "ref", module: "terms", path: "fallbackDefinition" } } };
  assert.equal(optional("terms", "terms.enabled", selected), true);
  assert.equal(optional("partner.terms", "terms.enabled", selected), true);
  assert.deepEqual(resolver.resolve(fallback, {}, selected), { enabled: true });
  assert.deepEqual(resolver.resolve(fallback, { terms: { enabled: false } }, selected), { enabled: false });
  assert.throws(() => selected.readModuleProperty("partner.terms", "cycle"), /reference cycle/);
  assert.throws(() => require("../src/utils/utils").createInstalledSourceResolver(selected.roots)("terms"),
    /Missing installed source owner/);
  assert.throws(() => optional("receiver", "terms.enabled", selected), /must not be a topology package/);

  const competing = path.join(projectRoot, "modules", "competing");
  manifest(competing, "other.terms", "capability");
  assert.throws(() => optional("terms", "terms.enabled", initializer.deploymentPropertyContext(options)), /Ambiguous configuration module name/);
  const exact = path.join(projectRoot, "modules", "terms");
  manifest(exact, "terms", "capability");
  properties(exact, { terms: { enabled: false } });
  assert.equal(optional("terms", "terms.enabled", initializer.deploymentPropertyContext(options)), false);

  const duplicate = path.join(projectRoot, "modules", "duplicate");
  manifest(duplicate, "store1", "capability");
  assert.throws(() => optional("store1", "site.port", initializer.deploymentPropertyContext(options)), /Duplicate runtime module name/);
});


test("object projection overrides reuse ordinary merging without mutating selected defaults", () => {
  const selected = {
    stock: true,
    pricing: true,
    nested: { retained: true, values: [1, 2], owners: [{ code: "original", enabled: true }] },
  };
  const original = structuredClone(selected);
  const read = (overrides, extra = {}) => resolver.resolve({ value: {
    $config: "ref", path: "selection", ...extra, overrides,
  } }, { selection: selected }).value;
  const value = read({
    pricing: false,
    rewards: { $config: "env", name: "FIXTURE_MISSING_REWARD_CONTEXT", fallback: "rewards.operational" },
    nested: {
      values: { $config: "replace", value: [3] },
      owners: { $config: "keyed", key: "code", entries: [{ code: "original", enabled: false }] },
    },
  });
  assert.deepEqual(value, {
    stock: true, pricing: false, rewards: "rewards.operational",
    nested: { retained: true, values: [3], owners: [{ code: "original", enabled: false }] },
  });
  value.nested.owners[0].enabled = true;
  assert.deepEqual(selected, original);
  assert.deepEqual(read({ rewards: "rewards.operational" }, { fields: ["stock"] }), {
    stock: true, rewards: "rewards.operational",
  });
  for (const overrides of [null, false, "context", [], { $config: "replace", value: {} }])
    assert.throws(() => read(overrides), /overrides require plain objects/);
  assert.throws(() => read(JSON.parse('{"__proto__":{"injected":true}}')), /Unsafe configuration property key/);
  assert.equal({}.injected, undefined);
  assert.throws(() => resolver.resolve({ value: { $config: "ref", path: "absent", overrides: {} } }), /unavailable/);
  assert.throws(() => resolver.resolve({ value: { $config: "ref", path: "array", overrides: {} } }, { array: [] }), /plain objects/);
});

test("owner binding definitions are inert until selected and preserve effective override precedence", () => {
  const reads = [];
  const context = {
    environmentVariables: { APPROVED_LAUNCH: "false" },
    readModuleProperty(module, path) {
      assert.equal(module, "featureOwner");
      reads.push(path);
      if (path === "launchDefinition") return { name: "APPROVED_LAUNCH", type: "boolean", fallback: false };
      if (path === "featureDefinition") return { path: "feature.enabled", fallbackModule: module };
      assert.equal(path, "feature.enabled");
      return true;
    },
  };
  const definitions = {
    enable: { $config: "env", fallback: true, definition: { $config: "ref", module: "featureOwner", path: "launchDefinition" } },
    expose: { $config: "ref", definition: { $config: "ref", module: "featureOwner", path: "featureDefinition" } },
  };
  assert.deepEqual(resolver.resolve(definitions, { feature: { enabled: false } }, context), { enable: false, expose: false });
  assert.deepEqual(reads, ["launchDefinition", "featureDefinition"]);
  context.environmentVariables = {};
  assert.deepEqual(resolver.resolve(definitions, {}, context), { enable: true, expose: true });
  const layers = [{ properties: { feature: { enabled: false } }, directory: __dirname }, { properties: definitions, directory: __dirname }];
  assert.equal(resolver.resolveLayeredProperty(layers, "expose", context), false);
  assert.throws(() => resolver.resolve({ expose: { ...definitions.expose, path: "different.path" } }, {}, context), /reference definition/);
  assert.throws(() => resolver.resolve({ enable: { ...definitions.enable, name: "UNREVIEWED_LAUNCH" } }, {}, context), /environment definition/);
});

test("environment aliases are lazy and ordered slot bindings omit empty slots", () => {
  const properties = {
    enabled: { $config: "env", name: "PRIMARY_ENABLED", aliases: ["LEGACY_ENABLED"], type: "boolean", fallback: false },
    recipients: { $config: "env", names: ["RECIPIENT", "RECIPIENT_2", "RECIPIENT_3"] },
  };
  const read = environmentVariables => resolver.resolve(properties, {}, { environmentVariables });
  assert.deepEqual(read({ PRIMARY_ENABLED: "false", LEGACY_ENABLED: "not-a-boolean", RECIPIENT: "first", RECIPIENT_2: "", RECIPIENT_3: "third" }),
    { enabled: false, recipients: ["first", "third"] });
  assert.deepEqual(read({ PRIMARY_ENABLED: "", LEGACY_ENABLED: "true" }), { enabled: true, recipients: [] });
  assert.deepEqual(read({}), { enabled: false, recipients: [] });
  assert.throws(() => read({ LEGACY_ENABLED: "invalid" }), /LEGACY_ENABLED/);
  assert.throws(() => resolver.resolve({ recipients: { ...properties.recipients, name: "DUPLICATE" } }), /binding list/);
  assert.throws(() => resolver.resolve({ enabled: { ...properties.enabled, aliases: ["PRIMARY_ENABLED"] } }), /binding/);
});

test("shared listener coordinates derive at the requesting layer and preserve node pins", () => {
  const owner = { servers: require("../../nRouter/config/properties").servers };
  const environment = { servers: { options: { contextRoot: "site",
    endpointDefaults: { httpHost: "shared.test", httpsHost: "secure.test" } } } };
  const server = { servers: { default: { options: { endpointDefaults: { httpsHost: "server.test" } } } } };
  const node = { servers: { default: { options: { contextRoot: "node" }, endpoint: { httpHost: "node.test" } } } };
  const context = { roots: { file: __dirname }, environmentVariables: {} };
  const layers = [owner, environment, server, node].map(properties => ({ properties, directory: __dirname }));
  const pair = (scope, ...path) => resolver.resolveLayeredProperty(scope, ["servers", "default", ...path], context);
  assert.deepEqual(pair(layers.slice(0, 3), "endpoint"), {
    httpHost: "shared.test", httpsHost: "server.test", httpPort: 3000, httpsPort: 3001,
  });
  assert.equal(pair(layers, "options", "contextRoot"), "node");
  assert.equal(pair(layers, "endpoint", "httpHost"), "node.test");
  assert.equal(pair(layers, "endpoint", "httpsHost"), "server.test");
  const blocked = [...layers, { directory: __dirname, properties: { servers: { default: { endpoint: { httpsHost: null } } } } }];
  assert.equal(pair(blocked, "endpoint", "httpsHost"), null);
  const staged = layers.reduce((inherited, layer) => resolver.merge(inherited, resolver.resolve(layer.properties, inherited, context)), {});
  assert.deepEqual(resolver.projectDefaultListener(staged).servers.default, pair(layers));
  assert.equal(resolver.resolve({ target: { $config: "ref", path: "servers.default.endpoint.httpsHost" } }, staged, context).target, "server.test");
  assert.equal(resolver.resolve({ target: { $config: "ref", path: "servers.default.options.contextRoot" } }, staged, context).target, "node");
  assert.equal(resolver.resolve({ target: { $config: "ref", path: "servers.default" } }, staged, context).target.endpoint.httpsHost, "server.test");
});

test("startup and projection use the same child after an explicit parent replacement", () => {
  const inherited = { owner: { feature: { enabled: true }, label: "earlier" } };
  for (const [owner, expected] of [
    [null, "absent"], [false, "absent"], [[], "absent"],
    [{ $config: "replace", value: {} }, "absent"],
    [{ $config: "replace", value: { feature: { enabled: false } } }, false],
    [{ feature: { $config: "replace", value: {} } }, "absent"],
    [{ label: "later" }, true],
  ]) {
    const contribution = { owner, selected: { $config: "ref", path: "owner.feature.enabled", fallback: "absent" } };
    const layers = [inherited, contribution].map(properties => ({ properties, directory: __dirname }));
    const effective = resolver.merge(inherited, resolver.resolve(contribution, inherited));
    assert.equal(effective.selected, expected);
    assert.equal(resolver.resolveLayeredProperty(layers, "selected", {}), expected);
  }
  const ref = { $config: "ref", path: "owner.feature.enabled" };
  assert.throws(() => resolver.resolve({ owner: null, selected: ref }, inherited), /unavailable/);
  assert.throws(() => resolver.resolve({ owner: { $config: "replace", value: { feature: { enabled: ref } } } }, inherited), /cycle/);
  assert.equal(inherited.owner.feature.enabled, true);
});
