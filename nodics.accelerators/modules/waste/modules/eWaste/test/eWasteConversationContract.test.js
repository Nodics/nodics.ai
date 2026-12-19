/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";
/** @module eWaste/test/eWasteConversationContract @description Verifies explicit taxonomy corrections, side questions and immutable submissions. @layer test @owner eWaste
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const test = require("node:test"),
  assert = require("node:assert/strict");
const conversation = require("../src/service/defaultEWasteConversationService");
const copilotRoot = "../../../../../../nodics.copilot/modules/";
const provider = require(copilotRoot + "copilotProviders/modules/copilotProvider/src/service/defaultCopilotProviderService");
const ollamaSource = require(copilotRoot + "copilotProviders/modules/ollamaProvider/config/properties")
  .copilot.providers.adapters.ollama;
const openAiSource = require(copilotRoot + "copilotProviders/modules/openAiProvider/config/properties")
  .copilot.providers.adapters.openai;
const profile = require(copilotRoot + "copilotConversation/config/properties").copilot.providers.profiles.customerGuidance;
let draft;
test.beforeEach(() => {
  global.CONFIG = {get: () => ({})};
  draft = {
    code: "draft",
    revision: 2,
    submissionStatus: "MEDIA_STAGED",
    submittedFacts: { preferredCollectionPointCode: "centre" },
    metadata: { estimatedReward: { rewardAmount: "5" }, estimate: { carbonKg: 3 }, confirmationRevision: 2 },
  };
  global.SERVICE = {
    DefaultWasteSubmissionOperationService: {
      ...require("../../../../../../nodics.waste/modules/wasteSubmission/src/service/defaultWasteSubmissionOperationService"),
      read: async () => draft,
      facts: (value) => value,
    },
    DefaultWastePersistenceService: {
      revision: (record, expected) => assert.equal(record.revision, expected),
      list: async () => [
        {
          code: "TABLET_DEVICE",
          categoryCode: "PORTABLE",
          name: { en: "Tablet Device" },
        },
      ],
      update: async (_schema, _request, current, patch) => ({
        ...current,
        ...patch,
        revision: current.revision + 1,
      }),
      fail: (code, message) => {
        throw Object.assign(new Error(message), { code });
      },
    },
    DefaultCopilotProviderService: {
      invoke: () => {
        throw Error(
          "Explicit taxonomy and side questions must not depend on model output",
        );
      },
    },
  };
});
test.afterEach(() => {
  delete global.SERVICE;
  delete global.CONFIG;
});
test("customer classification requests preserve authoritative analysis and existing readiness", async () => {
  const result = await conversation.message({
    expectedRevision: 2,
    payload: { message: "It is a tablet" },
  });
  assert.equal(result.draft.submittedFacts.itemTypeCode, undefined);
  assert.equal(result.draft.submittedFacts.categoryCode, undefined);
  assert.equal(
    result.draft.submittedFacts.preferredCollectionPointCode,
    "centre",
  );
  assert.deepEqual(result.draft.metadata.estimate, {carbonKg:3});
  assert.equal(result.draft.metadata.estimatedReward.rewardAmount, "5");
  assert.equal(result.draft.metadata.confirmationRevision, 2);
  assert.equal(result.changed, false);
});
test("location side questions preserve facts and do not advance submission", async () => {
  const result = await conversation.message({
    expectedRevision: 2,
    payload: { message: "Why location?" },
  });
  assert.deepEqual(result.draft.submittedFacts, draft.submittedFacts);
  assert.equal(result.draft.submissionStatus, "MEDIA_STAGED");
  assert.equal(result.changed, false);
});

function providerFixture() {
  const providers = {
    enabled: null,
    contractVersion: 1,
    default: { adapter: "openai", fallbackAdapters: ["openai"] },
    profiles: { customerGuidance: profile, photo: { ...profile, imageDetail: "high" },
      assessment: { ...profile, webSearch: true } },
    adapters: { ollama: structuredClone(ollamaSource), openai: { ...openAiSource, enabled: true } },
  };
  const settings = { profile: "customerGuidance" };
  CONFIG.get = (key, tenant) => {
    if (key === "eWaste") return { conversation: settings };
    assert.equal(tenant, "tenant-a");
    return { api: { enabled: false }, providers };
  };
  SERVICE.DefaultCopilotProviderService = provider;
  return { providers, settings };
}

test("owner guidance selects one qualified tenant-local adapter and excludes unrelated profiles", () => {
  const { providers, settings } = providerFixture();
  const selection = () => conversation.guidanceProvider("tenant-a", settings);
  const resolved = selection();
  assert.equal(resolved.configuration.enabled, true);
  assert.deepEqual(Object.keys(resolved.configuration.adapters), ["ollama"]);
  assert.deepEqual(Object.keys(resolved.configuration.profiles), ["customerGuidance"]);
  assert.deepEqual(resolved.configuration.default, {
    adapter: "ollama", profile: "customerGuidance", fallbackAdapters: [],
  });
  assert.equal(resolved.configuration.accounting, undefined);
  assert.equal(resolved.adapter, "ollama");
  provider.validateConfiguration(provider.getEffectiveConfiguration(resolved));

  for (const disabled of [false, "true", 1]) {
    providers.enabled = disabled;
    assert.throws(selection, /COPILOT_PROVIDERS_DISABLED/);
  }
  providers.enabled = null;
  settings.adapter = "openai";
  assert.throws(selection, /COPILOT_PROVIDER_UNAVAILABLE/);
  settings.adapter = "ollama";
  assert.equal(selection().adapter, "ollama");
  providers.adapters.ollama.enabled = false;
  assert.throws(selection, /COPILOT_PROVIDER_UNAVAILABLE/);
  providers.adapters.ollama.enabled = true;
  providers.adapters.ollama.connection.allowRemote = true;
  assert.throws(selection, /COPILOT_PROVIDER_UNAVAILABLE/);
  providers.adapters.ollama.connection.allowRemote = false;
  settings.profile = "photo";
  assert.throws(selection, /COPILOT_PROVIDER_PROFILE_UNAVAILABLE/);
  settings.profile = "assessment";
  assert.throws(selection, /COPILOT_PROVIDER_PROFILE_UNAVAILABLE/);
  settings.profile = "customerGuidance";
  delete settings.adapter;
  providers.adapters.secondLocal = structuredClone(ollamaSource);
  assert.throws(selection, /COPILOT_PROVIDER_UNAVAILABLE/);
});

test("draft corrections reuse owner guidance admission without opening remote inference or changing review facts", async () => {
  const { providers } = providerFixture();
  let calls = 0;
  let writes = 0;
  const update = SERVICE.DefaultWastePersistenceService.update;
  SERVICE.DefaultWastePersistenceService.update = (...args) => { writes++; return update(...args); };
  SERVICE.DefaultWasteSubmissionOperationService.customerFacts = patch => patch;
  SERVICE[ollamaSource.handler] = {
    invoke: async input => {
      calls++;
      assert.equal(input.profile.maximumOutputTokens, 500);
      assert.equal(input.tools, undefined);
      assert(input.messages.every(message => message.images === undefined));
      assert.equal(Object.hasOwn(JSON.parse(input.messages.at(-1).content).draft, 'preferredCollectionPointCode'), false);
      return { content: JSON.stringify({ message: "Review the proposed name.",
        correction: { name: "Corrected name", itemTypeCode: "UNAUTHORIZED", weight: 9 } }) };
    },
  };
  SERVICE[openAiSource.handler] = { invoke: () => assert.fail("OpenAI must not receive draft correction") };
  const request = { tenant: "tenant-a", expectedRevision: 2,
    payload: { message: "Change the name to Corrected name", adapter: "openai" } };
  const result = await conversation.message(request);
  assert.equal(result.changed, true);
  assert.equal(result.draft.metadata.estimatedReward, null);
  assert.deepEqual(result.draft.submittedFacts, { ...draft.submittedFacts, name: "Corrected name" });
  assert.equal(result.draft.metadata.confirmationRevision, null);
  assert.equal(calls, 1);
  providers.enabled = false;
  await assert.rejects(conversation.message(request), /COPILOT_PROVIDERS_DISABLED/);
  assert.equal(calls, 1);
  assert.equal(writes, 1);
});

test("a submitted item cannot be corrected by conversation", async () => {
  draft.submissionStatus = "SUBMITTED";
  const result = await conversation.message({
    expectedRevision: 2,
    payload: { message: "It is a tablet" },
  });
  assert.deepEqual(result.draft.submittedFacts, draft.submittedFacts);
  assert.equal(result.changed, false);
});

test("both customer guidance operations honor the advertised technical limit before calling a provider or changing an item", async () => {
  const owner = require('../src/service/defaultEWasteConversationService');
  const { conversationMessageLimit } = require('../src/utils/utils');
  assert.equal(conversationMessageLimit({}), 1500);
  assert.equal(conversationMessageLimit({ conversationMaximumCharacters: 5 }), 5);
  for (const invalid of [0, 1501, '5', null]) assert.throws(() => conversationMessageLimit({ conversationMaximumCharacters: invalid }), { code: 'ERR_EWASTE_JOURNEY_UNAVAILABLE' });
  global.CONFIG = { get: () => ({ journey: { conversationMaximumCharacters: 5 } }) };
  const request = { payload: { message: 'longer' }, expectedRevision: 2 };
  await assert.rejects(owner.message(request), { code: 'ERR_EWASTE_MESSAGE_INVALID' });
  await assert.rejects(owner.guidance(request), { code: 'ERR_EWASTE_MESSAGE_INVALID' });
});

test("explicit corrections reuse the composed application in the original tenant for the shared conversation", async () => {
  const calls = [];
  global.CONFIG = { get: (key, tenant) => key === "eWaste" && tenant === "tenant-a"
    ? { application: { projectModuleName: "fixtureApp" }, conversation: {} } : {} };
  draft.submittedFacts.name = "Old name";
  SERVICE.DefaultCopilotCustomerGuidanceService = { reply: async (request, settings) => {
    calls.push({ request, settings }); return { conversationCode: "original", history: [] };
  } };
  const result = await conversation.message({ tenant: "tenant-a", expectedRevision: 2,
    authData: { principalType: "customer" }, payload: { message: "It is a tablet" } });
  assert.equal(result.draft.metadata.conversationRef.code, "original");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].settings.project, "fixtureApp");
  assert.deepEqual(calls[0].settings.context, { stage: "MEDIA_STAGED", facts: { name: "Old name" } });
  assert.equal(Object.hasOwn(calls[0].request, "facts"), false);
  assert.equal(conversation.guidanceSettings("other").project, undefined);
  global.CONFIG.get = () => ({ application:{projectModuleName:"fixtureApp"}, conversation:{project:null} });
  assert.equal(conversation.guidanceSettings("tenant-a").project, null);
});
