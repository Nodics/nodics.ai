/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
"use strict";
/** @module eWaste/test/eWasteRuntimeComposition @description Proves owner routes, trusted channel provenance and independent presentation configuration. @owner eWaste @layer test
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const { test, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path");
const controller = require("../src/controller/defaultEWasteJourneyController");
const experience = require("../src/service/defaultEWasteExperienceService");
const journey = require("../src/service/defaultEWasteJourneyService");
const defaults = require("../config/properties").eWaste;
afterEach(() => { delete global.CONFIG; delete global.SERVICE; });

test("journey controller validates launch provenance before the trusted mapper and fixes service selection", async () => {
  const calls = [], origin = { channel: "TELEGRAM", subject: "verified" };
  const request = { authData: { code: "owner" }, httpRequest: {
    headers: { "x-ewaste-telegram-launch": "signed" }, body: { serviceName: "Forged", origin: { subject: "forged" } },
  } };
  global.SERVICE = {
    DefaultLoggerService: { ...require("../../../../../../nodics.foundation/modules/nConfig/src/service/DefaultLoggerService"), isRequestPrivacyQualified: () => true },
    DefaultEWasteChannelAuthenticationService: { origin: async (...args) => { calls.push(args); return origin; } },
    DefaultEWasteRequestService: { invoke: (...args) => { calls.push(args); return { data: "prepared" }; } },
  };
  await assert.rejects(controller.prepareSubmission(request), /capture protection/);
  assert.equal(calls.length, 0);
  const logger = SERVICE.DefaultLoggerService;
  assert.deepEqual(await logger.runSensitiveOperation(request, () => controller.prepareSubmission(request)), { data: "prepared" });
  assert.equal(logger.hasPrivateCaptureProtection(calls[1][1]), true);
  assert.deepEqual(calls[0], ["signed", request, "TELEGRAM"]);
  assert.equal(calls[1][3], "DefaultEWasteJourneyService");
  assert.equal(calls[1][1].authData.eWasteOrigin, origin);
  assert.equal(request.authData.eWasteOrigin, undefined);
  SERVICE.DefaultEWasteChannelAuthenticationService.origin = async () => { throw Error("denied"); };
  await assert.rejects(controller.prepareSubmission(request), /denied/);
  assert.equal(calls.length, 2);
});

test("web requests cannot inject provenance and callback errors propagate", async () => {
  global.SERVICE = { DefaultEWasteRequestService: { invoke: async (op, req) => {
    assert.deepEqual(req.authData.eWasteOrigin, { channel: "WEB" }); throw Error("owner refused");
  } } };
  await new Promise(resolve => controller.prepareSubmission({ authData: {}, httpRequest: {
    body: { eWasteOrigin: { channel: "TELEGRAM" } },
  } }, err => { assert.match(err.message, /owner refused/); resolve(); }));
});

test("two independent applications inherit the same domain behavior without private routing in public projection", async () => {
  for (const [code, radius] of [["ALPHA", 80], ["BETA", 125]]) {
    const settings = { ...defaults, applicationCode: code, application: { code }, presentation: { brandName: code },
      journey: { ...defaults.journey } };
    global.CONFIG = { get: () => settings };
    global.SERVICE = { DefaultEWasteJourneyService: journey,
      DefaultWastePersistenceService: { context: (request) => ({ tenant: request.tenant }) },
      DefaultEWasteJourneyPolicyService: { get: async () => ({ code: "SUC_FIND_00000", count: 1,
        result: [{ code, tenant: "default", arrivalRadiusMetres: radius, reviewAssignment: { queueCode: "private", label: "Review" } }] }) },
      DefaultWasteCollectionCentreService: { search: async () => ({ records: [], unavailableSources: [] }) } };
    const owner = { ...experience, store: () => ({ context: () => ({}), list: async () => [] }) };
    const result = await owner.experience({ tenant: "default" });
    assert.equal(result.application.code, code);
    assert.equal(result.journey.arrivalRadiusMetres, radius);
    assert.equal(Object.hasOwn(result.journey, "reviewAssignment"), false);
    assert.equal((await journey.settingsFor({ tenant: "default" })).reviewAssignment.queueCode, "private");
  }
});

test("shipped eWaste runtime contains no reference-application identifiers", () => {
  const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => entry.isDirectory()
    ? walk(path.join(dir, entry.name)) : [path.join(dir, entry.name)]);
  const propertyFile = require.resolve("../config/properties");
  for (const file of [...walk(path.join(__dirname, "../src")), ...walk(path.join(__dirname, "../config"))]) {
    const source = fs.readFileSync(file, "utf8");
    assert.doesNotMatch(source, /greenperks|renewworks|loopcycle/i, file);
    if (file !== propertyFile) assert.doesNotMatch(source, /circa/i, file);
  }
  const properties = structuredClone(require(propertyFile));
  const names = require("../package.json").nodics.storefrontCors.frontend.endpoints;
  const endpoints = properties.httpHardening.cors.originEndpointDefaults;
  assert.deepEqual(Object.keys(endpoints).sort(), Object.values(names).sort());
  assert.equal(endpoints[names.browser].port.$config, "env");
  assert.equal(endpoints[names.telegram].$config, "env");
  assert.equal(new URL(endpoints[names.telegram].fallback).protocol, "https:");
  for (const code of Object.values(names)) delete endpoints[code];
  assert.doesNotMatch(JSON.stringify(properties), /circa/i);
});

test("every extracted route resolves an owner operation and guidance preserves failed policy validation", async () => {
  const routes = require("../src/router/routers").eWaste.experience;
  const catalogue = require("../src/controller/defaultEWasteCatalogueController");
  for (const route of Object.values(routes)) {
    const owner = { DefaultEWasteJourneyController: controller, DefaultEWasteCatalogueController: catalogue }[route.controller];
    if (owner) assert.equal(typeof owner[route.operation], "function", route.key);
  }
  assert.equal(defaults.journey.arrivalRadiusMetres, 50);
  global.CONFIG = { get: () => defaults };
  global.SERVICE = { DefaultEWasteJourneyService: { settingsFor: async () => { throw Error("arrival policy required"); } } };
  const guidance = require("../src/service/defaultEWasteGuidanceService");
  await assert.rejects(guidance.fixedMessage("Why location?"), /arrival policy required/);
});
