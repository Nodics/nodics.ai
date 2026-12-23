/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
"use strict";
/** @module eWaste/test/eWasteSetupPreparation @description Verifies inert journey and identity defaults, retained capability owners, explicit selection and sparse deployment overrides. @layer test @owner eWaste
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const assert = require("node:assert/strict");
const { test, afterEach } = require("node:test");
const binding = require("../../../../../../nodics.foundation/modules/nConfig/src/service/defaultConfigurationBindingService");
const initializer = require("../../../../../../nodics.foundation/modules/nConfig/src/service/DefaultFrameworkInitializerService");
const application = require("../../../../../../nodics.platform/modules/backoffice/src/service/defaultBackofficeApplicationInitializationService");
const source = require("../config/properties").backofficeApplicationInitialization;
const previous = { CONFIG: global.CONFIG, CLASSES: global.CLASSES, NODICS: global.NODICS, SERVICE: global.SERVICE };
const previousContext = initializer.getPropertyBindingContext;
afterEach(() => { Object.assign(global, previous); initializer.getPropertyBindingContext = previousContext; });
test("journey blocks are inert references to 47 Framework and two accelerator-owned releases", () => {
  const configuration = binding.merge({}, binding.resolve(source, {}, { readRuntimeProperty: () => assert.fail("Unselected blocks must not bind optional runtimes") }));
  const blocks = Object.values(configuration.preparationReleases.eWaste).filter(Array.isArray);
  assert.equal(blocks.length, 7);
  const leaves = blocks.flat();
  assert.equal(leaves.length, 49);
  assert.equal(new Set(leaves.map(step => step.code)).size, 49);
  assert.equal(leaves.filter(step => step.code.startsWith("eWaste:")).length, 2);
  assert.deepEqual(Object.keys(configuration.preparationReleases), ["eWaste"]);
  assert(leaves.every(step => step.useOwnerRelease === true));
  assert(leaves.every(step => !/circa|kickoff/i.test(step.code) && !/Server$/.test(step.targetServer)));
  assert(!leaves.some(step => step.dataType === "sample" || step.operatorEnterpriseCode));
  assert.equal(configuration.profiles, undefined, "Reference identity and demo choices do not become accelerator defaults");
});
test("a selected location feature needs only its owner and supports a complete deployment override", () => {
  const earlier = binding.merge({}, binding.resolve(source));
  const later = { preparationReleases: { eWaste: { "eWaste:dropOffLocation": { $config: "keyed", key: "code", entries: [
    { code: "eWaste:drop-off-location", targetServer: "partnerPlaces", targetRuntimeRole: "PARTNER_LOCATION" },
  ] } } } };
  const configuration = binding.merge(earlier, binding.resolve(later, earlier));
  global.CONFIG = { get: key => key === "backofficeApplicationInitialization" ? configuration : undefined };
  global.CLASSES = { NodicsError: class extends Error { constructor(code, message) { super(message); this.code = code; } } };
  initializer.getPropertyBindingContext = () => { throw Error("Other optional peers must remain unread"); };
  global.NODICS = {
    getRawModule(name) {
      assert.equal(name, "eWaste");
      return { name, path: require("node:path").resolve(__dirname, "..") };
    },
  };
  global.SERVICE = {
    DefaultDataReleaseService: require("../../../../../../nodics.foundation/modules/nData/nImport/import/src/service/release/defaultDataReleaseService"),
  };
  const result = application.resolvePreparationProfile({ dataPackages: [{ code: "eWaste:dropOffLocation", useOwnerRelease: true }] });
  assert.deepEqual(result.dataPackages, [{
    code: "eWaste:drop-off-location",
    ...configuration.preparationReleases.eWaste["eWaste:drop-off-location"],
    dataType: "core",
    targetServer: "partnerPlaces",
    targetRuntimeRole: "PARTNER_LOCATION",
  }]);
  assert.equal(configuration.preparationReleases.eWaste["eWaste:drop-off-location"].required, true);
});

test("the inactive owner manifest template references exactly 27 explicit Framework Init releases", () => {
  const path = require("node:path");
  const importOwner = require("../../../../../../nodics.foundation/modules/nData/nImport/import/src/service/release/defaultDataReleaseService");
  const properties = require("../config/properties");
  const definition = require("../data/manifest.json").initializationProfileTemplates.eWasteIdentityDefinitions;
  const consumer = { ...importOwner, configuration: () => ({}),
    error: (code, message) => Object.assign(new Error(message), { code }) };
  assert.deepEqual(consumer.initializationProfiles(), {}, "Available templates register no guided task or startup execution");
  assert.equal(properties.data?.dataReleases?.initializationProfiles, undefined);
  assert.equal(properties.data?.dataReleases?.initializationProfileDefaults?.eWasteIdentityDefinitions, undefined);
  assert.equal(properties.data?.dataReleases?.types, undefined, "An accelerator template changes no startup/execution gate");
  assert.equal(definition.steps.length, 1);
  assert.equal(definition.steps[0].dataType, "init");
  const codes = definition.steps[0].releaseCodes;
  assert.equal(codes.length, 27);
  assert.equal(new Set(codes).size, 27);
  assert(!/circa|kickoff/i.test(JSON.stringify(definition)));
  const framework = path.resolve(__dirname, "../../../../../..");
  const context = require("../../../../../../nodics.foundation/modules/nTooling/src/service/context/defaultModuleLlmContextUtilsService");
  const owners = new Map(context.scanModules(framework).map(owner => [owner.name, owner]));
  for (const code of codes) {
    const [name, section] = code.split(":");
    const owner = owners.get(name);
    assert(owner && !owner.relativePath.startsWith("nodics.accelerators/"), code);
    const release = require(path.join(owner.path, "data/manifest.json")).sections[section];
    assert(release, code);
    assert.equal(release.dataType, "init", code);
    assert.equal(release.selectionPolicy, "EXPLICIT", code);
  }
});

test("active Sample data inherits the owner template on its Profile receiver and preserves intentional overrides", () => {
  const importOwner = require("../../../../../../nodics.foundation/modules/nData/nImport/import/src/service/release/defaultDataReleaseService");
  const manifest = require("../data/manifest.json");
  const original = structuredClone(manifest.initializationProfileTemplates);
  const sample = { name: "partnerSample", path: __dirname, metaData: { nodics: { kind: "content-pack", initializationProfiles: true } } };
  const owner = { name: "eWaste", path: __dirname };
  const data = {
    partnerSample: { initializationProfiles: {
      projectIdentity: { template: "eWaste:eWasteIdentityDefinitions", label: "Partner identity foundation" },
    } },
    eWaste: manifest,
  };
  const context = { projectCode: "partner", environmentCode: "test", serverCode: "identity" };
  let active = ["partnerSample", "profile"];
  let receiver = { projectCode: context.projectCode, environment: context.environmentCode, server: context.serverCode };
  global.CONFIG = { get: () => undefined };
  global.NODICS = {
    getActiveModules: () => active,
    isModuleActive: (name) => active.includes(name),
    getRawModule: (name) => ({ partnerSample: sample, eWaste: owner })[name],
    getEnvironmentName: () => context.projectCode,
    getSelectedEnvironmentName: () => context.environmentCode,
    getServerName: () => context.serverCode,
  };
  global.SERVICE = { DefaultDeploymentModuleOwnershipService: {
    functionalModuleReceiver: () => receiver,
    runtimeTopology: () => [{ ...context, modules: active }],
  } };
  const policy = { initializationProfiles: {} };
  const consumer = { ...importOwner, configuration: () => policy,
    readAggregateManifest: (module) => data[module.name],
    error: (code, message) => Object.assign(new Error(message), { code }) };
  const selected = consumer.initializationProfiles().projectIdentity;
  assert.equal(selected.label, "Partner identity foundation");
  assert.equal(selected.steps[0].releaseCodes.length, 27);
  assert.equal(selected.description, original.eWasteIdentityDefinitions.description);
  assert.equal(selected.startup, undefined);
  policy.initializationProfiles.projectIdentity = { description: "Partner identity requirements." };
  assert.equal(consumer.initializationProfiles().projectIdentity.description, "Partner identity requirements.");
  policy.initializationProfiles.projectIdentity.steps = [{ dataType: "init", releaseCodes: ["profile:enterpriseRoles"] }];
  assert.deepEqual(consumer.initializationProfiles().projectIdentity.steps, policy.initializationProfiles.projectIdentity.steps);
  policy.initializationProfiles.projectIdentity.enabled = false;
  assert.deepEqual(consumer.initializationProfiles(), {});
  policy.initializationProfiles = {};
  active = ["profile"];
  assert.deepEqual(consumer.initializationProfiles(), {}, "An inactive sample contributes no guided profile");
  active = ["partnerSample", "profile"];
  receiver = { ...receiver, server: "otherServer" };
  assert.deepEqual(consumer.initializationProfiles(), {}, "A sibling cannot adopt a Profile-only recipe");
  receiver = { ...receiver, server: context.serverCode };
  data.partnerSample.initializationProfiles.projectIdentity.startup = true;
  assert.throws(() => consumer.initializationProfiles(), /Initialization profile declaration is invalid/);
  assert.deepEqual(manifest.initializationProfileTemplates, original);
});
