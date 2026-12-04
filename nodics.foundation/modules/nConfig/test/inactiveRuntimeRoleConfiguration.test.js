/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
"use strict";
/**
 * @module nConfig/test/inactiveRuntimeRoleConfiguration
 * @description Verifies explicit inactive-owner projection, role isolation, precedence and bounded discovery.
 * @owner config
 * @layer test
 * @override Exercise project-specific behavior in the contributing module’s tests and retain the config owner checks.
 */
const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const initializer = require("../src/service/DefaultFrameworkInitializerService");
const bindings = require("../src/service/defaultConfigurationBindingService");

/** Creates an isolated declared-root owner and deployment fixture; cleanup restores runtime globals. */
function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "nodics-inactive-role-"));
  const owner = path.join(root, "framework/domain/modules/presentation");
  const server = path.join(root, "project/envs/local/online");
  fs.mkdirSync(path.join(owner, "config"), { recursive: true });
  fs.mkdirSync(server, { recursive: true });
  fs.writeFileSync(path.join(owner, "package.json"), JSON.stringify({ name: "presentation", index: "1.1",
    nodics: { kind: "capability", runtimeModule: true } }));
  const source = {
    cms: {
      publication: { baselines: { shell: { rootCode: "projectSite", employeeCompositionPaths: ["/home", "/lock"] } } },

    },
    activeModules: { modules: ["presentation"] },
    runtimeIdentity: { remoteModules: ["must-not-leak"] },
    unrelated: { enabled: true },
  };
  fs.writeFileSync(path.join(owner, "config/properties.js"), "module.exports = " + JSON.stringify(source));
  const selector = { moduleName: "presentation", namespace: "cms" };
  const metadata = { nodics: { runtimeModuleRoots: ["domain"], runtimeConfigurationContributions: [selector] } };
  const saveMetadata = () => fs.writeFileSync(path.join(server, "package.json"), JSON.stringify(metadata));
  saveMetadata();
  const old = global.NODICS;
  global.NODICS = { getRawModule: name => name === "presentation" ? { name, path: owner } : undefined,
    getActiveModules: () => ["cms"] };
  t.after(() => { global.NODICS = old; fs.rmSync(root, { recursive: true, force: true }); });
  const context = { roots: { framework: path.join(root, "framework"), project: path.join(root, "project"), server } };
  const properties = { runtimeRole: { code: "WCMS_ONLINE" }, activeModules: { modules: ["cms"] },
    runtimeIdentity: { remoteModules: ["profile"] }, cms: { publication: { enabled: true } } };
  const resolve = input => bindings.merge(initializer.readInactiveModuleConfiguration(input || properties, context), input || properties);
  return { root, owner, metadata, saveMetadata, selector, source, properties, context, resolve };
}

test("selected inactive owner contributes only its selected namespace and role without mutation or grants", t => {
  const f = fixture(t);
  const before = structuredClone(f.properties);
  const result = f.resolve();
  assert.equal(result.cms.publication.baselines.shell.rootCode, "projectSite");
  assert.equal(result.cms.publication.forbiddenStaged, undefined);
  assert.equal(result.cms.runtimeRoleProfiles, undefined);
  assert.equal(result.unrelated, undefined);
  assert.deepEqual(result.activeModules, before.activeModules);
  assert.deepEqual(result.runtimeIdentity, before.runtimeIdentity);
  assert.deepEqual(f.properties, before);
  assert.deepEqual(NODICS.getActiveModules(), ["cms"]);
  result.cms.publication.baselines.shell.employeeCompositionPaths.push("/changed");
  assert.deepEqual(f.resolve().cms.publication.baselines.shell.employeeCompositionPaths, ["/home", "/lock"]);
});

test("inactive selections admit one short owner within declared source roots", t => {
  const f = fixture(t);
  const manifest = (owner, name, kind = "capability") => {
    fs.mkdirSync(owner, { recursive: true });
    fs.writeFileSync(path.join(owner, "package.json"), JSON.stringify({
      name, index: "1.1", nodics: { kind, runtimeModule: true },
    }));
  };
  manifest(f.owner, "framework.presentation");
  assert.equal(f.resolve().cms.publication.baselines.shell.rootCode, "projectSite");
  assert.equal(f.resolve().unrelated, undefined);
  assert.deepEqual(NODICS.getActiveModules(), ["cms"]);

  const other = path.join(f.context.roots.framework, "domain/modules/other");
  manifest(other, "project.presentation");
  assert.throws(() => f.resolve(), /Ambiguous configuration module name/);
  f.selector.moduleName = "framework.presentation";
  f.saveMetadata();
  assert.equal(f.resolve().cms.publication.baselines.shell.rootCode, "projectSite");

  manifest(path.join(f.context.roots.framework, "domain/modules/receiver"), "receiver", "server");
  f.selector.moduleName = "receiver";
  f.saveMetadata();
  assert.throws(() => f.resolve(), /must not be a topology package/);
});

test("exact sibling owner paths compose without loading the rest of their namespace", t => {
  const f = fixture(t);
  f.source.cms.publication.other = { enabled: true };
  fs.writeFileSync(path.join(f.owner, "config/properties.js"), "module.exports = " + JSON.stringify(f.source));
  f.selector.path = ["publication", "baselines"];
  f.metadata.nodics.runtimeConfigurationContributions.push({ ...f.selector, path: ["publication", "other"] });
  f.saveMetadata();
  assert.deepEqual(f.resolve().cms.publication, { ...f.source.cms.publication, enabled: true });
  f.metadata.nodics.runtimeConfigurationContributions[1].path = ["publication"];
  f.saveMetadata();
  assert.throws(() => f.resolve(), /Ambiguous runtime configuration selector/);
  f.metadata.nodics.runtimeConfigurationContributions.pop();
  f.selector.path = ["publication", "constructor"];
  f.saveMetadata();
  assert.throws(() => f.resolve(), /Invalid configuration reference path/);
});

test("absent selector and other runtime role do not leak owner configuration", t => {
  const f = fixture(t);
  assert.equal(f.resolve({ ...f.properties, runtimeRole: { code: "ANY_PARTNER_NAME" } }).cms.publication.baselines.shell.rootCode, "projectSite");
  delete f.metadata.nodics.runtimeConfigurationContributions;
  f.saveMetadata();
  assert.deepEqual(f.resolve(), f.properties);
});

test("ordinary loading never resolves server properties or binding context without selectors", t => {
  const f = fixture(t);
  const loaded = [];
  const loader = Object.assign({}, initializer, {
    loadServerProperties: () => assert.fail("unselected runtime must not resolve server properties"),
    getPropertyBindingContext: () => assert.fail("unselected runtime must not resolve binding context"),
    loadModuleConfiguration: (name, file) => loaded.push({ name, file }),
  });
  global.NODICS = { getServerPath: () => f.context.roots.server,
    getIndexedModules: () => new Map([["1", { name: "ordinary" }]]) };
  for (const selectors of [undefined, []]) {
    f.metadata.nodics.runtimeConfigurationContributions = selectors;
    f.saveMetadata();
    loader.loadConfigurations();
  }
  assert.deepEqual(loaded, Array(2).fill({ name: "ordinary", file: "/config/properties.js" }));
});

test("later authored values and explicit empty collections override selected defaults", t => {
  const f = fixture(t);
  const ordinary = structuredClone(f.properties);
  ordinary.cms.publication.baselines = { shell: { employeeCompositionPaths: [] } };
  assert.deepEqual(f.resolve(ordinary).cms.publication.baselines.shell.employeeCompositionPaths, ["/home", "/lock"],
    "a bare empty array retains canonical positional inheritance; disabling requires explicit replacement");
  for (const paths of [[], ["/custom"]]) {
    const input = structuredClone(f.properties);
    input.cms.publication.baselines = { shell: { employeeCompositionPaths: { $config: "replace", value: paths } } };
    const result = f.resolve(input);
    assert.deepEqual(result.cms.publication.baselines.shell.employeeCompositionPaths, paths);
    assert.equal(result.cms.publication.baselines.shell.rootCode, "projectSite");
  }
});

for (const nestedFramework of [false, true]) test(`selected defaults follow framework defaults and precede customer contributions (nested framework: ${nestedFramework})`, t => {
  const f = fixture(t);
  if (nestedFramework) f.context.roots.project = f.root;
  const oldConfig = global.CONFIG;
  t.after(() => { global.CONFIG = oldConfig; });
  let effective = {};
  global.CONFIG = { getProperties: () => effective, setProperties: value => { effective = value; } };
  const modules = [
    { name: "cms", path: path.join(f.context.roots.framework, "domain/modules/cms") },
    { name: "customer", path: f.context.roots.project },
  ];
  global.NODICS = {
    getServerPath: () => f.context.roots.server,
    getIndexedModules: () => modules,
    getRawModule: name => modules.find(module => module.name === name),
  };
  const defaults = { cms: { publication: { baselines: { shell: {
    rootCode: null, employeeCompositionPaths: ["/framework"],
  } } } } };
  let customer = f.properties;
  const loader = Object.assign({}, initializer, {
    loadServerProperties: () => f.properties,
    getPropertyBindingContext: () => f.context,
    loadModuleConfiguration: name => {
      effective = bindings.merge(effective, name === "cms" ? defaults : customer);
    },
  });
  loader.loadConfigurations();
  assert.equal(effective.cms.publication.baselines.shell.rootCode, "projectSite");
  assert.deepEqual(effective.cms.publication.baselines.shell.employeeCompositionPaths, ["/home", "/lock"]);
  customer = { ...f.properties, cms: { publication: { baselines: { shell: {
    rootCode: "customerSite", employeeCompositionPaths: { $config: "replace", value: [] },
  } } } } };
  effective = {};
  loader.loadConfigurations();
  assert.equal(effective.cms.publication.baselines.shell.rootCode, "customerSite");
  assert.deepEqual(effective.cms.publication.baselines.shell.employeeCompositionPaths, []);
});

test("offline selected defaults preserve explicit caller and authored overrides", t => {
  const f = fixture(t);
  fs.writeFileSync(path.join(f.context.roots.project, "package.json"), JSON.stringify({ name: "customer" }));
  fs.writeFileSync(path.join(f.context.roots.project, "envs/local/package.json"),
    JSON.stringify({ nodics: { kind: "group", runtimeModule: true } }));
  Object.assign(f.metadata.nodics, { kind: "server", runtimeModule: true });
  f.saveMetadata();
  const directory = path.join(f.context.roots.server, "config");
  fs.mkdirSync(directory);
  const file = path.join(directory, "properties.js");
  fs.writeFileSync(file, "module.exports = " + JSON.stringify(f.properties));
  const options = { projectRoot: f.context.roots.project, frameworkRoot: f.context.roots.framework,
    environmentCode: "local", serverCode: "online" };
  const inherited = initializer.readDeploymentConfiguration(options);
  assert.equal(inherited.cms.publication.baselines.shell.rootCode, "projectSite");
  assert.deepEqual(inherited.cms.publication.baselines.shell.employeeCompositionPaths, ["/home", "/lock"]);
  options.inheritedProperties = { cms: { publication: { baselines: { shell: {
    rootCode: null, employeeCompositionPaths: { $config: "replace", value: [] },
  } } } } };
  const caller = initializer.readDeploymentConfiguration(options);
  assert.equal(caller.cms.publication.baselines.shell.rootCode, null);
  assert.deepEqual(caller.cms.publication.baselines.shell.employeeCompositionPaths, []);
  fs.writeFileSync(file, "module.exports = " + JSON.stringify({ ...f.properties, cms: { publication: { baselines: { shell: {
    rootCode: "authoredSite", employeeCompositionPaths: { $config: "replace", value: [] },
  } } } } }));
  delete require.cache[require.resolve(file)];
  const authored = initializer.readDeploymentConfiguration(options);
  assert.equal(authored.cms.publication.baselines.shell.rootCode, "authoredSite");
  assert.deepEqual(authored.cms.publication.baselines.shell.employeeCompositionPaths, []);
});

for (const [name, change] of [
  ["file path", f => { f.selector.file = "/tmp/injected.js"; }],
  ["traversal", f => { f.selector.moduleName = "../presentation"; }],
  ["URL", f => { f.selector.moduleName = "https://example.test/policy.js"; }],
  ["wrong value type", f => { f.selector.moduleName = ["presentation"]; }],
  ["activation namespace", f => { f.selector.namespace = "activeModules"; }],
  ["identity namespace", f => { f.selector.namespace = "runtimeIdentity"; }],
  ["unknown owner", f => { f.selector.moduleName = "missing"; }],
  ["retired role selector", f => { f.selector.runtimeRole = "MISSING"; }],
  ["duplicate namespace role", f => { f.metadata.nodics.runtimeConfigurationContributions.push({ ...f.selector }); }],
  ["unbounded selectors", f => { f.metadata.nodics.runtimeConfigurationContributions = Array(33).fill(f.selector); }],
  ["undeclared root", f => { f.metadata.nodics.runtimeModuleRoots = []; }],
]) test(`rejects ${name}`, t => {
  const f = fixture(t); change(f); f.saveMetadata();
  assert.throws(() => f.resolve(), /runtime configuration|Runtime configuration|Ambiguous runtime/);
});

test("obsolete role selector is rejected rather than silently skipped", t => {
  const f = fixture(t);
  f.metadata.nodics.runtimeConfigurationContributions.push({ moduleName: "unavailable", namespace: "cms", runtimeRole: "WCMS_STAGED" });
  f.saveMetadata();
  assert.throws(() => f.resolve(), /Invalid runtime configuration selector/);
});

test("offline discovery does not depend on or mutate the current global module map", t => {
  const f = fixture(t);
  global.NODICS = undefined;
  assert.equal(f.resolve().cms.publication.baselines.shell.rootCode, "projectSite");
  assert.equal(global.NODICS, undefined);
});

test("a discovered owner's properties symlink cannot escape the declared discovery root", t => {
  const f = fixture(t);
  const file = path.join(f.owner, "config/properties.js");
  const external = path.join(f.root, "outside.js");
  fs.writeFileSync(external, "throw new Error('must not execute');");
  fs.unlinkSync(file);
  fs.symlinkSync(external, file);
  assert.throws(() => f.resolve(), /outside declared discovery roots/);
});
