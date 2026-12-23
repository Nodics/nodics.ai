/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics. Copyright (c) 2026. Governed by the root LICENSE. */
"use strict";
/**
 * @module commsApi/test/communicationIntegrationAuthority
 * @description Covers signed source-module admission, tenant/permission refusal, private intent retry
 *   isolation and effective later-layer facade overrides.
 * @layer test
 * @owner commsApi
 * @override Extend the commsApi test fixtures and expectations when this owner contract changes.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const facade = require("../src/facade/defaultCommunicationApiFacade");
const controller = require("../src/controller/defaultCommunicationApiController");
const runtime = require("../../commsCore/src/service/defaultCommunicationRuntimeService");
const intentCode = "COMM_" + "a".repeat(64);
let effects, reads, intents;

function request(sourceModule = "profile") {
  return {
    tenant: "test",
    intentCode,
    authData: {
      tokenType: "service",
      principalType: "service",
      serviceId: "platform-runtime",
      tenant: "test",
      permissions: ["communication.request"],
      modules: ["commsApi", "profile"],
    },
    payload: { sourceModule },
  };
}

test.beforeEach(() => {
  effects = [];
  reads = 0;
  intents = [{ code: intentCode, sourceModule: "profile" }];
  global.CLASSES = {
    NodicsError: class extends Error {
      constructor(code) {
        super(code);
        this.code = code;
      }
    },
  };
  global.CONFIG = {
    get: (key) =>
      key === "communication"
        ? {}
        : { projections: { operation: ["intentCode", "status"] } },
  };
  global.SERVICE = {
    DefaultRuntimeReceiverApprovalService: require("../../commsCore/test/helpers/communicationReceiverFixture").receiver({ intentSources: ["profile", "order"] }),
    DefaultLoggerService: { hasPrivateCaptureProtection: () => true },
    DefaultCommunicationRuntimeService: {
      sourceApproval: runtime.sourceApproval,
      request: async (r, command) => {
        effects.push(["request", command.sourceModule, r.tenant]);
        return { intentCode, status: "QUEUED" };
      },
      list: async (schema, r, query, limit) => {
        reads++;
        assert.equal(schema, "CommsIntent");
        assert.equal(r.tenant, "test");
        assert.deepEqual(query, { code: intentCode });
        assert.equal(limit, 2);
        return structuredClone(intents);
      },
      resolveUncertain: async () => {
        effects.push(["resolve"]);
        return { intentCode, status: "DELIVERED" };
      },
    },
    DefaultCommunicationOperationsService: {
      retry: async () => {
        effects.push(["retry"]);
        return { intentCode, status: "RETRY_PENDING", private: "hidden" };
      },
    },
  };
});

test("a stale property cannot replace a missing Communication owner or decision service", async () => {
  CONFIG.get = () => ({ trustedSourceModules: ["profile"] });
  delete SERVICE.DefaultRuntimeReceiverApprovalService;
  await assert.rejects(facade.requestCommunication(request()), /ERR_COMMS_INTEGRATION_CONTEXT/);
  delete SERVICE.DefaultCommunicationRuntimeService.sourceApproval;
  assert.throws(() => facade.requestCommunication(request()), /ERR_COMMS_INTEGRATION_CONTEXT/);
  assert.deepEqual(effects, []);
});

test("owner-selected and signed source authority admits one private request", async () => {
  assert.equal((await facade.requestCommunication(request())).status, "QUEUED");
  assert.deepEqual(effects, [["request", "profile", "test"]]);
});

test("configured source names cannot impersonate another signed module", () => {
  assert.throws(
    () => facade.requestCommunication(request("order")),
    /ERR_COMMS_INTEGRATION_CONTEXT/,
  );
  assert.deepEqual(effects, []);
});

test("stored receiver selection is separate from signed source admission", async () => {
  const owner = SERVICE.DefaultCommunicationRuntimeService;
  let allowed = true;
  owner.sourceApproval = async (original, source, scope) => {
    assert.equal(original.authData.tenant, "test");
    assert.equal(source, "profile");
    assert.equal(scope, "intentSources");
    return () => {
      if (!allowed) throw new Error("Revoked");
    };
  };
  assert.equal((await facade.requestCommunication(request())).status, "QUEUED");
  assert.throws(() => facade.requestCommunication(request("order")), /ERR_COMMS_INTEGRATION_CONTEXT/);
  allowed = false;
  await assert.rejects(facade.requestCommunication(request()), /ERR_COMMS_INTEGRATION_CONTEXT/);
  assert.deepEqual(effects, [["request", "profile", "test"]]);
});

test("human, missing module, wildcard-only permission and tenant drift reject before effects", () => {
  for (const change of [
    { principalType: "human" },
    { tokenType: "human" },
    { modules: ["profile"] },
    { permissions: ["*"] },
    { tenant: "other" },
  ]) {
    const r = request();
    Object.assign(r.authData, change);
    assert.throws(
      () => facade.requestCommunication(r),
      /ERR_COMMS_INTEGRATION_CONTEXT/,
    );
  }
  assert.deepEqual(effects, []);
});

test("body authority and absent source never authorize requests", () => {
  const r = request();
  delete r.payload.sourceModule;
  r.payload.authData = request().authData;
  assert.throws(() => facade.requestCommunication(r), /CONTEXT/);
  assert.deepEqual(effects, []);
});

test("retry and resolution authorize the stored source, never a caller-selected source", async () => {
  const r = request();
  r.payload = {};
  assert.deepEqual(await facade.retryDelivery(r), {
    intentCode,
    status: "RETRY_PENDING",
  });
  await facade.resolveDelivery(r);
  assert.equal(reads, 2);
  assert.deepEqual(effects, [["retry"], ["resolve"]]);
});

test("another source's stored intent cannot be retried or resolved", async () => {
  intents[0].sourceModule = "order";
  const r = request();
  r.payload = {};
  await assert.rejects(facade.retryDelivery(r), /CONTEXT/);
  await assert.rejects(facade.resolveDelivery(r), /CONTEXT/);
  assert.deepEqual(effects, []);
});

function resolutionRequest() {
  const r = request();
  r.authData.modules = ["commsApi", "eWaste"];
  r.httpRequest = {
    params: { intentCode },
    body: {
      sourceModule: "eWaste", sourceCode: "WST_TEST",
      action: "AUTHORIZE_RESEND", confirmed: true, expectedRevision: 4,
      reason: "Original delivery remains uncertain; authorize one retry.",
      operatorRef: { module: "profile", schema: "employee", code: "reviewer" },
    },
  };
  intents = [{ code: intentCode, sourceModule: "eWaste", sourceCode: "WST_TEST",
    status: "UNCERTAIN", revision: 4, attempt: 1 }];
  CONFIG.get = () => ({ maximumAttempts: 3 });
  SERVICE.DefaultRuntimeReceiverApprovalService = require("../../commsCore/test/helpers/communicationReceiverFixture").receiver({ intentSources: ["eWaste", "profile"] });
  SERVICE.DefaultLoggerService.assertSensitiveRequest = () => {};
  SERVICE.DefaultCommunicationCoreService = require("../../commsCore/src/service/defaultCommunicationCoreService");
  global.FACADE = { DefaultCommunicationApiFacade: facade };
  Object.assign(SERVICE.DefaultCommunicationRuntimeService, {
    resolveUncertain: runtime.resolveUncertain,
    context: runtime.context,
    read: async () => structuredClone(intents[0]),
    update: async (context, current, changes) => {
      effects.push(["resolve", changes]);
      return { ...current, ...changes, revision: current.revision + 1 };
    },
    project: (value) => value,
  });
  return r;
}

test("HTTP source-bound resolution preserves signed admission and real revision/confirmation guards without sending", async () => {
  const r = resolutionRequest();
  const result = await controller.resolveDelivery(r);
  assert.equal(result.data.status, "RETRY_PENDING");
  assert.equal(reads, 1);
  assert.equal(effects.length, 1);
  assert.equal(effects[0][1].reconciliation[0].reason, r.httpRequest.body.reason);
  assert.deepEqual(effects[0][1].reconciliation[0].operatorRef, r.httpRequest.body.operatorRef);
  assert.equal(effects[0][1].reconciliation[0].intentRevision, 4);
});

test("HTTP resolution refuses source binding drift, missing signed authority and incomplete binding before effects", async () => {
  for (const mutate of [
    (r) => { r.authData.modules = ["commsApi"]; },
    (r) => { r.authData.permissions = []; },
    (r) => { r.authData.tenant = "other"; },
    (r) => { r.authData.principalType = "human"; },
    (r) => { r.httpRequest.body.sourceCode = "WST_OTHER"; },
    () => { intents[0].sourceModule = "profile"; },
    (r) => { delete r.httpRequest.body.sourceCode; },
    (r) => { delete r.httpRequest.body.sourceModule; },
    (r) => { r.httpRequest.body.sourceModule = ["eWaste"]; },
    (r) => { r.httpRequest.body.sourceCode = { code: "WST_TEST" }; },
  ]) {
    const r = resolutionRequest();
    mutate(r);
    await assert.rejects(controller.resolveDelivery(r), /ERR_COMMS_INTEGRATION_(CONTEXT|INPUT)/);
    assert.deepEqual(effects, []);
  }
});

test("HTTP resolution preserves current-revision, confirmation, reason and operator requirements", async () => {
  for (const changes of [
    { expectedRevision: 3 }, { confirmed: false }, { reason: "" },
    { operatorRef: {} }, { action: "SEND" },
  ]) {
    const r = resolutionRequest();
    Object.assign(r.httpRequest.body, changes);
    await assert.rejects(controller.resolveDelivery(r), /ERR_COMMS_INTEGRATION_STORAGE/);
    assert.deepEqual(effects, []);
  }
});

test("unadmitted service cannot inspect private intents", async () => {
  const r = request();
  r.payload = {};
  r.authData.permissions = [];
  await assert.rejects(facade.retryDelivery(r), /CONTEXT/);
  assert.equal(reads, 0);
});

test("missing, duplicate or malformed intent identity cannot imply authority", async () => {
  const r = request();
  r.payload = {};
  for (const rows of [[], [intents[0], intents[0]], [{ code: intentCode }]]) {
    intents = rows;
    await assert.rejects(facade.retryDelivery(r), /CONTEXT/);
  }
  r.intentCode = "arbitrary";
  await assert.rejects(facade.resolveDelivery(r), /CONTEXT/);
  assert.deepEqual(effects, []);
});

test("failed private read never becomes absence or a retry grant", async () => {
  SERVICE.DefaultCommunicationRuntimeService.list = async () => {
    throw Error("owner unavailable");
  };
  const r = request();
  r.payload = {};
  await assert.rejects(facade.retryDelivery(r), /owner unavailable/);
  assert.deepEqual(effects, []);
});

test("later-layer source override participates in effective facade admission", () => {
  const effective = {
    ...facade,
    authorizeSource() {
      throw Error("deployment source restricted");
    },
  };
  assert.throws(
    () => effective.requestCommunication(request()),
    /deployment source restricted/,
  );
  assert.deepEqual(effects, []);
});
