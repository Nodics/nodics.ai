/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
"use strict";
const crypto = require("node:crypto");
const { isDeepStrictEqual } = require("node:util");
/**
 * @module order/service/defaultOrderRefundExceptionService
 * @description Audits independently approved unused-coupon missing-policy exceptions without altering purchase terms or executing finance.
 * @layer service
 * @owner order
 * @override A later active module can extend DefaultOrderRefundExceptionService through the service loader using the same artifact name.
 */
const { isCompleteGeneratedFind, isConfirmedGeneratedRevisionUpdate } = require("../../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils");
module.exports = {
  /** Produces a fixed safe refusal, without retaining dependency errors. */
  fail: function () { throw new CLASSES.NodicsError("ERR_ORDER_REFUND_EXCEPTION"); },
  /** Requires affirmative generated and Mongo acknowledgements at every envelope layer. */
  assertWrite: function (value) {
    if (!isConfirmedGeneratedRevisionUpdate(value)) this.fail();
  },
  /** Hashes normalized owner evidence independently of BSON prototypes and property order. */
  digest: function (value) {
    const normalize = value => value instanceof Date ? value.toISOString() : Array.isArray(value) ? value.map(normalize) :
      value && typeof value === "object" ? Object.fromEntries(Object.keys(value).sort().map(key => [key, normalize(value[key])])) : value;
    return crypto.createHash("sha256").update(JSON.stringify(normalize(structuredClone(value)))).digest("hex");
  },
  /** Resolves the exact canonical environment on the active Operational Order owner. */
  settings: function (tenant) {
    const policy = (CONFIG.get("order", tenant) || {}).refunds || {};
    const name = typeof NODICS !== "undefined" &&
      (typeof NODICS.getSelectedEnvironmentName === "function" ? NODICS.getSelectedEnvironmentName() :
        typeof NODICS.getEnvironmentName === "function" ? NODICS.getEnvironmentName() : undefined);
    if (policy.enabled !== undefined && policy.enabled !== true ||
        SERVICE.DefaultModuleService?.isLocalModuleActive?.("order") !== true || CONFIG.get("runtimeRole")?.publication !== "OPERATIONAL" ||
        typeof name !== "string" || !/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(name)) this.fail();
    return { name };
  },
  /** Requires bounded generated SUC/count evidence; foreign or truncated rows never establish absence. */
  rows: async function (service, r, query) {
    const selection = structuredClone({ ...query, tenant: r.tenant });
    const response = await service?.get?.({ ...SERVICE.DefaultOrderDisputeService.storage(r),
      query: structuredClone(selection), options: { recursive: false, skipItemCache: true }, searchOptions: { pageSize: 3, pageNumber: 1 } });
    if (!isCompleteGeneratedFind(response, 1) || Object.hasOwn(response, "data") || response.count !== response.result.length ||
        (response.totalCount !== undefined && response.totalCount !== response.result.length)) this.fail();
    const read = (row, key) => key.split(".").reduce((value, part) => value?.[part], row);
    if (response.result.some(row => !row || typeof row !== "object" || Array.isArray(row) ||
      Object.entries(selection).some(([key, value]) => !isDeepStrictEqual(read(row, key), value)))) this.fail();
    return structuredClone(response.result);
  },
  /** Refreshes the action-specific Profile authority and every applicable scoped DENY. */
  authorize: async function (input, r, phase) {
    this.settings(r.tenant);
    const auth = r.authData || {};
    const governsApproval = ["approve", "revoke"].includes(phase);
    const permissions = ["commerce.dispute.review", governsApproval ? "commerce.refund.exception.approve" : "commerce.refund.exception.adjudicate"];
    if (!governsApproval && !["adjudicate", "preview"].includes(phase)) permissions.push("commerce.refund.execute");
    if (auth.loginId === r.ownerId) this.fail();
    try {
      await SERVICE.DefaultOrderDisputeService.requireStaffScopes(input, r, permissions, ["commerce", "order"], 8);
    } catch (_) { this.fail(); }
  },
  /** Loads a single exact dispute, original Order and unit after fresh actor admission. */
  load: async function (input, phase) {
    this.settings(input.tenant);
    const r = await SERVICE.DefaultOrderRefundRecoveryService.load(input);
    if (CONFIG.get("order", r.tenant)?.refunds?.enabled !== true && r.adoptedReviewAdmission !== true) this.fail();
    await this.authorize(input, r, phase);
    const cases = await this.rows(SERVICE.DefaultOrderLifecycleRequestService, r,
      { code: r.caseRow.code, enterpriseCode: r.enterpriseCode, requestType: "DISPUTE" });
    const caseRow = cases[0];
    if (!caseRow || caseRow.ownerId !== r.ownerId || caseRow.orderCode !== r.orderCode ||
        caseRow.evidence?.requestedResolution !== "REFUND" || !Number.isSafeInteger(caseRow.revision) || caseRow.revision < 0) this.fail();
    const orders = await this.rows(SERVICE.DefaultCommerceOrderService, r,
      { code: r.orderCode, enterpriseCode: r.enterpriseCode, ownerId: r.ownerId });
    const order = orders[0];
    if (!order || !["PLACED", "COMPLETED", "FULFILLED", "REFUND_PENDING", "REFUNDED"].includes(order.status)) this.fail();
    const entries = await this.rows(SERVICE.DefaultCommerceOrderEntryService, r,
      { orderCode: r.orderCode, enterpriseCode: r.enterpriseCode, ownerId: r.ownerId });
    if (entries.length !== 1 || String(entries[0].quantity) !== "1") this.fail();
    return { ...r, caseRow, order, entries, totalAmount: order.totalAmount, currency: order.currency };
  },
  /** Reads the original capture and Digital-owned immutable unit/policy evidence for the current environment. */
  evidence: async function (r, phase) {
    const { name } = this.settings(r.tenant);
    const unit = await SERVICE.DefaultDigitalCommerceRefundService.exceptionCandidate(r, phase);
    const pins = { tenant: r.tenant, enterpriseCode: r.enterpriseCode, ownerId: r.ownerId, orderCode: r.orderCode,
      caseCode: r.caseRow.code, amount: SERVICE.DefaultExactAmountService.normalize(r.totalAmount), currency: r.currency,
      entitlementCode: unit.entitlementCode, couponCode: unit.couponCode };
    const captureRows = await this.rows(SERVICE.DefaultPaymentTransactionEntryService, r,
      { orderCode: r.orderCode, "evidence.operation": "CAPTURE" });
    const raw = captureRows[0];
    if (!raw || raw.enterpriseCode !== r.enterpriseCode || raw.ownerId !== r.ownerId || raw.status !== "CAPTURED") this.fail();
    const capture = await SERVICE.DefaultPaymentRefundExecutionService.orderCapture(r);
    if (capture.captureCode !== raw.code || SERVICE.DefaultExactAmountService.compare(capture.amount, r.totalAmount) !== 0 || capture.currency !== r.currency ||
        capture.providerCode !== "loyalty-reward-points" || capture.methodCode !== "LOYALTY_REWARD") this.fail();
    if (this.settings(r.tenant).name !== name) this.fail();
    // Retained audit kind is an immutable compatibility identifier, not environment-class authority.
    return { contractVersion: 1, kind: "LOCAL_UNUSED_COUPON_MISSING_REFUND_POLICY", environmentName: name, ...pins,
      productCode: unit.productCode, sku: unit.sku, policyHash: unit.policyHash,
      captureHash: this.digest({ ...capture, amount: SERVICE.DefaultExactAmountService.normalize(capture.amount) }) };
  },
  /** Checks retained immutable adjudication and returns only its bounded approval reference. */
  validate: async function (input, phase) {
    const r = await this.load(input, phase), approvals = SERVICE.DefaultOrderRefundExceptionApprovalGovernanceService;
    const approval = await approvals.requireApproval(r, this.settings(r.tenant).name);
    const evidence = await this.evidence(r, phase), audit = r.caseRow.evidence.refundPolicyException;
    const expected = { ...evidence, commandKey: audit?.commandKey, reason: audit?.reason, by: audit?.by, at: audit?.at, expectedRevision: audit?.expectedRevision };
    if (!audit || !isDeepStrictEqual(audit, expected) || typeof audit.commandKey !== "string" ||
        !/^[A-Za-z0-9._:-]{8,180}$/.test(audit.commandKey) || typeof audit.reason !== "string" || audit.reason.length < 10 ||
        typeof audit.by !== "string" || !audit.by || audit.by === approval.review.by || !Number.isFinite(Date.parse(audit.at)) ||
        !Number.isSafeInteger(audit.expectedRevision) || audit.expectedRevision < 0) this.fail();
    const reference = { commandKey: audit.commandKey, policyHash: audit.policyHash, captureHash: audit.captureHash };
    const records = await this.rows(SERVICE.DefaultOrderLifecycleRequestService, r,
      { code: r.refundCode, enterpriseCode: r.enterpriseCode, requestType: "REFUND" });
    if (records.length && (!isDeepStrictEqual(records[0].evidence?.approval?.policyException, reference) ||
        records[0].ownerId !== r.ownerId || records[0].orderCode !== r.orderCode || records[0].evidence?.caseCode !== r.caseRow.code ||
        records[0].evidence?.plan?.provider !== "digitalCore")) this.fail();
    await approvals.requireApproval(r, evidence.environmentName, evidence, approval);
    return reference;
  },
  /** Records one immutable reviewed exception on the original SUBMITTED case; never executes refund effects. */
  adjudicate: async function (input) {
    try {
      const p = input.payload;
      if (!p || typeof p !== "object" || Array.isArray(p) ||
          Object.keys(p).some(key => !["confirmed", "reason", "expectedRevision", "idempotencyKey"].includes(key)) || p.confirmed !== true ||
          typeof p.reason !== "string" || p.reason.trim().length < 10 || p.reason.length > 2000 ||
          !Number.isSafeInteger(p.expectedRevision) || p.expectedRevision < 0 ||
          typeof input.idempotencyKey !== "string" || !/^[A-Za-z0-9._:-]{8,180}$/.test(input.idempotencyKey) ||
          (p.idempotencyKey !== undefined && p.idempotencyKey !== input.idempotencyKey)) this.fail();
      const r = await this.load(input, "adjudicate"), original = r.caseRow;
      const approvals = SERVICE.DefaultOrderRefundExceptionApprovalGovernanceService;
      const approval = await approvals.requireApproval(r, this.settings(r.tenant).name);
      if (approval.review.by === r.authData.loginId) this.fail();
      const evidence = await this.evidence(r, "adjudicate"), prior = original.evidence.refundPolicyException;
      if (original.status !== "SUBMITTED" || r.order.evidence?.refundCode ||
          (await this.rows(SERVICE.DefaultOrderLifecycleRequestService, r,
            { code: r.refundCode, enterpriseCode: r.enterpriseCode, requestType: "REFUND" })).length) this.fail();
      await approvals.requireApproval(r, evidence.environmentName, evidence, approval);
      if (prior) {
        if (prior.commandKey !== input.idempotencyKey || prior.reason !== p.reason.trim() || prior.expectedRevision !== p.expectedRevision ||
            prior.by !== r.authData.loginId || !isDeepStrictEqual(prior, { ...evidence, commandKey: prior.commandKey,
              reason: prior.reason, by: prior.by, at: prior.at, expectedRevision: prior.expectedRevision })) this.fail();
        return { caseCode: original.code, status: original.status, revision: original.revision, exceptionCommandKey: prior.commandKey };
      }
      if (original.revision !== p.expectedRevision || original.revision !== approval.review.expectedRevision ||
          !Number.isSafeInteger(original.revision + 1)) this.fail();
      const audit = { ...evidence, commandKey: input.idempotencyKey, reason: p.reason.trim(), by: r.authData.loginId,
        at: new Date().toISOString(), expectedRevision: p.expectedRevision };
      const model = { code: original.code, revision: original.revision + 1, evidence: { ...original.evidence, refundPolicyException: audit } };
      const expected = structuredClone({ ...original, ...model });
      const ack = await SERVICE.DefaultOrderLifecycleRequestService.update({ ...SERVICE.DefaultOrderDisputeService.storage(r),
        query: { tenant: r.tenant, enterpriseCode: r.enterpriseCode, ownerId: r.ownerId, orderCode: r.orderCode,
          code: original.code, requestType: "DISPUTE", status: "SUBMITTED", revision: original.revision, evidence: structuredClone(original.evidence) },
        model: structuredClone(model), options: { recursive: false, upsert: false, returnModified: false } });
      this.assertWrite(ack);
      const saved = (await this.rows(SERVICE.DefaultOrderLifecycleRequestService, r,
        { code: original.code, enterpriseCode: r.enterpriseCode, ownerId: r.ownerId, orderCode: r.orderCode, requestType: "DISPUTE" }))[0];
      if (!saved || ["code", "tenant", "enterpriseCode", "ownerId", "orderCode", "requestType", "status", "revision", "evidence"].some(key =>
        !isDeepStrictEqual(structuredClone(saved[key]), structuredClone(expected[key])))) this.fail();
      await approvals.requireApproval(r, evidence.environmentName, evidence, approval);
      return { caseCode: saved.code, status: saved.status, revision: saved.revision, exceptionCommandKey: audit.commandKey };
    } catch (_) { this.fail(); }
  },
};
