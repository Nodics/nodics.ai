/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module eWaste/test/eWasteAcceptanceReadinessContract @description Proves Circa/eWaste channel, AI, media and accept/reject readiness remains owner-owned and reports masked operator guidance. @owner eWaste @layer test
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const { test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const service = require("../src/service/defaultEWasteAcceptanceReadinessService");
const journey = require("../src/service/defaultEWasteJourneyService");
const authentication = require("../src/service/defaultEWasteChannelAuthenticationService");
const environmental = require("../src/service/defaultEWasteOpenAiImpactProviderService");
const providerService = require("../../../../../../nodics.copilot/modules/copilotProviders/modules/copilotProvider/src/service/defaultCopilotProviderService");

let configs, profileInspection, transportCalls;
const request = { tenant: "default", authData: { entCode: "default", tenant: "default", tokenType: "access",
  principalType: "human", loginId: "operator", userGroups: ["runtimeConfigAdminUserGroup"], permissions: ["waste.review.queue.read"] } };

function configuredServices() {
  const unexpectedTransport = () => { transportCalls += 1; throw new Error("unexpected transport"); };
  return {
    DefaultSecuredRequestPipelineService: require("../../../../../../nodics.foundation/modules/nRouter/src/service/request/defaultSecuredRequestPipelineService"),
    DefaultExternalIdentityService: { inspectApplication: async () => profileInspection },
    DefaultEWasteChannelAuthenticationService: authentication,
    DefaultEWasteJourneyService: { ...journey, readPolicy: async () => undefined },
    DefaultEWasteSubmissionPreparationService: {},
    DefaultWasteSubmissionOperationService: require("../../../../../../nodics.waste/modules/wasteSubmission/src/service/defaultWasteSubmissionOperationService"),
    DefaultWasteMetadataAnalysisService: {},
    DefaultWastePhotoMetadataProviderService: require("../../../../../../nodics.waste/modules/wasteSubmission/src/service/defaultWastePhotoMetadataProviderService"),
    DefaultWasteImpactCalculationService: require("../../../../../../nodics.waste/modules/wasteImpact/src/service/defaultWasteImpactCalculationService"),
    DefaultEWasteOpenAiImpactProviderService: { ...environmental, calculate: unexpectedTransport },
    DefaultCopilotProviderService: { ...providerService, invoke: unexpectedTransport },
    DefaultTestPhotoProvider: { invoke: unexpectedTransport },
    DefaultTestAssessmentProvider: { invoke: unexpectedTransport },
    DefaultWasteItemDescriptorService: {},
    DefaultWastePersistenceService: {},
    DefaultModuleService: {},
    DefaultEWasteExperienceService: {},
    DefaultWasteVerificationOperationService: {},
    DefaultEWasteRewardAssessmentOperationService: {},
    DefaultWasteImpactAssessmentService: {},
    DefaultEWasteOutcomeCommunicationService: {},
    DefaultCopilotSecretResolverService: require("../../../../../../nodics.copilot/modules/copilotProviders/modules/copilotProvider/src/service/defaultCopilotSecretResolverService"),
  };
}

beforeEach(() => {
  transportCalls = 0;
  configs = {
    eWaste: {
      applicationCode: "CIRCA_EWASTE",
      preparation: { maximumPhotoBytes: 5242880 },
      channelAuthentication: {
        enabled: true,
        channels: {
          TELEGRAM: { enabled: true, applicationCode: "circa.ewaste", seamlessSignIn: true },
        },
      },
      acceptanceReadiness: {
        draftMedia: {
          retentionStatus: "CUSTOMER_DRAFT_UNTIL_SUBMIT_OR_REPLACE",
          rejectedCleanupStatus: "OWNER_POLICY_REVIEW_REQUIRED",
          acceptedEvidenceRetentionStatus: "RETAIN_WITH_APPROVED_ASSET_EVIDENCE",
        },
        scenarios: { accept: { enabled: true }, reject: { enabled: true } },
      },
    },
    wasteSubmission: {
      requireEnvironmentalAssessment: true,
      metadataSuggestion: {
        enabled: true,
        adapter: "vision",
        profile: "eWastePhotoMetadata",
        maximumRequestBytes: 8000000,
        manualReviewFallback: true,
        fallbackItemTypeCode: "UNKNOWN_ELECTRONIC_ITEM",
        allowedFamilyCodes: ["ELECTRONICS", "BATTERY"],
      },
    },
    wasteImpact: {
      calculation: {
        providerProfile: "eWasteEnvironmentalAssessment",
        openAiEnvironmental: { adapter: "openai", profile: "eWasteEnvironmentalAssessment" },
      },
      providerProfiles: {
        eWasteEnvironmentalAssessment: {
          providerService: "DefaultEWasteOpenAiImpactProviderService",
          fallbackProviderServices: [],
          timeoutMs: 90000,
          failureMode: "RESULT",
        },
      },
    },
    copilot: {
      providers: {
        enabled: true,
        contractVersion: 1,
        profiles: {
          eWasteEnvironmentalAssessment: { structuredOutput: true, webSearch: true },
          eWastePhotoMetadata: { structuredOutput: true, maximumOutputTokens: 2400 },
        },
        adapters: {
          openai: {
            enabled: true,
            contractVersion: 1,
            handler: "DefaultTestAssessmentProvider",
            capabilities: { chat: true, structuredOutput: true, strictResponseSchema: true },
            credential: { mode: "SECRET_REFERENCE", secretRef: "env:NODICS_TEST_EWASTE_ASSESSMENT_KEY" },
          },
          vision: {
            enabled: true,
            contractVersion: 1,
            handler: "DefaultTestPhotoProvider",
            capabilities: { chat: true, imageInput: true, structuredOutput: true, strictResponseSchema: true },
            credential: { mode: "SECRET_REFERENCE", secretRef: "credentials:photo.test" },
          },
        },
      },
    },
    credentials: { "photo.test": { value: "fixture-photo-key", status: "CONFIGURED" } },
  };
  profileInspection = {
    status: "ACTIVE",
    credentialReadinessStatus: "CONFIGURED",
    credentialReferenceConfigured: true,
  };
  process.env.NODICS_TEST_EWASTE_ASSESSMENT_KEY = "test-openai-key";
  global.CONFIG = { get: key => configs[key] };
  global.SERVICE = configuredServices();
});

test("provider readiness uses Copilot's actual credentials reference contract without disclosing secrets", async () => {
  const adapter = configs.copilot.providers.adapters.openai;
  adapter.credential.secretRef = "credentials:vision.test";
  configs.credentials["vision.test"] = { value: "private-provider-value", status: "CONFIGURED" };
  let report = await service.readiness(request);
  assert.equal(report.summary.openAiCredentialReadinessStatus, "CONFIGURED");
  assert(!report.blockers.some(item => item.code === "EWASTE_OPENAI_CREDENTIAL_MISSING"));
  assert(!JSON.stringify(report).includes("private-provider-value"));
  configs.credentials["vision.test"].status = "DISABLED";
  report = await service.readiness(request);
  assert.equal(report.summary.openAiCredentialReadinessStatus, "UNCONFIGURED");
  assert(report.blockers.some(item => item.code === "EWASTE_OPENAI_CREDENTIAL_MISSING"));
  delete configs.credentials["vision.test"];
  assert.equal((await service.readiness(request)).summary.openAiCredentialReadinessStatus, "UNCONFIGURED");
  delete adapter.credential.secretRef;
  assert((await service.readiness(request)).blockers.some(item => item.code === "EWASTE_OPENAI_CREDENTIAL_MISSING"));
});

test("provider readiness preserves inspection failure and later resolver ownership without transport calls", async () => {
  for (const resolver of [undefined, {}, { resolveReference() { throw new Error("private-resolver-details"); } }]) {
    SERVICE.DefaultCopilotSecretResolverService = resolver;
    const report = await service.readiness(request);
    assert.equal(report.summary.openAiCredentialReadinessStatus, "INSPECTION_UNAVAILABLE");
    assert(report.blockers.some(item => item.code === "EWASTE_OPENAI_CREDENTIAL_INSPECTION_UNAVAILABLE"));
    assert(!report.blockers.some(item => item.code === "EWASTE_OPENAI_CREDENTIAL_MISSING"));
    assert(!JSON.stringify(report).includes("private-resolver-details"));
  }
  const calls = [];
  SERVICE.DefaultCopilotSecretResolverService = {
    resolveReference(reference) { calls.push(reference); return "private-later-value"; },
    resolve() { throw new Error("asynchronous provider entry must not be called"); },
  };
  const report = await service.readiness(request);
  assert.equal(report.summary.openAiCredentialReadinessStatus, "CONFIGURED");
  assert.deepEqual(calls, ["credentials:photo.test", "env:NODICS_TEST_EWASTE_ASSESSMENT_KEY"]);
  assert.equal(report.summary.imageAnalysisConfigured, true);
  assert.equal(report.summary.openAiEnvironmentalAssessmentConfigured, true);
  assert.equal(transportCalls, 0);
  assert(!JSON.stringify(report).includes("private-later-value"));
});

test("reports Circa/eWaste readiness without exposing configured secrets", async () => {
  const report = await service.readiness(request);
  assert.equal(report.contractVersion, 1);
  assert.equal(report.businessStatus, "NEEDS_ATTENTION");
  assert.equal(report.summary.telegramChannelConfigured, true);
  assert.equal(report.summary.customerAccountLinkReady, true);
  assert.equal(report.summary.imageAnalysisConfigured, true);
  assert.equal(report.summary.openAiEnvironmentalAssessmentConfigured, true);
  assert.equal(report.summary.manualReviewFallbackReady, true);
  assert.equal(report.summary.acceptScenarioReady, true);
  assert.equal(report.summary.rejectScenarioReady, true);
  assert.equal(report.blockers.length, 2);
  assert(report.blockers.some(blocker => blocker.code === "EWASTE_DRAFT_MEDIA_RETENTION_DECISION_REQUIRED"));
  assert(report.blockers.some(blocker => blocker.code === "EWASTE_DRAFT_MEDIA_CLEANUP_CONTRACT_UNQUALIFIED"));
  assert.equal(report.summary.draftMediaCleanup.deletionEnabled, false);
  assert.equal(report.summary.draftMediaCleanup.retentionApprovalStatus, "NOT_ESTABLISHED");
  assert.equal(report.summary.draftMediaCleanup.schedulerActivationStatus, "UNKNOWN_NOT_PROVISIONED_BY_EWASTE");
  assert.equal(report.summary.draftMediaCleanup.permanentDemoDataPolicy, "PRESERVE_OWNER_DATA_PACKS_UNCONDITIONALLY");
  assert.equal(transportCalls, 0);
  assert(!JSON.stringify(report).includes("test-openai-key"));
  assert(!JSON.stringify(report).includes("fixture-photo-key"));
  assert(!JSON.stringify(report).includes("credentials:photo.test"));
});

test("photo readiness uses scoped owner consent and preserves the manual fallback", async () => {
  const metadata = configs.wasteSubmission.metadataSuggestion;
  metadata.enabled = null;
  const row = { tenant: "default", code: "CIRCA_EWASTE", active: true, photoMetadataSuggestionEnabled: true };
  SERVICE.DefaultEWasteJourneyService.readPolicy = async original => {
    assert.equal(original.tenant, "default");
    return row;
  };
  assert.equal((await service.imageAnalysisReadiness(request)).configured, true);
  row.photoMetadataSuggestionEnabled = false;
  metadata.enabled = true;
  const denied = await service.imageAnalysisReadiness(request);
  assert.equal(denied.configured, false);
  assert.equal(denied.manualReviewFallbackReady, true);
  assert.equal(transportCalls, 0);
});

test("photo admission and OpenAI assessment fail independently", async () => {
  configs.wasteSubmission.metadataSuggestion.enabled = false;
  let report = await service.readiness(request);
  assert.equal(report.summary.imageAnalysisConfigured, false);
  assert.equal(report.summary.openAiEnvironmentalAssessmentConfigured, true);
  assert(report.blockers.some(({ code }) => code === "EWASTE_IMAGE_PROVIDER_NOT_CONFIGURED"));

  configs.wasteSubmission.metadataSuggestion.enabled = true;
  delete configs.wasteImpact.providerProfiles.eWasteEnvironmentalAssessment;
  report = await service.readiness(request);
  assert.equal(report.summary.imageAnalysisConfigured, true);
  assert.equal(report.summary.openAiEnvironmentalAssessmentConfigured, false);
  assert(report.blockers.some(({ code }) => code === "EWASTE_OPENAI_ASSESSMENT_PROFILE_MISSING"));
  assert.equal(transportCalls, 0);
});

test("the exact environmental profile remains ready without a shared enablement and honors explicit denial", async () => {
  delete configs.copilot.providers.enabled;
  let report = await service.readiness(request);
  assert.equal(report.summary.openAiEnvironmentalAssessmentConfigured, true);

  configs.copilot.providers.enabled = false;
  report = await service.readiness(request);
  assert.equal(report.summary.openAiEnvironmentalAssessmentConfigured, false);
  assert.equal(report.summary.imageAnalysisConfigured, true);
  assert.equal(transportCalls, 0);
});

test("assessment readiness uses the routed active Core Impact profile when the runtime omits provider selection", async () => {
  const core = require("../data/core-v001/records/waste/eWasteImpactProfileData");
  const chain = require("../config/properties").wasteImpact.providerProfiles.eWasteEnvironmentalAssessment;
  const profile = Object.values(core).find(item => item.code === chain.storedProfile.code);
  delete configs.wasteImpact.calculation.providerProfile;
  configs.wasteImpact.providerProfiles.eWasteEnvironmentalAssessment = chain;
  let active = true;
  global.SERVICE.DefaultWastePersistenceService.list = async (schema, routed, query, limit) => {
    assert.equal(schema, "wasteImpactProfile");
    assert.equal(query.code, profile.code);
    assert.equal(limit, 2);
    return routed.authData.tenant === request.authData.tenant ? [{ ...profile, active }] : [];
  };
  const ready = await service.environmentalAssessmentReadiness(request);
  assert.equal(ready.configured, true);
  const otherTenant = await service.environmentalAssessmentReadiness({ authData: { tenant: "another-tenant" } });
  assert.equal(otherTenant.configured, false);
  active = false;
  const retired = await service.environmentalAssessmentReadiness(request);
  assert.equal(retired.configured, false);
  assert(retired.blockers.some(({ code }) => code === "EWASTE_OPENAI_ASSESSMENT_PROFILE_MISSING"));
  assert.equal(transportCalls, 0);
});

test("photo credentials and strict-schema admission are specific to the selected photo adapter", async () => {
  configs.credentials["photo.test"].status = "DISABLED";
  let report = await service.readiness(request);
  assert.equal(report.summary.imageAnalysisConfigured, false);
  assert.equal(report.summary.openAiEnvironmentalAssessmentConfigured, true);
  assert(report.blockers.some(({ code }) => code === "EWASTE_IMAGE_CREDENTIAL_MISSING"));

  configs.credentials["photo.test"].status = "CONFIGURED";
  configs.copilot.providers.adapters.vision.capabilities.strictResponseSchema = false;
  report = await service.readiness(request);
  assert.equal(report.summary.imageAnalysisConfigured, false);
  assert.equal(report.summary.openAiEnvironmentalAssessmentConfigured, true);
  assert(report.blockers.some(({ code }) => code === "EWASTE_IMAGE_PROVIDER_NOT_CONFIGURED"));
  assert.equal(transportCalls, 0);
});

test("photo readiness inspects the same tenant policy as the runtime photo invocation", async () => {
  const tenantConfigs = {
    ...configs,
    wasteSubmission: {
      ...configs.wasteSubmission,
      metadataSuggestion: { ...configs.wasteSubmission.metadataSuggestion, enabled: false },
    },
  };
  global.CONFIG.get = (key, tenant) => (tenant === "dedicated" ? tenantConfigs : configs)[key];
  const report = await service.readiness({ tenant: "dedicated", authData: { ...request.authData, tenant: "dedicated" } });
  assert.equal(report.summary.imageAnalysisConfigured, false);
  assert.equal(report.summary.openAiEnvironmentalAssessmentConfigured, true);
  assert.equal((await service.readiness(request)).summary.imageAnalysisConfigured, true);
  assert.equal(transportCalls, 0);
});

test("implemented inspection and configured durations never imply retention approval or scheduled cleanup readiness", async () => {
  SERVICE.DefaultEWasteDraftMediaRetentionService = require("../src/service/defaultEWasteDraftMediaRetentionService");
  configs.eWaste.acceptanceReadiness.draftMedia.cleanup = {
    enabled: true, executionEnabled: true, deletionEnabled: true,
    retention: { abandonedDraftMs: 1000, rejectedSubmissionMs: 1000, replacedDraftMediaMs: 1000 },
  };
  const report = (await service.readiness(request)), cleanup = report.summary.draftMediaCleanup;
  assert.equal(report.businessStatus, "NEEDS_ATTENTION");
  assert.equal(cleanup.ownerInspectionCapabilityAvailable, true);
  assert.equal(cleanup.ownerCleanupCapabilityAvailable, false);
  assert.equal(cleanup.retentionPolicyConfigured, true);
  assert.equal(cleanup.retentionApprovalStatus, "NOT_ESTABLISHED");
  assert.equal(cleanup.schedulerActivationStatus, "UNKNOWN_NOT_PROVISIONED_BY_EWASTE");
  assert.equal(cleanup.deletionEnabled, false);
  assert(report.blockers.some(blocker => blocker.code === "EWASTE_DRAFT_MEDIA_RETENTION_DECISION_REQUIRED"));
  assert(report.blockers.some(blocker => blocker.code === "EWASTE_DRAFT_MEDIA_CLEANUP_CONTRACT_UNQUALIFIED"));
});

test("surfaces Telegram/Profile mapping gaps as owner readiness blockers", async () => {
  profileInspection = { status: "MISSING", credentialReadinessStatus: "NOT_INSPECTED" };
  const report = await service.readiness(request);
  assert.equal(report.businessStatus, "NEEDS_ATTENTION");
  assert(report.blockers.some(blocker => blocker.code === "PROFILE_EXTERNAL_APPLICATION_MISSING"));
  assert.equal(report.summary.customerAccountLinkReady, false);
  assert(report.blockers.every(blocker => blocker.ownerType === "EWASTE_ACCEPTANCE"));
});

test("split-runtime readiness does not require or inspect a Waste-local Telegram credential", async () => {
  delete SERVICE.DefaultExternalIdentityService;
  Object.defineProperty(configs, "profileExternalIdentity", { get() { throw new Error("Remote owner configuration must not be inspected"); } });
  Object.defineProperty(configs, "runtimeConfiguration", { get() { throw new Error("Remote credentials must not be inspected"); } });
  const channel = await service.channelReadiness(request);
  assert.equal(channel.configured, false);
  assert.equal(channel.channelPolicyConfigured, true);
  assert.equal(channel.profileOwnerReadinessStatus, "REMOTE_OWNER_NOT_INSPECTED");
  assert.equal(channel.credentialReadinessStatus, "REMOTE_OWNER_NOT_INSPECTED");
  assert.equal(channel.profileApplicationConfigured, null);
  assert.equal(channel.credentialReferenceConfigured, null);
  assert.deepEqual(channel.blockers.map(item => item.code), ["EWASTE_PROFILE_OWNER_READINESS_UNKNOWN"]);
});

for (const remote of [false, true]) {
  test(`${remote ? "remote" : "local"} Profile readiness rejects the same invalid seamlessSignIn values as channel admission`, async () => {
    const authentication = require("../src/service/defaultEWasteChannelAuthenticationService");
    global.CLASSES = { NodicsError: class extends Error {
      constructor(code) { super(code); this.code = code; }
    } };
    if (remote) {
      delete SERVICE.DefaultExternalIdentityService;
      }
    for (const value of [undefined, null, 0, 1, "true", "false", {}, []]) {
      configs.eWaste.channelAuthentication.channels.TELEGRAM.seamlessSignIn = value;
      await assert.rejects(authentication.policy(request, "TELEGRAM"), { code: "ERR_EWASTE_CHANNEL_UNAVAILABLE" });
      const channel = await service.channelReadiness(request);
      assert.equal(channel.channelPolicyConfigured, false);
      assert.equal(channel.configured, false);
      assert(channel.blockers.some(item => item.code === "EWASTE_TELEGRAM_CHANNEL_POLICY_INVALID"));
      assert.equal((await service.readiness(request)).summary.telegramChannelPolicyConfigured, false);
      if (remote) assert.equal(channel.profileOwnerReadinessStatus, "REMOTE_OWNER_NOT_INSPECTED");
    }
  });

  test(`${remote ? "remote" : "local"} Profile readiness accepts both existing boolean seamlessSignIn modes`, async () => {
    const authentication = require("../src/service/defaultEWasteChannelAuthenticationService");
    if (remote) {
      delete SERVICE.DefaultExternalIdentityService;
      }
    for (const value of [true, false]) {
      configs.eWaste.channelAuthentication.channels.TELEGRAM.seamlessSignIn = value;
      assert.equal((await authentication.policy(request, "TELEGRAM")).seamlessSignIn, value);
      const channel = await service.channelReadiness(request);
      assert.equal(channel.channelPolicyConfigured, true);
      assert.equal(channel.configured, !remote);
      assert.equal(channel.blockers.some(item => item.code === "EWASTE_TELEGRAM_CHANNEL_POLICY_INVALID"), false);
      assert.equal((await service.readiness(request)).summary.telegramChannelPolicyConfigured, true);
    }
  });
}

test("local readiness delegates to Profile with the authenticated enterprise and tenant", async () => {
  const scopes = [];
  const scopedRequest = { ...request, entCode: "untrusted-enterprise", tenant: "untrusted-tenant" };
  Object.defineProperty(configs, "profileExternalIdentity", { get() { throw new Error("Profile owns enrollments"); } });
  delete configs.eWaste.channelAuthentication.channels.TELEGRAM.applicationCode;
  configs.eWaste.application = { projectModuleName: "circa.ewaste", telegramIdentity: { provider: "TELEGRAM" } };
  SERVICE.DefaultExternalIdentityService.inspectApplication = async (...scope) => {
    scopes.push(scope);
    return profileInspection;
  };
  const channel = await service.channelReadiness(scopedRequest);
  assert.equal(channel.configured, true);
  assert.equal(channel.applicationCode, "circa.ewaste");
  assert.equal(channel.credentialReadinessStatus, "CONFIGURED");
  assert.deepEqual(scopes, [["circa.ewaste", "default", "default", "TELEGRAM"]]);
});

test("missing local credentials and unavailable inspection remain distinct and never imply readiness", async () => {
  profileInspection.credentialReadinessStatus = "UNCONFIGURED";
  let channel = await service.channelReadiness(request);
  assert.equal(channel.credentialReadinessStatus, "UNCONFIGURED");
  assert(channel.blockers.some(item => item.code === "TELEGRAM_BOT_CREDENTIAL_MISSING"));
  SERVICE.DefaultExternalIdentityService.inspectApplication = async () => {
    throw new Error("private-resolver-diagnostic");
  };
  channel = await service.channelReadiness(request);
  assert.equal(channel.configured, false);
  assert.equal(channel.credentialReadinessStatus, "INSPECTION_UNAVAILABLE");
  assert(channel.blockers.some(item => item.code === "EWASTE_PROFILE_OWNER_READINESS_UNKNOWN"));
  assert.equal(JSON.stringify(channel).includes("private-resolver-diagnostic"), false);
});

test("revoked and provider-mismatched Profile enrollments block readiness", async () => {
  for (const [status, blockerCode] of [
    ["DISABLED", "PROFILE_EXTERNAL_IDENTITY_DISABLED"],
    ["PROVIDER_MISMATCH", "PROFILE_EXTERNAL_PROVIDER_MISMATCH"],
  ]) {
    profileInspection = { status, credentialReadinessStatus: "NOT_INSPECTED" };
    const channel = await service.channelReadiness(request);
    assert.equal(channel.configured, false);
    assert.equal(channel.profileApplicationConfigured, false);
    assert(channel.blockers.some(item => item.code === blockerCode));
  }
});

test("reports image/manual-fallback and scenario dependencies without calling providers", async () => {
  delete process.env.NODICS_TEST_EWASTE_ASSESSMENT_KEY;
  configs.wasteSubmission.metadataSuggestion.manualReviewFallback = false;
  configs.copilot.providers.adapters.openai.enabled = false;
  delete global.SERVICE.DefaultWasteVerificationOperationService;
  const report = await service.readiness(request);
  assert.equal(report.businessStatus, "BLOCKED");
  assert(report.blockers.some(blocker => blocker.code === "EWASTE_IMAGE_MANUAL_FALLBACK_MISSING"));
  assert(report.blockers.some(blocker => blocker.code === "EWASTE_OPENAI_ADAPTER_DISABLED"));
  assert(report.blockers.some(blocker => blocker.code === "EWASTE_ACCEPT_REJECT_SERVICE_UNAVAILABLE"
    && blocker.severity === "BLOCKED"));
});

test("reports independent accept and reject selections against their shared prerequisites", async () => {
  const policy = configs.eWaste.acceptanceReadiness;
  delete policy.scenarios;
  assert.equal(service.scenarioReadiness().acceptScenarioReady, true);
  assert.equal(service.scenarioReadiness().rejectScenarioReady, true);
  for (const name of ["accept", "reject"]) {
    const other = name === "accept" ? "reject" : "accept";
    for (const denied of [false, "true"]) {
      policy.scenarios = { [name]: { enabled: denied } };
      const diagnostic = await service.readiness(request);
      assert.equal(diagnostic.summary[name + "ScenarioReady"], false);
      assert.equal(diagnostic.summary[other + "ScenarioReady"], true);
      assert(diagnostic.blockers.some(item => item.code === "EWASTE_" + name.toUpperCase() + "_SCENARIO_DISABLED"));
    }
  }
  delete policy.scenarios;
  delete SERVICE.DefaultEWasteRewardAssessmentOperationService;
  const unavailable = service.scenarioReadiness();
  assert.equal(unavailable.acceptScenarioReady, false);
  assert.equal(unavailable.rejectScenarioReady, false);
});

test("queue readers, revoked operators and changed Enterprise or tenant cannot inspect technical readiness", async () => {
  global.CLASSES = { NodicsError: class extends Error {
    constructor(code, message) { super(message); this.code = code; }
  } };
  for (const change of [{ userGroups: ["wasteEnterpriseAdministratorUserGroup"] }, { tokenType: "service" },
    { permissions: [] }, { tenant: "other" }, { enterpriseCode: "other" }])
    await assert.rejects(service.readiness({ ...request, authData: { ...request.authData, ...change } }), { code: "ERR_AUTH_00003" });
});
