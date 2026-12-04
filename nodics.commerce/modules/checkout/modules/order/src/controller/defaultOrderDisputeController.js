/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
"use strict";
/**
 * @module order/controller/defaultOrderDisputeController
 * @description Maps trusted customer and moderator identities into reviewed manual Order lifecycle requests.
 * @layer controller
 * @owner order
 * @override A later active module can extend DefaultOrderDisputeController through the controller loader using the same artifact name.
 */
module.exports = {
  /** Validates a signed policy handoff against both immutable releases. */
  preflightPolicySelectorTransition: function (request, callback) {
    return this.policySelectorTransition(request, callback, false);
  },
  /** Adopts the reviewed selector on the original scoped Order through nImport. */
  adoptPolicySelectorTransition: function (request, callback) {
    return this.policySelectorTransition(request, callback, true);
  },
  /** Preserves the original signed request and the qualified private capture admission. */
  policySelectorTransition: function (request, callback, install) {
    request.httpResponse?.setHeader?.("Cache-Control", "no-store");
    const promise = Promise.resolve().then(() => {
      SERVICE.DefaultLoggerService.assertSensitiveRequest(request);
      return SERVICE.DefaultOrderReviewPolicyService.approvedTransition(request, install);
    });
    return callback ? promise.then(value => callback(null, value), callback) : promise;
  },
  /** Preflights an exact Order operation under the same private reviewed scope. */
  preflightReviewAdmission: function (request, callback) {
    return this.admissionCommand(request, callback, "preflight");
  },
  /** Moves an exact already-admitted historical Order operation into owner evidence. */
  approveReviewAdmission: function (request, callback) {
    return this.admissionCommand(request, callback, "approve");
  },
  /** Revokes an adopted review decision without editing the original Order. */
  revokeReviewAdmission: function (request, callback) {
    return this.admissionCommand(request, callback, "revoke");
  },
  /** Passes only trusted actor, route identity and the reviewed command to Order. */
  admissionCommand: function (request, callback, method) {
    request.httpResponse?.setHeader?.("Cache-Control", "no-store");
    const http = request.httpRequest || {}, headers = http.headers || {};
    const promise = Promise.resolve().then(() => {
      SERVICE.DefaultLoggerService.assertSensitiveRequest(request);
      if (Object.keys(http.query || {}).length) SERVICE.DefaultOrderReviewAdmissionService.fail();
      return SERVICE.DefaultOrderReviewAdmissionService[method]({
        tenant: request.tenant, authData: request.authData, authorization: headers.authorization,
        code: http.params?.code, operation: http.params?.kind,
        payload: http.body, idempotencyKey: headers["idempotency-key"],
      });
    }).then(data => ({ data })).catch(() => { throw new CLASSES.NodicsError("ERR_ORDER_DISPUTE_INVALID"); });
    return callback ? promise.then(value => callback(null, value), callback) : promise;
  },
  /** Records the explicitly reviewed original-case exception, privately and without executing a refund. */
  refundException: function (request, callback) {
    return this.exceptionCommand(request, callback, SERVICE.DefaultOrderRefundExceptionService, "adjudicate");
  },
  /** Admits an independent human approval for one exact original refund case. */
  approveRefundException: function (request, callback) {
    return this.exceptionCommand(request, callback, SERVICE.DefaultOrderRefundExceptionApprovalGovernanceService, "approve");
  },
  /** Permanently revokes one retained exception approval. */
  revokeRefundException: function (request, callback) {
    return this.exceptionCommand(request, callback, SERVICE.DefaultOrderRefundExceptionApprovalGovernanceService, "revoke");
  },
  /** Preserves protected request capture and original transport identity for audited exception commands. */
  exceptionCommand: function (request, callback, service, operation) {
    request.httpResponse?.setHeader?.("Cache-Control", "no-store");
    const http = request.httpRequest || {}, p = http.body, h = http.headers || {};
    const promise = Promise.resolve().then(() => {
      SERVICE.DefaultLoggerService.assertSensitiveRequest(request);
      if (Object.keys(http.query || {}).length || (h["idempotency-key"] && p?.idempotencyKey && h["idempotency-key"] !== p.idempotencyKey))
        throw new CLASSES.NodicsError("ERR_ORDER_REFUND_EXCEPTION");
      return service[operation]({ tenant: request.tenant, authData: request.authData,
        code: http.params?.code, payload: p, authorization: h.authorization,
        idempotencyKey: h["idempotency-key"] || p?.idempotencyKey, correlationId: h["x-correlation-id"] || request.requestId });
    }).then(data => ({ data })).catch(() => { throw new CLASSES.NodicsError("ERR_ORDER_REFUND_EXCEPTION"); });
    return callback ? promise.then(value => callback(null, value), callback) : promise;
  },
  /** Accepts only declared route/body/trace values; business ownership comes from authentication. */
  invoke: function (operation, request, callback) {
    const http = request.httpRequest || {},
      p = http.body || {},
      h = http.headers || {},
      input = {
        tenant: request.tenant,
        authData: request.authData,
        code: http.params?.code,
        payload: p,
        authorization: h.authorization,
        idempotencyKey: h["idempotency-key"] || p.idempotencyKey,
        correlationId: h["x-correlation-id"] || request.requestId,
      };
    const promise = Promise.resolve()
      .then(() => SERVICE.DefaultOrderDisputeService[operation](input))
      .then((data) => ({ data }));
    return callback
      ? promise.then((r) => callback(null, r), callback)
      : promise;
  },
  /** Previews refund effects from the original payment and domain owners. */
  refundPreview: function (r, c) {
    return this.refundInvoke("preview", r, c);
  },
  /** Executes or retries an explicitly approved refund. */
  refundExecute: function (r, c) {
    return this.refundInvoke("execute", r, c);
  },
  /** Maps trusted moderator context into the dedicated owner refund operation. */
  refundInvoke: function (operation, request, callback) {
    const http = request.httpRequest || {},
      p = http.body || {},
      h = http.headers || {};
    const promise = Promise.resolve()
      .then(() =>
        SERVICE.DefaultOrderRefundRecoveryService[operation]({
          tenant: request.tenant,
          authData: request.authData,
          code: http.params?.code,
          payload: p,
          authorization: h.authorization,
          idempotencyKey: h["idempotency-key"] || p.idempotencyKey,
          correlationId: h["x-correlation-id"] || request.requestId,
        }),
      )
      .then((data) => ({ data }));
    return callback
      ? promise.then((r) => callback(null, r), callback)
      : promise;
  },
  /** Reads a customer's order review history. */
  listOwn: function (r, c) {
    return this.invoke("listOwn", r, c);
  },
  /** Creates the reviewed customer request. */
  create: function (r, c) {
    return this.invoke("create", r, c);
  },
  /** Reads the scoped moderator queue. */
  queue: function (r, c) {
    return this.invoke("queue", r, c);
  },
  /** Records a reviewed moderator outcome. */
  resolve: function (r, c) {
    return this.invoke("resolve", r, c);
  },
};
