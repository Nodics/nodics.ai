/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module eWaste/test/eWasteChannelAuthenticationContract @description Proves domain-owned channel entry, authenticated linking, trusted configuration and replaceable policy over Profile. @owner eWaste @layer test
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const { test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const service = require("../src/service/defaultEWasteChannelAuthenticationService");
const controller = require("../src/controller/defaultEWasteChannelAuthenticationController");
let config, calls, reply;
class OwnerError extends Error {
  constructor(input, message, code) {
    super(message || (typeof input === "string" ? input : input.message));
    this.code = code || input.code || input;
  }
}
const req = () => ({
  channel: "TELEGRAM",
  proof: "proof",
  entCode: "enterprise-a",
  tenant: "tenant-a",
  httpRequest: { headers: { origin: "http://localhost:5176" } },
});
beforeEach(() => {
  config = {
    channelAuthentication: {
      enabled: true,
      timeoutMs: 9000,
      channels: {
        TELEGRAM: {
          enabled: true,
          applicationCode: "configured-app",
          seamlessSignIn: true,
        },
      },
    },
  };
  calls = [];
  reply = { requiresProfileSession: false, handoffToken: "opaque-handoff" };
  global.CONFIG = { get: (key) => (key === "eWaste" ? config : undefined) };
  global.CLASSES = { NodicsError: OwnerError };
  global.SERVICE = {
    DefaultLoggerService: { ...require("../../../../../../nodics.foundation/modules/nConfig/src/service/DefaultLoggerService"),
      isRequestPrivacyQualified: () => true },
    DefaultEWasteChannelAuthenticationService: service,
    DefaultEWasteJourneyService: { readPolicy: async () => undefined },
    DefaultEWasteExperienceService: { unwrap: (x) => x.result },
    DefaultModuleService: {
      invokeModule: async (args) => {
        calls.push(args);
        return { result: reply };
      },
    },
  };
});
test("dedicated channel opt-out prevents the Profile handoff", async () => {
  CONFIG.get = (key, tenant) => key === "eWaste" && (tenant === req().tenant
    ? { ...config, channelAuthentication: { ...config.channelAuthentication, enabled: false } } : config);
  await assert.rejects(service.enter(req()), { code: "ERR_EWASTE_CHANNEL_UNAVAILABLE" });
  assert.equal(calls.length, 0);
});

test("entry requests Profile handoff using trusted application configuration and internal service identity", async () => {
  const result = await service.enter({
    ...req(),
    applicationCode: "attacker",
    authData: { principalType: "customer" },
    authorization: "Bearer caller",
  });
  assert.deepEqual(result, {
    contractVersion: 1,
    channel: "TELEGRAM",
    requiresAuthentication: false,
    handoffToken: "opaque-handoff",
  });
  assert.equal(calls[0].apiName, "/internal/external-identity/browser-handoff");
  assert.deepEqual(calls[0].requestBody, {
    applicationCode: "configured-app",
    proof: "proof",
  });
  assert.equal(calls[0].header.Authorization, undefined);
  assert.equal(calls[0].header.Origin, "http://localhost:5176");
  assert.equal(calls[0].maxAttempts, 1);
});
test("Telegram uses the application module with the same exact Profile proof scope", async () => {
  const telegram = config.channelAuthentication.channels.TELEGRAM;
  delete telegram.applicationCode;
  config.application = {
    code: "BUSINESS_APP",
    projectModuleName: "application-module",
    telegramIdentity: { provider: "TELEGRAM" },
  };
  await service.enter({ ...req(), applicationCode: "untrusted-app",
    authData: { tenant: "signed-tenant", entCode: "signed-enterprise" } });
  assert.deepEqual(calls[0].requestBody, { applicationCode: "application-module", proof: "proof" });
  assert.equal(calls[0].tenant, "signed-tenant");
  assert.equal(calls[0].header["X-Enterprise-Code"], "signed-enterprise");

  config.application.telegramIdentity.provider = "OTHER";
  await assert.rejects(service.enter(req()), { code: "ERR_EWASTE_CHANNEL_UNAVAILABLE" });
  config.application.telegramIdentity.provider = "TELEGRAM";
  telegram.applicationCode = null;
  await assert.rejects(service.enter(req()), { code: "ERR_EWASTE_CHANNEL_UNAVAILABLE" });
  assert.equal(calls.length, 1);
});
test("unlinked customer selects the shared account form without identity disclosure", async () => {
  reply = { requiresProfileSession: true, loginId: "must-not-project" };
  assert.deepEqual(await service.enter(req()), {
    contractVersion: 1,
    channel: "TELEGRAM",
    requiresAuthentication: true,
  });
});
test("later-layer policy disables seamless sign-in but still validates channel launch", async () => {
  config.channelAuthentication.channels.TELEGRAM.seamlessSignIn = false;
  reply = { contractVersion: 1, provider: "TELEGRAM", requiresProfileSession: true };
  assert.equal((await service.enter(req())).requiresAuthentication, true);
  assert.equal(calls[0].apiName, "/customer/external/launch");
});
test("scoped journey admission replaces legacy mode and revocation prevents a fallback", async () => {
  const decision = {
    active: true,
    channelAuthentication: { enabled: true, channels: { TELEGRAM: { enabled: true, seamlessSignIn: false } } },
  };
  SERVICE.DefaultEWasteJourneyService.readPolicy = async request => {
    assert.equal(request.tenant, "tenant-a");
    return decision;
  };
  reply = { contractVersion: 1, provider: "TELEGRAM", requiresProfileSession: true };
  assert.equal((await service.enter(req())).requiresAuthentication, true);
  assert.equal(calls[0].apiName, "/customer/external/launch");
  decision.active = false;
  await assert.rejects(service.enter(req()), { code: "ERR_EWASTE_CHANNEL_UNAVAILABLE" });
  assert.equal(calls.length, 1);
});

test("a policy change during handoff prevents release of the returned proof", async () => {
  const decision = {
    active: true,
    channelAuthentication: { enabled: true, channels: { TELEGRAM: { enabled: true, seamlessSignIn: true } } },
  };
  SERVICE.DefaultEWasteJourneyService.readPolicy = async () => decision;
  SERVICE.DefaultModuleService.invokeModule = async () => {
    decision.channelAuthentication.channels.TELEGRAM.enabled = false;
    return { result: reply };
  };
  await assert.rejects(service.enter(req()), { code: "ERR_EWASTE_CHANNEL_UNAVAILABLE" });
});

test("unknown, disabled and unconfigured channels cannot invoke Profile", async () => {
  await assert.rejects(service.enter({ ...req(), channel: "WHATSAPP" }), {
    code: "ERR_EWASTE_CHANNEL_UNAVAILABLE",
  });
  config.channelAuthentication.enabled = false;
  await assert.rejects(service.enter(req()), {
    code: "ERR_EWASTE_CHANNEL_UNAVAILABLE",
  });
  assert.equal(calls.length, 0);
});
test("link requires the authenticated customer bearer and forwards no body principal", async () => {
  await assert.rejects(service.link(req()), {
    code: "ERR_EWASTE_CHANNEL_IDENTITY",
  });
  reply = { linked: true, applicationCode: "configured-app" };
  const request = req();
  request.authData = {
    principalType: "customer",
    entCode: "enterprise-a",
    tenant: "tenant-a",
  };
  request.httpRequest.headers.authorization = "Bearer customer";
  assert.equal((await service.link(request)).linked, true);
  assert.equal(calls[0].header.Authorization, "Bearer customer");
  assert.equal(calls[0].requestBody.loginId, undefined);
});
test("Profile conflicts and proof failures propagate without a fallback session", async () => {
  SERVICE.DefaultModuleService.invokeModule = async () => {
    throw new OwnerError("ERR_PROFILE_EXTERNAL_CONFLICT");
  };
  await assert.rejects(service.enter(req()), {
    code: "ERR_EWASTE_CHANNEL_LINK_CONFLICT",
  });
});
test("controller allowlists route channel/proof and prevents response caching", async () => {
  let mapped, cache;
  SERVICE.DefaultEWasteChannelAuthenticationService = {
    enter: async (request) => {
      mapped = request;
      return { requiresAuthentication: true };
    },
  };
  const request = {
    entCode: "trusted",
    httpRequest: {
      params: { channel: "TELEGRAM" },
      body: {
        proof: "proof",
        channel: "EVIL",
        tenant: "evil",
        applicationCode: "evil",
      },
    },
    httpResponse: { setHeader: (key, value) => (cache = [key, value]) },
  };
  const logger = SERVICE.DefaultLoggerService;
  await assert.rejects(controller.enter(request), /capture protection/);
  assert.equal(mapped, undefined);
  const routes = require("../src/router/routers").eWaste.experience;
  for (const operation of ["channelAuthenticationEntry", "channelAuthenticationLink", "prepareSubmission", "replacePreparedPhoto", "createDraft"]) {
    assert.deepEqual(routes[operation].requestPrivacy, { sensitive: true });
    assert.equal(routes[operation].cache.enabled, false);
  }
  const response = await logger.runSensitiveOperation(request, () => controller.enter(request));
  assert.equal(logger.hasPrivateCaptureProtection(mapped), true);
  assert.equal(mapped.channel, "TELEGRAM");
  assert.equal(mapped.entCode, "trusted");
  assert.equal(mapped.applicationCode, undefined);
  assert.deepEqual(cache, ["Cache-Control", "no-store"]);
  assert.equal(response.data.requiresAuthentication, true);
});

test("remote proof and transport failures retain domain-owned HTTP error categories", async () => {
  for (const [remote, expected] of [
    ["ERR_PROFILE_EXTERNAL_ASSERTION", "ERR_EWASTE_CHANNEL_IDENTITY"],
    ["ERR_PROFILE_EXTERNAL_UNAVAILABLE", "ERR_EWASTE_CHANNEL_UNAVAILABLE"],
    ["ERR_PROFILE_TELEGRAM_CONFIGURATION_REQUIRED", "ERR_EWASTE_CHANNEL_CONFIGURATION_REQUIRED"],
    ["ETIMEDOUT", "ERR_EWASTE_CHANNEL_UNAVAILABLE"],
  ]) {
    SERVICE.DefaultModuleService.invokeModule = async () => {
      throw new OwnerError(remote);
    };
    await assert.rejects(service.enter(req()), { code: expected });
  }
});

test("actual Profile credential failure survives the remote public envelope as a safe domain configuration error", async () => {
  const telegram = require("../../../../../../nodics.platform/modules/profile/src/service/authentication/defaultTelegramIdentityProviderService");
  const profileDefinitions = require("../../../../../../nodics.platform/modules/profile/src/utils/statusDefinitions");
  const domainDefinitions = require("../src/utils/statusDefinitions");
  const response = require("../../../../../../nodics.foundation/modules/nRouter/src/service/handlers/response/defaultJsonResponseHandlerService");
  const NodicsError = require("../../../../../../nodics.foundation/modules/nCommon/src/lib/nodicsError");
  const previousGet = CONFIG.get;
  CONFIG.get = key => key === "defaultErrorCodes" ? { NodicsError: "ERR_SYS_00000" } : previousGet(key);
  SERVICE.DefaultStatusService = { get: code => profileDefinitions[code] || domainDefinitions[code] || { code: "500", message: "Error" } };
  CLASSES.NodicsError = NodicsError;
  SERVICE.DefaultModuleService.invokeModule = async () => {
    try { telegram.verify({ proof: "private-launch-proof", application: { credentialReference: "unconfigured-reference" }, policy: {} }); }
    catch (error) { throw response.publicError(error); }
  };
  await assert.rejects(service.enter(req()), error => {
    const envelope = response.publicError(error);
    assert.equal(envelope.code, "ERR_EWASTE_CHANNEL_CONFIGURATION_REQUIRED");
    assert.equal(envelope.responseCode, "503");
    assert.equal(JSON.stringify(envelope).includes("private-launch-proof"), false);
    assert.equal(JSON.stringify(envelope).includes("unconfigured-reference"), false);
    assert.equal(envelope.runtimeConfigurationStatus, undefined);
    return true;
  });
});

test("real Nodics error normalization preserves the local HTTP 409 status", async () => {
  const NodicsError = require("../../../../../../nodics.foundation/modules/nCommon/src/lib/nodicsError");
  const definitions = require("../src/utils/statusDefinitions");
  const previousGet = CONFIG.get;
  CONFIG.get = (key) =>
    key === "defaultErrorCodes"
      ? { NodicsError: "ERR_SYS_00000" }
      : previousGet(key);
  SERVICE.DefaultStatusService = {
    get: (code) => definitions[code] || { code: "500", message: "Error" },
  };
  CLASSES.NodicsError = NodicsError;
  SERVICE.DefaultModuleService.invokeModule = async () => {
    throw new OwnerError("ERR_PROFILE_EXTERNAL_CONFLICT");
  };
  await assert.rejects(
    service.enter(req()),
    (error) =>
      error.code === "ERR_EWASTE_CHANNEL_LINK_CONFLICT" &&
      error.responseCode === "409",
  );
});

test("channel controller delivers each result once and returns callback failures to the caller", async () => {
  const request = { httpRequest: { params: { channel: "TELEGRAM" } } };
  const observed = [];
  const handoffError = new Error("response handoff failed");
  SERVICE.DefaultEWasteChannelAuthenticationService = { enter: async () => "ready" };
  const logger = SERVICE.DefaultLoggerService;
  await assert.rejects(logger.runSensitiveOperation(request, () => controller.enter(request, (error, value) => {
    observed.push({ error, value });
    throw handoffError;
  })), error => error === handoffError);
  assert.deepEqual(observed, [{ error: null, value: { data: "ready" } }]);
  const sourceError = new Error("owner refused");
  SERVICE.DefaultEWasteChannelAuthenticationService.enter = async () => { throw sourceError; };
  await controller.enter(request, error => observed.push({ error }));
  assert.deepEqual(observed[1], { error: sourceError });
  assert.equal(observed.length, 2);
});


test("owner channel receipts stay bound to the original partition, application and customer link", async () => {
  const request = { ...req(), authorization: "Bearer fixture", authData: {
    principalType: "customer", tenant: req().tenant, enterpriseCode: req().entCode, externalIdentityLinkCode: "link" } };
  await assert.rejects(service.link({ ...request, authData: { ...request.authData, tenant: "" } }),
    { code: "ERR_EWASTE_CHANNEL_IDENTITY" });
  await assert.rejects(service.link({ ...request, authData: { ...request.authData, entCode: "other" } }),
    { code: "ERR_EWASTE_CHANNEL_IDENTITY" });
  assert.equal(calls.length, 0);
  reply = { linked: true, applicationCode: "other" };
  await assert.rejects(service.link(request), { code: "ERR_EWASTE_CHANNEL_IDENTITY" });
  reply = { provider: "TELEGRAM", applicationCode: "configured-app", providerSubject: "customer-subject",
    applicationSubject: "bot", identityLinkCode: "link", allowsWrite: false };
  assert.equal((await service.origin("proof", request, "TELEGRAM")).allowsWrite, false);
  reply.identityLinkCode = "different";
  await assert.rejects(service.origin("proof", request, "TELEGRAM"), { code: "ERR_EWASTE_CHANNEL_IDENTITY" });
  reply = { requiresProfileSession: false, handoffToken: "" };
  await assert.rejects(service.enter(req()), { code: "ERR_EWASTE_CHANNEL_IDENTITY" });
});
