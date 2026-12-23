/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
"use strict";
const { isDeepStrictEqual } = require("node:util");
/**
 * @module order/src/service/defaultOrderLifecycleOperationService
 * @description Persists immutable lifecycle intent and maker-checker decisions through generated repositories.
 * @layer service
 * @owner order
 * @override A later active module can extend DefaultOrderLifecycleOperationService through the service loader using the same artifact name.
 */
module.exports = {
  /** Admits a Profile-resolved typed purchaser, reads the owned Order and uses Digital's retained ownership policy before reverse intent. No financial effects. */
  participantLifecycle: async function (operation, participant) {
    const owner = SERVICE.DefaultOrderOperationService;
    const orders = await owner.orders(participant), order = orders[0];
    if (orders.length !== 1 || !order || order.code !== participant.orderCode) throw owner.accessDeniedError();
    const request = { ...participant, enterpriseCode: order.enterpriseCode, storeCode: order.storeCode };
    if (operation === "listOwn") return owner.lifecycle(request, order.code);
    if (!["preview", "create"].includes(operation)) throw new Error("Unsupported participant lifecycle operation");
    // An appeal is review intent, not financial reversal authority.
    if (request.payload?.requestType === "APPEAL") return this[operation](request);
    const entries = await owner.entries(request, order.code);
    const expectsDigital = entries.some(entry => entry.evidence?.digitalReservationCodes?.length > 0);
    const digital = SERVICE.DefaultDigitalCommerceEntitlementService;
    if (!digital?.listEntitlements) {
      if (expectsDigital) throw new Error("Digital lifecycle evidence is unavailable");
      return this[operation](request);
    }
    const items = await digital.listEntitlements(request, { ownerId: request.ownerId, orderCode: order.code });
    if (!Array.isArray(items) || items.some(item => !item || item.tenant !== request.tenant ||
        item.enterpriseCode !== order.enterpriseCode || item.ownerId !== request.ownerId || item.orderCode !== order.code))
      throw new Error("Digital lifecycle evidence is outside the owned Order");
    if (expectsDigital && !items.length) throw new Error("Digital lifecycle evidence is unavailable");
    if (items.some(item => item.digitalDeliveryType === "DIGITAL_OWNERSHIP")) {
      const decision = await SERVICE.DefaultDigitalCommerceOwnershipService.refund({ ...request, entries }, items, "preview");
      if (typeof decision?.eligible !== "boolean") throw new Error("Digital lifecycle policy is unavailable");
      if (!decision.eligible) {
        if (operation === "create") throw new CLASSES.NodicsError("ERR_ORDER_LIFECYCLE_INELIGIBLE", "Lifecycle request is ineligible: " + decision.reason);
        const preview = await this.preview(request);
        return Object.freeze({ ...preview, eligible: false, reason: decision.reason,
          reasonCode: decision.reason, requiresApproval: false, automationPlan: [], refundPreview: null });
      }
    }
    // Coupon finality belongs to Digital's retained purchase policy, not generic lifecycle defaults.
    const coupons = items.filter(item => item.digitalDeliveryType === "COUPON_CODE");
    if (coupons.length) {
      if (typeof digital.revocationPolicy !== "function") throw new Error("Digital lifecycle policy is unavailable");
      const decisions = coupons.map(item => digital.revocationPolicy(item, request.payload?.requestType));
      if (decisions.some(decision => typeof decision?.refundable !== "boolean" ||
          !["BLOCKED", "MANUAL_REVIEW", "REVOKE_AND_REFUND"].includes(decision.policyDecision)))
        throw new Error("Digital lifecycle policy is unavailable");
      if (decisions.some(decision => decision.reasonCode === "DIGITAL_COUPON_PURCHASE_FINAL")) {
        const reason = "DIGITAL_COUPON_PURCHASE_FINAL";
        if (operation === "create") throw new CLASSES.NodicsError("ERR_ORDER_LIFECYCLE_INELIGIBLE", "Lifecycle request is ineligible: " + reason);
        const preview = await this.preview(request);
        return Object.freeze({ ...preview, eligible: false, reason, reasonCode: reason,
          requiresApproval: false, automationPlan: [], refundPreview: null, refundMethods: [], returnMethods: [] });
      }
    }
    return this[operation](request);
  },
  /** Resolves the lifecycle repository adapter. @returns {Object} Repository service. */
  repository: function () {
    return SERVICE.DefaultOrderLifecycleRepositoryService;
  },
  /** Builds service credentials for owner-bounded operational lifecycle persistence. @param {Object} request Request. @returns {Object} Service auth data. */
  serviceAuthData: function (request) {
    return {
      tenant: request.tenant ?? request.authData?.tenant,
      enterpriseCode: request.enterpriseCode,
      principalId: "commerceOrderLifecycleOperationService",
      code: "commerceOrderLifecycleOperationService",
      loginId: "commerceOrderLifecycleOperationService",
      principalType: "service",
      userGroups: ["serviceAccountUserGroup"],
      groups: ["serviceAccountUserGroup"],
    };
  },
  /** Adds operational persistence fields expected by generated schemas. @param {Object} model Lifecycle model. @returns {Object} Persistable model. */
  persistenceModel: function (model) {
    const now = new Date();
    return Object.assign(
      {
        active: true,
        created: now,
        updated: now,
        occurredAt: model.occurredAt || now,
      },
      model,
    );
  },
  /** Resolves the default customer-facing policy for one reverse lifecycle type. @param {string} requestType Lifecycle type. @returns {Object} Policy summary. */
  policyFor: function (requestType) {
    const policies = {
      CANCELLATION: {
        eligible: true,
        reasonCodes: [
          "CUSTOMER_CHANGED_MIND",
          "FOUND_BETTER_PRICE",
          "ORDERED_BY_MISTAKE",
        ],
        itemSelectionRequired: true,
        quantitySelectionRequired: true,
        rejectionAppealSupported: true,
        downstreamOwners: [
          "order",
          "payment",
          "inventory",
          "fulfillment",
          "digitalCommerce",
          "workflow",
        ],
      },
      RETURN: {
        eligible: true,
        reasonCodes: [
          "SIZE_OR_EXPECTATION_MISMATCH",
          "DAMAGED_ITEM",
          "WRONG_ITEM",
        ],
        itemSelectionRequired: true,
        quantitySelectionRequired: true,
        rmaRequired: true,
        inspectionRequired: true,
        rejectionAppealSupported: true,
        downstreamOwners: [
          "order",
          "fulfillment",
          "inventory",
          "payment",
          "workflow",
        ],
      },
      REFUND: {
        eligible: true,
        reasonCodes: [
          "REFUND_STATUS_REQUESTED",
          "PARTIAL_REFUND_REQUESTED",
          "DELAYED_REFUND",
        ],
        refundMethods: ["ORIGINAL_PAYMENT", "STORE_CREDIT", "MANUAL_REVIEW"],
        refundPreviewRequired: true,
        reconciliationSupported: true,
        rejectionAppealSupported: true,
        downstreamOwners: ["order", "payment", "digitalCommerce", "workflow"],
      },
      EXCHANGE: {
        eligible: true,
        reasonCodes: [
          "SIZE_OR_EXPECTATION_MISMATCH",
          "WRONG_ITEM",
          "DAMAGED_ITEM",
        ],
        itemSelectionRequired: true,
        quantitySelectionRequired: true,
        rmaRequired: true,
        replacementSelectionRequired: true,
        inspectionRequired: true,
        rejectionAppealSupported: true,
        downstreamOwners: [
          "order",
          "fulfillment",
          "inventory",
          "payment",
          "workflow",
        ],
      },
      REPLACEMENT: {
        eligible: true,
        reasonCodes: ["DAMAGED_ITEM", "WRONG_ITEM", "MISSING_PART"],
        itemSelectionRequired: true,
        quantitySelectionRequired: true,
        rmaRequired: true,
        replacementSelectionRequired: true,
        inspectionRequired: true,
        rejectionAppealSupported: true,
        downstreamOwners: ["order", "fulfillment", "inventory", "workflow"],
      },
      APPEAL: {
        eligible: true,
        reasonCodes: [
          "CANCELLATION_REJECTED",
          "RETURN_REJECTED",
          "REFUND_DELAYED",
          "REFUND_REJECTED",
        ],
        itemSelectionRequired: false,
        quantitySelectionRequired: false,
        appealEvidenceRequired: true,
        downstreamOwners: ["order", "workflow"],
      },
    };
    return (
      policies[requestType] || {
        eligible: false,
        reasonCodes: [],
        downstreamOwners: ["order"],
      }
    );
  },

  /** Builds safe customer-provided evidence for reverse lifecycle orchestration. @param {Object} request Request. @returns {Object} Evidence. */
  evidence: function (request) {
    const input = request.payload || {};
    const evidence = Object.assign({}, input.evidence || {});
    for (const key of ["submissionIntent", "execution", "downstream", "approval", "steps"])
      delete evidence[key];
    const quantity = Number(evidence.quantity || input.quantity || 1);
    const productCodes = evidence.productCodes || input.productCodes || [];
    return Object.assign(evidence, {
      quantity:
        Number.isFinite(quantity) && quantity > 0 ? String(quantity) : "1",
      productCodes: Array.isArray(productCodes)
        ? productCodes
        : [productCodes].filter(Boolean),
      returnMethod: evidence.returnMethod || input.returnMethod,
      refundMethod:
        evidence.refundMethod || input.refundMethod || "ORIGINAL_PAYMENT",
      customerComment:
        evidence.customerComment || evidence.comment || input.comment,
      replacementProductCode:
        evidence.replacementProductCode || input.replacementProductCode,
      preferredResolution:
        evidence.preferredResolution || input.preferredResolution,
      appealReferenceCode:
        evidence.appealReferenceCode || input.appealReferenceCode,
      appealReason: evidence.appealReason || input.appealReason,
      rmaCode: evidence.rmaCode,
      returnTrackingStatus: evidence.returnTrackingStatus || "NOT_STARTED",
      inspectionStatus: evidence.inspectionStatus || "PENDING",
      disposition: evidence.disposition || "PENDING",
      refundStatus: evidence.refundStatus || "NOT_REQUESTED",
      reconciliationStatus: evidence.reconciliationStatus || "NOT_REQUIRED",
    });
  },

  /** Calculates a conservative customer-visible refund preview. @param {Object} request Request. @param {Object} evidence Evidence. @returns {Object} Refund preview. */
  refundPreview: function (request, evidence) {
    const amount = request.payload && request.payload.refundAmount;
    return {
      currency: (request.payload && request.payload.currency) || "USD",
      amount: amount ? String(amount) : "PENDING_CALCULATION",
      method: evidence.refundMethod || "ORIGINAL_PAYMENT",
      status: amount ? "ESTIMATED" : "REQUIRES_BACKOFFICE_CALCULATION",
      reconciliationRequired:
        evidence.reconciliationStatus === "REQUIRED" ||
        (request.payload && request.payload.requestType) === "REFUND",
    };
  },

  /** Builds owner-specific automation plan entries without executing downstream domains. @param {Object} request Request. @param {Object} policy Policy. @param {Object} evidence Evidence. @returns {Array} Plan entries. */
  automationPlan: function (request, policy, evidence) {
    const requestType = request.payload.requestType;
    const plan = [];
    if (requestType === "CANCELLATION") {
      plan.push({
        step: "reservation-release",
        owner: "inventory",
        trigger: "before fulfillment release",
        customerVisibleState: "Cancellation requested",
      });
      plan.push({
        step: "digital-revocation",
        owner: "digitalCommerce",
        trigger: "digital entitlement policy",
        customerVisibleState: "Digital purchase review",
      });
    }
    if (["RETURN", "EXCHANGE", "REPLACEMENT"].includes(requestType)) {
      plan.push({
        step: "return-logistics",
        owner: "fulfillment",
        trigger: evidence.returnMethod || "RETURN_METHOD_REQUIRED",
        customerVisibleState: "Return method selected",
      });
      plan.push({
        step: "inspection-disposition",
        owner: "fulfillment+inventory",
        trigger: "return received",
        customerVisibleState: "Return received for inspection",
      });
    }
    if (["EXCHANGE", "REPLACEMENT"].includes(requestType)) {
      plan.push({
        step: "replacement-reservation",
        owner: "inventory",
        trigger:
          evidence.replacementProductCode ||
          evidence.preferredResolution ||
          "REPLACEMENT_SELECTION_REQUIRED",
        customerVisibleState: "Replacement selection received",
      });
      plan.push({
        step: "exchange-shipment",
        owner: "fulfillment",
        trigger: "replacement stock reserved",
        customerVisibleState: "Replacement shipment preparation",
      });
    }
    if (["RETURN", "REFUND", "EXCHANGE"].includes(requestType)) {
      plan.push({
        step: "refund-reconciliation",
        owner: "payment",
        trigger: evidence.refundMethod || "ORIGINAL_PAYMENT",
        customerVisibleState: "Refund review in progress",
      });
    }
    if (["CANCELLATION", "RETURN", "REFUND"].includes(requestType)) {
      plan.push({
        step: "digital-reversal-policy",
        owner: "digitalCommerce",
        trigger: "claim and redemption state",
        customerVisibleState: "Digital eligibility checked",
      });
    }
    if (requestType === "APPEAL" || policy.rejectionAppealSupported === true) {
      plan.push({
        step: "appeal-sla-review",
        owner: "workflow+order",
        trigger: evidence.appealReferenceCode || "REJECTION_OR_DELAY",
        customerVisibleState:
          requestType === "APPEAL"
            ? "Appeal submitted"
            : "Appeal available if rejected",
      });
    }
    return plan;
  },

  /** Evaluates lifecycle request prerequisites. @param {Object} request Request. @returns {Promise<Object>} Immutable preview. */
  preview: async function (request) {
    if (
      !request.orderCode ||
      ![
        "CANCELLATION",
        "RETURN",
        "REFUND",
        "EXCHANGE",
        "REPLACEMENT",
        "APPEAL",
      ].includes(request.payload.requestType)
    )
      throw new Error("Order and lifecycle request type are required");
    const policy = this.policyFor(request.payload.requestType);
    const evidence = this.evidence(request);
    const requiresRma = ["RETURN", "EXCHANGE", "REPLACEMENT"].includes(
      request.payload.requestType,
    );
    const fulfillment = SERVICE.DefaultFulfillmentOperationService;
    const returnMethods = requiresRma && fulfillment?.returnMethods
      ? (await fulfillment.returnMethods({ tenant: request.tenant, authData: request.authData,
          storeCode: request.storeCode, merchantEnterprise: request.enterpriseCode })).methods.map(method => method.code) : [];
    if (requiresRma && request.storeCode && (!returnMethods.length ||
        (evidence.returnMethod !== undefined && !returnMethods.includes(evidence.returnMethod))))
      throw new Error("The selected return method is unavailable for this Store");
    const preview = {
      tenant: request.tenant,
      enterpriseCode: request.enterpriseCode,
      ownerId: request.ownerId,
      orderCode: request.orderCode,
      requestType: request.payload.requestType,
      status: "PREVIEWED",
      eligible: policy.eligible === true,
      requiresApproval: request.payload.requestType === "REFUND",
      policyVersion: request.payload.policyVersion || "1",
      reasonCodes: policy.reasonCodes,
      itemSelectionRequired: policy.itemSelectionRequired === true,
      quantitySelectionRequired: policy.quantitySelectionRequired === true,
      replacementSelectionRequired:
        policy.replacementSelectionRequired === true,
      appealEvidenceRequired: policy.appealEvidenceRequired === true,
      inspectionRequired: policy.inspectionRequired === true,
      returnMethods,
      refundMethods: policy.refundMethods || ["ORIGINAL_PAYMENT"],
      rmaCode: requiresRma
        ? evidence.rmaCode || `${request.orderCode}:RMA:${Date.now()}`
        : undefined,
      refundPreview: this.refundPreview(request, evidence),
      automationPlan: this.automationPlan(request, policy, evidence),
      downstreamOwners: policy.downstreamOwners,
      rejectionAppealSupported: policy.rejectionAppealSupported === true,
      correlationId: request.correlationId || request.requestId,
    };
    return Object.freeze(preview);
  },
  /** Reads the one scoped submission and accepts only its original customer intent. */
  originalSubmission: async function (request, authData, intent) {
    const rows = await this.repository().list(
      request.tenant, { ownerId: request.ownerId, idempotencyKey: request.idempotencyKey }, authData, 2);
    if (!Array.isArray(rows) || rows.length > 1)
      throw new Error("Order lifecycle submission is ambiguous; inspect the original intent");
    if (rows.length && !isDeepStrictEqual(rows[0].evidence?.submissionIntent, intent))
      throw new Error("Replay requires the original submission intent; legacy requests require manual review");
    return rows[0];
  },
  /** Idempotently creates a lifecycle request. @param {Object} request Request. @returns {Promise<Object>} Persisted request. */
  create: async function (request) {
    if (!request.idempotencyKey) throw new Error("Idempotency-Key is required");
    const serviceAuth = this.serviceAuthData(request);
    const submissionIntent = this.submissionIntent(request);
    const existing = await this.originalSubmission(request, serviceAuth, submissionIntent);
    if (existing) return existing;
    const preview = await this.preview(request);
    const evidence = this.evidence(request);
    if (preview.rmaCode && request.storeCode && !preview.returnMethods.includes(evidence.returnMethod))
      throw new Error("Select an available Store return method");
    evidence.submissionIntent = submissionIntent;
    if (preview.rmaCode && !evidence.rmaCode)
      evidence.rmaCode = preview.rmaCode;
    if (preview.refundPreview) evidence.refundPreview = preview.refundPreview;
    const model = this.persistenceModel(Object.assign({}, preview, {
      code: request.payload.code, revision: 0, idempotencyKey: request.idempotencyKey, status: "SUBMITTED", evidence,
    }));
    try {
      return await this.repository().save(request.tenant, model, serviceAuth);
    } catch (failure) {
      // A competing insert or lost response can leave the original command durable.
      const committed = await this.originalSubmission(request, serviceAuth, submissionIntent).catch(() => undefined);
      if (committed) return committed;
      throw failure;
    }
  },
  /** Binds a submission key to normalized customer intent, excluding generated execution evidence. */
  submissionIntent: function (request) {
    const payload = request.payload || {};
    const evidence = this.evidence(request);
    for (const key of ["submissionIntent", "execution", "downstream", "approval", "steps"])
      delete evidence[key];
    return JSON.parse(JSON.stringify({
      tenant: request.tenant, enterpriseCode: request.enterpriseCode,
      ownerId: request.ownerId, orderCode: request.orderCode,
      code: payload.code, requestType: payload.requestType,
      reasonCode: payload.reasonCode, policyVersion: payload.policyVersion || 1,
      refundAmount: payload.refundAmount, currency: payload.currency, evidence,
    }));
  },
  /** Generic requests are not a qualified physical reversal or original-payment approval authority. */
  reverseExecutionGate: function (request, record) {
    if (!["CANCELLATION", "RETURN", "REFUND"].includes(record.requestType)) return null;
    const recovery = Object.keys(record.evidence?.downstream || {}).length > 0 ||
      ["APPROVED", "RECONCILING", "RECONCILIATION_REQUIRED", "RETURN_RECEIVED", "INSPECTED", "DISPOSITION_RECORDED"].includes(record.status);
    if (!recovery && request.actionCode === "REJECT") return null;
    return {
      status: "BLOCKED",
      actionCode: request.actionCode,
      missingGate: record.requestType === "REFUND"
        ? "scoped-original-capture-refund-approval"
        : "qualified-operator-physical-stock-reversal-owner",
      recoveryRequired: recovery,
      nextAction: recovery ? "MANUAL_RECONCILIATION_OF_EXISTING_OWNER_EVIDENCE" : "MANUAL_REVIEW_PENDING_QUALIFIED_OWNER",
    };
  },
  /** Lists customer-owned lifecycle requests. @param {Object} request Request. @returns {Promise<Array>} Results. */
  listOwn: function (request) {
    return this.repository().list(
      request.tenant,
      { ownerId: request.ownerId, orderCode: request.orderCode },
      this.serviceAuthData(request),
      request.query.limit,
    );
  },
  /** Lists bounded operator lifecycle requests. @param {Object} request Request. @returns {Promise<Array>} Results. */
  list: function (request) {
    const owner = SERVICE.DefaultOrderBusinessAccessService;
    const context = owner.context(request, "commerce.lifecycle.read");
    const limit = request.query?.limit === undefined ? 50 : Number(request.query.limit);
    return owner.lifecycleRows(request, context, {}, limit);
  },
  /** Returns true when an action is supported by Order lifecycle orchestration. @param {string} actionCode Action code. @returns {boolean} Supported flag. */
  isSupportedAction: function (actionCode) {
    return [
      "APPROVE",
      "REJECT",
      "RETRY",
      "RECONCILE",
      "MARK_RECEIVED",
      "MARK_INSPECTED",
      "DISPOSITION",
    ].includes(actionCode);
  },
  /** Resolves the next lifecycle status for an operator action. @param {string} actionCode Action code. @returns {string} Status. */
  actionStatus: function (actionCode) {
    return {
      APPROVE: "APPROVED",
      REJECT: "REJECTED",
      RETRY: "RETRY_PENDING",
      RECONCILE: "RECONCILING",
      MARK_RECEIVED: "RETURN_RECEIVED",
      MARK_INSPECTED: "INSPECTED",
      DISPOSITION: "DISPOSITION_RECORDED",
    }[actionCode];
  },
  /** Invokes downstream owner services for approved operator lifecycle actions. @param {Object} request Operator request. @param {Object} record Lifecycle record. @returns {Promise<Object>} Downstream evidence. */
  downstreamActionEvidence: async function (request, record) {
    const gate = this.reverseExecutionGate(request, record);
    if (gate) throw new Error("Reverse execution blocked: " + gate.missingGate);
    const evidence = {},
      payload = request.payload || {},
      recordEvidence = record.evidence || {};
    if (
      ["EXCHANGE", "REPLACEMENT"].includes(record.requestType) &&
      request.actionCode === "APPROVE"
    ) {
      const replacementRequest = {
        tenant: request.tenant,
        ownerId: record.ownerId,
        orderCode: record.orderCode,
        actorId: request.actorId,
        idempotencyKey:
          payload.inventoryIdempotencyKey ||
          [record.code, request.actionCode, "replacement"].join(":"),
        payload: Object.assign({}, payload, {
          productCodes: payload.productCodes || recordEvidence.productCodes,
          replacementProductCode:
            payload.replacementProductCode ||
            recordEvidence.replacementProductCode,
          preferredResolution:
            payload.preferredResolution || recordEvidence.preferredResolution,
        }),
        correlationId: request.correlationId || request.requestId,
        authData: request.authData,
      };
      if (
        SERVICE.DefaultInventoryReplacementReservationService &&
        typeof SERVICE.DefaultInventoryReplacementReservationService
          .reserveReplacement === "function"
      ) {
        evidence.inventory =
          await SERVICE.DefaultInventoryReplacementReservationService.reserveReplacement(
            replacementRequest,
          );
      }
      if (
        SERVICE.DefaultFulfillmentExchangeShipmentService &&
        typeof SERVICE.DefaultFulfillmentExchangeShipmentService
          .createExchangeShipment === "function"
      ) {
        evidence.fulfillment =
          await SERVICE.DefaultFulfillmentExchangeShipmentService.createExchangeShipment(
            Object.assign({}, replacementRequest, {
              idempotencyKey:
                payload.fulfillmentIdempotencyKey ||
                [record.code, request.actionCode, "exchangeShipment"].join(":"),
            }),
          );
      }
    }
    if (
      record.requestType === "APPEAL" &&
      request.actionCode === "APPROVE" &&
      SERVICE.DefaultWorkflowAppealSlaService &&
      typeof SERVICE.DefaultWorkflowAppealSlaService.startAppealReview ===
        "function"
    ) {
      evidence.workflow =
        await SERVICE.DefaultWorkflowAppealSlaService.startAppealReview({
          tenant: request.tenant,
          ownerId: record.ownerId,
          orderCode: record.orderCode,
          requestCode: record.code,
          actorId: request.actorId,
          idempotencyKey:
            payload.workflowIdempotencyKey ||
            [record.code, request.actionCode, "appealSla"].join(":"),
          payload: Object.assign({}, payload, {
            appealReferenceCode:
              payload.appealReferenceCode || recordEvidence.appealReferenceCode,
            appealReason: payload.appealReason || recordEvidence.appealReason,
          }),
          correlationId: request.correlationId || request.requestId,
          authData: request.authData,
        });
    }
    return evidence;
  },
  /** Applies an approved maker-checker action. @param {Object} request Request. @returns {Promise<Object>} Updated request. */
  action: async function (request) {
    const owner = SERVICE.DefaultOrderBusinessAccessService;
    const context = owner.context(request, "commerce.lifecycle.act");
    request = { ...request, enterpriseCode: context.enterpriseCode, actorId: context.actorId };
    const records = await owner.lifecycleRows(request, context, { code: request.requestCode }, 2);
    if (records.length > 1) throw new Error("Lifecycle request identity is ambiguous");
    const record = records[0];
    if (!record) throw new Error("Lifecycle request not found");
    if (record.evidence?.caseCode && record.evidence?.approval)
      throw new Error(
        "Use the scoped refund recovery operation for this record",
      );
    if (record.requestType === "DISPUTE")
      throw new Error("Use the scoped manual review operation for this case");
    if (record.ownerId === request.actorId)
      throw new Error("Maker-checker separation is required");
    if (!this.isSupportedAction(request.actionCode))
      throw new Error("Unsupported lifecycle action");
    const gate = this.reverseExecutionGate(request, record);
    if (gate) {
      const status = gate.recoveryRequired ? "RECONCILIATION_REQUIRED" : "SUBMITTED";
      const prior = record.evidence?.execution;
      const sameAction = prior?.actionCode === request.actionCode && prior?.actorId === request.actorId;
      const execution = { ...gate, actorId: request.actorId,
        correlationId: sameAction ? prior.correlationId : request.correlationId || request.requestId || record.correlationId || record.code,
        beforeStatus: record.evidence?.execution?.beforeStatus || record.status, afterStatus: status,
        occurredAt: record.evidence?.execution?.occurredAt };
      if (record.status === status && isDeepStrictEqual(record.evidence?.execution, execution)) return record;
      execution.occurredAt = new Date().toISOString();
      owner.assertCurrent(request, context);
      return this.repository().update(request.tenant, record, {
        status, revision: Number(record.revision || 0) + 1,
        evidence: { ...record.evidence, execution, lastActionBy: request.actorId },
      }, owner.persistenceAuth());
    }
    const downstream = await this.downstreamActionEvidence(request, record);
    owner.assertCurrent(request, context);
    return this.repository().update(
      request.tenant,
      record,
      {
        status: this.actionStatus(request.actionCode),
        revision: Number(record.revision || 0) + 1,
        evidence: Object.assign({}, record.evidence, {
          lastActionBy: request.actorId,
          reason: request.payload.reason,
          downstream,
        }),
      },
      owner.persistenceAuth(),
    );
  },
};
