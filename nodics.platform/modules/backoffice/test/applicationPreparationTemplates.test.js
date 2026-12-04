/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
"use strict";
/**
 * @module backoffice/test/applicationPreparationTemplates
 * @description Exercises ordered owner blocks, deferred metadata routing, layered overrides and refused
 *   compositions.
 * @layer test
 * @owner backoffice
 * @override Extend the backoffice test fixtures and expectations when this owner contract changes.
 */
const assert = require("node:assert/strict");
const { test, afterEach } = require("node:test");
const service = require("../src/service/defaultBackofficeApplicationInitializationService");
const initializer = require("../../../../nodics.foundation/modules/nConfig/src/service/DefaultFrameworkInitializerService");
const binding = require("../../../../nodics.foundation/modules/nConfig/src/service/defaultConfigurationBindingService");
const prior = { config: global.CONFIG, classes: global.CLASSES, context: initializer.getPropertyBindingContext };
afterEach(() => { global.CONFIG = prior.config; global.CLASSES = prior.classes; initializer.getPropertyBindingContext = prior.context; });
const block = (name, fields = {}) => ({ code: "solution:" + name, useOwnerRelease: true, ...fields });
const leaf = (code, fields = {}) => ({ code, useOwnerRelease: true, targetServer: "catalogue", targetRuntimeRole: "CATALOG_STAGED", ...fields });
function fixture() {
  const configuration = {
    preparationReleases: { catalog: { "catalog:base": { code: "catalog:base", kind: "Shared foundation", required: true, trigger: "USER", dataType: "core" } } },
    preparationTemplates: { single: { required: true, dataType: "sample" } },
  };
  configuration.preparationReleases.solution = { "solution:base": [leaf("catalog:base")], "solution:nested": [block("base")], "solution:unused": [leaf("missing:release")] };
  global.CONFIG = { get: key => key === "backofficeApplicationInitialization" ? configuration : undefined };
  global.CLASSES = { NodicsError: class extends Error { constructor(code, message) { super(message); this.code = code; } } };
  return configuration;
}
test("ordered blocks expand before normalization and hashing without mutating shared definitions", () => {
  const configuration = fixture();
  const profile = { dataPackages: [{ code: "customer:first", dataType: "sample" }, block("nested"), { code: "customer:last", preparationTemplate: "single" }] };
  const original = structuredClone({ configuration, profile });
  const resolved = service.resolvePreparationProfile(profile);
  assert.deepEqual(resolved.dataPackages.map(step => step.code), ["customer:first", "catalog:base", "customer:last"]);
  assert.equal(resolved.dataPackages[1].kind, "Shared foundation");
  assert.equal(resolved.dataPackages[2].required, true);
  assert(resolved.dataPackages.every(step => step.preparationTemplate === undefined && step.useOwnerRelease === undefined));
  assert.deepEqual(service.resolvePreparationProfile(resolved), resolved);
  assert.deepEqual({ configuration, profile }, original);
});
test("only selected leaves derive omitted coordinates from the existing metadata reader", () => {
  const configuration = fixture(), reads = [];
  configuration.preparationReleases.solution["solution:base"] = [leaf("catalog:base", { targetRuntimeRole: undefined })];
  initializer.getPropertyBindingContext = () => ({ readRuntimeProperty: (alias, field) => {
    reads.push([alias, field]);
    return field[0] === "runtimeIdentity" ? "renamedCatalogueServer" : "PARTNER_CATALOG";
  } });
  const selected = service.resolvePreparationProfile({ dataPackages: [block("base")] });
  assert.equal(selected.dataPackages[0].targetServer, "renamedCatalogueServer");
  assert.equal(selected.dataPackages[0].targetRuntimeRole, "PARTNER_CATALOG");
  assert.deepEqual(reads, [["catalogue", ["runtimeIdentity", "serverCode"]], ["catalogue", ["runtimeRole", "code"]]]);
  assert.deepEqual(service.resolvePreparationProfile({ dataPackages: [] }).dataPackages, []);
  assert.equal(reads.length, 2, "Unselected optional templates do not read peers or releases");
  initializer.getPropertyBindingContext = () => ({ readRuntimeProperty: () => { throw Error("Ambiguous deployment"); } });
  assert.throws(() => service.resolvePreparationProfile({ dataPackages: [block("base")] }), /Ambiguous deployment/);
});
test("keyed later-layer leaf and block overrides preserve order and independent defaults", () => {
  const configuration = fixture();
  const later = { preparationReleases: { solution: { "solution:base": { $config: "keyed", key: "code", entries: [{ code: "catalog:base", targetServer: "partnerCatalogue", targetRuntimeRole: "PARTNER_CATALOG" }] } } } };
  const effective = binding.merge(configuration, binding.resolve(later, configuration));
  global.CONFIG = { get: () => effective };
  initializer.getPropertyBindingContext = () => { throw Error("Complete target override must not derive another deployment"); };
  const profile = binding.merge({ dataPackages: [block("base"), { code: "customer:sample" }] },
    binding.resolve({ dataPackages: { $config: "keyed", key: "code", entries: [block("base")] } }));
  const selected = service.resolvePreparationProfile(profile);
  assert.deepEqual(selected.dataPackages.map(step => step.code), ["catalog:base", "customer:sample"]);
  assert.equal(selected.dataPackages[0].targetServer, "partnerCatalogue");
  assert.equal(selected.dataPackages[0].required, true);
  assert.equal(configuration.preparationReleases.solution["solution:base"][0].targetServer, "catalogue");
  assert.deepEqual(service.resolvePreparationProfile({ dataPackages: [block("base", { enabled: false })] }).dataPackages, []);
});
test("variant selection applies once to expanded leaves and refuses missing or duplicate choices", () => {
  fixture();
  const selected = service.resolvePreparationProfile({ dataPackages: [block("base")], releaseSelections: { "catalog:base": "catalog:selected" } });
  assert.equal(selected.dataPackages[0].code, "catalog:selected");
  assert.throws(() => service.resolvePreparationProfile({ dataPackages: [], releaseSelections: { "catalog:base": "catalog:selected" } }), /selection is unavailable/);
  assert.throws(() => service.resolvePreparationProfile({ dataPackages: [block("base"), block("base")], releaseSelections: { "catalog:base": "catalog:selected" } }), /selection is unavailable/);
});
test("missing templates/releases, cyclic blocks and wrapper authority overrides refuse", () => {
  const configuration = fixture();
  for (const name of ["absent", "unused"]) assert.throws(() => service.resolvePreparationProfile({ dataPackages: [block(name)] }), /selection is unavailable/);
  configuration.preparationReleases.solution["solution:cycle"] = [block("cycle")];
  assert.throws(() => service.resolvePreparationProfile({ dataPackages: [block("cycle")] }), /block selection is invalid/);
  for (const fields of [{ operatorEnterpriseCode: "another-enterprise" }, { preparationTemplate: "single" }, { enabled: "true" }, { targetServer: "another-server" }])
    assert.throws(() => service.resolvePreparationProfile({ dataPackages: [block("base", fields)] }), /block selection is invalid/);
});
test("a complete keyed owner release inherits its exact identity and preserves every ordered step", () => {
  const configuration = fixture();
  const definition = configuration.preparationReleases.catalog["catalog:base"];
  const profile = { dataPackages: [block("nested")] };
  const previous = service.resolvePreparationProfile(profile);
  delete definition.code;
  assert.deepEqual(service.resolvePreparationProfile(profile), previous);
  assert.equal(Object.hasOwn(definition, "code"), false);
  for (const bad of [{ ...definition, code: "catalog:other" }, { ...definition, code: null },
    {}, { ...definition, trigger: "AUTO" }, { ...definition, required: "true" }, "catalog:base"]) {
    configuration.preparationReleases.catalog["catalog:base"] = bad;
    assert.throws(() => service.resolvePreparationProfile(profile), /selection is unavailable/);
  }
});
test("the existing 256-stage expansion bound applies across nested selected blocks", () => {
  const configuration = fixture();
  configuration.preparationReleases.solution["solution:limit"] = Array.from({ length: 256 }, () => leaf("catalog:base"));
  assert.equal(service.resolvePreparationProfile({ dataPackages: [block("limit")] }).dataPackages.length, 256);
  assert.throws(() => service.resolvePreparationProfile({ dataPackages: [block("limit"), block("base")] }), /block selection is invalid/);
});

test("owner-selected source headers derive only one common deployed publication and preserve a receiver override", t => {
  fixture();
  const previous = { SERVICE: global.SERVICE, NODICS: global.NODICS };
  t.after(() => Object.assign(global, previous));
  const step = { code: "catalog:prices", dataType: "core" };
  const release = { releaseCode: step.code };
  const placements = { pricing: [{ publication: "OPERATIONAL" }], tax: [{ publication: "OPERATIONAL" }] };
  const owner = { functionalModulePlacements: name => placements[name] || [],
    commonFunctionalModuleReceiver: (names, publication) => names.length === 2 &&
      names.every(name => placements[name]?.filter(item => item.publication === publication).length === 1) ?
      { server: "pricingServer" } : undefined };
  global.NODICS = { getRawModule: name => name === "catalog" && {} };
  global.SERVICE = { DefaultDataReleaseService: {
    discoverPrerequisite: input => input.sectionCode === "prices" ? release : {},
    releaseDestinationTargets: () => [{ moduleName: "pricing" }, { moduleName: "tax" }, { moduleName: "pricing" }],
  }, DefaultDeploymentModuleOwnershipService: owner };
  initializer.getPropertyBindingContext = () => ({ readRuntimeProperty: (key, path) => {
    assert.equal(key, "pricingServer");
    return path[0] === "runtimeRole" ? "PRICING" : "pricingServer";
  } });
  assert.deepEqual(service.resolveOwnedReleaseTarget(step, true), { ...step, targetServer: "pricingServer", targetRuntimeRole: "PRICING" });
  placements.tax.push({ publication: "STAGED" });
  assert.equal(service.resolveOwnedReleaseTarget(step, true), undefined);
  assert.deepEqual(service.resolveOwnedReleaseTarget({ ...step, targetAuthority: { publication: "OPERATIONAL" } }, true),
    { ...step, targetServer: "pricingServer", targetRuntimeRole: "PRICING" });
  delete placements.tax;
  assert.equal(service.resolveOwnedReleaseTarget(step, true), undefined);
  const explicit = { ...step, targetServer: "reviewedTarget", targetRuntimeRole: "PRICING" };
  assert.deepEqual(service.resolveOwnedReleaseTarget(explicit, true), explicit);
});
