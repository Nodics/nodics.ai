/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
"use strict";
/** @module import/test/receiverContributionDefaults @description Proves inert owner defaults, exact inactive-source admission and later-layer narrowing through the existing nConfig/nImport contracts. @layer test @owner import @override Later receiver layers customize bounded section admission through the existing keyed configuration. */
const { test, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), os = require("node:os"), crypto = require("node:crypto");
const initializer = require("../../../../nConfig/src/service/DefaultFrameworkInitializerService");
const bindings = require("../../../../nConfig/src/service/defaultConfigurationBindingService");
const original = Object.fromEntries(["NODICS", "CONFIG", "SERVICE", "CLASSES"].map(key => [key, global[key]]));
afterEach(() => { for (const [key, value] of Object.entries(original)) { if (value === undefined) delete global[key]; else global[key] = value; } });
/** Builds isolated installed-source metadata and in-memory release ports; no server or provider is started. @param {Object} t Node test cleanup context. @returns {Object} Sources, real binding context and inert import state. */
function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "nodics-receiver-default-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const frameworkRoot = path.join(root, "framework"), projectRoot = path.join(root, "project");
  const write = (directory, file, value) => { fs.mkdirSync(path.dirname(path.join(directory, file)), { recursive: true }); fs.writeFileSync(path.join(directory, file), value); };
  const metadata = (directory, name, kind) => write(directory, "package.json", JSON.stringify({ name, nodics: { kind, runtimeModule: true } }));
  metadata(frameworkRoot, "fixtureFramework", "framework");
  metadata(projectRoot, "partnerProject", "application");
  metadata(path.join(projectRoot, "envs/test"), "test", "group");
  metadata(path.join(projectRoot, "envs/test/renamedReceiver"), "renamedReceiver", "server");
  const group = path.join(frameworkRoot, "domain"); metadata(group, "domain", "group");
  const owner = { name: "feature", path: path.join(group, "modules/feature") }; metadata(owner.path, owner.name, "capability");
  const defaults = { data: { dataReleases: { contributionDefaults: { feature: {
    accessDefinitions: { $config: "replace", value: ["permissionA", "permissionB"] },
  } } } } };
  write(owner.path, "config/properties.js", "module.exports = " + JSON.stringify(defaults));
  const unused = path.join(group, "modules/unselected"); metadata(unused, "unselected", "capability");
  write(unused, "config/properties.js", 'throw new Error("Unselected owner must not be evaluated");');
  const sections = {};
  for (const code of ["permissionA", "permissionB", "neighbor"]) {
    const source = "module.exports = [];\n", file = "init-v001/records/" + code + "Data.js";
    write(owner.path, "data/" + file, source);
    sections[code] = { kind: "DATA_RELEASE", dataType: "init", selectionPolicy: "EXPLICIT", version: "1.0.0",
      owningDomain: "feature", lifecycle: "REFERENCE", destinationRole: "PLATFORM", environmentScope: ["ALL"],
      sensitivity: "INTERNAL", versioningPolicy: "NONE", publicationPolicy: "NONE", initialPublicationPolicy: "NONE",
      removalPolicy: "RETAIN", sourceRoot: "init-v001", files: { [file]: crypto.createHash("sha256").update(source).digest("hex") } };
  }
  write(owner.path, "data/manifest.json", JSON.stringify({ contractVersion: 2, module: "feature", sections }));
  const context = initializer.deploymentPropertyContext({ frameworkRoot, projectRoot, environmentCode: "test", serverCode: "renamedReceiver" });
  const reference = { $config: "ref", module: "feature", path: "data.dataReleases.contributionDefaults.feature.accessDefinitions" };
  const selection = { data: { dataReleases: { contributions: { $config: "keyed", key: "moduleName",
    entries: [{ moduleName: "feature", sections: reference }] } } } };
  const resolve = (...layers) => bindings.resolveLayeredProperty(layers.map(properties => ({ properties, directory: projectRoot })), "data.dataReleases.contributions", context);
  const state = require("./helpers/releaseExecution")({ modules: { feature: owner }, runtimeRole: "PLATFORM" });
  global.NODICS.getActiveModules = () => [];
  state.service = Object.assign(Object.create(state.service), { error: (code, message) => Object.assign(new Error(message), { code }) });
  return { owner, context, reference, selection, resolve, state, defaults };
}
test("defaults alone neither discover a source nor install or activate it", t => {
  const f = fixture(t);
  f.state.service.configuration().contributionDefaults = structuredClone(f.defaults.data.dataReleases.contributionDefaults);
  assert.deepEqual(f.state.service.discoveryOwners(), []);
  assert.deepEqual(f.state.service.discoverReleases("init"), []);
  assert.deepEqual(NODICS.getActiveModules(), []);
  assert.equal(f.state.imports.length, 0);
});
test("a selected owner reference exposes only its exact EXPLICIT sections without activating the owner", t => {
  const f = fixture(t), selected = f.resolve(f.selection);
  assert.deepEqual(selected, [{ moduleName: "feature", sections: ["permissionA", "permissionB"] }]);
  f.state.service.configuration().contributions = selected;
  const releases = f.state.service.discoverReleases("init");
  assert.deepEqual(releases.map(release => release.releaseCode), ["feature:permissionA", "feature:permissionB"]);
  assert(releases.every(release => release.selectionPolicy === "EXPLICIT" && !release.invalidManifest));
  assert.throws(() => f.state.service.discoverManifestRelease({ moduleName: "feature", sectionCode: "neighbor" }, "init"), /not selected/);
  selected[0].sections.push("changedConsumer");
  assert.deepEqual(f.resolve(f.selection)[0].sections, ["permissionA", "permissionB"]);
  assert.deepEqual(NODICS.getActiveModules(), []);
  assert.equal(f.state.imports.length, 0);
});
test("later receiver layers can narrow or remove admission without changing owner defaults", t => {
  const f = fixture(t);
  const narrow = { data: { dataReleases: { contributions: { $config: "keyed", key: "moduleName",
    entries: [{ moduleName: "feature", sections: { $config: "replace", value: ["permissionB"] } }] } } } };
  f.state.service.configuration().contributions = f.resolve(f.selection, narrow);
  assert.deepEqual(f.state.service.discoverReleases("init").map(release => release.releaseCode), ["feature:permissionB"]);
  const remove = { data: { dataReleases: { contributions: { $config: "keyed", key: "moduleName", entries: [], remove: ["feature"] } } } };
  assert.deepEqual(f.resolve(f.selection, remove), []);
  assert.deepEqual(f.resolve(f.selection)[0].sections, ["permissionA", "permissionB"]);
});
test("an atomic receiver reference replaces a longer inherited list and rejects empty admission", t => {
  const f = fixture(t);
  const earlier = { data: { dataReleases: { contributions: [{ moduleName: "feature", sections: ["permissionA", "permissionB", "neighbor"] }] } } };
  const atomic = structuredClone(f.selection);
  atomic.data.dataReleases.contributions.entries[0].sections = { $config: "replace", value: f.reference };
  assert.deepEqual(f.resolve(earlier, atomic)[0].sections, ["permissionA", "permissionB"]);
  f.state.service.configuration().contributions = [{ moduleName: "feature", sections: [] }];
  assert.throws(() => f.state.service.discoveryOwners(), /selector is invalid/);
});
test("missing source/default references fail and an unrelated installed owner is never evaluated", t => {
  const f = fixture(t);
  assert.deepEqual(f.resolve(f.selection)[0].sections, ["permissionA", "permissionB"]);
  const resolve = (module, path) => bindings.resolve({ value: { $config: "ref", module, path } }, {}, f.context);
  assert.throws(() => resolve("missing", f.reference.path), /Missing installed source owner/);
  assert.throws(() => resolve("feature", "data.dataReleases.contributionDefaults.feature.missing"), /property is unavailable/);
  assert.equal(f.state.imports.length, 0);
});

test("a selected access profile reads eligible peer recipes only for Init and respects receiver differences", t => {
  const f = fixture(t);
  f.owner.metaData = { nodics: { kind: "capability" } };
  NODICS.getServerName = () => f.context.serverCode;
  NODICS.getSelectedEnvironmentName = () => f.context.environmentCode;
  const placement = { projectCode: f.context.projectCode, environmentCode: f.context.environmentCode };
  SERVICE.DefaultFrameworkInitializerService = { getPropertyBindingContext: () => f.context };
  SERVICE.DefaultDeploymentModuleOwnershipService = { runtimeTopology: () => [
    { ...placement, serverCode: f.context.serverCode, modules: [] },
    { ...placement, serverCode: "dataOwner", modules: ["feature"] },
    { ...placement, environmentCode: "other", serverCode: "excluded", modules: ["unselected"] },
  ] };
  const configuration = f.state.service.configuration();
  configuration.initializationProfiles = { reviewedAccess: {
    label: "Access definitions", description: "Review access definitions", completionMessage: "Definitions are ready",
    includeAccessDefinitions: true, steps: [{ dataType: "init" }],
  } };
  const releases = () => f.state.service.discoverReleases("init").map(release => release.releaseCode);
  assert.deepEqual(releases(), []);
  configuration.types.init.startupProfileSelections = [{
    environmentCode: f.context.environmentCode, serverCode: f.context.serverCode, profileCodes: ["reviewedAccess"],
  }];
  assert.deepEqual(releases(), ["feature:permissionA", "feature:permissionB"]);
  assert.deepEqual(f.state.service.discoverReleases("sample"), []);
  assert.throws(() => f.state.service.discoverManifestRelease({ moduleName: "feature", sectionCode: "permissionA" }, "sample"), /not selected/);
  configuration.contributions = [{ moduleName: "feature", sections: ["permissionB"] }];
  assert.deepEqual(releases(), ["feature:permissionB"]);
  configuration.contributions = [];
  configuration.contributionDefaults = { feature: { accessDefinitions: [] } };
  assert.deepEqual(releases(), []);
  assert.deepEqual(NODICS.getActiveModules(), []);
  assert.equal(f.state.imports.length, 0);
});

test("manifest access discovery follows the selected Profile receiver independently of startup execution", async t => {
  const f = fixture(t);
  f.owner.metaData = { nodics: { kind: "capability" } };
  const coordinator = { name: "coordinator", path: path.join(f.owner.path, "..", "coordinator"),
    metaData: { nodics: { kind: "capability", initializationProfiles: true } } };
  const manifest = { contractVersion: 2, module: coordinator.name, sections: {},
    initializationProfiles: { access: { template: "access", startup: true, includeAccessDefinitions: true } },
    initializationProfileTemplates: { access: { label: "Access", description: "Review access", completionMessage: "Access is current",
      steps: [{ dataType: "init", releaseCodes: ["feature:permissionA"] }] } },
  };
  const directory = path.join(coordinator.path, "data");
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(path.join(directory, "manifest.json"), JSON.stringify(manifest));
  const placement = { projectCode: f.context.projectCode, environmentCode: f.context.environmentCode };
  const local = ["coordinator", "profile"];
  const peer = ["feature"];
  const topology = [
    { ...placement, serverCode: f.context.serverCode, modules: local },
    { ...placement, serverCode: "dataOwner", modules: peer },
  ];
  let receiver = { projectCode: placement.projectCode, environment: placement.environmentCode, server: f.context.serverCode };
  Object.assign(NODICS, { getEnvironmentName: () => placement.projectCode, getSelectedEnvironmentName: () => placement.environmentCode,
    getServerName: () => f.context.serverCode, getActiveModules: () => local, isModuleActive: (name) => local.includes(name),
    getRawModule: (name) => ({ coordinator, feature: f.owner })[name] });
  SERVICE.DefaultFrameworkInitializerService = { getPropertyBindingContext: () => f.context };
  SERVICE.DefaultDeploymentModuleOwnershipService = {
    functionalModuleReceiver: () => receiver, runtimeTopology: () => topology,
  };
  const service = f.state.service;
  service.configuration().types.init.startupExecution = false;
  assert.deepEqual(service.initializationProfileMetadata(), [{ code: "access", template: "access" }]);
  assert.deepEqual(await service.installStartupReleases({}), { skipped: true, reason: "INIT_DISABLED" });
  assert.deepEqual(service.discoverReleases("init").map(release => release.releaseCode), ["feature:permissionA", "feature:permissionB"]);
  assert.deepEqual(service.discoverReleases("sample"), []);
  // The explicit recipe above wins. With no recipe, only an exact prerequisite is visible.
  const source = JSON.parse(fs.readFileSync(path.join(f.owner.path, "data/manifest.json")));
  const child = source.sections.permissionB;
  const pin = { moduleName: "feature", sectionCode: "permissionB", version: child.version,
    checksum: service.releaseFileChecksum(child.files, []) };
  manifest.sections.root = { ...child, owningDomain: coordinator.name, prerequisites: [pin] };
  manifest.initializationProfileTemplates.access.steps[0].releaseCodes = ["coordinator:root"];
  const write = () => fs.writeFileSync(path.join(directory, "manifest.json"), JSON.stringify(manifest));
  write();
  const sections = () => service.discoveryOwners("init").find(x => x.moduleName === "feature")?.sections;
  assert.deepEqual(sections(), ["permissionA", "permissionB"]);
  f.context.readModuleProperty = () => undefined;
  assert.deepEqual(sections(), ["permissionB"]);
  const config = service.configuration();
  config.contributionDefaults = { feature: { accessDefinitions: [] } };
  assert.equal(sections(), undefined);
  config.contributionDefaults.feature.accessDefinitions = ["neighbor"];
  assert.deepEqual(sections(), ["neighbor"]);
  delete config.contributionDefaults;
  config.initializationProfiles = { access: { enabled: false } };
  assert.equal(sections(), undefined);
  delete config.initializationProfiles;
  local.push("feature");
  assert.equal(service.discoveryOwners("init").find(x => x.moduleName === "feature").active, true);
  local.pop();
  for (const [key, mismatch] of [["version", "2.0.0"], ["checksum", "a".repeat(64)]]) {
    const original = pin[key];
    pin[key] = mismatch;
    write();
    assert.throws(sections, /does not match its owner manifest/);
    pin[key] = original;
  }
  write();
  peer.length = 0;
  assert.equal(sections(), undefined);
  assert.deepEqual(service.initializationProfiles(), {}, "An incomplete deployment cannot adopt the baseline");
  peer.push("feature");
  receiver = undefined;
  assert.deepEqual(service.initializationProfiles(), {}, "An ambiguous receiver cannot adopt the baseline");
  assert.equal(f.state.imports.length, 0);
});

test("owner access lists select eligible Init records without promoting dependencies to independent choices", t => {
  const { context, state } = fixture(t);
  const roots = { framework: path.resolve(__dirname, "../../../../../.."), project: context.roots.project };
  const { modules } = require("../../../../nConfig/src/utils/utils").readInstalledSourceIndex(roots);
  const read = initializer.createModulePropertyReader({ ...context, roots });
  const { profileModuleName } = require("../../../../nConfig/config/properties");
  const service = Object.assign(Object.create(state.service), {
    ownedInitializationProfiles: () => ({ selected: { includeAccessDefinitions: true } }),
  });
  const selections = new Map();
  NODICS.getRawModule = name => modules[name];
  // Only the authored owner selections are under test. No activation or bootstrap fallback.
  for (const owner of Object.values(modules)) {
    if (owner.metaData.nodics.kind !== "capability") continue;
    const sections = read(owner.name, ["data", "dataReleases", "contributionDefaults", owner.name, "accessDefinitions"],
      { optionalProperty: true });
    if (sections === undefined) continue;
    assert(Array.isArray(sections), owner.name);
    assert.equal(new Set(sections).size, sections.length, owner.name);
    if (sections.length) selections.set(owner.name, sections);
  }
  assert(selections.size > 0);
  const { projectCode, environmentCode, serverCode } = context;
  SERVICE.DefaultFrameworkInitializerService = { getPropertyBindingContext: () => ({ ...context, readModuleProperty: read }) };
  SERVICE.DefaultDeploymentModuleOwnershipService = { runtimeTopology: () => [
    { projectCode, environmentCode, serverCode, modules: [] },
    { projectCode, environmentCode, serverCode: "peer", modules: [...selections.keys()] },
  ] };
  const discovered = service.discoveryOwners("init");
  assert.equal(discovered.length, selections.size);
  for (const source of discovered) {
    assert(source.initOnly && !source.active, source.moduleName);
    assert.deepEqual(source.sections, selections.get(source.moduleName), source.moduleName);
  }
  for (const [moduleName, sections] of selections) {
    const owner = modules[moduleName];
    const manifest = service.readAggregateManifest(owner, path.join(owner.path, "data/manifest.json"));
    for (const sectionCode of sections) {
      const code = moduleName + ":" + sectionCode;
      const release = service.routedInitRelease(owner, sectionCode, manifest);
      assert(release && release.lifecycle === "REFERENCE" && release.destinationRole === "PLATFORM" && !release.installer, code);
      const targets = service.releaseDestinationTargets(release);
      assert(targets.length && targets.every(target => target.moduleName === profileModuleName &&
        !target.indexName && service.isAccessReference(target)), code);
      const root = service.discoverManifestRelease({ moduleName, sectionCode }, "init");
      assert.equal(root.checksum, release.checksum, code);
      const plan = service.resolvePrerequisiteReleases([root], "init");
      const dependencies = [...plan.releases, ...plan.referenceReleases].filter(row => row.releaseCode !== code);
      for (const dependency of dependencies) {
        if (selections.get(dependency.moduleName)?.includes(dependency.sectionCode)) continue;
        assert.throws(() => service.discoverManifestRelease(dependency, "init"), /not selected/, dependency.releaseCode);
      }
      // Narrowing visibility must not prevent planning the same pinned dependencies.
      if (!dependencies.some(row => row.moduleName === moduleName && sections.includes(row.sectionCode))) continue;
      const config = service.configuration();
      const previous = config.contributionDefaults;
      config.contributionDefaults = { [moduleName]: { accessDefinitions: [sectionCode] } };
      const narrowed = service.discoverManifestRelease({ moduleName, sectionCode }, "init");
      assert.deepEqual(service.discoveryOwners("init").find(row => row.moduleName === moduleName).sections, [sectionCode]);
      assert.deepEqual(service.resolvePrerequisiteReleases([narrowed], "init"), plan);
      config.contributionDefaults = previous;
    }
  }
  assert.deepEqual(NODICS.getActiveModules(), []);
  assert.deepEqual(state.imports, []);
});

test("Workflow derives the exact owner Init recipe from admitted actions and receiver roles", t => {
  const f = fixture(t), active = ["workflow"];
  const configPath = path.join(f.owner.path, "config", "properties.js");
  const defaults = f.defaults.data.dataReleases.contributionDefaults.feature;
  defaults.processDefinitions = { $config: "replace", value: ["permissionA", "permissionB", "neighbor"] };
  fs.writeFileSync(configPath, "module.exports = " + JSON.stringify(f.defaults));
  const manifestPath = path.join(f.owner.path, "data", "manifest.json");
  const manifest = JSON.parse(fs.readFileSync(manifestPath));
  manifest.sections.permissionA.destinationRole = "PROCESS";
  manifest.sections.permissionB.destinationRole = "CRON";
  fs.writeFileSync(manifestPath, JSON.stringify(manifest));
  f.owner.metaData = { nodics: { kind: "capability" } };
  NODICS.getActiveModules = () => active;
  const placement = { projectCode: f.context.projectCode, environmentCode: f.context.environmentCode };
  const peers = [{ ...placement, serverCode: f.context.serverCode, modules: active },
    { ...placement, serverCode: "peer", modules: ["feature"] },
    { ...placement, environmentCode: "other", serverCode: "outsider", modules: ["unselected"] }];
  SERVICE.DefaultFrameworkInitializerService = { getPropertyBindingContext: () => f.context };
  SERVICE.DefaultDeploymentModuleOwnershipService = { runtimeTopology: () => peers };
  let admitted = [];
  SERVICE.DefaultProcessActionAdapterRegistryService = { allowedActions: () => admitted };
  f.state.runtimeRole = "PROCESS";
  f.state.publication = "OPERATIONAL";
  const service = f.state.service;
  const releases = () => service.discoverReleases("init").map(release => release.releaseCode);
  assert.deepEqual(releases(), []);
  admitted = [{ moduleName: "feature" }, { moduleName: "unselected" }];
  assert.deepEqual(releases(), ["feature:permissionA"]);
  assert.deepEqual(service.discoverReleases("sample"), []);
  assert.throws(() => service.discoverManifestRelease({ moduleName: "feature", sectionCode: "permissionB" }, "init"), /unavailable/);
  active.push("cronjob");
  assert.deepEqual(releases(), ["feature:permissionA", "feature:permissionB"]);
  assert.equal(service.discoverManifestRelease({ moduleName: "feature", sectionCode: "permissionB" }, "init").selectionPolicy, "EXPLICIT");
  service.configuration().contributions = [{ moduleName: "feature", sections: ["permissionB"] }];
  assert.deepEqual(releases(), ["feature:permissionB"]);
  service.configuration().contributions = [];
  service.configuration().contributionDefaults = { feature: { processDefinitions: [] } };
  assert.deepEqual(releases(), []);
  assert.equal(f.state.imports.length, 0);
});

test("Process review discovery checks the receiver and bytes before Workflow reads a definition", t => {
  const { owner, state } = fixture(t);
  const file = path.join(owner.path, "data/manifest.json");
  const manifest = JSON.parse(fs.readFileSync(file));
  const section = manifest.sections.permissionA;
  section.destinationRole = "PROCESS";
  section.installer = "PROCESS_DEFINITION";
  fs.writeFileSync(file, JSON.stringify(manifest));
  assert.deepEqual(state.service.processReviewSources(owner), []);
  state.runtimeRole = "PROCESS";
  state.publication = "OPERATIONAL";
  assert.deepEqual(state.service.processReviewSources(owner).map(row => row.sectionCode), ["permissionA"]);
  fs.appendFileSync(path.join(owner.path, "data", Object.keys(section.files)[0]), "// changed");
  assert.throws(() => state.service.processReviewSources(owner), { code: "ERR_IMP_00003" });
  assert.equal(state.imports.length, 0);
});

test("a selected content pack exposes only its direct operational Sample recipe to the exact receiver", t => {
  const f = fixture(t);
  const pack = {
    name: "sample.shop",
    path: path.join(f.context.roots.project, "modules/sample.shop"),
    metaData: { nodics: { kind: "content-pack", runtimeModule: true } },
  };
  const write = (file, content) => {
    const target = path.join(pack.path, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content);
  };
  write("package.json", JSON.stringify({ name: pack.name, ...pack.metaData }));
  const sections = {};
  const addSection = (code, policy = {}) => {
    const dataType = policy.dataType || "sample";
    const sourceRoot = dataType + "-v001";
    const source = "module.exports = [];\n";
    const file = sourceRoot + "/records/" + code + "Data.js";
    write("data/" + file, source);
    sections[code] = {
      kind: "DATA_RELEASE", dataType, selectionPolicy: "EXPLICIT", version: "1.0.0",
      owningDomain: pack.name, lifecycle: "REFERENCE", destinationRole: "SHOP_OPERATIONS", environmentScope: ["ALL"],
      sensitivity: "INTERNAL", versioningPolicy: "NONE", publicationPolicy: "NONE", initialPublicationPolicy: "NONE",
      removalPolicy: "RETAIN", sourceRoot, files: { [file]: crypto.createHash("sha256").update(source).digest("hex") },
      ...policy,
    };
  };
  addSection("store");
  addSection("foreignTarget");
  addSection("manual");
  addSection("foreignRole", { destinationRole: "OTHER_OPERATIONS" });
  addSection("defaultSample", { selectionPolicy: "DEFAULT" });
  addSection("publishable", {
    lifecycle: "PUBLISHABLE", destinationRole: "SHOP_AUTHORING", versioningPolicy: "IMMUTABLE",
    publicationPolicy: "REQUIRED", initialPublicationPolicy: "ADMIN_INITIATED", removalPolicy: "UNPUBLISH_OR_RETIRE",
  });
  addSection("initOnly", { dataType: "init" });
  const step = (code, targetServer = "shop") => ({ code: pack.name + ":" + code, targetServer });
  const recipePath = "sample-v001/application-preparation/recipe.json";
  const recipe = JSON.stringify({ dataPackages: [
    step("store"), step("defaultSample"), step("publishable"), step("initOnly"), step("foreignRole"),
    step("foreignTarget", "another-runtime"),
  ] });
  sections.shopPreparationRecipe = {
    kind: "SOURCE_CONTRIBUTION", version: "0.0.0", sourceRoot: "sample-v001",
    files: { [recipePath]: crypto.createHash("sha256").update(recipe).digest("hex") },
  };
  write("data/" + recipePath, recipe);
  write("data/manifest.json", JSON.stringify({ contractVersion: 2, module: pack.name, sections }));
  write("config/properties.js", "module.exports = " + JSON.stringify({
    backofficeApplicationInitialization: { profiles: { shop: {
      type: "STOREFRONT_DOMAIN_BUNDLE", owner: pack.name, applicationCode: "shop",
    } } },
  }));

  const composition = { selection: "shop", domains: [
    { code: "shop", projectPack: pack.name },
    { code: "unused", projectPack: "unselected" },
  ] };
  f.state.publication = "OPERATIONAL";
  f.state.runtimeRole = "SHOP_OPERATIONS";
  const get = CONFIG.get;
  CONFIG.get = key => key === "activeModules" ? { compositions: { storefront: composition } } : get(key);
  const getRawModule = NODICS.getRawModule;
  Object.assign(NODICS, {
    getRawModule: name => name === pack.name ? pack : getRawModule(name),
    getEnvironmentName: () => f.context.projectCode,
    getSelectedEnvironmentName: () => f.context.environmentCode,
    getServerName: () => f.context.serverCode,
  });
  SERVICE.DefaultConfigurationBindingService = bindings;
  SERVICE.DefaultFrameworkInitializerService = { getPropertyBindingContext: () => f.context };
  const local = f.context.serverCode;
  const exact = { [local]: [local, "shop"], foreign: ["foreign", "another-runtime"] };
  let aliases = exact;
  SERVICE.DefaultDeploymentModuleOwnershipService = {
    peerAliases: context => {
      assert.equal(context.projectCode, f.context.projectCode);
      assert.equal(context.environmentCode, f.context.environmentCode);
      return aliases;
    },
  };

  const service = f.state.service;
  const discover = type => service.discoverReleases(type).map(release => release.releaseCode);
  const inspect = (sectionCode, type = "sample") => service.discoverManifestRelease({ moduleName: pack.name, sectionCode }, type);
  assert.deepEqual(discover("sample"), [pack.name + ":store"]);
  assert.deepEqual(discover(), [pack.name + ":store"]);
  assert.deepEqual(discover("init"), []);
  const selected = service.discoveryOwners("sample").find(selector => selector.moduleName === pack.name);
  assert.equal(selected.active, false);
  assert.equal(selected.sampleOnly, true);
  assert.deepEqual(inspect("store").declaredFiles, ["sample-v001/records/storeData.js"]);
  for (const code of ["defaultSample", "publishable", "foreignRole"])
    assert.throws(() => inspect(code), /not selected|unavailable/);
  for (const code of ["foreignTarget", "manual"])
    assert.throws(() => inspect(code), /not selected/);
  assert.throws(() => inspect("initOnly", "init"), /not selected/);

  for (const unavailable of [
    { ...exact, foreign: ["foreign", "shop", "another-runtime"] },
    { [local]: [local], foreign: ["foreign", "shop", "another-runtime"] },
  ]) {
    aliases = unavailable;
    assert.deepEqual(discover("sample"), []);
  }
  aliases = exact;
  composition.selection = "none";
  assert.deepEqual(discover("sample"), []);
  composition.selection = "shop";
  f.state.publication = "STAGED";
  assert.deepEqual(discover("sample"), []);
  f.state.publication = "OPERATIONAL";

  write("data/" + recipePath, recipe + "\n");
  assert.throws(() => discover("sample"), {
    code: "ERR_IMP_00003", message: "Sealed Sample source is invalid",
  });
  write("data/" + recipePath, recipe);

  service.configuration().contributions = [{ moduleName: pack.name, sections: ["manual"] }];
  assert.deepEqual(discover("sample"), [pack.name + ":manual"]);
  assert.throws(() => inspect("store"), /not selected/);
  assert.deepEqual(NODICS.getActiveModules(), []);
  assert.equal(f.state.imports.length, 0);
});

test("sealed storefront discovery respects inactive packs, ambiguous recipes, denials and replacement maps", () => {
  let profiles;
  global.CONFIG = { get: () => ({ profiles }) };
  global.SERVICE = { DefaultFrameworkInitializerService: initializer };
  global.NODICS = {
    getActiveModules: () => ["pack"],
    getRawModule: name => ({ name, path: "/owner", metaData: { nodics: { kind: "content-pack" } } }),
  };
  const selected = {
    ...require("../src/service/release/defaultDataReleaseService"),
    readAggregateManifest: () => ({ sections: { shopPreparationRecipe: { kind: "SOURCE_CONTRIBUTION" } } }),
    readSealedSampleSection: owner => ({ applicationCode: "family", baseline: { releaseCode: owner.name + ":site" } }),
    error: (code, message) => new Error(message),
  };
  assert.deepEqual(selected.storefrontPreparationProfiles({}, []), {});
  assert.equal(selected.storefrontPreparationProfiles().shop.owner, "pack");
  assert.throws(() => selected.storefrontPreparationProfiles({}, ["pack", "other"]), /ambiguous/);
  for (const denial of [false, null, { enabled: false }])
    assert.deepEqual(selected.storefrontPreparationProfiles({ shop: denial }).shop, denial);
  assert.equal(selected.selectedStorefrontProfiles("pack").shop.owner, "pack");
  for (const denial of [false, null, { enabled: false }]) {
    profiles = { shop: denial };
    assert.deepEqual(selected.selectedStorefrontProfiles("pack", { shop: {} }), {});
  }
  profiles = {};
  initializer.recordCollectionReplacements({ backofficeApplicationInitialization: { profiles: { $config: "replace", value: {} } } });
  assert.deepEqual(selected.storefrontPreparationProfiles({}), {});
  assert.deepEqual(selected.selectedStorefrontProfiles("pack", { shop: {} }), {});
  assert.equal(selected.storefrontPreparationProfiles({ shop: { applicationCode: "custom" } }).shop.applicationCode, "custom");
});

test("selected storefront recipe accepts only the bound application and respects visual opt-out", () => {
  const binding = { sourceModule: "shop", applicationCodePath: "shop.application.code" };
  const application = { projectModuleName: "pack", code: "shop", visual: { mediaCode: "logo", alt: "Shop", internal: true } };
  global.NODICS = { getRawModule: name => ({ name, path: "/pack",
    metaData: { nodics: { kind: "content-pack", salesChannelApplication: binding } } }) };
  global.SERVICE = {};
  const service = {
    ...require("../src/service/release/defaultDataReleaseService"),
    readAggregateManifest: () => ({ sections: { shopPreparationRecipe: { kind: "SOURCE_CONTRIBUTION" } } }),
    readSealedSampleSection: () => ({}),
  };
  const resolve = (shop = {}) => service.storefrontPreparationProfiles({ shop }, ["pack"], path => {
    assert.deepEqual(path, ["shop", "application"]);
    return application;
  }).shop;
  assert.deepEqual(resolve().presentation.visual, { mediaCode: "logo", alt: "Shop" });
  assert.equal(resolve({ presentation: { visual: null } }).presentation.visual, null);
  assert.equal(resolve({ applicationCode: "other" }).presentation, undefined);
  application.projectModuleName = "foreign";
  assert.equal(resolve(), undefined);
  application.projectModuleName = "pack";
  binding.applicationCodePath = "other.application.code";
  assert.equal(resolve(), undefined);
});

test("routed access follows only pinned same-owner access dependencies, with a separate optional profile pin", t => {
  const { owner, state } = fixture(t);
  const service = state.service;
  state.publication = "OPERATIONAL";
  const get = CONFIG.get;
  CONFIG.get = name => name === "profileModuleName" ? "accounts" : get(name);
  NODICS.getActiveModules = () => ["accounts"];
  const file = path.join(owner.path, "data/manifest.json");
  const manifest = JSON.parse(fs.readFileSync(file));
  const child = manifest.sections.permissionB;
  const pin = { moduleName: owner.name, sectionCode: "permissionB", version: child.version,
    checksum: service.releaseFileChecksum(child.files, []) };
  manifest.sections.permissionA.prerequisites = [pin];
  const write = () => fs.writeFileSync(file, JSON.stringify(manifest));
  write();
  let required = false;
  SERVICE.DefaultModuleRegistrationAgentService = {
    peerActivationPackages: () => [{ code: "feature:permissionA", required, targetModule: "accounts" }],
  };
  const target = { moduleName: "accounts", schemaName: "permission", operation: "ensureReferenceAll" };
  service.releaseDestinationTargets = () => [target];
  const select = pins => service.routedAccessSections(owner, [], {}, pins);
  assert.deepEqual(select(), []);
  assert.deepEqual(select(["permissionB"]), ["permissionB", "permissionA"]);
  required = true;
  assert.deepEqual(select(), ["permissionA", "permissionB"]);
  target.operation = "saveAll";
  assert.throws(select, /requires access definitions/);
  target.operation = "ensureReferenceAll";
  pin.checksum = "c".repeat(64);
  write();
  assert.throws(select, /Invalid Profile activation dependency/);
  assert.equal(state.imports.length, 0);
});
