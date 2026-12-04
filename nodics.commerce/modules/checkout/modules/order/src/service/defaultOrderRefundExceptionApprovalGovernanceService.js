/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";
const { isDeepStrictEqual } = require("node:util");
const reads = new WeakSet();
const writes = new WeakSet();
const writePermit = Symbol();
const selectionFields = ["environmentName", "tenant", "enterpriseCode", "ownerId", "orderCode",
  "caseCode", "amount", "currency", "entitlementCode", "couponCode"];

/**
 * @module order/service/defaultOrderRefundExceptionApprovalGovernanceService
 * @description Independently approves or revokes one exact refund exception without adjudicating it or executing finance.
 * @layer service
 * @owner order
 * @override A later active module can extend DefaultOrderRefundExceptionApprovalGovernanceService through the service loader using the same artifact name.
 */
module.exports = {
  /** Admits the exact read request created by this owner. */
  guardRead: function (request) {
    if (!reads.has(request)) SERVICE.DefaultOrderRefundExceptionService.fail();
    return true;
  },
  /** Admits the exact insert or compare-and-set request from this owner. */
  guardWrite: function (request) {
    if (!writes.has(request)) SERVICE.DefaultOrderRefundExceptionService.fail();
    return true;
  },
  /** Approval revocations are permanent and may not be removed. */
  guardRemove: function () {
    SERVICE.DefaultOrderRefundExceptionService.fail();
  },
  /** Reads a single private approval for the exact selected environment and case. */
  read: async function (r, environmentName) {
    const owner = SERVICE.DefaultOrderRefundExceptionService;
    if (owner.settings(r.tenant).name !== environmentName) owner.fail();
    const caseCode = r.caseRow.code;
    const code = "order-refund-exception-approval:" + owner.digest([r.tenant, r.enterpriseCode, environmentName, caseCode]);
    const query = { code, enterpriseCode: r.enterpriseCode, environmentName, caseCode };
    const [approval] = await owner.rows({ get: async request => {
      reads.add(request);
      try {
        return await SERVICE.DefaultOrderRefundExceptionApprovalService.get(request);
      } finally {
        reads.delete(request);
      }
    } }, r, query);
    if (owner.settings(r.tenant).name !== environmentName) owner.fail();
    return { query, approval };
  },
  /** Confirms the approval is live, complete, and unchanged since the first authority check. */
  requireApproval: async function (r, environmentName, pins, expected) {
    const owner = SERVICE.DefaultOrderRefundExceptionService;
    const { approval } = await this.read(r, environmentName);
    if (!approval || approval.status !== "APPROVED" || approval.active !== true || approval.revision !== 0 ||
        approval.revocation != null || !this.validReview(approval.review) ||
        !approval.pins || approval.pins.environmentName !== environmentName ||
        approval.pins.tenant !== r.tenant || approval.pins.enterpriseCode !== r.enterpriseCode ||
        approval.pins.ownerId !== r.ownerId || approval.pins.orderCode !== r.orderCode ||
        approval.pins.caseCode !== r.caseRow.code ||
        !/^[a-f0-9]{64}$/.test(approval.pins.policyHash || "") || !/^[a-f0-9]{64}$/.test(approval.pins.captureHash || "") ||
        (pins && !isDeepStrictEqual(approval.pins, pins)) ||
        (expected && !isDeepStrictEqual(approval, expected))) owner.fail();
    return approval;
  },
  /** Validates a retained review or revocation receipt before using it as authority. */
  validReview: function (review) {
    return review && Object.keys(review).length === 5 &&
      typeof review.by === "string" && review.by.length > 0 && review.by.length <= 254 &&
      typeof review.at === "string" && Number.isFinite(Date.parse(review.at)) &&
      typeof review.commandKey === "string" && /^[A-Za-z0-9._:-]{8,180}$/.test(review.commandKey) &&
      typeof review.reason === "string" && review.reason === review.reason.trim() &&
      review.reason.length >= 10 && review.reason.length <= 2000 &&
      Number.isSafeInteger(review.expectedRevision) && review.expectedRevision >= 0;
  },
  /** Forms a private reviewed command from trusted actor context and bounded input. */
  review: function (input, r, expectedRevision) {
    const value = { by: r.authData.loginId, at: new Date().toISOString(), commandKey: input.idempotencyKey,
      reason: typeof input.payload.reason === "string" ? input.payload.reason.trim() : null, expectedRevision };
    if (input.payload.confirmed !== true || !this.validReview(value)) SERVICE.DefaultOrderRefundExceptionService.fail();
    return value;
  },
  /** Compares the original reviewed command identity without replacing its creation timestamp. */
  sameReview: function (stored, attempted) {
    return this.validReview(stored) && isDeepStrictEqual(stored, { ...attempted, at: stored.at });
  },
  /** Writes a private row only while the generated request is held by the Order owner. */
  write: async function (r, operation, request, permit) {
    const owner = SERVICE.DefaultOrderRefundExceptionService;
    if (permit !== writePermit) owner.fail();
    const store = SERVICE.DefaultOrderRefundExceptionApprovalService;
    const input = { ...SERVICE.DefaultOrderDisputeService.storage(r), ...request };
    writes.add(input);
    try {
      const result = await store[operation](input);
      if (operation === "update") owner.assertWrite(result);
      else if (result?.code !== "SUC_SAVE_00000" || result.failed === true || result.error || result.success === false || result.acknowledged === false ||
        (result.errors !== undefined && (!Array.isArray(result.errors) || result.errors.length)) ||
        !result.result || !Object.keys(request.model).every(key => isDeepStrictEqual(result.result[key], request.model[key]))) owner.fail();
    } finally {
      writes.delete(input);
    }
  },
  /** Returns only a stable case and approval lifecycle receipt. */
  receipt: function (row) {
    return { caseCode: row.caseCode, status: row.status, revision: row.revision };
  },
  /** Approves one exact reviewed case and freezes the authoritative capture and Digital policy digests. */
  approve: async function (input) {
    const owner = SERVICE.DefaultOrderRefundExceptionService;
    try {
      const p = input.payload, selection = p?.selection;
      if (!p || typeof p !== "object" || Array.isArray(p) ||
          Object.keys(p).some(key => !["confirmed", "reason", "expectedCaseRevision", "selection"].includes(key)) ||
          !selection || typeof selection !== "object" || Array.isArray(selection) ||
          Object.keys(selection).length !== selectionFields.length ||
          selectionFields.some(key => !Object.hasOwn(selection, key) || typeof selection[key] !== "string" ||
            !selection[key] || selection[key].length > 254 || selection[key].includes("*"))) owner.fail();
      const r = await owner.load(input, "approve");
      const review = this.review(input, r, p.expectedCaseRevision);
      const { name } = owner.settings(r.tenant);
      if (selection.environmentName !== name) owner.fail();
      const priorAudit = r.caseRow.evidence.refundPolicyException;
      if (priorAudit?.by === review.by || (!priorAudit && (r.caseRow.status !== "SUBMITTED" || r.order.evidence?.refundCode))) owner.fail();
      const { query, approval } = await this.read(r, name);
      if (approval && (approval.status !== "APPROVED" || !this.sameReview(approval.review, review))) owner.fail();
      const pins = await owner.evidence(r, priorAudit ? "execute" : "adjudicate");
      if (!isDeepStrictEqual({ ...selection, amount: SERVICE.DefaultExactAmountService.normalize(selection.amount) },
          Object.fromEntries(selectionFields.map(key => [key, pins[key]])))) owner.fail();
      if (priorAudit && !isDeepStrictEqual(priorAudit, { ...pins, commandKey: priorAudit.commandKey,
        reason: priorAudit.reason, by: priorAudit.by, at: priorAudit.at, expectedRevision: priorAudit.expectedRevision })) owner.fail();
      if (approval) return this.receipt(await this.requireApproval(r, name, pins, approval));
      if (r.caseRow.revision !== p.expectedCaseRevision) owner.fail();
      await owner.authorize(input, r, "approve");
      const [currentCase] = await owner.rows(SERVICE.DefaultOrderLifecycleRequestService, r,
        { code: r.caseRow.code, enterpriseCode: r.enterpriseCode, ownerId: r.ownerId, orderCode: r.orderCode, requestType: "DISPUTE" });
      if (!currentCase || currentCase.revision !== r.caseRow.revision || currentCase.status !== r.caseRow.status ||
          !isDeepStrictEqual(currentCase.evidence, r.caseRow.evidence) || owner.settings(r.tenant).name !== name) owner.fail();
      const model = { ...query, tenant: r.tenant, status: "APPROVED", active: true, revision: 0, pins, review };
      await this.write(r, "save", { model, options: { insertOnly: true, recursive: false, returnModified: false } }, writePermit);
      const saved = await this.requireApproval(r, name, pins);
      if (!isDeepStrictEqual(saved.review, review)) owner.fail();
      return this.receipt(saved);
    } catch (_) { owner.fail(); }
  },
  /** Permanently revokes an existing approval by exact revision. No original financial effect is undone. */
  revoke: async function (input) {
    const owner = SERVICE.DefaultOrderRefundExceptionService;
    try {
      const p = input.payload;
      if (!p || typeof p !== "object" || Array.isArray(p) ||
          Object.keys(p).some(key => !["confirmed", "reason", "expectedRevision"].includes(key))) owner.fail();
      const r = await owner.load(input, "revoke");
      const review = this.review(input, r, p.expectedRevision);
      const { name } = owner.settings(r.tenant), { query, approval } = await this.read(r, name);
      if (approval?.status === "REVOKED" && approval.active === false && approval.revision === p.expectedRevision + 1 &&
          this.sameReview(approval.revocation, review)) return this.receipt(approval);
      if (!approval || approval.revision !== p.expectedRevision) owner.fail();
      await owner.authorize(input, r, "revoke");
      await this.requireApproval(r, name, undefined, approval);
      const model = { code: approval.code, status: "REVOKED", active: false, revision: approval.revision + 1, revocation: review };
      await this.write(r, "update", { query: { ...query, tenant: r.tenant, revision: approval.revision, status: "APPROVED", active: true,
        pins: approval.pins, review: approval.review }, model, options: { recursive: false, upsert: false, returnModified: false } }, writePermit);
      const { approval: saved } = await this.read(r, name);
      if (!saved || !Object.keys(model).every(key => isDeepStrictEqual(saved[key], model[key])) ||
          !isDeepStrictEqual(saved.pins, approval.pins) || !isDeepStrictEqual(saved.review, approval.review)) owner.fail();
      return this.receipt(saved);
    } catch (_) { owner.fail(); }
  },
};
