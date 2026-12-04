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
  peer.length = 0;
  assert.deepEqual(service.initializationProfiles(), {}, "An incomplete deployment cannot adopt the baseline");
  peer.push("feature");
  receiver = undefined;
  assert.deepEqual(service.initializationProfiles(), {}, "An ambiguous receiver cannot adopt the baseline");
  assert.equal(f.state.imports.length, 0);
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
