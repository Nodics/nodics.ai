/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
"use strict";
/** @module eWaste/test/eWasteApplicationConfigurationOwnership @description Proves neutral backend metadata remains owner-defined while customer identity and optional composition stay explicit. @layer test @owner eWaste
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const assert = require("node:assert/strict");
const test = require("node:test");
const binding = require("../../../../../../nodics.foundation/modules/nConfig/src/service/defaultConfigurationBindingService");
const properties = require("../config/properties");
const service = require("../src/service/defaultEWasteJourneyContractService");
const { applicationCode } = require("../src/utils/utils");

test("the active experience preserves its enabled response marker without configuration", async (t) => {
  const experience = require("../src/service/defaultEWasteExperienceService");
  const previousService = global.SERVICE;
  t.after(() => { if (previousService === undefined) delete global.SERVICE; else global.SERVICE = previousService; });
  global.SERVICE = { DefaultWasteCollectionCentreService: { search: async () => ({ records: [] }) } };
  const application = { ...properties.eWaste.application, displayName: "Project experience" };
  assert.equal(Object.hasOwn(application, "enabled"), false);
  const result = await experience.experience.call({
    ...experience,
    store: () => ({ context: () => ({}), list: async () => [] }),
    settings: () => ({ application }),
    publicJourney: () => ({}),
  }, {}, {});
  assert.deepEqual(result.application, { ...application, enabled: true });
  assert.equal(Object.hasOwn(application, "enabled"), false);
});

test("eWaste owns the link parameters and permits intentional deployment URL and parameter overrides", () => {
  const outcome = require("../src/service/defaultEWasteOutcomeCommunicationService");
  const defaults = properties.eWaste.outcomeCommunication;
  const expectedDefaults = {
    IN_APP: { url: null, parameter: "submission" },
    TELEGRAM: { url: null, parameter: "startapp" },
  };
  assert.deepEqual(defaults.detailLinks, expectedDefaults);
  assert.equal(defaults.enabled, null);
  assert.equal(defaults.connectionName, null);
  const customized = binding.merge(properties, {
    eWaste: {
      outcomeCommunication: {
        detailLinks: {
          IN_APP: { url: "https://example.test/items", parameter: "record" },
        },
      },
    },
  }).eWaste.outcomeCommunication;
  assert.equal(customized.enabled, null);
  assert.equal(
    outcome.detailLink(customized, "IN_APP", "WST_A"),
    "https://example.test/items?record=WST_A",
  );
  assert.equal(outcome.detailLink(customized, "TELEGRAM", "WST_A"), null);
  assert.throws(() => outcome.detailLink(customized, "IN_APP", "../foreign"));
  assert.deepEqual(defaults.detailLinks, expectedDefaults);
});

test("eWaste owns neutral metadata profiles and evidence protocol without activation", () => {
  assert.deepEqual(properties.copilot.providers.profiles.eWastePhotoMetadata, {
    maximumOutputTokens: 2400,
    structuredOutput: true,
    imageDetail: "high",
    defaultReasoningEffortByModel: { "gpt-5.6-luna": "none" },
  });
  assert.equal(
    properties.wasteSubmission.metadataSuggestion.profile,
    "eWastePhotoMetadata",
  );
  assert.equal(properties.eWaste.conversation.profile, "customerGuidance");
  const evidence = properties.eWaste.marketplace.digitalOwnership;
  assert.equal(evidence.enabled, null);
  assert.equal(evidence.qualified, null);
  assert.equal(evidence.allowedServicePrincipals, undefined);
  assert.equal(Object.hasOwn(evidence, "customerEvidenceApiName"), false);
  const owner = require("../src/service/defaultEWasteDigitalSaleService");
  assert.equal(owner.customerEvidence(evidence).apiName, "/internal/customer-evidence");
  assert.deepEqual(evidence.targets, {
    commerce: "COMMERCE",
    loyalty: "LOYALTY",
    profile: "PLATFORM",
  });
  const changed = binding.merge(properties, {
    eWaste: {
      marketplace: {
        digitalOwnership: {
          customerEvidenceApiName: "/custom/customer-evidence",
          targets: { profile: "CUSTOM_PROFILE" },
        },
      },
    },
  });
  assert.equal(
    changed.eWaste.marketplace.digitalOwnership.targets.profile,
    "CUSTOM_PROFILE",
  );
  assert.equal(owner.customerEvidence(changed.eWaste.marketplace.digitalOwnership), undefined);
  assert.equal(changed.eWaste.marketplace.digitalOwnership.enabled, null);
});

test("neutral application metadata does not choose customer branding or extra scenario modules", () => {
  const base = binding.resolve({ eWaste: { application: properties.eWaste.application } }).eWaste.application;
  assert.deepEqual(base, {
    code: "EWASTE",
    frameworkModuleName: "nodics.waste",
    telegramIdentity: { provider: "TELEGRAM", requireBrowserHandoff: true },
  });
  const standard = service.journeyContract({ application: base });
  assert.equal(standard.moduleName, "eWaste");
  assert.equal(standard.frameworkModuleName, "nodics.waste");
  assert.equal(standard.projectModuleName, undefined);
  assert.equal(standard.frontendModuleName, undefined);
  assert.deepEqual(standard.requiredScenarioModules, ["eWaste"]);
  assert.deepEqual(service.journeyContract({ application: { backendModuleName: "partnerWaste" } }).requiredScenarioModules,
    ["partnerWaste"]);
  assert.deepEqual(service.journeyContract({ application: { requiredScenarioModules: [] } }).requiredScenarioModules, []);
  for (const code of ["CATALOGUE_RECOVERY", "COMMUNITY_REUSE"]) {
    const customer = {
      code,
      displayName: code,
      projectModuleName: "example." + code.toLowerCase(),
      frontendModuleName: "example.experience",
      requiredScenarioModules: {
        $config: "replace",
        value: ["eWaste", "wasteRecycling"],
      },
    };
    const merged = binding.merge(properties, {
      eWaste: { application: customer },
    });
    const actual = service.journeyContract({
      application: merged.eWaste.application,
    });
    const previous = service.journeyContract({
      application: {
        ...merged.eWaste.application,
        frameworkModuleName: "nodics.waste",
        backendModuleName: "eWaste",
      },
    });
    assert.equal(applicationCode(merged.eWaste), code);
    assert.equal(applicationCode({ ...merged.eWaste, applicationCode: "HISTORICAL_SCOPE" }), "HISTORICAL_SCOPE");
    assert.equal(actual.code, previous.code);
    assert.equal(actual.moduleName, previous.moduleName);
    assert.equal(actual.frameworkModuleName, previous.frameworkModuleName);
    assert.equal(actual.projectModuleName, customer.projectModuleName);
    assert.deepEqual(actual.requiredScenarioModules, [
      "eWaste",
      "wasteRecycling",
    ]);
    const override = binding.merge(merged, {
      eWaste: { application: { backendModuleName: "customEWaste" } },
    });
    assert.equal(
      service.journeyContract({ application: override.eWaste.application })
        .moduleName,
      "customEWaste",
    );
  }
});
