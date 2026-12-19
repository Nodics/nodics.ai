/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module backoffice/test/backofficeDurableRepairEvidence.test
 * @description Exercises replay of durable repair evidence and refusal when the original intent changes.
 * @layer test
 * @owner backoffice
 * @override Extend the backoffice test fixtures and expectations when this owner contract changes.
 */

/* Nodics - Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
const definition = require("../src/service/operations/defaultBackofficeOperationalReadinessService");
const harness = require("./support/repairEvidenceHarness");
const properties = require("../config/properties");
global.CLASSES = { NodicsError: class extends Error { constructor(code, message) { super(message || code); this.code = code; } } };
global.CONFIG = { get: key => properties[key] };
const request = (key = "repair-original-key", overrides = {}) => ({
  tenant: "tenant-a", authData: { principalType: "human", tokenType: "access", loginId: "admin", tenant: "tenant-a" },
  readinessRepair: { idempotencyKey: key, dryRun: false, operation: "owner.repair", action: "REPAIR",
    ownerModule: "testOwner", available: true, eligibility: "MANUAL", correlationId: "review-1",
    targetIdentifiers: { sourceCode: "record-1" }, context: { expectedVersion: "1" }, ...overrides }
});
function setup() {
  const h = harness();
  global.SERVICE = h.services;
  const owner = { calls: 0, authorized: true, confirmed: false,
    authorizeRepair: async function () { if (!this.authorized) throw new CLASSES.NodicsError("ERR_AUTH_00003"); return true; },
    repairCapability: () => ({ available: true, supportedOperations: [{ operation: "owner.repair", action: "REPAIR" }] }),
    result: () => ({ completionVerified: true, state: "COMPLETED", changedCount: 1, evidenceReference: "owner-receipt-1" }),
    executeRepair: async function () { this.calls++; this.confirmed = true; return this.result(); },
    reconcileRepair: async function () { return this.confirmed ? this.result() : undefined; }
  };
  const fresh = () => {
    const dispatcher = Object.assign({}, definition, { _repairProviderRegistry: Object.create(null),
      _repairProviderCapabilityCache: Object.create(null), _repairAttempts: [],
      _repairTelemetry: { registered: 0, providerRefreshes: 0, executed: 0, completed: 0, failed: 0, blocked: 0, dryRuns: 0 } });
    dispatcher.registerRepairProvider("testOwner", owner);
    return dispatcher;
  };
  return { h, owner, fresh, dispatcher: fresh() };
}
test("restart replays the same verified receipt, while changed intent and revoked owner permission are denied", async () => {
  const { h, owner, fresh, dispatcher } = setup();
  const first = await dispatcher.executeRepair(request());
  assert.equal(first.receipt.durable, true);
  h.restart();
  const replay = await fresh().executeRepair(request());
  assert.equal(replay.receipt.receiptCode, first.receipt.receiptCode);
  assert.equal(replay.idempotentReplay, true); assert.equal(owner.calls, 1);
  await assert.rejects(fresh().executeRepair(request(undefined, { context: { expectedVersion: "2" } })), { code: "ERR_BOF_00102" });
  owner.authorized = false;
  await assert.rejects(fresh().executeRepair(request()), { code: "ERR_AUTH_00003" });
  assert.equal(owner.calls, 1);
});
test("competing identities share one target fence, without cross-actor receipt reuse", async () => {
  const { owner, dispatcher } = setup();
  let started, release;
  const began = new Promise(resolve => { started = resolve; });
  const wait = new Promise(resolve => { release = resolve; });
  owner.executeRepair = async function () { this.calls++; started(); await wait; return this.result(); };
  const first = dispatcher.executeRepair(request());
  await began;
  const other = request("repair-competing-key"); other.authData.loginId = "second";
  assert.equal((await dispatcher.executeRepair(other)).state, "REPAIR_LOCKED");
  release(); await first;
  assert.equal(owner.calls, 1);
});
test("uncertain dispatch survives restart and closes only from exact owner evidence without a second execution", async () => {
  const { h, owner, fresh, dispatcher } = setup();
  owner.executeRepair = async function () { this.calls++; this.confirmed = true; throw new Error("lost owner acknowledgement"); };
  const pending = await dispatcher.executeRepair(request());
  assert.equal(pending.state, "RECONCILIATION_REQUIRED"); assert.equal(pending.retryPolicy.safeToRetry, false);
  h.restart();
  assert.equal((await fresh().executeRepair(request("repair-competing-key"))).state, "REPAIR_LOCKED");
  const recovered = await fresh().executeRepair(request());
  assert.equal(recovered.state, "COMPLETED"); assert.equal(recovered.receipt.durable, true);
  assert.equal(owner.calls, 1); assert.equal(h.state.receipt.size, 1);
});
test("unverified owner result stays fenced across restart and malformed transaction capability fails closed", async () => {
  const { h, owner, fresh, dispatcher } = setup();
  owner.executeRepair = async function () { this.calls++; return { state: "COMPLETED" }; };
  const pending = await dispatcher.executeRepair(request());
  assert.equal(pending.state, "RECONCILIATION_REQUIRED");
  h.restart(); assert.equal((await fresh().executeRepair(request())).state, "RECONCILIATION_REQUIRED");
  assert.equal(owner.calls, 1);
  SERVICE.DefaultDatabaseTransactionService.capabilities = () => ({ multiRecordAtomic: false });
  await assert.rejects(fresh().executeRepair(request("another-target-key", { targetIdentifiers: { sourceCode: "record-2" } })), { code: "ERR_BOF_00101" });
});
test("lost claim acknowledgement is resolved before a single conditional dispatch and tenant mismatch is denied", async () => {
  const { h, owner, dispatcher } = setup();
  h.state.failAcknowledgement = true;
  assert.equal((await dispatcher.executeRepair(request())).state, "COMPLETED");
  assert.equal(owner.calls, 1);
  const foreign = request(); foreign.tenant = "tenant-b";
  await assert.rejects(dispatcher.executeRepair(foreign), { code: "ERR_AUTH_00003" });
});
test("generic batch execution stays refused without invoking the provider", async () => {
  const { owner, dispatcher } = setup();
  assert.equal((await dispatcher.executeRepair(request(undefined, { batch: true }))).state, "BATCH_EXECUTION_DISABLED");
  assert.equal(owner.calls, 0);
});

test("generated receipt and target schemas admit only side-effect-free managed transactions", () => {
  const schemas = require("../src/schemas/schemas").backoffice;
  const transactions = require("../../../../nodics.foundation/modules/nDatabase/database/src/service/transaction/defaultDatabaseTransactionService");
  for (const name of ["backofficeRepairReceipt", "backofficeRepairTarget"]) {
    const schema = schemas[name];
    assert.equal(transactions.assertSchemaEligible({ rawSchema: schema }), true);
    assert.deepEqual(schema.backoffice.concurrency, { managed: true, field: "revision" });
    assert.equal(schema.router.enabled, false);
    assert.equal(schema.definition.revision.default, 1);
  }
});

test("repair evidence must confirm the original generated receipt, lock and revision before dispatch", async () => {
  const { h, owner } = setup();
  const evidence = h.services.DefaultBackofficeRepairEvidenceService;
  const store = h.services.DefaultBackofficeRepairReceiptService;
  const input = request();
  const scope = evidence.scope(input, input.readinessRepair);
  const row = { code: scope.code, scopeKey: scope.scopeKey, requestHash: scope.requestHash, revision: 1 };
  for (const response of [
    { code: "SUC_FIND_00000", count: 1, failed: true, result: [row] },
    { code: "SUC_FIND_00000", count: 1, result: [{ ...row, tenant: "foreign" }] },
    { code: "SUC_FIND_00000", count: 1, result: [{ ...row, scopeKey: "foreign" }] },
    { code: "SUC_UPD_00000", result: [row] },
  ]) {
    store.get = async () => response;
    await assert.rejects(evidence.read(scope, "receipt"), { code: "ERR_BOF_00101" });
  }
  store.save = async () => ({ code: "SUC_SAVE_00000", result: { ...row, requestHash: "foreign" } });
  await assert.rejects(evidence.create(scope, "receipt", row), { code: "ERR_BOF_00101" });
  store.update = async () => ({ code: "SUC_UPD_00000", result: { acknowledged: false, matchedCount: 1, modifiedCount: 1 } });
  await assert.rejects(evidence.update(scope, "receipt", row, { status: "RUNNING" }), { code: "ERR_BOF_00102" });
  assert.equal(owner.calls, 0);
});

test("unconfirmed, contradictory and foreign replies cannot release the original target", async () => {
  for (const change of [{ state: "RUNNING" }, { blockersRemaining: 1 }, { failed: true }, { evidenceReference: " " },
    { idempotencyKey: "another-key" }, { targetIdentifiers: { sourceCode: "another-source" } }]) {
    const { owner, dispatcher, fresh } = setup();
    const original = owner.result;
    owner.result = () => ({ ...original(), ...change });
    assert.equal((await dispatcher.executeRepair(request())).state, "RECONCILIATION_REQUIRED");
    assert.equal((await fresh().executeRepair(request())).state, "RECONCILIATION_REQUIRED");
    assert.equal((await fresh().executeRepair(request("second-key"))).state, "REPAIR_LOCKED");
    owner.result = original;
    assert.equal((await fresh().executeRepair(request())).state, "COMPLETED");
    assert.equal(owner.calls, 1);
  }
});

test("failed completion persistence retains the claim and replay checks the stored target", async () => {
  const { owner, h, dispatcher, fresh } = setup();
  const store = h.services.DefaultBackofficeRepairReceiptService, update = store.update;
  store.update = input => input.model.status === "COMPLETED" ? Promise.reject(new Error("write unavailable")) : update(input);
  await assert.rejects(dispatcher.executeRepair(request()), { code: "ERR_BOF_00101" });
  h.restart();
  assert.equal((await fresh().executeRepair(request("different-key"))).state, "REPAIR_LOCKED");
  store.update = update;
  const result = await fresh().executeRepair(request());
  h.state.receipt.get(result.receipt.receiptCode).result.receipt.targetIdentifiers.sourceCode = "wrong";
  const claim = { scope: { code: result.receipt.receiptCode } };
  const completed = { ...h.services.DefaultBackofficeRepairEvidenceService, read: async () => h.state.receipt.get(claim.scope.code),
    transaction: async (_scope, work) => work({}) };
  await assert.rejects(completed.uncertain(claim), { code: "ERR_BOF_00101" });
  await assert.rejects(completed.finish(claim, result), { code: "ERR_BOF_00101" });
  await assert.rejects(fresh().executeRepair(request()), { code: "ERR_BOF_00101" });
  assert.equal(owner.calls, 1);
});

test("replacing a repair provider invalidates all capability observations for that owner", () => {
  const { dispatcher, owner } = setup();
  for (const action of ["REPAIR", "INSPECT"]) {
    const input = request(undefined, { action }).readinessRepair;
    assert.equal(dispatcher.repairProviderCapability(owner, input).available, true);
  }
  dispatcher.unregisterRepairProvider("testOwner");
  assert.equal(Object.keys(dispatcher._repairProviderCapabilityCache).length, 0);
  owner.repairCapability = () => ({ available: false });
  dispatcher.registerRepairProvider("testOwner", owner);
  assert.equal(dispatcher.repairProviderCapability(owner, request().readinessRepair).available, false);
});

test("a changed provider, target or permission during claim cannot dispatch a repair", async () => {
  for (const change of ["provider", "permission", "target", "selector", "capability"]) {
    const { dispatcher, owner } = setup();
    const evidence = SERVICE.DefaultBackofficeRepairEvidenceService;
    const original = evidence.claim;
    const input = request();
    SERVICE.DefaultBackofficeRepairEvidenceService = { ...evidence, async claim(req, repair) {
      const result = await original.call(evidence, req, repair);
      if (change === "provider") dispatcher.unregisterRepairProvider("testOwner");
      if (change === "permission") owner.authorized = false;
      if (change === "target") repair.targetIdentifiers.sourceCode = "other";
      if (change === "selector") input.readinessRepair.action = "other";
      if (change === "capability") owner.repairCapability = () => ({ available: false });
      return result;
    } };
    await assert.rejects(dispatcher.executeRepair(input), error =>
      error.code === "ERR_AUTH_00003" || error.code === "ERR_BOF_00101");
    assert.equal(owner.calls, 0);
  }
});

test("provider withdrawn while durable dispatch is acknowledged stays fenced", async () => {
  const { dispatcher, owner } = setup();
  const evidence = SERVICE.DefaultBackofficeRepairEvidenceService;
  SERVICE.DefaultBackofficeRepairEvidenceService = { ...evidence, async dispatch(claim) {
    const result = await evidence.dispatch(claim);
    owner.repairCapability = () => ({ available: false });
    return result;
  } };
  const result = await dispatcher.executeRepair(request());
  assert.equal(result.state, "RECONCILIATION_REQUIRED");
  assert.equal(owner.calls, 0);
});

test("incident and signed Enterprise changes never replay or re-dispatch an existing repair", async () => {
  const { owner, dispatcher } = setup();
  const incident = (ent, blockerCode) => {
    const input = request("repair-one-incident", {blockerCode});
    input.authData.entCode = ent;
    return input;
  };
  await dispatcher.executeRepair(incident("A", "FIRST"));
  await assert.rejects(dispatcher.executeRepair(incident("B", "FIRST")));
  await assert.rejects(dispatcher.executeRepair(incident("A", "OTHER")));
  assert.equal(owner.calls, 1);
  assert.equal((await dispatcher.executeRepair(incident("A", "FIRST"))).idempotentReplay, true);
  const projected = dispatcher.normalizeRepairResult({dryRun: true, preview: {changedCount: 99}}, {});
  assert.equal(projected.preview.changedCount, undefined);
});

test("proposal is validated before lock, but completed receipts replay without a second source write", async () => {
  const { owner, dispatcher } = setup();
  let current = false;
  owner.checkProposal = async () => { if (!current) throw new Error("changed"); };
  await assert.rejects(dispatcher.executeRepair(request()), /changed/);
  current = true;
  const first = await dispatcher.executeRepair(request("second-key"));
  current = false;
  const replay = await dispatcher.executeRepair(request("second-key"));
  assert.equal(replay.receipt.executionCode, first.receipt.executionCode);
  assert.equal(owner.calls, 1);
});
