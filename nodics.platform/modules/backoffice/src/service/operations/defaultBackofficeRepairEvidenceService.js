/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/*
    Nodics - Enterprise Micro-Services Management Framework
    Copyright (c) 2026 Nodics. Governed by the root LICENSE.
 */
"use strict";
const { isCompleteGeneratedFind, confirmedGeneratedInsertRow, isConfirmedGeneratedRevisionUpdate } = require("../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils");
const crypto = require("node:crypto");
const { isDeepStrictEqual } = require("node:util");
/**
 * @module backoffice/service/operations/DefaultBackofficeRepairEvidenceService
 * @description Owns durable repair intents, target claims and verified receipts.
 * @layer service
 * @owner backoffice
 * @override Preserve native admission, transaction claims, exact identity and no uncertain replay.
 */
module.exports = {
  /** Initializes the evidence owner without creating persistence state. */
  init: async function () { return true; },
  /** Completes initialization without dispatching repairs. */
  postInit: async function () { return true; },
  /** Creates a typed repair-evidence error without exposing provider details. */
  fail: function (code = "ERR_BOF_00101") { return new CLASSES.NodicsError(code); },
  /** Hashes a stable recursively ordered repair identity. */
  hash: function (value) {
    const stable = item => Array.isArray(item) ? item.map(stable) :
      item && typeof item === "object" ? Object.fromEntries(Object.keys(item).sort().map(key => [key, stable(item[key])])) : item;
    return crypto.createHash("sha256").update(JSON.stringify(stable(value))).digest("hex");
  },
  /** Scoped receipts survive build adoption but never cross actor, tenant or logical runtime. */
  scope: function (request, repair) {
    const auth = request.authData || {}, tenant = request.tenant;
    const principal = auth.principalId || auth.loginId || auth.userId || auth.code;
    if (auth.principalType !== "human" || auth.tokenType !== "access" || auth.isSystem === true ||
        !principal || !tenant || (auth.tenant && auth.tenant !== tenant)) throw this.fail("ERR_AUTH_00003");
    const identity = SERVICE.DefaultInfraService?.getValidatedBuildIdentity();
    if (!identity?.project || !identity.environment || !identity.server) throw this.fail();
    const deployment = [tenant, identity.project, identity.environment, identity.server];
    const sharedKey = this.hash(deployment), scopeKey = this.hash([...deployment, String(principal)]);
    const targetKey = "repairTarget_" + this.hash([sharedKey, repair.ownerModule, repair.targetIdentifiers]);
    const code = "repairExecution_" + this.hash([scopeKey, repair.idempotencyKey]);
    const intent = { ownerModule: repair.ownerModule, operation: repair.operation, action: repair.action,
      targetIdentifiers: repair.targetIdentifiers, context: repair.context, highImpact: repair.highImpact,
      operatorNote: repair.operatorNote, reason: repair.reason, correlationId: repair.correlationId };
    const enterprise = auth.entCode ?? auth.enterpriseCode;
    if ((enterprise !== undefined && (typeof enterprise !== "string" || !enterprise || enterprise.trim() !== enterprise)) ||
        [auth.enterpriseCode, auth.entCode, request.entCode, request.enterpriseCode,
          typeof request.enterprise === "string" ? request.enterprise : request.enterprise?.code]
          .some(code => code !== undefined && code !== enterprise)) throw this.fail("ERR_AUTH_00003");
    // Preserve the existing key and lock. Changed incident scope conflicts instead of starting another repair.
    if (enterprise !== undefined) intent.enterpriseCode = enterprise;
    if (repair.blockerCode !== undefined) intent.blockerCode = repair.blockerCode;
    const policy = ((CONFIG.get("backofficeRegistry") || {}).operations || {}).repair;
    if (!Number.isSafeInteger(policy?.maximumIntentBytes) || policy.maximumIntentBytes < 1024 ||
        policy.maximumIntentBytes > 65536 || Buffer.byteLength(JSON.stringify(intent)) > policy.maximumIntentBytes)
      throw this.fail("ERR_BOF_00000");
    return { tenant, principal: String(principal), scopeKey, sharedKey, targetKey, code,
      requestHash: this.hash(intent), buildIdentity: identity };
  },
  /** Internal persistence is reachable only after dispatcher and owner authorization. */
  persistence: function (scope, transactionContext) {
    const identity = SERVICE.DefaultIdentityGovernanceService;
    if (typeof identity?.getSystemAuthData !== "function") throw this.fail();
    return { tenant: scope.tenant, authData: identity.getSystemAuthData(), transactionContext,
      options: { recursive: false, skipItemCache: true } };
  },
  /** Resolves the generated receipt or target-lock service and required operations. */
  store: function (kind) {
    const owner = SERVICE[kind === "lock" ? "DefaultBackofficeRepairTargetService" : "DefaultBackofficeRepairReceiptService"];
    if (!owner || ["get", "save", "update"].some(method => typeof owner[method] !== "function")) throw this.fail();
    return owner;
  },
  /** Claims and completion use the existing provider-neutral transaction owner. */
  transaction: async function (scope, work) {
    const owner = SERVICE.DefaultDatabaseTransactionService;
    const binding = { tenant: scope.tenant, moduleName: "backoffice" };
    const capability = owner?.capabilities?.(binding);
    if (!capability?.multiRecordAtomic || !capability.contextPropagation || typeof owner.execute !== "function") throw this.fail();
    try { return await owner.execute(binding, work); }
    catch (error) { if (error?.code) throw error; throw this.fail(); }
  },
  /** Reads one scoped revision and rejects ambiguous or mismatched repair intent. */
  read: async function (scope, kind, transactionContext) {
    const query = kind === "lock" ? { code: scope.targetKey, scopeKey: scope.sharedKey } : { code: scope.code, scopeKey: scope.scopeKey };
    const response = await this.store(kind).get({ ...this.persistence(scope, transactionContext), query, searchOptions: { pageSize: 2, pageNumber: 1 } });
    if (!isCompleteGeneratedFind(response, 1)) throw this.fail();
    const row = response.result[0];
    if (row && (!Number.isSafeInteger(row.revision) || row.revision < 1 || row.code !== query.code ||
        row.scopeKey !== query.scopeKey || (row.tenant !== undefined && row.tenant !== scope.tenant))) throw this.fail();
    if (row && kind !== "lock" && row.requestHash !== scope.requestHash) throw this.fail("ERR_BOF_00102");
    return row;
  },
  /** Performs a revision-fenced owner update and verifies the complete readback. */
  update: async function (scope, kind, row, patch, transactionContext) {
    const response = await this.store(kind).update({ ...this.persistence(scope, transactionContext),
      query: { code: row.code, scopeKey: row.scopeKey, revision: row.revision },
      model: { ...patch, updatedAt: new Date().toISOString() } });
    if (!isConfirmedGeneratedRevisionUpdate(response)) throw this.fail("ERR_BOF_00102");
    const current = await this.read(scope, kind, transactionContext);
    if (!current || current.revision !== row.revision + 1 ||
        Object.keys(patch).some(key => !isDeepStrictEqual(current[key], patch[key]))) throw this.fail();
    return current;
  },
  /** Creates one managed revision through the original transaction and verifies the returned owner identity. */
  create: async function (scope, kind, model, transactionContext) {
    const { code, scopeKey } = model;
    const reply = await this.store(kind).save({ ...this.persistence(scope, transactionContext),
      query: { code, scopeKey, revision: 0 }, model: { ...model } });
    const row = confirmedGeneratedInsertRow(reply);
    if (!row || row.code !== code || row.scopeKey !== scopeKey || row.revision !== 1 ||
        (row.tenant !== undefined && row.tenant !== scope.tenant) ||
        (kind === "lock" ? row.executionCode !== scope.code : row.requestHash !== scope.requestHash)) throw this.fail();
  },
  /** A prior receipt must reach the authoritative claim check even after the source has changed. */
  hasReceipt: async function (request, repair) {
    return Boolean(await this.read(this.scope(request, repair), "receipt"));
  },
  /** Create-only intent and target lock commit together. Claims never expire into replay. */
  claim: async function (request, repair) {
    const scope = this.scope(request, repair);
    try {
      const row = await this.transaction(scope, async tx => {
        const existing = await this.read(scope, "receipt", tx);
        if (existing) return existing;
        const lock = await this.read(scope, "lock", tx);
        if (lock?.executionCode) return undefined;
        const now = new Date().toISOString();
        if (lock) await this.update(scope, "lock", lock, { executionCode: scope.code }, tx);
        else await this.create(scope, "lock",
          { code: scope.targetKey, scopeKey: scope.sharedKey, executionCode: scope.code, updatedAt: now }, tx);
        const model = { code: scope.code, scopeKey: scope.scopeKey, targetKey: scope.targetKey,
          requestHash: scope.requestHash, idempotencyKey: repair.idempotencyKey, requestedBy: scope.principal,
          ownerModule: repair.ownerModule, operation: repair.operation, action: repair.action,
          targetIdentifiers: repair.targetIdentifiers, status: "READY", createdAt: now, updatedAt: now,
          buildIdentity: scope.buildIdentity };
        await this.create(scope, "receipt", model, tx);
        const stored = await this.read(scope, "receipt", tx), held = await this.read(scope, "lock", tx);
        if (!stored || held?.executionCode !== scope.code) throw this.fail();
        return stored;
      });
      return { scope, row, locked: !row };
    } catch (error) {
      // Lost transaction acknowledgement may reveal an existing claim; never manufacture success.
      const row = await this.read(scope, "receipt");
      if (row) return { scope, row };
      if ((await this.read(scope, "lock"))?.executionCode) return { scope, locked: true };
      throw error;
    }
  },
  /** The only dispatch admission is an exact READY-to-RUNNING conditional write. */
  dispatch: async function (claim, receiver) {
    const { scope, row } = claim;
    if (row.status !== "READY") throw this.fail("ERR_BOF_00102");
    const ticket = receiver ? crypto.randomBytes(32).toString("hex") : undefined;
    const running = await this.transaction(scope, async tx => {
      if ((await this.read(scope, "lock", tx))?.executionCode !== scope.code) throw this.fail();
      const patch = { status: "RUNNING" };
      if (ticket) patch.result = { receiver, challenge: this.hash(ticket), accepted: false };
      return this.update(scope, "receipt", row, patch, tx);
    });
    return { ...claim, row: running, ticket };
  },
  /** Consume the private dispatch challenge once. Only the receiving service sees the acknowledgement challenge. */
  acceptHandoff: async function (request) {
    const { repair, ticket, phase, proof } = request.httpRequest.body;
    const peer = SERVICE.DefaultBackofficeRepairPeerService;
    const receiver = peer.receiver(repair);
    const scope = this.scope(request, repair);
    if (!receiver || repair.dryRun !== false || !request.authData.entCode ||
        typeof ticket !== "string" || !/^[a-f0-9]{64}$/.test(ticket)) throw this.fail();
    return this.transaction(scope, async tx => {
      const row = await this.read(scope, "receipt", tx);
      const result = row?.result;
      // A late acknowledgement may resolve uncertainty. A late first dispatch must never initiate an effect.
      if (!(row?.status === "RUNNING" || (phase === "confirm" && row?.status === "UNCERTAIN")) ||
          result?.receiver !== receiver || result.challenge !== this.hash(ticket) ||
          (await this.read(scope, "lock", tx))?.executionCode !== scope.code) throw this.fail();
      if (phase === "accept" && result.accepted === false) {
        const token = crypto.randomBytes(32).toString("hex");
        await this.update(scope, "receipt", row, { result: { ...result, accepted:true, proofHash:this.hash(token) } }, tx);
        return { accepted:true, token };
      }
      if (phase !== "confirm" || result.accepted !== true || result.confirmed || typeof proof !== "string" ||
          result.proofHash !== this.hash(proof)) throw this.fail();
      await this.update(scope, "receipt", row, { result: { ...result, confirmed:true } }, tx);
      return { confirmed:true };
    });
  },
  /** A lost reply may be closed from the same verified owner callback, never by sending a second mutation. */
  handoffResult: async function (request, repair) {
    const scope = this.scope(request, repair);
    const row = await this.read(scope, "receipt");
    if (!["RUNNING","UNCERTAIN"].includes(row?.status) || !row.result?.confirmed ||
        row.result.receiver !== SERVICE.DefaultBackofficeRepairPeerService.receiver(repair)) return undefined;
    return { completionVerified:true, state:"COMPLETED", evidenceReference:repair.context.reviewDigest, changedCount:1 };
  },
  /** Publish a verified receipt atomically with release of the exact target claim. */
  finish: async function (claim, result) {
    const { scope } = claim;
    const saved = await this.transaction(scope, async tx => {
      const row = await this.read(scope, "receipt", tx);
      if (row.status === "COMPLETED") return row;
      const lock = await this.read(scope, "lock", tx);
      if (lock?.executionCode !== scope.code || !["RUNNING", "UNCERTAIN"].includes(row.status)) throw this.fail();
      const receipt = { receiptCode: row.code, receiptType: "OPERATIONAL_READINESS_REPAIR", durable: true,
        state: result.state, ownerModule: row.ownerModule, operation: row.operation, action: row.action,
        targetIdentifiers: row.targetIdentifiers, evidenceReference: result.evidenceReference,
        correlationId: result.correlationId, idempotencyKey: row.idempotencyKey,
        principal: row.requestedBy, checkedAt: result.checkedAt };
      const completed = await this.update(scope, "receipt", row,
        { status: "COMPLETED", result: JSON.parse(JSON.stringify({ ...result, receipt })) }, tx);
      this.verifiedResult(completed);
      await this.update(scope, "lock", lock, { executionCode: "" }, tx);
      return completed;
    });
    return this.verifiedResult(saved);
  },
  /** Unknown effects retain the target fence; only owner evidence can close it. */
  uncertain: async function (claim) {
    const { scope } = claim;
    const row = await this.read(scope, "receipt");
    if (row.status === "COMPLETED") return this.replay(row);
    if (row.status === "RUNNING") await this.update(scope, "receipt", row, { status: "UNCERTAIN" });
    return undefined;
  },
  /** Validate the durable result for normal delivery, concurrent completion and later replay. */
  verifiedResult: function (row) {
    const result = row.result, receipt = result?.receipt;
    if (row.status !== "COMPLETED" || receipt?.durable !== true ||
        receipt.receiptCode !== row.code || receipt.principal !== row.requestedBy ||
        receipt.receiptType !== "OPERATIONAL_READINESS_REPAIR" ||
        !["COMPLETED", "PARTIAL_SUCCESS"].includes(result.state) || result.state !== receipt.state ||
        typeof receipt.evidenceReference !== "string" || !receipt.evidenceReference.trim() ||
        receipt.evidenceReference !== result.evidenceReference || receipt.correlationId !== result.correlationId ||
        ["idempotencyKey", "operation", "action", "ownerModule", "targetIdentifiers"].some(key =>
          !isDeepStrictEqual(receipt[key], row[key]) || !isDeepStrictEqual(result[key], row[key]))) throw this.fail();
    return JSON.parse(JSON.stringify(result));
  },
  /** A restart or ambiguous response can return a verified result without repeating the repair. */
  replay: function (row) {
    return { ...this.verifiedResult(row), idempotentReplay: true };
  }
};
