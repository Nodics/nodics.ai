/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
"use strict";
/** @module nService/test/activationDataRouting @description Verifies source-owned routing, canonical targets, optional-release policy and unresolved target refusal. @layer test @owner nService
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const assert = require("node:assert/strict");
const { test, afterEach } = require("node:test");
const fs = require("node:fs"), path = require("node:path"), os = require("node:os");
const definition = require("../src/service/module/defaultModuleRegistrationAgentService");
const catalogue = require("../../../../nodics.platform/modules/backoffice/src/service/registry/defaultFunctionalModuleCatalogueService");
const binding = require("../../nConfig/src/service/defaultConfigurationBindingService");
const previous = Object.fromEntries(["NODICS", "CONFIG", "SERVICE", "CLASSES"].map(key => [key, global[key]]));
afterEach(() => { for (const [key, value] of Object.entries(previous)) { if (value === undefined) delete global[key]; else global[key] = value; } });
function fixture(context, placements, routes = []) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "nodics-activation-route-"));
  context.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  fs.mkdirSync(path.join(directory, "data"));
  const section = (dataType, selectionPolicy) => ({ kind: "DATA_RELEASE", dataType, selectionPolicy, initialPublicationPolicy: "NONE" });
  fs.writeFileSync(path.join(directory, "data/manifest.json"), JSON.stringify({ module: "feature", sections: {
    optional: section("init", "EXPLICIT"), required: section("init", "EXPLICIT"), standard: section("init", "DEFAULT"),
    core: section("core", "DEFAULT"), sample: section("sample", "EXPLICIT"),
  } }));
  global.NODICS = { getServerName: () => "featureHost" };
  global.CONFIG = { get: () => undefined };
  global.CLASSES = { NodicsError: class extends Error { constructor(code, message) { super(message); this.code = code; } } };
  global.SERVICE = { DefaultDeploymentModuleOwnershipService: { functionalModulePlacements: name => placements.filter(p => p.moduleName === name) } };
  const service = Object.assign(Object.create(definition), { getOwnerActivationPackages: () => routes });
  global.SERVICE.DefaultModuleRegistrationAgentService = service;
  return { service, raw: { path: directory }, packages: () => service.buildActivationDataPackages("feature", { path: directory }) };
}
const placement = (moduleName, server, publication = "OPERATIONAL") => ({ moduleName, server, publication });
test("routing-only owner defaults preserve required, USER/ACTIVATION and source-local packages", context => {
  const { packages } = fixture(context, [placement("profile", "renamedIdentity"), placement("workflow", "renamedJobs")], [
    { code: "feature:optional", targetModule: "profile" },
    { code: "feature:required", targetModule: "profile", required: true, trigger: "ACTIVATION" },
    { code: "feature:standard", targetModule: "workflow" },
    { code: "feature:sample", targetModule: "profile", required: true, trigger: "ACTIVATION" },
  ]);
  const result = new Map(packages().map(pack => [pack.code, pack]));
  assert.equal(result.get("feature:optional").targetServer, "renamedIdentity");
  assert.equal(result.get("feature:optional").required, false);
  assert.equal(result.get("feature:optional").trigger, "USER");
  assert.equal(result.get("feature:required").required, true);
  assert.equal(result.get("feature:required").trigger, "ACTIVATION");
  assert.equal(result.get("feature:standard").targetServer, "renamedJobs");
  assert.equal(result.get("feature:standard").required, true);
  assert.equal(result.get("feature:core").targetServer, "featureHost");
  assert.equal(result.get("feature:sample").required, false);
  assert.equal(result.get("feature:sample").trigger, "USER");
});
test("explicit deployment targets win and replica placements coalesce by logical server", context => {
  const { service } = fixture(context, [placement("profile", "primary"), placement("profile", "primary"), placement("profile", "online", "ONLINE")]);
  assert.equal(service.activationDataTargetServer({ targetModule: "profile" }), "primary");
  assert.equal(service.activationDataTargetServer({ targetModule: "profile", targetServer: "partnerOverride" }), "partnerOverride");
});
test("missing, ambiguous and Online-only targets stay unresolved without falling back to BackOffice", async context => {
  for (const placements of [[], [placement("profile", "a"), placement("profile", "b")], [placement("profile", "online", "ONLINE")]]) {
    const { packages } = fixture(context, placements, [{ code: "feature:optional", targetModule: "profile" }]);
    const pack = packages().find(pack => pack.code === "feature:optional");
    assert.equal(pack.targetServer, undefined);
    assert.equal(catalogue.isLocalActivationDataTarget(pack), false);
    await assert.rejects(catalogue.resolveActivationDataRuntimeOwner(pack), /target runtime is required/);
  }
  assert.equal(catalogue.isLocalActivationDataTarget({}), true, "Legacy unqualified local packages retain their contract");
});
test("consumer resolves legacy incomplete observations only after source facts and preserves explicit overrides", context => {
  fixture(context, [placement("profile", "identityServer")]);
  const source = { code: "feature:optional", owner: "feature", classification: "reference", operation: "IMPORT", dataType: "init", required: false, trigger: "USER", targetModule: "profile" };
  const settings = { modules: { "nodics.feature": { dataPackages: [{ code: source.code, targetModule: "profile" }] } } };
  global.CONFIG = { get: key => key === "backofficeFunctionalModuleActivationData" ? settings : undefined };
  assert.deepEqual(catalogue.getActivationDataPackages("nodics.feature", {}), []);
  const [pack] = catalogue.getActivationDataPackages("nodics.feature", { activationDataPackages: [source] });
  assert.equal(pack.targetServer, "identityServer");
  assert.equal(pack.required, false);
  assert.equal(pack.trigger, "USER");
  assert.equal(source.targetServer, undefined);
  settings.modules["nodics.feature"].dataPackages[0].targetServer = "partnerIdentity";
  assert.equal(catalogue.getActivationDataPackages("nodics.feature", { activationDataPackages: [source] })[0].targetServer, "partnerIdentity");
  assert.notEqual(catalogue.getReceiptKey("project", "nodics.feature", source.code, pack), catalogue.getReceiptKey("project", "nodics.feature", source.code, { ...pack, targetServer: "anotherIdentity" }));
});
test("the eight implementing owners declare routing facts without changing selection policy", () => {
  const framework = path.resolve(__dirname, "../../../..");
  const cases = [
    ["nodics.loyalty/modules/loyaltyProgram", "nodics.loyalty", "loyaltyProgram:partnerEligibilityAdministrationPermission", "profile"],
    ["nodics.commerce/modules/digitalCommerce/modules/digitalCore", "nodics.commerce", "digitalCore:couponReminderWorkflow", "workflow"],
    ["nodics.commerce/modules/digitalCommerce/modules/digitalCore", "nodics.commerce", "digitalCore:couponReminderTrigger", "workflow"],
    ["nodics.commerce/modules/digitalCommerce/modules/digitalCore", "nodics.commerce", "digitalCore:couponReminderSchedule", "cronjob"],
    ["nodics.commerce/modules/baseCommerce/modules/pricing", "nodics.commerce", "pricing:administrativeAuthoringPermission", "profile"],
    ["nodics.commerce/modules/baseCommerce/modules/pricing", "nodics.commerce", "pricing:administrativePublicationPermission", "profile"],
    ["nodics.wcms/modules/editorial", "nodics.wcms", "editorial:editorialWorkflows", "workflow"],
    ["nodics.rulesEngine/modules/rulesApi", "nodics.rulesEngine", "rulesApi:rulesPolicyApproval", "workflow"],
  ];
  for (const [relative, group, code, targetModule] of cases) {
    const properties = require(path.join(framework, relative, "config/properties"));
    const entries = binding.resolveLayeredProperty([{ properties, directory: path.join(framework, relative, "config") }], ["backofficeFunctionalModuleActivationData", "modules", group, "dataPackages"], {});
    assert.deepEqual(entries.find(entry => entry.code === code), { code, targetModule });
    assert.equal(require(path.join(framework, relative, "data/manifest.json")).sections[code.split(":")[1]].dataType, "init");
  }
});

test("peer activation uses the nearest group and only current, unambiguous receiver routes", t => {
  const placements = [placement("accounts", "identity")];
  const { service } = fixture(t, placements);
  const group = { name: "suite", metaData: { nodics: { functionalModule: { identity: "acme.suite" } } } };
  const parents = { suite: group, subtree: { parent: "suite" } };
  const feature = { name: "feature", parent: "subtree" };
  NODICS.getRawModule = name => parents[name];
  const peers = ["first", "second"].map(serverCode => ({ serverCode, modules: ["feature"] }));
  const required = { code: "feature:roles", targetModule: "accounts", required: true, trigger: "ACTIVATION" };
  const optional = { code: "feature:permission", targetModule: "accounts" };
  const source = { suite: [required, { ...required, code: "other:roles" }], feature: [optional] };
  const binding = {
    serverCode: "identity",
    readModuleProperty: (name, key) => {
      assert.deepEqual(key, ["backofficeFunctionalModuleActivationData", "modules", "acme.suite", "dataPackages"]);
      return source[name];
    },
    readRuntimeProperty: (server, key, node, name) => source[name],
  };
  const select = () => service.peerActivationPackages(feature, peers, binding, ["accounts"]);
  assert.deepEqual(select(), [{ code: required.code, targetModule: "accounts", required: true },
    { code: optional.code, targetModule: "accounts", required: false }]);
  placements.push(placement("accounts", "another"));
  assert.deepEqual(select(), []);
  placements.pop();
  binding.readRuntimeProperty = (server, key, node, name) => server === "first" ? source[name] : [
    { ...required, targetServer: "elsewhere" }, { ...optional, targetModule: "different" },
    { ...optional, code: "feature:invented" }];
  assert.deepEqual(select(), []);
  binding.readRuntimeProperty = () => [];
  assert.deepEqual(select(), []);
  assert.deepEqual(service.peerActivationPackages(feature, [], binding, ["accounts"]), []);
});
