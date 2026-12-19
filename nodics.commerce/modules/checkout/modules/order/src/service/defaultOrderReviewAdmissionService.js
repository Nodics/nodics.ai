/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";

const { isDeepStrictEqual } = require("node:util");
const { NativeHumanAdministratorGroup } = require("../../../../../../../nodics.foundation/modules/nAuth/src/utils/enums");
const { confirmedGeneratedInsertRow } = require("../../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils");
const reads = new WeakSet();
const writes = new WeakSet();
const writePermit = Symbol();
const operations = ["DISPUTE", "REFUND"];

/**
 * @module order/service/defaultOrderReviewAdmissionService
 * @description Moves one previously admitted Order and operation to retained owner evidence through scoped human review.
 * @layer service
 * @owner order
 * @override Preserve exact original Order placement, permanent revocation, and the independent financial approval workflow.
 */
module.exports = {
  /** Emits a content-free refusal for invalid or unavailable retained admission. */
  fail: function () {
    SERVICE.DefaultOrderDisputeService.fail("Reviewed Order admission is unavailable");
  },

  /** Returns the exact local Order placement that owns the historical record. */
  placement: function () {
    const publication = CONFIG.get("runtimeRole")?.publication;
    const placement = {
      project: NODICS.getEnvironmentName(),
      environment: NODICS.getSelectedEnvironmentName(),
      server: NODICS.getServerName(),
      publication,
    };
    if (!["OPERATIONAL", "STAGED"].includes(publication) ||
        SERVICE.DefaultModuleService?.isLocalModuleActive?.("order") !== true ||
        Object.values(placement).some(value => typeof value !== "string" || !value)) this.fail();
    return placement;
  },

  /** Requires an owner-minted private generated read request. */
  guardRead: function (request) {
    if (!reads.has(request)) this.fail();
    return true;
  },

  /** Requires an owner-minted private generated insert or revocation request. */
  guardWrite: function (request) {
    if (!writes.has(request)) this.fail();
    return true;
  },

  /** Reads exactly one admission and verifies stable deployment scope around the read. */
  read: async function (request, orderCode, operation) {
    if (!operations.includes(operation) || typeof orderCode !== "string" || !orderCode || orderCode.length > 254)
      this.fail();
    const placement = this.placement();
    const owner = SERVICE.DefaultOrderRefundExceptionService;
    const code = "order-review-admission:" + owner.digest([placement, request.tenant, orderCode, operation]);
    const query = { code, orderCode, operation };
    const [row] = await owner.rows({ get: async input => {
      reads.add(input);
      try {
        return await SERVICE.DefaultOrderReviewAdmissionRecordService.get(input);
      } finally {
        reads.delete(input);
      }
    } }, request, query);
    if (!isDeepStrictEqual(this.placement(), placement) ||
        row && !isDeepStrictEqual(row.placement, placement)) this.fail();
    return { query, placement, row };
  },

  /** Captures exact retained Order and Cart facts without rewriting either record. */
  pins: function (request, order, storeCode) {
    if (order.tenant !== request.tenant || order.enterpriseCode !== request.enterpriseCode ||
        typeof order.ownerId !== "string" || !order.ownerId) this.fail();
    return {
      enterpriseCode: order.enterpriseCode,
      ownerId: order.ownerId,
      cartCode: order.cartCode ?? null,
      orderStoreCode: order.evidence?.storeCode ?? null,
      cartStoreCode: storeCode ?? null,
      amount: order.totalAmount ?? null,
      currency: order.currency ?? null,
    };
  },

  /** Reads the exact adopted decision or returns undefined on authoritative absence. */
  decision: async function (request, order, storeCode, operation) {
    const { row } = await this.read(request, order.code, operation);
    if (!row) return undefined;
    const facts = row.decision;
    const reviewOwner = SERVICE.DefaultOrderRefundExceptionApprovalGovernanceService;
    if (row.active !== true || row.status !== "APPROVED" || row.revision !== 0 || row.revocation != null ||
        !reviewOwner.validReview(row.review) ||
        !isDeepStrictEqual(row.pins, this.pins(request, order, storeCode)) ||
        !facts || typeof facts.storeAllowed !== "boolean" || typeof facts.physicalAllowed !== "boolean" ||
        (facts.basis === "APPLICATION_STORE"
          ? facts.storeAllowed || facts.physicalAllowed || facts.ownerPort !== null || !facts.origin ||
            !isDeepStrictEqual(facts.origin, SERVICE.DefaultOrderDisputeService.reviewOrigin(order, storeCode))
          : facts.basis !== (facts.storeAllowed ? "RETAINED_STORE" : "LEGACY_ORDER")) ||
        facts.ownerPort !== null && (typeof facts.ownerPort !== "string" || !facts.ownerPort) ||
        facts.storeAllowed && !storeCode ||
        facts.physicalAllowed && (!facts.storeAllowed || !storeCode || order.evidence?.storeCode !== storeCode ||
          facts.ownerPort !== null && facts.ownerPort !== "fulfillmentCore")) this.fail();
    return { storeAllowed: facts.storeAllowed, ownerPort: facts.ownerPort, physicalAllowed: facts.physicalAllowed };
  },

  /** Reuses existing scoped review permission plus explicit human administrative authority. */
  operator: async function (input) {
    const auth = input.authData || {};
    const security = SERVICE.DefaultSecuredRequestPipelineService;
    if (!operations.includes(input.operation) ||
        input.operation === "REFUND" && CONFIG.get("runtimeRole")?.publication !== "OPERATIONAL" ||
        auth.tokenType !== "access" || auth.principalType !== "human" ||
        auth.isSystem || auth.runtimeScope || auth.tenant !== input.tenant ||
        [auth.tenantCode, input.tenantCode].some(value => value !== undefined && value !== auth.tenant) ||
        [auth.enterpriseCode, input.enterpriseCode].some(value => value !== undefined && value !== auth.entCode) ||
        !security || (!security.getEffectiveUserGroupCodes(auth.userGroups || []).some(group => NativeHumanAdministratorGroup.definition.includes(group)) &&
          !security.hasPlatformFullAccess(input))) this.fail();
    this.placement();
    const request = await SERVICE.DefaultOrderDisputeService.staff(input);
    if (input.operation === "REFUND" &&
        !security.isPermissionGranted("commerce.refund.execute", security.getGrantedPermissions(request), {})) this.fail();
    return request;
  },

  /** Checks only the bounded caller confirmation and revision against the original operator. */
  command: function (input, request) {
    const payload = input.payload;
    const owner = SERVICE.DefaultOrderRefundExceptionApprovalGovernanceService;
    if (!payload || Object.keys(payload).sort().join(",") !== "confirmed,expectedRevision,reason" ||
        payload.confirmed !== true) this.fail();
    const review = {
      by: request.authData.loginId,
      at: new Date().toISOString(),
      commandKey: input.idempotencyKey,
      reason: typeof payload.reason === "string" ? payload.reason.trim() : null,
      expectedRevision: payload.expectedRevision,
    };
    if (!owner.validReview(review)) this.fail();
    return review;
  },

  /** Resolves the genuine retained owner data under the verified human scope. */
  retainedOrder: async function (request, orderCode) {
    const [order] = await SERVICE.DefaultOrderRefundExceptionService.rows(SERVICE.DefaultCommerceOrderService, request,
      { code: orderCode, enterpriseCode: request.enterpriseCode });
    if (!order || order.ownerId === request.ownerId) this.fail();
    const storeCode = await SERVICE.DefaultOrderDisputeService.retainedStore(request, order);
    return { order, storeCode, pins: this.pins(request, order, storeCode) };
  },

  /** Performs only a privately authorized insert or compare-and-set through generated persistence. */
  write: async function (request, operation, model, query, permit) {
    if (permit !== writePermit) this.fail();
    const storage = SERVICE.DefaultOrderDisputeService.storage(request);
    const input = operation === "save"
      ? { ...storage, model: structuredClone(model), options: { insertOnly: true, recursive: false, returnModified: false } }
      : { ...storage, model: structuredClone(model), query: structuredClone(query), options: { upsert: false, recursive: false, returnModified: false } };
    writes.add(input);
    try {
      const response = await SERVICE.DefaultOrderReviewAdmissionRecordService[operation](input);
      if (operation === "update") {
        SERVICE.DefaultOrderRefundExceptionService.assertWrite(response);
      } else {
        const saved = confirmedGeneratedInsertRow(response);
        if (!saved || Object.entries(model).some(([key, value]) => !isDeepStrictEqual(saved[key], value))) this.fail();
      }
    } finally {
      writes.delete(input);
    }
  },

  /** Exposes only the stable reviewed admission identity and outcome. */
  receipt: function (row) {
    return { orderCode: row.orderCode, operation: row.operation, status: row.status, revision: row.revision };
  },

  /** Loads the independent capability selection for the reviewed operation. */
  operationPolicy: function (operation, tenant) {
    const owner = operation === "DISPUTE" ? SERVICE.DefaultOrderDisputeService : SERVICE.DefaultOrderRefundRecoveryService;
    return owner.policy(tenant);
  },

  /** Reads one review candidate under the same human scope as adoption. */
  preflight: async function (input) {
    if (input.payload != null && Object.keys(input.payload).length) this.fail();
    const request = await this.operator(input);
    const { code: orderCode, operation } = input;
    const { row, placement } = await this.read(request, orderCode, operation);
    const { order, storeCode, pins } = await this.retainedOrder(request, orderCode);
    if (!isDeepStrictEqual(this.placement(), placement)) this.fail();
    if (!row) {
      await SERVICE.DefaultOrderDisputeService.firstUseAdmission(request, order, storeCode, operation, this.operationPolicy(operation, request.tenant));
      if (!Number.isSafeInteger(order.revision) || order.revision < 0) this.fail();
      return { orderCode, operation, status: "READY", revision: order.revision };
    }
    if (row.status === "REVOKED") {
      const owner = SERVICE.DefaultOrderRefundExceptionApprovalGovernanceService;
      if (row.active !== false || row.revision !== 1 || !owner.validReview(row.review) ||
          !owner.validReview(row.revocation) || row.revocation.expectedRevision !== 0 ||
          !isDeepStrictEqual(row.pins, pins)) this.fail();
    } else if (!await this.decision(request, order, storeCode, operation)) this.fail();
    return this.receipt(row);
  },

  /** Adopts a currently admitted individual Order operation after fresh human and owner review. */
  approve: async function (input) {
    input = structuredClone(input);
    const request = await this.operator(input);
    const review = this.command(input, request);
    const operation = input.operation;
    const orderCode = input.code;
    const { query, placement, row } = await this.read(request, orderCode, operation);
    const retained = await this.retainedOrder(request, orderCode);
    const reviewOwner = SERVICE.DefaultOrderRefundExceptionApprovalGovernanceService;
    if (row) {
      if (!reviewOwner.sameReview(row.review, review)) this.fail();
      await this.decision(request, retained.order, retained.storeCode, operation);
      return this.receipt(row);
    }
    const owner = SERVICE.DefaultOrderDisputeService;
    const admission = await owner.firstUseAdmission(request, retained.order, retained.storeCode, operation, this.operationPolicy(operation, request.tenant));
    const { decision } = admission;
    if (decision.ownerPort !== null && (typeof decision.ownerPort !== "string" || !decision.ownerPort)) this.fail();
    const freshRequest = await this.operator(input);
    const current = await this.retainedOrder(freshRequest, orderCode);
    if (retained.order.revision !== review.expectedRevision || current.order.revision !== review.expectedRevision ||
        !isDeepStrictEqual(current.pins, retained.pins) || !isDeepStrictEqual(this.placement(), placement) ||
        !isDeepStrictEqual(await owner.firstUseAdmission(freshRequest, current.order, current.storeCode, operation, this.operationPolicy(operation, freshRequest.tenant)), admission))
      this.fail();
    const model = { ...query, tenant: request.tenant, placement, pins: current.pins, decision, review,
      status: "APPROVED", active: true, revision: 0 };
    await this.write(request, "save", model, undefined, writePermit);
    const saved = (await this.read(request, orderCode, operation)).row;
    if (!saved || Object.entries(model).some(([key, value]) => !isDeepStrictEqual(saved[key], value))) this.fail();
    return this.receipt(saved);
  },

  /** Permanently revokes an adopted decision and prevents legacy fallback for the same operation. */
  revoke: async function (input) {
    input = structuredClone(input);
    const request = await this.operator(input);
    const review = this.command(input, request);
    const { query, placement, row } = await this.read(request, input.code, input.operation);
    const reviewOwner = SERVICE.DefaultOrderRefundExceptionApprovalGovernanceService;
    if (!row || row.pins?.enterpriseCode !== request.enterpriseCode || row.pins.ownerId === request.ownerId) this.fail();
    if (row.status === "REVOKED" && row.active === false && row.revision === review.expectedRevision + 1 &&
        reviewOwner.sameReview(row.revocation, review)) return this.receipt(row);
    if (row.status !== "APPROVED" || row.active !== true || row.revision !== review.expectedRevision) this.fail();
    await this.operator(input);
    if (!isDeepStrictEqual(this.placement(), placement)) this.fail();
    const model = { code: row.code, status: "REVOKED", active: false, revision: row.revision + 1, revocation: review };
    await this.write(request, "update", model, { ...query, tenant: request.tenant, placement, pins: row.pins,
      decision: row.decision, review: row.review, active: true, status: "APPROVED", revision: row.revision }, writePermit);
    const saved = (await this.read(request, input.code, input.operation)).row;
    if (!saved || Object.entries(model).some(([key, value]) => !isDeepStrictEqual(saved[key], value)) ||
        !isDeepStrictEqual(saved.pins, row.pins) || !isDeepStrictEqual(saved.decision, row.decision) ||
        !isDeepStrictEqual(saved.review, row.review)) this.fail();
    return this.receipt(saved);
  },
};
