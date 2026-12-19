/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
"use strict";
const crypto = require("node:crypto");
const { isDeepStrictEqual } = require("node:util");
/** @module order/service/defaultOrderDisputeService @description Records customer-reviewed cancellation, refund and dispute requests in the canonical Order lifecycle store for manual review, with scoped operator resolution and no automatic money or ownership reversal. @layer service @owner order @override Extend reviewed Store and application decisions through the Order owner. Physical reversal requires independent Fulfillment admission. */
const { affirmative } = require("../utils/utils");
const { isAcknowledgedGeneratedFind, confirmedGeneratedInsertRow, isConfirmedGeneratedRevisionUpdate } = require("../../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils");
module.exports = {
  /** Resolves deployment-specific manual review availability. */
  policy: function (tenant) {
    return (CONFIG.get("order", tenant) || {}).disputes || {};
  },
  /** Projects review intent from retained Store admission and current Digital owner policy; never grants reversal authority. */
  eligibility: async function (request, order) {
    const unavailable = { eligible: false, resolutions: [], reasonCode: "ORDER_REVIEW_UNAVAILABLE" };
    try {
      if (request.authData?.principalType !== "customer" || !request.tenant ||
          request.authData.tenant !== undefined && request.authData.tenant !== request.tenant) return unavailable;
      const scope = { ...request, enterpriseCode: order.enterpriseCode };
      const digital = SERVICE.DefaultDigitalCommerceEntitlementService;
      if (!digital?.listEntitlements || !digital.revocationPolicy) return unavailable;
      const items = await digital.listEntitlements(scope, { ownerId: order.ownerId, orderCode: order.code });
      if (!Array.isArray(items) || items.some(item => !item ||
          item.tenant !== request.tenant || item.enterpriseCode !== order.enterpriseCode ||
          item.ownerId !== order.ownerId || item.orderCode !== order.code)) return unavailable;
      const decisions = items.map(item => digital.revocationPolicy(item, "REFUND"));
      if (decisions.some(decision => typeof decision?.refundable !== "boolean" ||
          !["BLOCKED", "MANUAL_REVIEW", "REVOKE_AND_REFUND"].includes(decision.policyDecision))) return unavailable;
      if (decisions.some(decision => decision?.reasonCode === "DIGITAL_COUPON_PURCHASE_FINAL"))
        return { eligible: false, resolutions: [], reasonCode: "DIGITAL_COUPON_PURCHASE_FINAL" };
      // Finality describes the owned purchase even when manual review is not admitted.
      await this.policyAdmission(scope, order, this.policy(scope.tenant));
      // Ownership delivery has a separate domain reversal contract, not coupon review authority.
      if (items.some(item => item.digitalDeliveryType !== "COUPON_CODE")) return unavailable;
      const resolutions = ["DISPUTE", "CANCELLATION", "RETURN", "REFUND"].filter(type =>
        type === "DISPUTE" || items.every(item => digital.revocationPolicy(item, type)?.refundable === true));
      return { eligible: true, resolutions, reasonCode: "MANUAL_REVIEW" };
    } catch {
      return unavailable;
    }
  },
  /** Rejects invalid or inaccessible requests without exposing other orders. */
  fail: function (message) {
    throw new CLASSES.NodicsError("ERR_ORDER_DISPUTE_INVALID", message);
  },
  /** Applies authenticated enterprise and Commerce principal context only. */
  context: function (input) {
    const auth = input.authData || {},
      enterpriseCode = auth.enterpriseCode || auth.entCode,
      ownerId = auth.principalId || auth.code || auth.loginId;
    if (!input.tenant || auth.tenant !== undefined && auth.tenant !== input.tenant)
      this.fail("Order review is unavailable");
    const enabled = this.policy(input.tenant).enabled;
    if (enabled !== undefined && enabled !== true || !enterpriseCode || !ownerId)
      this.fail("Order review is unavailable");
    return { ...input, enterpriseCode, ownerId, orderCode: input.code };
  },
  /** Uses the canonical Order lifecycle service identity for owner-bounded records. */
  storage: function (request) {
    return {
      tenant: request.tenant,
      authData:
        SERVICE.DefaultOrderLifecycleOperationService.serviceAuthData(request),
      options: { recursive: false, skipItemCache: true },
    };
  },
  /** Unwraps generated store results without treating update counts as records. */
  rows: function (value) {
    for (let n = 0; n < 7 && value && !Array.isArray(value); n++) {
      if (!affirmative(value)) throw new Error("Order dispute owner read was unconfirmed");
      if (value.data !== undefined) value = value.data;
      else if (value.result !== undefined) value = value.result;
      else break;
    }
    if (Array.isArray(value)) return value;
    if (affirmative(value) && typeof value.code === "string" && !value.code.startsWith("SUC_")) return [value];
    throw new Error("Order dispute owner read returned no records");
  },
  /** Reads only manual dispute records within the authenticated enterprise. */
  records: async function (request, query) {
    const selection = structuredClone({ ...query, tenant: request.tenant, enterpriseCode: request.enterpriseCode, requestType: "DISPUTE" });
    const maximum = selection.code ? 1 : 100;
    const receipt = await SERVICE.DefaultOrderLifecycleRequestService.get({
      ...this.storage(request), query: structuredClone(selection),
      searchOptions: { pageSize: selection.code ? 2 : maximum, pageNumber: 1 },
    });
    const rows = receipt?.result, count = receipt?.count;
    if (receipt?.code !== "SUC_FIND_00000" || !isAcknowledgedGeneratedFind(receipt) || Object.hasOwn(receipt, "data") ||
        !Array.isArray(rows) || !Number.isSafeInteger(count) || count < 0 || (selection.code && count > 1) ||
        rows.length !== Math.min(count, maximum) || [receipt.total, receipt.totalCount].some(total => total !== undefined && total !== count) ||
        new Set(rows.map(row => row?.code)).size !== rows.length ||
        rows.some(row => typeof row?.code !== "string" || !row.code ||
          Object.entries(selection).some(([key, value]) => !isDeepStrictEqual(row[key], value)))) this.fail("The scoped Order dispute records are unconfirmed");
    return rows;
  },
  /** Projects the case and decision without unrelated order or payment evidence. */
  project: function (row) {
    return {
      code: row.code,
      orderCode: row.orderCode,
      status: row.status,
      revision: row.revision,
      requestedResolution: row.evidence.requestedResolution,
      comment: row.evidence.customerComment,
      createdAt: row.occurredAt,
      decision: row.evidence.decision,
      policy: "MANUAL_REVIEW",
      automaticReversal: false,
      refund: row.evidence.refund,
    };
  },
  /** Resolves the Store from the original scoped Cart and checks the Order's own Store pin. */
  retainedStore: async function (request, order) {
    let storeCode;
    if (order.cartCode) {
      let rows;
      try {
        rows = await SERVICE.DefaultOrderRefundExceptionService.rows(SERVICE.DefaultCartService, request, {
          code: order.cartCode, enterpriseCode: request.enterpriseCode, ownerId: order.ownerId,
        });
      } catch (error) {
        this.fail("Retained Order Store evidence is unavailable");
      }
      if (rows.length !== 1 ||
        typeof rows[0].storeCode !== "string" || !rows[0].storeCode ||
        order.evidence?.storeCode !== undefined && order.evidence.storeCode !== rows[0].storeCode)
        this.fail("Retained Order Store binding is unavailable or changed");
      storeCode = rows[0].storeCode;
    } else if (order.evidence?.storeCode !== undefined) {
      this.fail("Retained Order Cart Store cannot be verified");
    }
    return storeCode;
  },
  /** Uses the immutable original Checkout placement and the independently read shopper Cart Store. */
  reviewOrigin: function (order, storeCode) {
    if (!storeCode || order.evidence?.storeCode !== storeCode) return null;
    const { applicationCode, channelCode, salesChannelCode } = order;
    const { isOriginIdentifier } = require("./defaultOrderChannelEvidenceService");
    if (!isOriginIdentifier(applicationCode) || !isOriginIdentifier(channelCode) ||
        salesChannelCode !== undefined && !isOriginIdentifier(salesChannelCode)) return null;
    return { applicationCode, channelCode, ...(salesChannelCode === undefined ? {} : { salesChannelCode }) };
  },
  /** Returns the decision of the existing deployment policy without reading adopted approvals. */
  configuredAdmission: function (order, policy, storeCode) {
    const storeAllowed = Boolean(storeCode && policy.storeCodes?.[storeCode] === true);
    if (policy.enabled !== true) this.fail("This order is outside the review policy");
    const pinnedStore = order.evidence?.storeCode === storeCode ? storeCode : undefined;
    if (!storeAllowed) {
      const origin = this.reviewOrigin(order, storeCode);
      if (!origin || !policy.applicationStores?.some(entry =>
        entry.storeCode === storeCode && entry.applicationCode === origin.applicationCode))
        this.fail("This order is outside the review policy");
      return { basis: "APPLICATION_STORE", origin, storeAllowed: false, ownerPort: null, physicalAllowed: false };
    }
    const ownerPort = policy.ownerByStore?.[pinnedStore];
    const physicalAllowed = Boolean(pinnedStore && storeAllowed && (ownerPort === undefined || ownerPort === "fulfillmentCore"));
    return { basis: "RETAINED_STORE", storeAllowed, ownerPort: ownerPort || null, physicalAllowed };
  },
  /** Resolves first-use eligibility from the exact Order owner policy. */
  firstUseAdmission: async function (request, order, storeCode, operation, configured) {
    const owner = SERVICE.DefaultOrderReviewPolicyService;
    if (typeof owner?.firstUse !== "function") this.fail("Reviewed Order admission is unavailable");
    const { policy, governed } = await owner.firstUse(request, operation, configured);
    const decision = this.configuredAdmission(order, policy, storeCode);
    if (decision.basis === "APPLICATION_STORE" && (!request.tenant || order.tenant !== request.tenant ||
        !request.enterpriseCode || order.enterpriseCode !== request.enterpriseCode || !order.ownerId))
      this.fail("Original Order placement is outside the signed review scope");
    return { decision, governed };
  },
  /** Uses exact adopted owner evidence before the first-use Store and application policy for this operation. */
  resolvePolicyAdmission: async function (request, order, policy, operation) {
    if (policy.enabled !== undefined && policy.enabled !== true ||
        operation === "REFUND" && CONFIG.get("runtimeRole")?.publication !== "OPERATIONAL")
      this.fail("This order is outside the review policy");
    const storeCode = await this.retainedStore(request, order);
    const owner = SERVICE.DefaultOrderReviewAdmissionService;
    if (typeof owner?.decision !== "function") this.fail("Reviewed Order admission is unavailable");
    const decision = await owner.decision(request, order, storeCode, operation);
    if (decision === undefined) {
      const firstUse = await this.firstUseAdmission(request, order, storeCode, operation, policy);
      return { storeCode, ...firstUse.decision, adopted: firstUse.governed };
    }
    if (!decision || typeof decision !== "object" || Array.isArray(decision) ||
        Object.keys(decision).sort().join(",") !== "ownerPort,physicalAllowed,storeAllowed" ||
        typeof decision.storeAllowed !== "boolean" || typeof decision.physicalAllowed !== "boolean" ||
        decision.ownerPort !== null && (typeof decision.ownerPort !== "string" || !decision.ownerPort))
      this.fail("Reviewed Order admission is unavailable");
    return { storeCode, ...decision, adopted: true };
  },
  /** Preserves the existing dispute admission contract for Order and Fulfillment. */
  policyAdmission: async function (request, order, policy) {
    return (await this.resolvePolicyAdmission(request, order, policy, "DISPUTE")).storeCode;
  },
  /** Authorizes a completed customer-owned order under the configured deployment policy. */
  order: async function (request) {
    if (request.authData.principalType !== "customer")
      this.fail("Please sign in as a customer");
    const order = await SERVICE.DefaultOrderOperationService.read({
      ...request,
      query: {},
    });
    const value = order.order || order;
    if (value?.code !== request.code || value.ownerId !== request.ownerId || value.enterpriseCode !== request.enterpriseCode ||
        value.tenant !== undefined && value.tenant !== request.tenant)
      this.fail("The order was not found");
    return value;
  },
  /** Lists the customer's case history after rechecking order ownership. */
  listOwn: async function (input) {
    const request = this.context(input);
    const order = await this.order(request);
    const cases = await this.records(request, { orderCode: request.code, ownerId: request.ownerId });
    if (cases.length) await this.replayAdmission(request, order);
    else await this.policyAdmission(request, order, this.policy(request.tenant));
    return { reviewEligibility: await this.eligibility(request, order), cases: cases.map(this.project) };
  },
  /** Checks current operation and revocation before reading an original case or returning its exact command receipt. */
  replayAdmission: async function (request, order, operation = "DISPUTE") {
    const storeCode = await this.retainedStore(request, order);
    const owner = SERVICE.DefaultOrderReviewAdmissionService;
    if (typeof owner?.decision !== "function") this.fail("Reviewed Order admission is unavailable");
    const decision = await owner.decision(request, order, storeCode, operation);
    if (decision === undefined) {
      await SERVICE.DefaultOrderReviewPolicyService.firstUse(request, operation,
        operation === "REFUND" ? SERVICE.DefaultOrderRefundRecoveryService.policy(request.tenant) : this.policy(request.tenant));
    } else if (!decision || typeof decision.storeAllowed !== "boolean" || typeof decision.physicalAllowed !== "boolean" ||
        decision.ownerPort !== null && typeof decision.ownerPort !== "string") this.fail("Reviewed Order admission is unavailable");
  },
  /** Persists one immutable, explicitly confirmed manual review request with deterministic idempotency. */
  create: async function (input) {
    const request = this.context(input),
      p = request.payload || {},
      key = request.idempotencyKey;
    const order = await this.order(request);
    if (
      p.confirmed !== true ||
      typeof key !== "string" ||
      !/^[A-Za-z0-9._:-]{8,180}$/.test(key) ||
      !["CANCELLATION", "RETURN", "REFUND", "DISPUTE"].includes(p.requestedResolution) ||
      typeof p.comment !== "string" ||
      p.comment.trim().length < 10 ||
      p.comment.length > 2000
    )
      this.fail(
        "Review the request and provide a reason of 10 to 2000 characters",
      );
    const code =
      "ORDER_REVIEW_" +
      crypto
        .createHash("sha256")
        .update(
          [request.tenant, request.enterpriseCode, request.ownerId, key].join(
            "|",
          ),
        )
        .digest("hex")
        .slice(0, 32)
        .toUpperCase();
    let row = (
      await this.records(request, { code, ownerId: request.ownerId })
    )[0];
    const same = (row) =>
      row.orderCode === request.code && row.idempotencyKey === key &&
      row.evidence.requestedResolution === p.requestedResolution &&
      row.evidence.customerComment === p.comment.trim();
    if (row) {
      if (!same(row))
        this.fail("This request reference belongs to different details");
      await this.replayAdmission(request, order);
      return this.project(row);
    }
    await this.policyAdmission(request, order, this.policy(request.tenant));
    const eligibility = await this.eligibility(request, order);
    if (!eligibility.eligible || !eligibility.resolutions.includes(p.requestedResolution))
      this.fail("This order is not eligible for the requested review");
    const model = {
      tenant: request.tenant,
      created: new Date(),
      updated: new Date(),
      code,
      enterpriseCode: request.enterpriseCode,
      ownerId: request.ownerId,
      orderCode: request.code,
      requestType: "DISPUTE",
      status: "SUBMITTED",
      revision: 0,
      active: true,
      idempotencyKey: key,
      correlationId: request.correlationId || code,
      occurredAt: new Date(),
      evidence: {
        requestedResolution: p.requestedResolution,
        customerComment: p.comment.trim(),
        policy: "MANUAL_REVIEW",
        automaticReversal: false,
      },
    };
    try {
      const stored = confirmedGeneratedInsertRow(await SERVICE.DefaultOrderLifecycleRequestService.save({
        ...this.storage(request), model: structuredClone(model), options: { recursive: false, insertOnly: true },
      }));
      if (!stored || stored.code !== code || !same(stored)) this.fail("The review request was not confirmed");
    } catch (error) {
      // A lost write acknowledgement or concurrent identical submission can reconcile against the original intent.
      row = (await this.records(request, { code, ownerId: request.ownerId }))[0];
      if (!row) throw error;
    }
    row ||= (await this.records(request, { code, ownerId: request.ownerId }))[0];
    if (!row || !same(row)) this.fail("This request reference belongs to different details");
    return this.project(row);
  },
  /** Confirms the original reviewer and required permissions against the current signed Profile scope. */
  requireStaffScopes: async function (input, request, permissions, capabilities, maximumEnvelopes) {
    const router = SERVICE.DefaultSecuredRequestPipelineService;
    const { tenant, enterpriseCode, authorization } = request;
    const auth = structuredClone(request.authData);
    const admitted = () => {
      if (!tenant || !enterpriseCode || !authorization || auth?.principalType !== "human" || !auth.loginId ||
          !isDeepStrictEqual(auth, input.authData) || !isDeepStrictEqual(auth, request.authData)) return false;
      for (const context of [input, request]) {
        const headers = context.httpRequest?.headers || {};
        if ([context.tenant, context.tenantCode, auth.tenant, auth.tenantCode, headers.tenant]
            .some(value => value !== undefined && value !== tenant) ||
            [auth.enterpriseCode, auth.entCode, context.enterpriseCode, context.entCode, headers["x-enterprise-code"], headers["X-Enterprise-Code"], headers.entCode]
            .some(value => value !== undefined && value !== enterpriseCode) ||
            context.authorization !== authorization || [headers.authorization, headers.Authorization]
            .some(value => value !== undefined && value !== authorization)) return false;
      }
      return permissions.every(permission => router.isPermissionGranted(permission, router.getGrantedPermissions(request), {}));
    };
    if (!admitted()) this.fail("Order review is not permitted");
    let scope = await SERVICE.DefaultModuleService.invokeModule({
      local: false, moduleName: "profile", connectionName: "profile", targetAuthority: { publication: "OPERATIONAL" },
      apiName: "/identity/scopes/me", methodName: "GET", tenant, request: { tenant },
      secureTransport: { required: true }, followRedirects: false,
      header: { Authorization: authorization, "X-Enterprise-Code": enterpriseCode }, timeoutMs: 10000, maxAttempts: 1,
    });
    if (!admitted()) this.fail("Order review is not permitted");
    for (let depth = 0; ; depth++) {
      if (!affirmative(scope) || (Object.hasOwn(scope, "code") && (typeof scope.code !== "string" || !scope.code.startsWith("SUC_"))))
        this.fail("Profile scope resolution is unavailable");
      const hasData = Object.hasOwn(scope, "data"), hasResult = Object.hasOwn(scope, "result");
      if (!hasData && !hasResult) break;
      if (depth >= maximumEnvelopes || hasData && hasResult) this.fail("Profile scope resolution is unavailable");
      scope = hasData ? scope.data : scope.result;
    }
    if (scope.principalCode !== auth.loginId || scope.principalType !== undefined && scope.principalType !== auth.principalType ||
        scope.enterprise !== undefined && scope.enterprise?.code !== enterpriseCode ||
        !Array.isArray(scope.scopes) || !Array.isArray(scope.deniedScopes)) this.fail("Profile scope resolution is unavailable");
    for (const permission of permissions) {
      const matches = assignment => {
        if (!assignment || typeof assignment !== "object") this.fail("Profile scope resolution is unavailable");
        if (assignment.tenantCode && assignment.tenantCode !== tenant ||
            assignment.enterpriseCode && assignment.enterpriseCode !== enterpriseCode ||
            assignment.capabilityCode && assignment.capabilityCode !== "*" && !capabilities.includes(assignment.capabilityCode) ||
            assignment.permissionCode && !router.isPermissionGranted(permission, [assignment.permissionCode], {})) return false;
        return assignment.scopeType === "GLOBAL" && assignment.scopeCode === "*" ||
          assignment.scopeType === "TENANT" && assignment.scopeCode === tenant ||
          assignment.scopeType === "ENTERPRISE" && assignment.scopeCode === enterpriseCode;
      };
      if (!scope.scopes.some(matches) || scope.deniedScopes.some(matches)) this.fail("Order review is outside your assigned scope");
    }
  },
  /** Resolves current employee grants and enterprise scope through Profile. */
  staff: async function (input, permission = "commerce.dispute.review", capabilities = ["commerce", "order"]) {
    const request = this.context(input);
    await this.requireStaffScopes(input, request, [permission], capabilities, 7);
    return request;
  },
  /** Lists enterprise-bounded cases for an authorized moderator. */
  queue: async function (input) {
    const request = await this.staff(input);
    const policy = this.policy(request.tenant);
    if (policy.enabled === undefined)
      await SERVICE.DefaultOrderReviewPolicyService.firstUse(request, "DISPUTE", policy);
    return { cases: (await this.records(request, {})).map(this.project) };
  },
  /** Records a reviewed manual outcome without issuing refunds or reversing asset and reward transfers. */
  resolve: async function (input) {
    const request = await this.staff(input),
      p = request.payload || {},
      key = request.idempotencyKey;
    const policy = this.policy(request.tenant);
    if (policy.enabled === undefined)
      await SERVICE.DefaultOrderReviewPolicyService.firstUse(request, "DISPUTE", policy);
    let row = (await this.records(request, { code: request.code }))[0];
    if (!row) this.fail("The review request was not found");
    if (row.ownerId === request.ownerId)
      this.fail("A different employee must review the request");
    if (
      p.confirmed !== true ||
      typeof key !== "string" ||
      !/^[A-Za-z0-9._:-]{8,180}$/.test(key) ||
      !["RESOLVED", "REJECTED"].includes(p.outcome) ||
      typeof p.reason !== "string" ||
      p.reason.trim().length < 10 ||
      p.reason.length > 2000
    )
      this.fail("Review the outcome and provide a resolution reason");
    if (row.evidence.decision?.commandKey === key) {
      if (
        row.status !== p.outcome ||
        row.evidence.decision.reason !== p.reason.trim()
      )
        this.fail("This decision reference belongs to another outcome");
      return this.project(row);
    }
    if (row.status !== "SUBMITTED" || !Number.isSafeInteger(row.revision) || row.revision < 0 ||
        row.revision >= Number.MAX_SAFE_INTEGER || row.revision !== p.expectedRevision)
      this.fail("This case changed; reload before deciding");
    const model = {
      code: row.code, revision: row.revision + 1, status: p.outcome,
      evidence: { ...structuredClone(row.evidence), decision: {
        commandKey: key, by: request.authData.loginId, at: new Date().toISOString(),
        reason: p.reason.trim(), outcome: p.outcome,
      } },
    };
    const identity = { code: row.code, tenant: request.tenant, enterpriseCode: request.enterpriseCode,
      ownerId: row.ownerId, orderCode: row.orderCode, requestType: "DISPUTE" };
    const receipt = await SERVICE.DefaultOrderLifecycleRequestService.update({
      ...this.storage(request), query: { ...identity, revision: row.revision, status: "SUBMITTED" },
      model: structuredClone(model), options: { recursive: false, upsert: false, returnModified: false },
    });
    if (!isConfirmedGeneratedRevisionUpdate(receipt)) this.fail("Order review decision was unconfirmed");
    const saved = (await this.records(request, identity))[0];
    if (!saved || Object.entries(model).some(([key, value]) => !isDeepStrictEqual(saved[key], value)))
      this.fail("Order review decision was unconfirmed");
    return this.project(saved);
  },
};
