/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";

/**
 * @module nodics.process/modules/workflow/src/controller/defaultProcessOperationsController
 * @description Maps secured Process operation inspection requests into process operation facade calls while preserving tenant and authenticated actor context.
 * @layer controller
 * @owner workflow
 * @override Customer process overlays may customize request mapping while preserving backend-owned runtime and audit semantics.
 */
module.exports = {
  /** Keeps administration choices out of shared response caches. */
  getWorkflowDelegationOptions: function (request, callback) {
    request.httpResponse?.setHeader?.("Cache-Control", "no-store");
    return this.invoke("getWorkflowDelegationOptions", request, callback);
  },
  /** Handles a private delegation command under the administrator's own access token. */
  changeWorkflowDelegation: function (request, callback) {
    request.httpResponse?.setHeader?.("Cache-Control", "no-store");
    return this.invoke("changeWorkflowDelegation", request, callback);
  },
  /** Handles a private delegation command under the administrator's own access token. */
  inspectWorkflowDelegation: function (request, callback) {
    request.httpResponse?.setHeader?.("Cache-Control", "no-store");
    return this.invoke("inspectWorkflowDelegation", request, callback);
  },
  /** Routes a private recovery control request without caching employee authority. */
  changeRequeueAdmission: function (request, callback) {
    request.httpResponse?.setHeader?.("Cache-Control", "no-store");
    return this.invoke("changeRequeueAdmission", request, callback);
  },
  /** Routes a private recovery control request without caching employee authority. */
  getRequeueAdmission: function (request, callback) {
    request.httpResponse?.setHeader?.("Cache-Control", "no-store");
    return this.invoke("getRequeueAdmission", request, callback);
  },
  /** Projects private native command admission without caching or execution. @param {Object} request Trusted employee scope. @param {Function} callback Response callback. @returns {Promise<Object>} Metadata. */
  getCommandCapabilities: function (request, callback) {
    request.httpResponse?.setHeader?.("Cache-Control", "no-store");
    return this.invoke("getCommandCapabilities", request, callback);
  },
  /** Reads target-scoped persisted action evidence without HTTP caching. @param {Object} request Verified runtime request. @param {Function} callback Response callback. @returns {Promise<Object>} History. */
  inspectRemoteActions: function (request, callback) {
    request.httpResponse?.setHeader?.("Cache-Control", "no-store");
    return this.invoke("inspectRemoteActions", request, callback);
  },
  /**
   * Normalizes route params and query filters before invoking the operation facade.
   *
   * @param {string} operation Facade operation name.
   * @param {Object} request Nodics request context.
   * @param {Function} [callback] Optional Node-style callback.
   * @returns {Promise<Object>|void} Promise when callback is omitted.
   */
  invoke: function (operation, request, callback) {
    let httpRequest = request.httpRequest || {};
    let params = httpRequest.params || {};
    request.instanceCode = params.instanceCode || request.instanceCode;
    request.taskCode = params.taskCode || request.taskCode;
    request.triggerCode = params.triggerCode || request.triggerCode;
    request.incidentCode = params.incidentCode || request.incidentCode;
    request.query = httpRequest.query || request.query || {};
    request.runtimeOperation =
      httpRequest.body || request.runtimeOperation || {};
    let promise = FACADE.DefaultProcessOperationsFacade[operation](request);
    if (!callback) return promise;
    return promise.then(result => callback(null, result), callback);
  },

  /** Preserves the verified scheduler principal and the selected trigger coordinate. */
  fireScheduledTrigger: function (request, callback) {
    return this.invoke("fireScheduledTrigger", request, callback);
  },
  /** Claims one current remote action for its scoped target runtime. */
  claimRemoteAction: function (request, callback) {
    return this.invoke("claimRemoteAction", request, callback);
  },
  /** Lists governed runtime instances. */
  listInstances: function (request, callback) {
    return this.invoke("listInstances", request, callback);
  },
  /** Starts a published definition for its scoped runtime owner; never an employee impersonation. */
  startOwnedInstance: function (request, callback) {
    return this.invoke("startOwnedInstance", request, callback);
  },
  /** Retires only a source-correlated waiting review; never accepts a human cancellation shortcut. */
  retireOwnedReview: function (request, callback) {
    return this.invoke("retireOwnedReview", request, callback);
  },
  /** Starts a published process instance. */
  startInstance: function (request, callback) {
    return this.invoke("startInstance", request, callback);
  },
  /** Starts the fixed internally requested CMS publication approval workflow. */
  startPublicationApproval: function (request, callback) {
    const promise = SERVICE.DefaultProcessPublicationApprovalService.withPrivateStartInput(
      request, () => this.invoke("startPublicationApproval", request),
    );
    return callback ? promise.then(result => callback(null, result), callback) : promise;
  },
  /** Diagnoses the fixed internally requested CMS publication approval workflow. */
  diagnosePublicationApproval: function (request, callback) {
    return this.invoke("diagnosePublicationApproval", request, callback);
  },
  /** Reads one governed runtime instance. */
  getInstance: function (request, callback) {
    return this.invoke("getInstance", request, callback);
  },
  /** Reads process instance detail with tasks and audit timeline. */
  getInstanceDetail: function (request, callback) {
    return this.invoke("getInstanceDetail", request, callback);
  },
  /** Returns the CMS-owned evidence under the employee's original task session. */
  readCmsPublicationReview: function (request, callback) {
    request.httpResponse?.setHeader("Cache-Control", "no-store");
    const result = SERVICE.DefaultProcessPublicationDecisionCallbackService.readReview(request)
      .then(data => ({ code: "SUC_PROCESS_00000", data }));
    if (!callback) return result;
    return result.then(value => callback(null, value), callback);
  },
  /** Cancels a governed runtime instance. */
  cancelInstance: function (request, callback) {
    return this.invoke("cancelInstance", request, callback);
  },
  /** Retries a failed instance ACTION under its incident policy. */
  retryInstance: function (request, callback) {
    return this.invoke("retryInstance", request, callback);
  },
  /** Executes a failed instance domain-owned compensation adapter. */
  compensateInstance: function (request, callback) {
    return this.invoke("compensateInstance", request, callback);
  },
  /** Reads private original instance-command evidence without replay. @param {Object} request Employee context. @param {Function} callback Optional callback. @returns {Promise<Object>|void} Receipt. */
  inspectInstanceCommand: function (request, callback) {
    request.httpResponse?.setHeader?.("Cache-Control", "no-store");
    return this.invoke("inspectInstanceCommand", request, callback);
  },
  /** Lists Process-owned recovery incidents. */
  listIncidents: function (request, callback) {
    return this.invoke("listIncidents", request, callback);
  },
  /** Reads one Process-owned recovery incident. */
  getIncident: function (request, callback) {
    return this.invoke("getIncident", request, callback);
  },
  /** Lists governed human tasks. */
  listTasks: function (request, callback) {
    return this.invoke("listTasks", request, callback);
  },
  /** Reads one governed human task. */
  getTask: function (request, callback) {
    return this.invoke("getTask", request, callback);
  },
  /** Claims a governed human task. */
  claimTask: function (request, callback) {
    return this.invoke("claimTask", request, callback);
  },
  /** Assigns a governed human task. */
  assignTask: function (request, callback) {
    return this.invoke("assignTask", request, callback);
  },
  /** Completes a governed human task and advances the instance. */
  completeTask: function (request, callback) {
    return this.invoke("completeTask", request, callback);
  },
  /** Cancels a governed human task. */
  cancelTask: function (request, callback) {
    return this.invoke("cancelTask", request, callback);
  },
  /** Reads private original-command evidence without cache or replay. @param {Object} request Employee context. @param {Function} callback Optional callback. @returns {Promise<Object>|void} Receipt. */
  inspectTaskCommand: function (request, callback) {
    request.httpResponse?.setHeader?.("Cache-Control", "no-store");
    return this.invoke("inspectTaskCommand", request, callback);
  },
  /** Lists Process-owned scheduled trigger metadata. */
  listTriggers: function (request, callback) {
    return this.invoke("listTriggers", request, callback);
  },
  /** Creates Process-owned scheduled trigger metadata. */
  createTrigger: function (request, callback) {
    return this.invoke("createTrigger", request, callback);
  },
  /** Updates Process-owned scheduled trigger metadata. */
  updateTrigger: function (request, callback) {
    return this.invoke("updateTrigger", request, callback);
  },
  /** Archives Process-owned scheduled trigger metadata. */
  archiveTrigger: function (request, callback) {
    return this.invoke("archiveTrigger", request, callback);
  },
  /** Executes an active Process-owned trigger and starts the referenced process. */
  executeTrigger: function (request, callback) {
    return this.invoke("executeTrigger", request, callback);
  },
  /** Reads original trigger evidence with no-store response handling. @param {Object} request Secured HTTP context. @param {Function} callback Framework callback. @returns {*} Existing invocation result. */
  inspectTriggerCommand: function (request, callback) {
    request.httpResponse?.setHeader?.("Cache-Control", "no-store");
    return this.invoke("inspectTriggerCommand", request, callback);
  },
  /** Lists bounded audit events for operators. */
  listAuditEvents: function (request, callback) {
    return this.invoke("listAuditEvents", request, callback);
  },
};
