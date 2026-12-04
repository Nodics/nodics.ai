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
 * @module wasteSubmission/test/wastePhotoMetadataProvider
 * @description Verifies photo-only admission against the shared provider with a simulated adapter.
 * @layer test
 * @owner wasteSubmission
 * @override Extend the wasteSubmission test fixtures and expectations when this owner contract changes.
 */
const assert = require("node:assert/strict");
const test = require("node:test");
const photoProvider = require("../src/service/defaultWastePhotoMetadataProviderService");
const photoDefaults = require("../config/properties").wasteSubmission.metadataSuggestion;
const providerRoot = "../../../../nodics.copilot/modules/copilotProviders/modules/";
const provider = require(providerRoot + "copilotProvider/src/service/defaultCopilotProviderService");
const ollama = require(providerRoot + "ollamaProvider/config/properties").copilot.providers.adapters.ollama;
const openai = require(providerRoot + "openAiProvider/config/properties").copilot.providers.adapters.openai;

const request = {
  tenant: "waste-tenant",
  image: "/9j/",
  prompt: "Describe this item.",
  responseSchema: { name: "photo", schema: { type: "object", additionalProperties: false, properties: {} } },
};

/** Constructs one confined invocation using real provider selection and a fake transport. */
function fixture(context) {
  const { CONFIG: oldConfig, SERVICE: oldService } = global;
  context.after(() => { global.CONFIG = oldConfig; global.SERVICE = oldService; });
  const settings = { ...photoDefaults, enabled: true, adapter: "openai", profile: "photo" };
  const providers = {
    enabled: false,
    contractVersion: 1,
    default: { adapter: "ollama", profile: "text", maximumRequestBytes: 1 },
    adapters: { ollama, openai: { ...openai, enabled: true } },
    profiles: { photo: { structuredOutput: true, maximumOutputTokens: 1200 }, text: { structuredOutput: true, webSearch: true } },
  };
  const dispatched = [];
  global.CONFIG = {
    get(key, tenant) {
      assert.equal(tenant, request.tenant);
      return key === "copilot" ? { api: { enabled: false }, providers } : { metadataSuggestion: settings };
    },
  };
  global.SERVICE = {
    DefaultCopilotProviderService: provider,
    [openai.handler]: {
      invoke(input, options) {
        dispatched.push({ input, options });
        return { content: "{}", model: "configured-photo-model" };
      },
    },
  };
  return { settings, providers, dispatched };
}

test("photo admission selects exactly one adapter and profile without Copilot API or provider enablement", async (context) => {
  const { settings, providers, dispatched } = fixture(context);
  const selected = photoProvider.resolve(settings, providers);
  assert.equal(selected.credentialReference, openai.credential.secretRef);
  assert.equal(dispatched.length, 0);
  assert.throws(() => provider.validateConfiguration(provider.getEffectiveConfiguration({ configuration: providers })),
    /COPILOT_PROVIDERS_DISABLED/);

  const result = await photoProvider.invoke(request);
  assert.equal(result.provider, "openai");
  assert.equal(result.model, "configured-photo-model");
  assert.equal(dispatched.length, 1);
  const { input, options } = dispatched[0];
  assert.deepEqual(Object.keys(options.configuration.adapters), ["openai"]);
  assert.deepEqual(Object.keys(options.configuration.profiles), ["photo"]);
  assert.equal(options.accounting, undefined);
  assert.deepEqual(input.messages, [{ role: "user", content: request.prompt, images: [request.image] }]);
  assert.deepEqual(input.responseSchema, request.responseSchema);
  assert.equal(input.limits.maximumRequestBytes, photoDefaults.maximumRequestBytes);
  assert.equal(photoDefaults.maximumRequestBytes, 8000000);
  assert.equal(providers.enabled, false);
  assert.equal(providers.default.maximumRequestBytes, 1);
});

test("photo consent is independent, scoped and checked before transport and response", async context => {
  const { settings, dispatched } = fixture(context);
  settings.enabled = null;
  const original = { tenant: request.tenant, payload: { photoMetadataSuggestionEnabled: true } };
  let consent = { tenant: request.tenant, applicationCode: "EXAMPLE_WASTE", enabled: undefined };
  let reads = 0;
  const readConsent = async r => {
    assert.equal(r, original);
    reads += 1;
    return consent;
  };
  assert.equal((await photoProvider.settingsFor(original, readConsent)).settings.enabled, false);
  consent = { ...consent, enabled: true };
  const expected = await photoProvider.settingsFor(original, readConsent);
  const admission = { request: original, readConsent, expected };
  assert.equal((await photoProvider.invoke(request, admission)).provider, "openai");
  assert.equal(dispatched.length, 1);

  settings.enabled = true;
  consent = { ...consent, enabled: false };
  assert.equal((await photoProvider.settingsFor(original, readConsent)).settings.enabled, false);
  await assert.rejects(photoProvider.invoke(request, admission), /RECOGNITION_UNAVAILABLE/);
  consent = { ...consent, enabled: true, tenant: "foreign" };
  await assert.rejects(photoProvider.settingsFor(original, readConsent), /RECOGNITION_UNAVAILABLE/);
  settings.enabled = false;
  const before = reads;
  assert.equal((await photoProvider.settingsFor(original, readConsent)).settings.enabled, false);
  assert.equal(reads, before);
  assert.equal(dispatched.length, 1);
});

test("photo admission rejects incomplete, disabled or unqualified selection before transport", (context) => {
  const { settings, providers, dispatched } = fixture(context);
  assert.throws(() => photoProvider.resolve({ ...settings, enabled: false }, providers), /RECOGNITION_UNAVAILABLE/);
  for (const key of ["adapter", "profile"]) {
    assert.throws(() => photoProvider.resolve({ ...settings, [key]: undefined }, providers), /SELECTION_REQUIRED/);
  }
  assert.throws(() => photoProvider.resolve({ ...settings, adapter: "ollama" }, providers), /NOT_QUALIFIED/);
  assert.throws(() => photoProvider.resolve({ ...settings, profile: "text" }, providers), /NOT_QUALIFIED/);
  assert.throws(() => photoProvider.resolve({ ...settings, maximumRequestBytes: 0 }, providers), /REQUEST_LIMIT_INVALID/);
  assert.throws(() => photoProvider.invoke({ ...request, responseSchema: undefined }), /RESPONSE_SCHEMA_REQUIRED/);
  for (const image of [null, "", "https://example.test/photo", "A".repeat(7500004)]) {
    assert.throws(() => photoProvider.invoke({ ...request, image }), /EVIDENCE_INVALID/);
  }
  settings.maximumRequestBytes = 16;
  assert.throws(() => photoProvider.invoke(request), /REQUEST_LIMIT_EXCEEDED/);
  settings.maximumRequestBytes = photoDefaults.maximumRequestBytes;
  providers.adapters.openai.credential = { ...openai.credential, secretRef: null };
  assert.throws(() => photoProvider.invoke(request), /SECRET_REFERENCE_REQUIRED/);
  providers.adapters.openai.credential = openai.credential;
  providers.adapters.openai.enabled = false;
  assert.throws(() => photoProvider.invoke(request), /PROVIDER_UNAVAILABLE/);
  assert.equal(dispatched.length, 0);
});
