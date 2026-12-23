/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";
/** @module eWaste/test/eWasteModuleContract @description Guards one domain accelerator, unchanged authorization and application-neutral extension seams. @layer test @owner eWaste
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const pkg = require("../package.json");
const audit = require("../../../../../../nodics.foundation/modules/nTooling/src/service/quality/defaultDesignPrincipleAuditService");
const moduleRoot = path.resolve(__dirname, "..");
const propertiesFile = path.join(moduleRoot, "config", "properties.js");
const ownerDefaults = audit.readPropertySource(propertiesFile, moduleRoot);
const properties = ownerDefaults.eWaste;
const schemas = require("../src/schemas/schemas").eWaste;
const { applicationCode } = require("../src/utils/utils");
const routes = require("../src/router/routers").eWaste.experience;
const originalPublic = new Set(["experience", "marketplace", "catalogue", "product"]);
assert.equal(pkg.nodics.runtime.router, true);
assert.deepEqual(pkg.nodics.extends, [
  { functionalModule: "waste" },
  "rulesEngine",
]);
assert.equal(pkg.nodics.owns.includes("schemaContribution"), true);
assert.equal(pkg.nodics.owns.includes("schema"), false,
  "eWaste application records share the existing runtime database namespace");
assert.equal(schemas.eWasteDelegationControl.super, "runtimeDelegationControl");
assert.equal(schemas.eWasteDelegationControl.router.enabled, false);
assert.deepEqual(Object.keys(schemas).sort(), [
  "eWasteDelegationControl",
  "eWasteJourneyPolicy",
  "eWasteMarketplaceBinding",
  "eWasteRuntimeReceiverApproval",
], "eWaste owns application policy and receiver approval schemas. Waste Reward owns generic assessments.");
assert.equal(schemas.eWasteMarketplaceBinding.router.enabled, false);
assert.equal(schemas.eWasteRuntimeReceiverApproval.super, "runtimeReceiverApprovalRecord");
assert.equal(Object.hasOwn(properties.marketplace, "autoPublishListings"), false);
assert.equal(properties.rewardValuationService, undefined);
assert.equal(applicationCode(properties), "EWASTE");
assert(!("register" in routes));
assert(!("contact" in routes));
for (const [name, route] of Object.entries(routes)) {
  if (
    name === "channelAuthenticationEntry" ||
    name === "channelAuthenticationLink"
  ) {
    assert.equal(
      route.controller,
      "DefaultEWasteChannelAuthenticationController",
    );
    assert.equal(route.apiExposure, "eWasteCustomer");
    assert.equal(route.handler, undefined);
    assert.equal(route.cache.enabled, false);
    if (name === "channelAuthenticationEntry") {
      assert.equal(route.secured, false);
      assert.equal(route.publicAccess, true);
    } else {
      assert.equal(route.secured, true);
      assert.deepEqual(route.authTokenTypes, ["access"]);
      assert.deepEqual(route.accessGroups, ["customerUserGroup"]);
    }
    continue;
  }
  const journeys = new Set(["previewArrival", "arrival", "prepareSubmission", "replacePreparedPhoto", "message", "customerGuidance", "createDraft", "attachPhoto", "analyzePhoto", "estimate", "confirm"]);
  assert.equal(route.controller, journeys.has(name) ? "DefaultEWasteJourneyController"
    : ["catalogue", "product"].includes(name) ? "DefaultEWasteCatalogueController" : "DefaultEWasteExperienceController");
  assert.equal(route.apiExposure, "eWasteCustomer");
  if (name === "acceptanceReadiness") {
    assert.equal(route.secured, true);
    assert.deepEqual(route.authTokenTypes, ["access", "service"]);
    assert.deepEqual(route.accessGroups, ["runtimeConfigAdminUserGroup", "adminGroup"]);
    assert.equal(route.permission, "waste.review.queue.read");
    assert.equal(route.cache.enabled, false);
    continue;
  }
  if (!originalPublic.has(name)) {
    assert.equal(route.secured, true, name + " must retain authentication");
    const permission = route.permission || route.permissionConfig?.split(".").reduce(
      (value, key) => value?.[key], { eWaste: properties },
    );
    assert(typeof permission === "string" && permission.startsWith("waste."), name + " must retain a configured Waste permission");
    assert.deepEqual(route.authTokenTypes, ["access"]);
  }
}
assert.deepEqual(routes.review.accessGroups, [
  "adminGroup",
  "employeeUserGroup",
]);
assert.equal(routes.review.permission, "waste.review.approve");
assert.equal(routes.createDraft.permission, "waste.submission.create");
assert.equal(routes.purchase, undefined, "Purchases use common Commerce checkout");
// nRouter consumes the storefront launch bindings declared by the accelerator.
const endpoints = pkg.nodics.storefrontCors.frontend.endpoints;
const definitions = ownerDefaults.httpHardening.cors.originEndpointDefaults;
assert.deepEqual(definitions[endpoints.browser], {
  useLaunchTls: true,
  port: { $config: "env", name: "VITE_CIRCA_PORT", type: "number", fallback: 3600 },
});
assert.deepEqual(definitions[endpoints.telegram], {
  $config: "env", name: "VITE_CIRCA_TELEGRAM_ORIGIN", type: "string",
  fallback: "https://telegram-circa-local.nodics.dev",
});
// The static reader confines imports to this module. Check every other exported
// setting and all executable source for a dependency on the reference project.
delete definitions[endpoints.browser];
delete definitions[endpoints.telegram];
const referenceProject = /circa|nodics\.kickoff/i;
assert.doesNotMatch(JSON.stringify(ownerDefaults), referenceProject);

for (const folder of ["src", "config"]) {
  for (const entry of fs.readdirSync(path.join(__dirname, "..", folder), {
    recursive: true,
    withFileTypes: true,
  })) {
    if (!entry.isFile() || !entry.name.endsWith(".js")) continue;
    const file = path.join(entry.parentPath, entry.name);
    if (file === propertiesFile) continue;
    assert.doesNotMatch(fs.readFileSync(file, "utf8"), referenceProject,
      path.relative(moduleRoot, file) + " must remain independent of the reference project");
  }
}
console.log("eWaste domain ownership and API boundaries validated");

assert.equal(routes.verify.permission, "waste.verification.record");
assert.equal(routes.reviews.permission, "waste.review.queue.read");
assert.equal(routes.audit.permission, "waste.audit.read");
