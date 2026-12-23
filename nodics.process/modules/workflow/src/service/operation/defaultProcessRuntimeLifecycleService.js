/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";

const retirementWrites = new WeakSet();
const scheduledInserts = new WeakSet();
const childStarts = new WeakMap();
const enterpriseStarts = new WeakSet();
const instanceCommands = new WeakSet();

/**
 * @module nodics.process/modules/workflow/src/service/operation/defaultProcessRuntimeLifecycleService
 * @description Owns backend runtime lifecycle for starting published process definitions, generating human tasks, moving instances, and writing audit evidence.
 * @layer service
 * @owner workflow
 * @override Customer process overlays may override focused runtime methods for domain policy, assignment, SLA, tenant redaction, or execution providers without moving runtime truth into Axis.
 */
const { confirmedModuleResult } = require("../../../../../../nodics.foundation/modules/nService/src/utils/utils");
const { isCompleteGeneratedFind, confirmedGeneratedInsertRow, isConfirmedGeneratedRevisionUpdate } = require("../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils");

module.exports = {
  /** Admits this owner's exact retirement write at generated hooks. @param {Object} service Existing generated owner. @param {Object} request Exact CAS request. @returns {Promise<Object>} Generated envelope with transient private admission. */
  writeRetirement: async function (service, request) {
    retirementWrites.add(request);
    try {
      return await service.update(request);
    } finally {
      retirementWrites.delete(request);
    }
  },
  /**
   * Protects private retirement evidence and retired records from generic mutation.
   * @param {Object} request Generated pre-mutation context.
   * @param {Object} service Fixed generated owner selected by its interceptor.
   * @param {boolean} [saveHook=false] Trusted preSave dispatch, never request input.
   * @returns {Promise<boolean>} Ordinary bounded writes pass; retirement evidence is owner-only.
   * @throws {CLASSES.NodicsError} Forged markers, unbounded selectors or uncertain records.
   */
  protectRetirement: async function (request, service, saveHook = false) {
    if (retirementWrites.has(request)) return true;
    const fail = () => {
      throw new CLASSES.NodicsError("ERR_PROCESS_00028");
    };
    if (!instanceCommands.has(request) && /\b(runtimeWait|parentWaitCode)\b/.test(JSON.stringify(request.model || {}))) fail();
    if ((!enterpriseStarts.has(request) && /\bstartEnterpriseCode\b/.test(JSON.stringify(request.model || {}))) ||
        (!scheduledInserts.has(request) && /\bscheduledFiring\b/.test(JSON.stringify(request.model || {}))) ||
        /\bdomainRetirement\b/.test(JSON.stringify(request.model || {})))
      fail();
    const models = Array.isArray(request.model)
      ? request.model
      : [request.model || {}];
    // Identity rewrites and upserts can evade a pre-read and the atomic retirement fence.
    if (
      request.options?.upsert === true ||
      request.upsert === true ||
      (Array.isArray(request.model) &&
        models.some((model) =>
          Object.keys(model || {}).some((key) => key.startsWith("$")),
        )) ||
      models.some((model) =>
        Object.entries(model || {}).some(
          ([operator, fields]) =>
            operator === "$rename" ||
            (operator.startsWith("$") &&
              ![
                "$set",
                "$unset",
                "$inc",
                "$mul",
                "$min",
                "$max",
                "$push",
                "$pop",
                "$pull",
                "$pullAll",
                "$addToSet",
                "$currentDate",
                "$bit",
              ].includes(operator)) ||
            (operator.startsWith("$") &&
              fields &&
              Object.keys(fields).some((key) =>
                [
                  "code",
                  "instanceCode",
                  "nodeCode",
                  "definitionCode",
                  "version",
                ].includes(key.split(".")[0]),
              )),
        ),
      )
    )
      fail();
    const codes = models.map((model) => model?.code).filter(Boolean);
    if (
      request.query &&
      Object.keys(request.query).length &&
      codes.length &&
      (codes.length !== 1 ||
        Object.keys(request.query).length !== 1 ||
        request.query.code !== codes[0])
    )
      fail();
    const query =
      request.query && Object.keys(request.query).length
        ? request.query
        : codes.length
          ? { code: { $in: codes } }
          : undefined;
    if (!query || codes.length > 100) fail();
    const response = await service.get(
      this.serviceRequest(request, {
        query,
        options: { recursive: false, skipItemCache: true },
        searchOptions: { pageSize: 101, pageNumber: 1 },
      }),
    );
    if (
      !response ||
      !isCompleteGeneratedFind(response, 100) ||
      response.result.some(row => row.tenant !== undefined && row.tenant !== this.getTenant(request)) ||
      response.error ||
      response.success === false ||
      (response.errors &&
        (!Array.isArray(response.errors) || response.errors.length)) ||
      !Array.isArray(response.result) ||
      response.result.length > 100 ||
      response.result.some((row) => row.domainRetirement)
    )
      fail();
    if (saveHook && request.options?.insertOnly === true) {
      // Atomic create cannot overwrite a competing/retired identity; update predicates are invalid for insertion.
      if (
        Array.isArray(request.model) ||
        codes.length !== 1 ||
        response.result.length ||
        Object.keys(request.model).some((key) => key.startsWith("$"))
      )
        fail();
      request.query = { code: codes[0] };
    } else request.query = { ...query, domainRetirement: { $exists: false } };
    return true;
  },
  /** Guards task preSave while preserving native create-only insertion. @param {Object} request Generated save. @returns {Promise<boolean>} Retirement admission. */
  protectTaskRetirementSave: function (request) {
    return this.protectRetirement(request, this.taskService(), true);
  },
  /** Guards instance preSave while preserving native create-only insertion. @param {Object} request Generated save. @returns {Promise<boolean>} Retirement admission. */
  protectInstanceRetirementSave: async function (request) {
    await this.protectRetirement(request, this.instanceService(), true);
    if (!instanceCommands.has(request) && request.options?.insertOnly !== true) {
      request.query.scheduledFiring = { $exists: false };
      request.query.runtimeWait = { $exists: false };
      request.query.parentWaitCode = { $exists: false };
    }
    return true;
  },
  /** Guards generic task persistence. @param {Object} request Generated mutation. @returns {Promise<boolean>} Private retirement admission. */
  protectTaskRetirement: function (request) {
    return this.protectRetirement(request, this.taskService());
  },
  /** Guards generic instance persistence. @param {Object} request Generated mutation. @returns {Promise<boolean>} Private retirement admission. */
  protectInstanceRetirement: async function (request) {
    await this.protectRetirement(request, this.instanceService());
    if (!instanceCommands.has(request) && !retirementWrites.has(request)) {
      request.query.scheduledFiring = { $exists: false };
      request.query.runtimeWait = { $exists: false };
      request.query.parentWaitCode = { $exists: false };
    }
    return true;
  },
  /**
   * Resolves tenant from the Nodics request context.
   *
   * @param {Object} request Nodics request context.
   * @returns {string} Tenant code.
   */
  getTenant: function (request) {
    return (
      (request && request.tenant) || CONFIG.get("defaultTenant") || "default"
    );
  },

  /**
   * Resolves the actor used for runtime audit events.
   *
   * @param {Object} request Nodics request context.
   * @returns {string|undefined} Actor identifier.
   */
  getActor: function (request) {
    let auth = (request && request.authData) || {};
    return auth.loginId || auth.serviceId || auth.code || auth.userId;
  },

  /**
   * Returns a request body/model without binding the service to HTTP.
   *
   * @param {Object} request Nodics request context.
   * @returns {Object} Body model.
   */
  bodyOf: function (request) {
    return (
      (request &&
        (request.runtimeOperation || request.model || request.body)) ||
      {}
    );
  },

  /**
   * Builds a generated-service request preserving tenant and auth data.
   *
   * @param {Object} request Nodics request context.
   * @param {Object} additions Generated-service request additions.
   * @returns {Object} Generated-service request.
   */
  serviceRequest: function (request, additions) {
    const command = Object.assign(
      {
        tenant: this.getTenant(request),
        authData: request && request.authData,
        options: { recursive: false },
      },
      additions || {},
    );
    if (command.model !== undefined) instanceCommands.add(command);
    return command;
  },

  /** @returns {Object} Generated definition service. */
  definitionService: function () {
    return SERVICE.DefaultProcessDefinitionService;
  },
  /** @returns {Object} Generated definition-version service. */
  versionService: function () {
    return SERVICE.DefaultProcessDefinitionVersionService;
  },
  /** @returns {Object} Generated instance service. */
  instanceService: function () {
    return SERVICE.DefaultProcessInstanceService;
  },
  /** @returns {Object} Generated task service. */
  taskService: function () {
    return SERVICE.DefaultProcessTaskService;
  },
  /** @returns {Object} Generated recovery-incident service. */
  incidentService: function () {
    return SERVICE.DefaultProcessIncidentService;
  },
  /** @returns {Object} Generated audit service. */
  auditService: function () {
    return SERVICE.DefaultProcessAuditEventService;
  },
  /** @returns {Object|undefined} Generated trigger service when the schema is available. */
  triggerService: function () {
    return SERVICE.DefaultProcessTriggerService;
  },
  /** @returns {Object|undefined} Process action adapter registry service. */
  actionAdapterRegistryService: function () {
    return SERVICE.DefaultProcessActionAdapterRegistryService;
  },

  /**
   * Resolves a bounded retry policy from the ACTION node and merged config.
   *
   * @param {Object} node ACTION node.
   * @returns {Object} Retry policy.
   */
  retryPolicy: function (node) {
    let configured = ((CONFIG.get("process") || {}).runtime || {}).retry || {};
    let declared = (node && node.retry) || {};
    let maximumAttempts = Number(
      declared.maximumAttempts || configured.maximumAttempts || 3,
    );
    let delayMs = Number(declared.delayMs || configured.delayMs || 0);
    return {
      maximumAttempts: Math.max(
        1,
        Math.min(
          Number.isFinite(maximumAttempts) ? Math.floor(maximumAttempts) : 3,
          10,
        ),
      ),
      delayMs: Math.max(
        0,
        Math.min(Number.isFinite(delayMs) ? Math.floor(delayMs) : 0, 86400000),
      ),
    };
  },

  /**
   * Lists lifecycle states allowed for Process-owned trigger metadata.
   *
   * @returns {string[]} Supported trigger states.
   */
  triggerStatuses: function () {
    return ["DRAFT", "ACTIVE", "PAUSED", "ARCHIVED"];
  },

  /**
   * Validates a Process trigger lifecycle state.
   *
   * @param {*} status Candidate trigger status.
   * @returns {string} Valid trigger status.
   * @throws {CLASSES.NodicsError} When the status is unsupported.
   */
  assertTriggerStatus: function (status) {
    if (!this.triggerStatuses().includes(status)) {
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00015",
        "Process trigger status is invalid",
      );
    }
    return status;
  },

  /**
   * Validates a stable runtime code.
   *
   * @param {*} value Candidate code.
   * @returns {boolean} Whether the code is safe for runtime use.
   */
  isCode: function (value) {
    return (
      typeof value === "string" &&
      /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(value)
    );
  },

  /**
   * Throws when a process runtime code is invalid.
   *
   * @param {*} code Candidate code.
   * @returns {string} Valid code.
   * @throws {CLASSES.NodicsError} When the code is invalid.
   */
  assertCode: function (code) {
    if (!this.isCode(code))
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00006",
        "Process runtime code is invalid",
      );
    return code;
  },

  /**
   * Generates a bounded runtime code when the caller did not provide one.
   *
   * @param {string} prefix Business-readable prefix.
   * @returns {string} Runtime code.
   */
  runtimeCode: function (prefix) {
    return (
      String(prefix || "process").slice(0, 48) +
      "-" +
      Date.now().toString(36) +
      "-" +
      Math.random().toString(36).slice(2, 8)
    );
  },

  /** Resolves policy attached to an immutable process version or task node. */
  policyOf: function (version, node) {
    return Object.assign(
      {},
      (version && version.policy) || {},
      (node && node.policy) || {},
    );
  },

  /** Builds task governance metadata from the immutable workflow policy. */
  taskGovernance: function (version, node, body) {
    let policy = this.policyOf(version, node);
    let now = body && body.now ? new Date(body.now) : new Date();
    let slaHours = Number(policy.slaHours || (node && node.slaHours) || 0);
    let dueAt =
      (body && body.dueAt) ||
      (node && node.dueAt) ||
      (slaHours > 0
        ? new Date(now.getTime() + Math.min(slaHours, 8760) * 3600000)
        : undefined);
    return {
      assignmentPolicy:
        policy.assignmentPolicy || (node && node.assignmentPolicy) || "QUEUE",
      escalationPolicy:
        policy.escalationPolicy || (node && node.escalationPolicy) || {},
      approvalPolicy: {
        requiredApprovals: Math.max(
          1,
          Math.min(Number(policy.requiredApprovals || 1), 25),
        ),
        emergencyOverridePermission: policy.emergencyOverridePermission,
        requireReasonOnReject: policy.requireReasonOnReject === true,
      },
      dueAt: dueAt,
    };
  },

  /** Validates the published actor-policy shape without granting actor authority. @param {Object} configured Pinned policy descriptor. @returns {Object} Valid descriptor. */
  assertTaskActorPolicyDefinition: function (configured) {
    if (
      !configured ||
      typeof configured !== "object" ||
      Array.isArray(configured) ||
      Object.keys(configured).length !== 3 ||
      Object.keys(configured).some(
        (key) =>
          ![
            "permission",
            "enterpriseContextField",
            "requesterContextField",
          ].includes(key),
      ) ||
      typeof configured.permission !== "string" ||
      !configured.permission ||
      !/^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(
        configured.enterpriseContextField || "",
      ) ||
      !/^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(
        configured.requesterContextField || "",
      )
    )
      throw new CLASSES.NodicsError("ERR_PROCESS_00029");
    return configured;
  },

  /** Validates an owner-declared approval presentation without granting actor authority. @param {Object} contract Pinned policy descriptor. @returns {Object} Detached exact public contract. */
  assertTaskDecisionContract: function (contract) {
    const keys = [
      "contractVersion",
      "kind",
      "approveLabel",
      "rejectLabel",
      "reasonLabel",
      "rejectionReasonRequired",
      "maximumReasonLength",
    ];
    if (
      !contract ||
      typeof contract !== "object" ||
      Array.isArray(contract) ||
      Object.keys(contract).length !== keys.length ||
      Object.keys(contract).some((key) => !keys.includes(key)) ||
      contract.contractVersion !== 1 ||
      contract.kind !== "APPROVAL" ||
      contract.rejectionReasonRequired !== true ||
      contract.maximumReasonLength !== 1000 ||
      ["approveLabel", "rejectLabel", "reasonLabel"].some(
        (key) =>
          typeof contract[key] !== "string" ||
          !contract[key].trim() ||
          contract[key].length > 200,
      )
    )
      throw new CLASSES.NodicsError("ERR_PROCESS_00029");
    return Object.fromEntries(keys.map((key) => [key, contract[key]]));
  },

  /** Describes approval declared by the pinned actor or decision policy, without authorizing completion. @param {Object} policy Effective immutable task policy. @returns {Object|undefined} Content-free decision contract; undeclared legacy policies remain unchanged. */
  taskDecisionContract: function (policy) {
    if (policy.actorPolicy !== undefined)
      this.assertTaskActorPolicyDefinition(policy.actorPolicy);
    if (policy.decisionContract !== undefined)
      return this.assertTaskDecisionContract(policy.decisionContract);
    if (policy.actorPolicy === undefined) return undefined;
    return {
      contractVersion: 1,
      kind: "APPROVAL",
      approveLabel: "Approve",
      rejectLabel: "Reject",
      reasonLabel: "Reason",
      rejectionReasonRequired: true,
      maximumReasonLength: 1000,
    };
  },

  /** Projects tasks using fresh stored instance bindings and immutable versions, never persisted or caller-supplied decision contracts. @param {Object} request Authorized read context. @param {Object[]} tasks Owner-read task records. @returns {Promise<Object[]>} Detached task projections. */
  projectTaskDecisions: async function (request, tasks) {
    if (!Array.isArray(tasks) || tasks.length > 100)
      throw new CLASSES.NodicsError("ERR_PROCESS_00028");
    const instances = new Map(),
      versions = new Map();
    const projected = [];
    for (const task of tasks) {
      if (!task || typeof task !== "object" || Array.isArray(task))
        throw new CLASSES.NodicsError("ERR_PROCESS_00028");
      const instanceCode = this.assertCode(task.instanceCode);
      if (!instances.has(instanceCode))
        instances.set(
          instanceCode,
          await this.readOwnedStartRecord(request, this.instanceService(), {
            code: instanceCode,
          }),
        );
      const instance = instances.get(instanceCode);
      if (
        instance.code !== instanceCode ||
        !Number.isSafeInteger(instance.version) ||
        instance.version < 1
      )
        throw new CLASSES.NodicsError("ERR_PROCESS_00028");
      const definitionCode = this.assertCode(instance.definitionCode);
      const key = JSON.stringify([definitionCode, instance.version]);
      if (!versions.has(key))
        versions.set(
          key,
          await this.readOwnedStartRecord(request, this.versionService(), {
            definitionCode,
            version: instance.version,
          }),
        );
      const version = versions.get(key);
      if (
        version.definitionCode !== definitionCode ||
        version.version !== instance.version ||
        version.status !== "PUBLISHED"
      )
        throw new CLASSES.NodicsError("ERR_PROCESS_00028");
      const nodes = (version.graph && version.graph.nodes) || [];
      const matches = Array.isArray(nodes)
        ? nodes.filter((node) => node && node.code === task.nodeCode)
        : [];
      if (matches.length !== 1 || matches[0].type !== "TASK")
        throw new CLASSES.NodicsError("ERR_PROCESS_00028");
      const result = Object.assign({}, task);
      delete result.decisionContract;
      delete result.reviewerEligibility;
      delete result.reviewContext;
      delete result.rulesReviewContext;
      const policy = this.policyOf(version, matches[0]);
      const contract = this.taskDecisionContract(policy);
      if (contract) result.decisionContract = contract;
      if (policy.actorPolicy !== undefined) {
        let eligibility = this.taskReviewerEligibility(
          request,
          instance,
          policy,
        );
        if (!["OPEN", "CLAIMED", "ESCALATED"].includes(task.status))
          eligibility = {
            eligible: false,
            reasonCode: "TASK_NOT_ACTIONABLE",
            message: "This task is no longer awaiting a decision.",
          };
        else if (!["RUNNING", "WAITING"].includes(instance.status))
          eligibility = {
            eligible: false,
            reasonCode: "INSTANCE_NOT_ACTIONABLE",
            message:
              "This process instance is not awaiting an actionable decision.",
          };
        result.reviewerEligibility = eligibility;
      }
      const rulesReviewContext = contract && this.taskRulesReviewContext(instance, version);
      if (rulesReviewContext) result.rulesReviewContext = rulesReviewContext;
      const reviewContext = this.taskReviewContext(instance, version);
      if (
        reviewContext &&
        (contract ||
          (instance.definitionCode === "cmsPublicationApproval" &&
            task.nodeCode === "publicationReview"))
      )
        result.reviewContext = reviewContext;
      projected.push(result);
    }
    return projected;
  },

  /**
   * Projects pinned publication identity without private context or inferred numeric versions.
   * @param {Object} instance Fresh stored Process instance.
   * @param {Object} version Exact published definition version.
   * @returns {Object|undefined} Bounded review identity when its owner action matches.
   */
  taskRulesReviewContext: function (instance, version) {
    const context = instance.context || {};
    const actions = version.graph && version.graph.nodes;
    if (version.definitionCode !== instance.definitionCode || version.version !== instance.version ||
        version.status !== 'PUBLISHED' || !Array.isArray(actions) ||
        actions.filter(node => node && node.type === 'ACTION' && node.action &&
          node.action.moduleName === 'rulesApi' && node.action.operation === 'applyDecision').length !== 1 ||
        typeof context.ruleSetCode !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(context.ruleSetCode) ||
        !Number.isSafeInteger(context.draftRevision) || context.draftRevision < 1) return undefined;
    return { contractVersion: 1, owner: 'rulesApi', ruleSetCode: context.ruleSetCode, draftRevision: context.draftRevision };
  },

  /** Projects an exact immutable publication identity for its verified owner action. */
  taskReviewContext: function (instance, version) {
    const stored = instance.context || {};
    const text = (value) =>
      typeof value === "string" &&
      /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(value);
    const nodes = version.graph && version.graph.nodes;
    const cms = instance.definitionCode === "cmsPublicationApproval";
    // The fixed CMS start pins a Site and a publication identity. CMS owns the
    // subject of that publication and returns it in its task-scoped review.
    const context = cms
      ? {
          ownerModule: "cms",
          definitionCode: instance.definitionCode,
          workflowRef: instance.code,
          actionKey: "cms.applyPublicationDecision",
          publicationCode: stored.publicationCode,
          siteCode: stored.siteCode,
          sourceVersion: stored.sourceVersion,
        }
      : stored;
    if (
      version.definitionCode !== instance.definitionCode ||
      version.version !== instance.version ||
      version.status !== "PUBLISHED" ||
      !text(context.ownerModule) ||
      context.definitionCode !== instance.definitionCode ||
      context.workflowRef !== instance.code ||
      !text(context.publicationCode) || !text(context.sourceVersion) ||
      (cms ? !text(context.siteCode) : !text(context.rootType) || !text(context.rootCode)) ||
      !Array.isArray(nodes) ||
      nodes.filter(
        (node) =>
          node &&
          node.type === "ACTION" &&
          node.action &&
          node.action.moduleName === context.ownerModule &&
          node.action.operation === "applyPublicationDecision" &&
          context.actionKey ===
            context.ownerModule + ".applyPublicationDecision",
      ).length !== 1
    )
      return undefined;
    const result = {
      contractVersion: cms ? 2 : 1,
      owner: context.ownerModule,
      publicationCode: context.publicationCode,
      ...(cms ? { siteCode: context.siteCode } : { rootType: context.rootType, rootCode: context.rootCode }),
      sourceVersion: context.sourceVersion,
    };
    if (
      cms &&
      typeof stored.requestedBy === "string" &&
      stored.requestedBy.trim() === stored.requestedBy &&
      stored.requestedBy.length > 0 &&
      stored.requestedBy.length <= 128 &&
      !/[\x00-\x1f\x7f]/.test(stored.requestedBy)
    )
      result.requestedBy = stored.requestedBy;
    return result;
  },

  /**
   * Uses completion actor admission for advisory display, never decision authority.
   * @param {Object} request Current authenticated read context.
   * @param {Object} instance Fresh stored Process instance.
   * @param {Object} policy Effective pinned task policy.
   * @returns {Object} Safe current reviewer eligibility and reason.
   */
  taskReviewerEligibility: function (request, instance, policy) {
    this.assertTaskActorPolicyDefinition(policy.actorPolicy);
    try {
      this.assertTaskActor(request, instance, policy);
      return {
        eligible: true,
        reasonCode: "ELIGIBLE",
        message:
          "Reviewer identity checks passed; completion is rechecked on submission.",
      };
    } catch (_) {
      return {
        eligible: false,
        reasonCode: "REVIEWER_NOT_AUTHORISED",
        message:
          "Your current reviewer identity or permission is not authorised for this task.",
      };
    }
  },

  /**
   * Enforces an immutable definition's optional, strict human-review policy.
   * @param {Object} request Authenticated task-completion context, not callback input.
   * @param {Object} instance Persisted Process instance.
   * @param {Object} policy Published task policy; actorPolicy names direct context fields.
   * @returns {void} No writes; throws before task completion for invalid authority.
   * @override Preserve permission and enterprise isolation; requester identity is audit provenance, not an exclusion.
   */
  assertTaskActor: function (request, instance, policy) {
    const configured = policy.actorPolicy;
    if (configured === undefined) return;
    const auth = request.authData || {},
      permissions = SERVICE.DefaultSecuredRequestPipelineService;
    const fail = () => {
      throw new CLASSES.NodicsError("ERR_PROCESS_00029");
    };
    this.assertTaskActorPolicyDefinition(configured);
    const context = instance.context || {},
      requester = context[configured.requesterContextField];
    if (
      auth.tokenType !== "access" ||
      auth.principalType !== "human" ||
      auth.isSystem ||
      typeof auth.loginId !== "string" ||
      !auth.loginId ||
      !request.tenant ||
      auth.tenant !== request.tenant ||
      typeof auth.entCode !== "string" ||
      !auth.entCode ||
      auth.entCode !== context[configured.enterpriseContextField] ||
      typeof requester !== "string" ||
      !requester ||
      !permissions ||
      !permissions.isPermissionGranted(
        configured.permission,
        permissions.getGrantedPermissions(request),
      )
    )
      fail();
  },
  /** Validates decision shape after the same published actor admission used by task claim. */
  assertTaskActorPolicy: function (request, instance, policy, decision) {
    this.assertTaskActor(request, instance, policy);
    if (!this.taskDecisionContract(policy)) return;
    const fail = () => {
      throw new CLASSES.NodicsError("ERR_PROCESS_00029");
    };
    if (
      !decision ||
      typeof decision !== "object" ||
      Array.isArray(decision) ||
      typeof decision.approved !== "boolean" ||
      Object.keys(decision).some(
        (key) => !["approved", "reason"].includes(key),
      ) ||
      (decision.reason !== undefined &&
        (typeof decision.reason !== "string" ||
          decision.reason.length > 1000)) ||
      (decision.approved === false && !decision.reason?.trim())
    )
      fail();
  },

  /** Enforces approval-task policy before a human task can advance. */
  assertTaskCompletionPolicy: function (
    request,
    task,
    instance,
    version,
    node,
    body,
  ) {
    let actor = this.getActor(request);
    const pinnedPolicy = this.policyOf(version, node);
    let policy = Object.assign({}, pinnedPolicy, task.approvalPolicy || {}, {
      decisionContract: pinnedPolicy.decisionContract,
    });
    let decision = (body && body.decision) || {};
    this.assertTaskActorPolicy(request, instance, policy, decision);
    // The existing CMS definition predates explicit decision contracts.
    if (
      instance.definitionCode === "cmsPublicationApproval" &&
      task.nodeCode === "publicationReview" &&
      typeof decision.approved !== "boolean"
    )
      throw new CLASSES.NodicsError("ERR_PROCESS_00029");
    if (task.status === "CLAIMED" && task.assignee !== actor)
      throw new CLASSES.NodicsError("ERR_PROCESS_00029");
    let override = decision.emergencyOverride === true;
    if (override && !policy.emergencyOverridePermission) {
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00012",
        "Emergency override is not allowed for this task",
      );
    }
    if (override && policy.emergencyOverridePermission) {
      const security = SERVICE.DefaultSecuredRequestPipelineService;
      const auth = request.authData;
      if (
        !auth?.loginId || auth.principalType !== "human" || auth.tokenType !== "access" ||
        auth.isSystem || auth.runtimeScope || !request.tenant || auth.tenant !== request.tenant ||
        !auth.entCode || [auth.enterpriseCode, request.enterpriseCode, request.entCode, instance.context?.enterpriseCode]
          .some(code => code !== undefined && code !== auth.entCode) ||
        !security?.isPermissionGranted(policy.emergencyOverridePermission, security.getGrantedPermissions(request))
      ) {
        throw new CLASSES.NodicsError(
          "ERR_PROCESS_00012",
          "Emergency override permission is required for this task",
        );
      }
    }
    if (
      decision.approved === false &&
      policy.requireReasonOnReject === true &&
      !decision.reason
    ) {
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00012",
        "Approval rejection requires a reason",
      );
    }
    let approvals = [].concat(decision.approvals || []).filter(Boolean);
    let requiredApprovals = Math.max(
      1,
      Math.min(Number(policy.requiredApprovals || 1), 25),
    );
    if (
      !override &&
      requiredApprovals > 1 &&
      approvals.length < requiredApprovals
    ) {
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00012",
        "Workflow task requires multiple approvals",
      );
    }
    return {
      actor: actor,
      override: override,
      requiredApprovals: requiredApprovals,
      approvals: approvals.length,
    };
  },

  /**
   * Loads a process definition aggregate.
   *
   * @param {Object} request Nodics request context.
   * @param {string} definitionCode Definition code.
   * @returns {Promise<Object>} Process definition.
   */
  requireDefinition: async function (request, definitionCode) {
    const definition = await this.readOwnedStartRecord(request, this.definitionService(), { code: this.assertCode(definitionCode) }, true);
    if (!definition)
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00002",
        "Process definition was not found",
      );
    return definition;
  },

  /**
   * Loads Process-owned trigger metadata.
   *
   * @param {Object} request Nodics request context.
   * @param {string} triggerCode Trigger code.
   * @returns {Promise<Object>} Trigger metadata.
   */
  requireTrigger: async function (request, triggerCode) {
    this.assertCode(triggerCode);
    if (!this.triggerService())
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00014",
        "Process trigger service is unavailable",
      );
    let response = await this.triggerService().get(
      this.serviceRequest(request, {
        query: { code: this.assertCode(triggerCode) },
        options: { recursive: false, skipItemCache: true },
        searchOptions: { pageSize: 2, pageNumber: 1 },
      }),
    );
    if (
      !response ||
      !isCompleteGeneratedFind(response, 1) ||
      response.result.some(row => row.tenant !== undefined && row.tenant !== this.getTenant(request)) ||
      response.error ||
      response.errors ||
      response.success === false ||
      !Array.isArray(response.result) ||
      response.result.length > 1 ||
      response.result.some((row) => row.code !== triggerCode)
    )
      throw new CLASSES.NodicsError("ERR_PROCESS_00016");
    let trigger = response.result[0];
    if (!trigger)
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00016",
        "Process trigger was not found",
      );
    return trigger;
  },

  /** Binds a trigger transition to every mutable field observed before the write. @param {Object} trigger Native record. @returns {Object} Exact generated-owner CAS predicate. */
  triggerPredicate: function (trigger) {
    return Object.fromEntries(
      [
        "code",
        "definitionCode",
        "status",
        "active",
        "name",
        "version",
        "triggerType",
        "ownerModule",
        "cronJobCode",
        "schedule",
        "lastObservedAt",
        ...(trigger.scheduledRelationshipId ? ["scheduledRelationshipId"] : []),
      ].map((key) => [
        key,
        trigger[key] === undefined
          ? { $exists: false }
          : trigger[key] !== null && typeof trigger[key] === "object"
            ? { $eq: trigger[key] }
            : trigger[key],
      ]),
    );
  },

  /** Requires an acknowledged single trigger update and fresh exact changed-field readback. @param {Object} request Original context. @param {Object} trigger Observed record. @param {Object} update Validated changes. @returns {Promise<Object>} Persisted record; throws before success/audit on uncertainty. */
  transitionTrigger: async function (request, trigger, update) {
    const scheduled = globalThis.SERVICE?.DefaultProcessScheduledActionService;
    const identity = await scheduled?.relationshipId(request, { ...trigger, ...update });
    if (identity) update.scheduledRelationshipId = identity;
    const write = this.serviceRequest(request, { query: this.triggerPredicate(trigger), model: { $set: update } });
    const response = identity ? await scheduled.writeTrigger(this.triggerService(), 'update', write)
      : await this.triggerService().update(write);
    if (
      !response ||
      !isConfirmedGeneratedRevisionUpdate(response) ||
      response.error ||
      response.errors ||
      response.success === false ||
      response.result?.acknowledged !== true ||
      SERVICE.DefaultModelsUpdateInitializerService.getAffectedCount(
        response,
      ) !== 1
    )
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00017",
        "Trigger transition is unconfirmed; inspect without replay",
      );
    const saved = await this.requireTrigger(request, trigger.code);
    if (
      saved.definitionCode !== trigger.definitionCode ||
      Object.entries(update).some(
        ([key, value]) => JSON.stringify(saved[key]) !== JSON.stringify(value),
      )
    )
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00017",
        "Trigger readback is unconfirmed; inspect without replay",
      );
    return saved;
  },

  /** Reads exact current published trigger evidence for Cron review without starting work or granting callback authority. @param {Object} request Trusted tenant/principal. @param {string} triggerCode Approved trigger. @returns {Promise<Object>} Immutable version and graph evidence. */
  inspectScheduleTrigger: async function (request, triggerCode) {
    const read = async (service, query) => {
      const response = await service.get(
        this.serviceRequest(request, {
          query,
          options: { skipItemCache: true },
          searchOptions: { pageNumber: 1, pageSize: 2 },
        }),
      );
      const rows = response?.result;
      if (
        !isCompleteGeneratedFind(response, 1) ||
      response.result.some(row => row.tenant !== undefined && row.tenant !== this.getTenant(request)) ||
        response.error ||
        response.success === false ||
        response.acknowledged === false ||
        (response.errors !== undefined &&
          (!Array.isArray(response.errors) || response.errors.length)) ||
        !Array.isArray(rows) ||
        rows.length !== 1 ||
        !rows[0] ||
        rows[0].error ||
        rows[0].success === false ||
        rows[0].acknowledged === false ||
        (rows[0].errors !== undefined &&
          (!Array.isArray(rows[0].errors) || rows[0].errors.length)) ||
        Object.entries(query).some(([key, value]) => rows[0][key] !== value)
      )
        throw new CLASSES.NodicsError("ERR_PROCESS_00020");
      return rows[0];
    };
    const trigger = await read(this.triggerService(), {
      code: this.assertCode(triggerCode),
    });
    if (
      trigger.active !== true ||
      trigger.status !== "ACTIVE" ||
      !Number.isSafeInteger(trigger.version) ||
      trigger.version < 1
    )
      throw new CLASSES.NodicsError("ERR_PROCESS_00020");
    const definition = await read(this.definitionService(), {
      code: this.assertCode(trigger.definitionCode),
    });
    const version = await read(this.versionService(), {
      definitionCode: definition.code,
      version: trigger.version,
    });
    if (
      definition.status !== "PUBLISHED" ||
      definition.active === false ||
      version.status !== "PUBLISHED" ||
      !Array.isArray(version.graph?.nodes) ||
      !version.graph.nodes.length ||
      !Array.isArray(version.graph.transitions)
    )
      throw new CLASSES.NodicsError("ERR_PROCESS_00020");
    const scheduledAction = globalThis.SERVICE?.DefaultProcessScheduledActionService?.declaration(trigger, version);
    return {
      ...(scheduledAction ? { scheduledAction } : {}),
      triggerCode: trigger.code,
      definitionCode: definition.code,
      version: trigger.version,
      graph: version.graph,
      cronJobCode: trigger.cronJobCode || null,
    };
  },

  /**
   * Loads an immutable published version.
   *
   * @param {Object} request Nodics request context.
   * @param {string} definitionCode Definition code.
   * @param {number} version Version number.
   * @returns {Promise<Object>} Published version.
   */
  requireVersion: async function (request, definitionCode, version) {
    const processVersion = await this.readOwnedStartRecord(request, this.versionService(), {
      definitionCode: this.assertCode(definitionCode), version: Number(version)
    }, true);
    if (!processVersion || processVersion.status !== "PUBLISHED") {
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00011",
        "Process definition is not published for runtime start",
      );
    }
    return processVersion;
  },

  /**
   * Resolves the published version used by a runtime request.
   *
   * @param {Object} request Nodics request context.
   * @param {Object} body Runtime operation body.
   * @returns {Promise<Object>} Published version.
   */
  resolveStartVersion: async function (request, body) {
    let definitionCode = body.definitionCode || request.definitionCode;
    let definition = await this.requireDefinition(request, definitionCode);
    let version = Number(
      body.version || request.version || definition.currentVersion || 0,
    );
    if (definition.status !== "PUBLISHED" || version < 1) {
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00011",
        "Process definition is not published for runtime start",
      );
    }
    return this.requireVersion(request, definition.code, version);
  },

  /**
   * Finds a node in a published process graph.
   *
   * @param {Object} graph Published graph.
   * @param {string} nodeCode Node code.
   * @returns {Object|undefined} Matching node.
   */
  findNode: function (graph, nodeCode) {
    return (graph.nodes || []).find((node) => node && node.code === nodeCode);
  },

  /**
   * Finds all outgoing transitions for a source node.
   *
   * @param {Object} graph Published graph.
   * @param {string} sourceNodeCode Source node code.
   * @returns {Object[]} Outgoing transitions.
   */
  outgoingTransitions: function (graph, sourceNodeCode) {
    return (graph.transitions || []).filter(
      (item) => item && item.source === sourceNodeCode,
    );
  },

  /**
   * Resolves the next transition for a runtime node. DECISION nodes can use a
   * selected transition code, target node code, or a simple equals condition
   * against the completion decision/context before falling back to the default
   * transition.
   *
   * @param {Object} graph Published graph.
   * @param {string} sourceNodeCode Source node code.
   * @param {Object} body Runtime request body.
   * @returns {Object|undefined} Selected transition.
   */
  resolveTransition: function (graph, sourceNodeCode, body) {
    let transitions = this.outgoingTransitions(graph, sourceNodeCode);
    let decision = (body && body.decision) || {};
    if (decision.transitionCode) {
      return transitions.find(
        (transition) => transition.code === decision.transitionCode,
      );
    }
    if (decision.targetNodeCode) {
      return transitions.find(
        (transition) => transition.target === decision.targetNodeCode,
      );
    }
    let context = Object.assign({}, (body && body.context) || {}, decision);
    let matched = transitions.find((transition) => {
      let condition = transition.condition || {};
      if (!condition.field) return false;
      return context[condition.field] === condition.equals;
    });
    return (
      matched ||
      transitions.find((transition) => transition.default === true) ||
      transitions[0]
    );
  },

  /**
   * Finds the next transition target for a source node.
   *
   * @param {Object} graph Published graph.
   * @param {string} sourceNodeCode Source node code.
   * @param {Object} body Runtime request body.
   * @returns {Object|undefined} Next target node.
   */
  nextNode: function (graph, sourceNodeCode, body) {
    let transition = this.resolveTransition(graph, sourceNodeCode, body || {});
    return transition ? this.findNode(graph, transition.target) : undefined;
  },

  /**
   * Resolves the first executable node after START.
   *
   * @param {Object} graph Published graph.
   * @returns {Object|undefined} First runtime node.
   */
  firstRuntimeNode: function (graph) {
    let startNode = (graph.nodes || []).find(
      (node) => node && node.type === "START",
    );
    return startNode ? this.nextNode(graph, startNode.code) : undefined;
  },

  /**
   * Creates an audit event with bounded metadata.
   *
   * @param {Object} request Nodics request context.
   * @param {Object} model Audit model.
   * @returns {Promise<Object>} Saved audit model.
   */
  audit: async function (request, model) {
    let auditModel = Object.assign(
      {
        active: true,
        actor: this.getActor(request),
        outcome: "success",
      },
      model || {},
    );
    let response = await this.auditService().save(
      this.serviceRequest(request, { model: auditModel }),
    );
    const savedEvent = confirmedGeneratedInsertRow(response);
    if (!savedEvent || (savedEvent.tenant !== undefined && savedEvent.tenant !== this.getTenant(request)) ||
        Object.entries({ eventType: auditModel.eventType, instanceCode: auditModel.instanceCode, definitionCode: auditModel.definitionCode }).some(([key, value]) => value !== undefined && savedEvent[key] !== value))
      throw new CLASSES.NodicsError("ERR_PROCESS_00027", "Process owner insert was not confirmed");

    return savedEvent;
  },

  /**
   * Creates an OPEN human task for the current instance node.
   *
   * @param {Object} request Nodics request context.
   * @param {Object} instance Process instance.
   * @param {Object} node Task node.
   * @param {Object} body Runtime request body.
   * @returns {Promise<Object>} Saved task.
   */
  createTaskForNode: async function (request, instance, node, body, version) {
    let governance = this.taskGovernance(version, node, body || {});
    let taskModel = {
      code: body.taskCode || this.runtimeCode(instance.code + "-" + node.code),
      active: true,
      name: node.name || node.code,
      instanceCode: instance.code,
      nodeCode: node.code,
      assignee:
        body.assignee ||
        node.assignee ||
        (node.assignment && node.assignment.assignee),
      status: "OPEN",
      dueAt: governance.dueAt,
      assignmentPolicy: governance.assignmentPolicy,
      escalationPolicy: governance.escalationPolicy,
      approvalPolicy: governance.approvalPolicy,
    };
    let response = await this.taskService().save(
      this.serviceRequest(request, { model: taskModel, options: { insertOnly: true } }),
    );
    const savedTask = confirmedGeneratedInsertRow(response);
    if (!savedTask || (savedTask.tenant !== undefined && savedTask.tenant !== this.getTenant(request)) ||
        savedTask.code !== taskModel.code || savedTask.instanceCode !== taskModel.instanceCode || savedTask.nodeCode !== taskModel.nodeCode)
      throw new CLASSES.NodicsError("ERR_PROCESS_00027", "Process owner insert was not confirmed");

    await this.audit(request, {
      definitionCode: instance.definitionCode,
      instanceCode: instance.code,
      eventType: "process.task.created",
      metadata: {
        taskCode: taskModel.code,
        nodeCode: node.code,
        assignee: taskModel.assignee,
        assignmentPolicy: taskModel.assignmentPolicy,
        escalationPolicy: taskModel.escalationPolicy,
        dueAt: taskModel.dueAt,
        approvalPolicy: taskModel.approvalPolicy,
      },
    });
    return savedTask;
  },

  /**
   * Records that the runtime entered a backend-supported graph node.
   *
   * @param {Object} request Nodics request context.
   * @param {Object} instance Process instance.
   * @param {Object} version Published definition version.
   * @param {Object} node Runtime node.
   * @param {Object} [metadata] Additional bounded metadata.
   * @returns {Promise<Object>} Saved audit event.
   */
  auditNodeEntered: async function (
    request,
    instance,
    version,
    node,
    metadata,
  ) {
    return this.audit(request, {
      definitionCode: instance.definitionCode,
      instanceCode: instance.code,
      eventType: "process.node.entered",
      metadata: Object.assign(
        {
          version: version.version,
          nodeCode: node && node.code,
          nodeType: node && node.type,
        },
        metadata || {},
      ),
    });
  },

  /**
   * Executes an ACTION node through the configured declarative adapter
   * registry and records the outcome. Only an optional bounded static diagnosticCode
   * joins the existing audit metadata; adapter output and errors are never copied.
   *
   * @param {Object} request Nodics request context.
   * @param {Object} instance Process instance.
   * @param {Object} version Published definition version.
   * @param {Object} node ACTION node.
   * @param {Object} body Runtime request body.
   * @returns {Promise<Object>} Adapter execution summary.
   */
  executeActionNode: async function (request, instance, version, node, body) {
    let registry = this.actionAdapterRegistryService();
    if (!registry || typeof registry.execute !== "function") {
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00019",
        "Process action adapter registry is unavailable",
      );
    }
    try {
      let result = await registry.execute(request, {
        instance: instance,
        version: version,
        node: node,
        context: instance.context || {},
        decision: (body && body.decision) || {},
        payload: (body && (body.actionPayload || body.payload)) || {},
      });
      await this.audit(request, {
        definitionCode: instance.definitionCode,
        instanceCode: instance.code,
        eventType: "process.action.executed",
        metadata: {
          nodeCode: node.code,
          adapter:
            node.action && node.action.moduleName + "." + node.action.operation,
          status: result && result.status,
          ...(typeof result?.diagnosticCode === "string" && /^[A-Z]/.test(result.diagnosticCode) &&
            result.diagnosticCode.length <= 64 && !/[^A-Z0-9_]/.test(result.diagnosticCode)
            ? { diagnosticCode: result.diagnosticCode } : {}),
        },
      });
      return result;
    } catch (error) {
      await this.audit(request, {
        definitionCode: instance.definitionCode,
        instanceCode: instance.code,
        eventType: "process.action.failed",
        outcome: "failure",
        metadata: {
          nodeCode: node.code,
          errorCode: error.code || "ERR_PROCESS_00019",
        },
      });
      throw error;
    }
  },

  /**
   * Fails an instance and creates a Process-owned recovery incident after an
   * ACTION adapter failure. Business compensation remains domain-owned.
   *
   * @param {Object} request Nodics request context.
   * @param {Object} instance Process instance.
   * @param {Object} version Published process version.
   * @param {Object} node Failed ACTION node.
   * @param {Error} error Adapter failure.
   * @param {Object} body Runtime request body.
   * @returns {Promise<Object>} Created incident.
   */
  openIncident: async function (request, instance, version, node, error, body) {
    let policy = this.retryPolicy(node);
    let failedAt = new Date();
    let incident = {
      code: this.runtimeCode(instance.code + "-incident"),
      active: true,
      name: "Recovery incident for " + instance.code,
      instanceCode: instance.code,
      definitionCode: instance.definitionCode,
      version: instance.version,
      nodeCode: node.code,
      status: policy.maximumAttempts > 1 ? "OPEN" : "DEAD_LETTER",
      errorCode: error.code || "ERR_PROCESS_00019",
      attempt: 1,
      maximumAttempts: policy.maximumAttempts,
      nextRetryAt:
        policy.maximumAttempts > 1
          ? new Date(failedAt.getTime() + policy.delayMs)
          : undefined,
      adapter: node.action || {},
      compensationAdapter: node.compensation || {},
      correlationId: body && body.correlationId,
      evidence: { failureStage: "ACTION_EXECUTION" },
      lastErrorAt: failedAt,
    };
    let saved = await this.incidentService().save(
      this.serviceRequest(request, { model: incident, options: { insertOnly: true } }),
    );
    const savedIncident = confirmedGeneratedInsertRow(saved);
    if (!savedIncident || (savedIncident.tenant !== undefined && savedIncident.tenant !== this.getTenant(request)) ||
        savedIncident.code !== incident.code || savedIncident.instanceCode !== incident.instanceCode || savedIncident.nodeCode !== incident.nodeCode)
      throw new CLASSES.NodicsError("ERR_PROCESS_00027", "Process owner insert was not confirmed");

    incident = savedIncident;
    this.assertTaskTransitionWrite(await this.instanceService().update(
      this.serviceRequest(request, {
        query: { code: instance.code },
        model: {
          $set: {
            status: "FAILED",
            currentNode: node.code,
            incidentCode: incident.code,
            failureCode: incident.errorCode,
            compensationStatus: node.compensation ? "PENDING" : "NONE",
          },
        },
      }),
    ));
    await this.audit(request, {
      definitionCode: instance.definitionCode,
      instanceCode: instance.code,
      eventType: "process.incident.opened",
      outcome: "failure",
      metadata: {
        incidentCode: incident.code,
        nodeCode: node.code,
        errorCode: incident.errorCode,
        maximumAttempts: incident.maximumAttempts,
      },
    });
    return incident;
  },

  /**
   * Resolves one pinned exit without taking a transition selector from the caller.
   * @param {Object} version Published graph.
   * @param {Object} node Timer or child node.
   * @returns {Object} Exact continuation node.
   */
  waitTarget: function (version, node) {
    const exits = this.outgoingTransitions(version.graph, node.code);
    const next = exits.length === 1 && this.findNode(version.graph, exits[0].target);
    if (!next || next.code === node.code || exits[0].condition)
      throw new CLASSES.NodicsError("ERR_PROCESS_00021");
    return next;
  },

  /** Admit only the Workflow-owned signed employee review shape. External domain starts keep their own protocol. */
  childReview: function (child) {
    const nodes = child.graph.nodes;
    const fail = () => { throw new CLASSES.NodicsError("ERR_PROCESS_00029"); };
    if (child.contributionOwner && child.contributionOwner !== "workflow" ||
        nodes.some(item => item.type === "SUB_PROCESS" || item.policy?.actorPolicy)) fail();
    const policy = child.policy?.actorPolicy;
    if (!policy) return undefined;
    this.assertTaskActorPolicyDefinition(policy);
    if (child.contributionOwner !== "workflow" || child.policy.startIdentity !== "SIGNED_EMPLOYEE" ||
        policy.enterpriseContextField !== "enterpriseCode" || policy.requesterContextField !== "requestedBy" ||
        nodes.length !== 3 || child.graph.transitions.length !== 2) fail();
    const start = nodes.find(n => n.type === "START"), task = nodes.find(n => n.type === "TASK");
    if (!start || !task || this.waitTarget(child,start).code !== task.code || this.waitTarget(child,task).type !== "END") fail();
    return task.code;
  },

  /** A completed child can represent a rejection. Check the single committed task before joining its parent. */
  confirmChildReview: async function (request, wait, child) {
    if (!wait.reviewNode) return;
    const task = await this.readOwnedStartRecord(request, this.taskService(), {instanceCode:child.code,nodeCode:wait.reviewNode});
    if (child.context?.enterpriseCode !== request.authData.entCode || child.context?.requestedBy !== wait.dispatchedBy ||
        !wait.dispatchedBy || task.active !== true || task.instanceCode !== child.code ||
        task.nodeCode !== wait.reviewNode || task.status !== "COMPLETED" || !task.completedBy || !task.completedAt ||
        !Number.isFinite(new Date(task.completedAt).getTime()) || task.decision?.approved !== true ||
        task.decision.action !== undefined && task.decision.action !== "APPROVE")
      throw new CLASSES.NodicsError("ERR_PROCESS_00023", "Inspect the original review before continuing");
  },

  /**
   * Records one occurrence before starting any child. Delay zero has no future boundary.
   * @param {Object} request Current authenticated operation.
   * @param {Object} instance Parent in its original partition.
   * @param {Object} version Published parent version.
   * @param {Object} node Validated graph node.
   * @returns {Promise<Object>} Persisted wait or immediate continuation.
   */
  enterRuntimeWait: async function (request, instance, version, node) {
    const next = this.waitTarget(version, node);
    const wait = { code: require("node:crypto").randomUUID(), type: node.type,
      nodeCode: node.code, target: next.code };
    if (node.type === "TIMER") {
      const now = Date.now();
      const due = require("../designer/defaultProcessGraphValidationService").timerDeadline(node.timer, now);
      if (!due) throw new CLASSES.NodicsError("ERR_PROCESS_00018");
      if (due.getTime() === now) {
        await this.audit(request, { definitionCode: instance.definitionCode, instanceCode: instance.code,
          eventType: "process.timer.observed", metadata: { nodeCode: node.code, delayMs: 0 } });
        return this.enterNode(request, instance, version, next, { context: instance.context });
      }
      wait.dueAt = due.toISOString();
    } else {
      const code = this.assertCode(node.subProcessDefinitionCode || node.subProcess?.definitionCode);
      const pin = node.subProcess?.version;
      if (code === version.definitionCode || (node.subProcess?.definitionCode && node.subProcess.definitionCode !== code) ||
          (pin !== undefined && (!Number.isSafeInteger(pin) || pin < 1)))
        throw new CLASSES.NodicsError("ERR_PROCESS_00018");
      const child = await this.resolveStartVersion(request, { definitionCode: code, version: pin });
      const reviewNode = this.childReview(child);
      if (reviewNode) wait.reviewNode = reviewNode;
      wait.childCode = "child-" + wait.code;
      wait.definitionCode = child.definitionCode;
      wait.version = child.version;
    }
    const query = { code: instance.code, definitionCode: instance.definitionCode, version: instance.version,
      status: instance.status, currentNode: instance.currentNode, runtimeWait: { $exists: false } };
    this.assertTaskTransitionWrite(await this.instanceService().update(this.serviceRequest(request, {
      query, model: { $set: { status: "WAITING", currentNode: node.code, runtimeWait: wait } },
    })));
    const current = await this.requireInstance(request, instance.code);
    if (current.status !== "WAITING" || current.currentNode !== node.code ||
        !require("node:util").isDeepStrictEqual(current.runtimeWait, wait))
      throw new CLASSES.NodicsError("ERR_PROCESS_00027");
    await this.audit(request, { definitionCode: instance.definitionCode, instanceCode: instance.code,
      eventType: wait.type === "TIMER" ? "process.timer.waiting" : "process.subProcess.referenced",
      metadata: wait });
    return { instance: current };
  },

  /**
   * Confirms provenance independently of user-supplied instance code or context.
   * @param {Object} request Current recovery operator.
   * @param {Object} instance Persisted parent.
   * @returns {Promise<Object|undefined>} Verified child when previously started.
   */
  readWaitChild: async function (request, instance) {
    const wait = instance.runtimeWait;
    const child = await this.readOwnedStartRecord(request, this.instanceService(), { code: wait.childCode }, true);
    if (child && (child.parentWaitCode !== wait.code || child.version !== wait.version ||
        child.definitionCode !== wait.definitionCode || child.startEnterpriseCode !== instance.startEnterpriseCode))
      throw new CLASSES.NodicsError("ERR_PROCESS_00028");
    return child;
  },

  /**
   * Handles a signed wake-up through the existing recovery operation. There is no
   * stored principal or grant. Child creation rechecks independent start admission.
   * @param {Object} request Existing secured retry command.
   * @param {Object} instance Current parent from an uncached read.
   * @param {Object} body Exact observed wait code.
   * @returns {Promise<Object>} Child pending or the single claimed transition.
   */
  resumeRuntimeWait: async function (request, instance, body) {
    const wait = structuredClone(instance.runtimeWait);
    const actor = structuredClone(request.authData);
    const verifyCaller = () => {
      if (!require("node:util").isDeepStrictEqual(actor, request.authData) || request.tenant !== actor.tenant ||
          !require("node:util").isDeepStrictEqual(wait, instance.runtimeWait))
        throw new CLASSES.NodicsError("ERR_PROCESS_00029");
    };
    if (!actor?.loginId || actor.tokenType !== "access" || actor.principalType !== "human" ||
        actor.isSystem || actor.runtimeScope || !request.tenant || actor.tenant !== request.tenant ||
        !actor.entCode || actor.entCode !== instance.startEnterpriseCode ||
        (actor.enterpriseCode && actor.enterpriseCode !== actor.entCode) ||
        instance.scheduledFiring || instance.domainRetirement)
      throw new CLASSES.NodicsError("ERR_PROCESS_00029");
    if (!wait || !this.isCode(body.waitCode) || body.waitCode !== wait.code || instance.status !== "WAITING" ||
        instance.startCompleted !== true || instance.currentNode !== wait.nodeCode ||
        Object.keys(body).some(key => !["instanceCode", "waitCode"].includes(key)) ||
        (body.instanceCode !== undefined && body.instanceCode !== instance.code))
      throw new CLASSES.NodicsError("ERR_PROCESS_00023");
    const version = await this.requireVersion(request, instance.definitionCode, instance.version);
    const node = this.findNode(version.graph, instance.currentNode);
    if (!node || node.type !== wait.type || !["TIMER", "SUB_PROCESS"].includes(wait.type))
      throw new CLASSES.NodicsError("ERR_PROCESS_00028");
    const next = this.waitTarget(version, node);
    if (next.code !== wait.target) throw new CLASSES.NodicsError("ERR_PROCESS_00028");
    if (wait.type === "TIMER") {
      if (!Number.isFinite(Date.parse(wait.dueAt)) || Date.now() < Date.parse(wait.dueAt))
        throw new CLASSES.NodicsError("ERR_PROCESS_00023", "The timer is not yet due");
    } else {
      if (wait.definitionCode !== (node.subProcessDefinitionCode || node.subProcess?.definitionCode) ||
          wait.childCode !== "child-" + wait.code || (node.subProcess?.version && wait.version !== node.subProcess.version))
        throw new CLASSES.NodicsError("ERR_PROCESS_00028");
      const pinned = await this.requireVersion(request,wait.definitionCode,wait.version);
      if (this.childReview(pinned) !== wait.reviewNode) throw new CLASSES.NodicsError("ERR_PROCESS_00028");
      let child = await this.readWaitChild(request, instance);
      let dispatchedBy = wait.dispatchedBy;
      if (!child && wait.dispatched && dispatchedBy !== actor.loginId)
        throw new CLASSES.NodicsError("ERR_PROCESS_00029");
      if (!child) {
        const gate = SERVICE.DefaultProcessCommandCapabilityService;
        if (!gate || await gate.routeAuthorization(request, "startInstance") !== "AUTHORIZED")
          throw new CLASSES.NodicsError("ERR_PROCESS_00029");
        // A parent can be cancelled until dispatch wins. A later attempt may only
        // use the same persisted child identity after inspecting the original.
        verifyCaller();
        if (!wait.dispatched) {
          dispatchedBy = actor.loginId;
          this.assertTaskTransitionWrite(await this.instanceService().update(this.serviceRequest(request, {
            query: { code: instance.code, definitionCode: instance.definitionCode, version: instance.version,
              startEnterpriseCode: actor.entCode, status: "WAITING", currentNode: node.code, "runtimeWait.code": wait.code,
              "runtimeWait.dispatched": { $exists: false } },
            model: { $set: { runtimeWait: { ...wait, dispatched: true, dispatchedBy } } },
          })));
        }
        const fresh = await this.requireInstance(request, instance.code);
        if (fresh.status !== "WAITING" || fresh.startEnterpriseCode !== actor.entCode ||
            !require("node:util").isDeepStrictEqual(fresh.runtimeWait,{...wait,dispatched:true,dispatchedBy}) ||
            await gate.routeAuthorization(request, "startInstance") !== "AUTHORIZED")
          throw new CLASSES.NodicsError("ERR_PROCESS_00029");
        const command = { tenant: request.tenant, authData: actor, runtimeOperation: {
          instanceCode: wait.childCode, definitionCode: wait.definitionCode, version: wait.version,
          context: { enterpriseCode: actor.entCode, requestedBy: actor.loginId },
        } };
        verifyCaller();
        childStarts.set(command, wait.code);
        try {
          await this.startInstance(command);
        } finally {
          childStarts.delete(command);
        }
        child = await this.readWaitChild(request, instance);
        if (!child || child.startCompleted !== true) throw new CLASSES.NodicsError("ERR_PROCESS_00027");
        if (child.status === "WAITING") return { code: "SUC_PROCESS_00000",
          data: { instance: await this.requireInstance(request, instance.code), waitCode: wait.code } };
      }
      // A failed child keeps its own incident and retry history. Compensation is never success.
      if (child.status !== "COMPLETED" || child.compensationStatus === "COMPLETED" ||
          (!child.startCompleted && !child.incidentCode))
        throw new CLASSES.NodicsError("ERR_PROCESS_00023", "Resolve the original child before joining");
      await this.confirmChildReview(request,{...wait,dispatchedBy},child);
      if (child.incidentCode) {
        const incident = await this.requireIncident(request, child.incidentCode);
        if (incident.instanceCode !== child.code || incident.status !== "RESOLVED")
          throw new CLASSES.NodicsError("ERR_PROCESS_00023");
      }
    }
    verifyCaller();
    const terminal = next.type === "END";
    const transition = terminal
      ? { status: "COMPLETED", currentNode: next.code, completedAt: new Date() }
      : { status: "RUNNING" };
    this.assertTaskTransitionWrite(await this.instanceService().update(this.serviceRequest(request, {
      query: { code: instance.code, definitionCode: instance.definitionCode, version: instance.version,
        startEnterpriseCode: actor.entCode, status: "WAITING", currentNode: node.code, "runtimeWait.code": wait.code },
      model: { $set: transition, $unset: { runtimeWait: "" } },
    })));
    const claimed = await this.requireInstance(request, instance.code);
    if (claimed.runtimeWait || claimed.status !== transition.status || claimed.currentNode !== (transition.currentNode || node.code))
      throw new CLASSES.NodicsError("ERR_PROCESS_00027");
    verifyCaller();
    const audit = { definitionCode: instance.definitionCode, instanceCode: instance.code };
    await this.audit(request, { ...audit, eventType: wait.type === "TIMER" ? "process.timer.elapsed" : "process.subProcess.joined",
      metadata: { waitCode: wait.code, nodeCode: node.code, ...(wait.childCode && { childCode: wait.childCode }) } });
    if (terminal) await this.audit(request, { ...audit, eventType: "process.instance.completed",
      metadata: { version: instance.version, nodeCode: next.code } });
    if (!require("node:util").isDeepStrictEqual(actor, request.authData) || request.tenant !== actor.tenant)
      throw new CLASSES.NodicsError("ERR_PROCESS_00029");
    const result = terminal ? { instance: claimed } :
      await this.enterNode(request, claimed, version, next, { context: instance.context });
    return { code: "SUC_PROCESS_00000", data: { waitCode: wait.code, ...result } };
  },

  /**
   * Moves an instance to the next backend-supported runtime node.
   *
   * @param {Object} request Nodics request context.
   * @param {Object} instance Process instance.
   * @param {Object} version Published definition version.
   * @param {Object} node Target node.
   * @param {Object} body Runtime request body.
   * @returns {Promise<Object>} Updated runtime summary.
   */
  enterNode: async function (request, instance, version, node, body) {
    if (!node || node.type === "END") {
      let completedAt = new Date();
      this.assertTaskTransitionWrite(await this.instanceService().update(
        this.serviceRequest(request, {
          query: { code: instance.code },
          model: {
            $set: {
              status: "COMPLETED",
              currentNode: (node && node.code) || instance.currentNode,
              completedAt: completedAt,
            },
          },
        }),
      ));
      await this.audit(request, {
        definitionCode: instance.definitionCode,
        instanceCode: instance.code,
        eventType: "process.instance.completed",
        metadata: {
          version: version.version,
          nodeCode: node && node.code,
        },
      });
      return {
        instance: Object.assign({}, instance, {
          status: "COMPLETED",
          currentNode: (node && node.code) || instance.currentNode,
          completedAt: completedAt,
        }),
      };
    }
    await this.auditNodeEntered(request, instance, version, node);
    if (node.type === "TASK") {
      this.assertTaskTransitionWrite(await this.instanceService().update(
        this.serviceRequest(request, {
          query: { code: instance.code },
          model: {
            $set: { status: "WAITING", currentNode: node.code },
          },
        }),
      ));
      let updatedInstance = Object.assign({}, instance, {
        status: "WAITING",
        currentNode: node.code,
      });
      let task = await this.createTaskForNode(
        request,
        updatedInstance,
        node,
        body || {},
        version,
      );
      return { instance: updatedInstance, task: task };
    }
    if (node.type === "DECISION") {
      let transition = this.resolveTransition(
        version.graph || {},
        node.code,
        body || {},
      );
      if (!transition)
        throw new CLASSES.NodicsError(
          "ERR_PROCESS_00021",
          "Process decision could not resolve a transition",
        );
      await this.audit(request, {
        definitionCode: instance.definitionCode,
        instanceCode: instance.code,
        eventType: "process.decision.evaluated",
        metadata: {
          nodeCode: node.code,
          transitionCode: transition.code,
          targetNodeCode: transition.target,
        },
      });
      return this.enterNode(
        request,
        instance,
        version,
        this.findNode(version.graph || {}, transition.target),
        body,
      );
    }
    if (node.type === "ACTION") {
      try {
        await this.executeActionNode(
          request,
          instance,
          version,
          node,
          body || {},
        );
      } catch (error) {
        await this.openIncident(
          request,
          instance,
          version,
          node,
          error,
          body || {},
        );
        throw error;
      }
      return this.enterNode(
        request,
        instance,
        version,
        this.nextNode(version.graph || {}, node.code, body),
        body,
      );
    }
    if (node.type === "TIMER" || node.type === "SUB_PROCESS") {
      return this.enterRuntimeWait(request, instance, version, node);
    }
    throw new CLASSES.NodicsError(
      "ERR_PROCESS_00018",
      "Unsupported process runtime node type",
    );
  },

  /**
   * Binds a Workflow-owned manual review to its initiating employee, using the signed tenant and Enterprise.
   * @param {Object} request Existing authorized start request.
   * @param {Object} version Immutable published Workflow version.
   * @param {Object} supplied Original operator context.
   * @returns {Object} Context used to create this instance without trusting identity fields supplied by a client.
   */
  manualReviewStartContext: function (request, version, supplied) {
    const context = supplied || {};
    if (version.contributionOwner !== "workflow" || version.policy?.startIdentity !== "SIGNED_EMPLOYEE") return context;
    const actor = request.authData;
    if (!actor || actor.tokenType !== "access" || actor.principalType !== "human" || actor.isSystem ||
        !request.tenant || actor.tenant !== request.tenant ||
        typeof actor.entCode !== "string" || !actor.entCode || typeof actor.loginId !== "string" || !actor.loginId ||
        Object.getPrototypeOf(context) !== Object.prototype ||
        (Object.hasOwn(context, "enterpriseCode") && context.enterpriseCode !== actor.entCode) ||
        (Object.hasOwn(context, "requestedBy") && context.requestedBy !== actor.loginId)) {
      throw new CLASSES.NodicsError("ERR_PROCESS_00029");
    }
    return { ...context, enterpriseCode: actor.entCode, requestedBy: actor.loginId };
  },

  /** Binds an instance start to immutable input, independent of JSON key order and later context updates. */
  startFingerprint: function (request, body, version, signedEmployee = false) {
    const input = Object.assign({}, body);
    delete input.instanceCode;
    delete input.definitionCode;
    delete input.version;
    input.context = input.context || {};
    const auth = request.authData || {};
    const identity = {
      tenant: this.getTenant(request),
      enterprise: auth.entCode || auth.enterpriseCode || "",
      definitionCode: version.definitionCode,
      version: version.version,
      input,
    };
    if (signedEmployee || version.contributionOwner === "workflow" && version.policy?.startIdentity === "SIGNED_EMPLOYEE") {
      identity.manualReviewRequester = auth.loginId;
    }
    const serialized = JSON.stringify(identity, (key, value) =>
      value && typeof value === "object" && !Array.isArray(value)
        ? Object.fromEntries(
            Object.keys(value)
              .sort()
              .map((name) => [name, value[name]]),
          )
        : value,
    );
    return require("node:crypto")
      .createHash("sha256")
      .update(serialized)
      .digest("hex");
  },

  /** Returns only an exact completed-start replay; partial starts never execute again through the start endpoint. */
  replayStart: async function (request, body, instance, firing) {
    if (firing || instance.scheduledFiring) {
      const original = instance.scheduledFiring;
      if (!original || !firing || !require('node:util').isDeepStrictEqual(
        { ...firing, context: undefined }, { ...original, context: undefined })) throw new CLASSES.NodicsError("ERR_PROCESS_00026");
      if (firing.action.schedule.runAt) {
        // Later ticks can only inspect the same one-time occurrence. Keep the original firing time and recovery identity.
        const current = { ...firing.context, firedAt: original.context.firedAt, correlationId: original.context.correlationId };
        if (!require('node:util').isDeepStrictEqual(current, original.context)) throw new CLASSES.NodicsError("ERR_PROCESS_00026");
        body = { ...body, context: original.context };
      }
    }
    if (
      instance.definitionCode !==
        (body.definitionCode || request.definitionCode) ||
      ((body.version || request.version) &&
        Number(body.version || request.version) !== instance.version) ||
      (instance.startFingerprint !== this.startFingerprint(request, body, instance) &&
        !(request.authData?.principalType === "human" && request.authData.tokenType === "access" &&
          !request.authData.isSystem && request.authData.tenant === request.tenant &&
          instance.context?.enterpriseCode === request.authData.entCode &&
          instance.context?.requestedBy === request.authData.loginId &&
          instance.startFingerprint === this.startFingerprint(request, body, instance, true)))
    ) {
      throw new CLASSES.NodicsError("ERR_PROCESS_00026");
    }
    if (instance.startCompleted !== true)
      throw new CLASSES.NodicsError("ERR_PROCESS_00027");
    return { code: "SUC_PROCESS_00000", data: { instance } };
  },

  /**
   * Reads exactly one successful published-owner record, bypassing item cache.
   * @param {Object} request Authorized service request retaining tenant and principal.
   * @param {Object} service Effective generated definition or version service.
   * @param {Object} query Exact owner-built definition/version identity.
   * @param {boolean} [allowMissing=false] A confirmed empty result is valid only for create-or-replay discovery.
   * @returns {Promise<Object|undefined>} Exact owner record, or an admitted absence.
   * @throws {CLASSES.NodicsError} ERR_PROCESS_00028 for invalid persistence evidence.
   */
  readOwnedStartRecord: async function (request, service, query, allowMissing = false) {
    const result = await service.get(
      this.serviceRequest(request, {
        query,
        options: { recursive: false, skipItemCache: true },
        searchOptions: { pageSize: 2, pageNumber: 1 },
      }),
    );
    if (
      !result ||
      !isCompleteGeneratedFind(result, 1) ||
      result.result.some(row => row.tenant !== undefined && row.tenant !== this.getTenant(request)) ||
      result.success === false || result.acknowledged === false ||
      result.error ||
      (result.errors &&
        (!Array.isArray(result.errors) || result.errors.length)) ||
      !Array.isArray(result.result) ||
      (result.count !== undefined && result.count !== result.result.length) ||
      result.result.length > 1 || (!allowMissing && result.result.length === 0) ||
      result.result.some(row => !row || Object.entries(query).some(([field, value]) => row[field] !== value))
    )
      throw new CLASSES.NodicsError("ERR_PROCESS_00028");
    return result.result[0];
  },

  /** Require the same published owner and version evidence for discovery and selection. */
  publishedStart: function (definition, row) {
    return definition?.status === "PUBLISHED" && definition.active !== false && this.isCode(definition.ownerModule) &&
      row?.status === "PUBLISHED" && row.active !== false && row.definitionCode === definition.code &&
      /^[a-f0-9]{64}$/.test(row.checksum || "") &&
      row.checksum === SERVICE.DefaultProcessDefinitionLifecycleService.checksum({
        code: definition.code, currentVersion: row.version, graph: row.graph,
      });
  },

  /** Only a review declared by the original contributing owner is eligible for first use. */
  serviceReview: function (version, sourceModule) {
    const registry = SERVICE.DefaultProcessActionAdapterRegistryService;
    const actions = version.graph?.nodes?.filter(node => node.type === "ACTION");
    return actions?.length === 1 && actions[0].action?.moduleName === sourceModule &&
      version.policy?.actorPolicy?.enterpriseContextField === "enterpriseCode" &&
      version.policy?.actorPolicy?.requesterContextField === "requestedBy" &&
      Boolean(registry.declaredBusinessReview(actions[0].action));
  },

  /** A retained selection bounds both the picker and the individual command, even when it is empty. */
  retainedDelegations: function (entries, enabled, validCode, fail) {
    if (!Array.isArray(entries) || entries.length > 100 || !entries.every(validCode) ||
        new Set(entries).size !== entries.length) fail();
    return entries.length > 0 || enabled === true;
  },

  /** Verify a bounded page of visible definition references. Choices convey no permission to start or edit. */
  serviceStartOptions: async function (request, input) {
    const owner = SERVICE.DefaultRuntimeReceiverApprovalService;
    const { scope, candidates } = input;
    const fail = () => { throw new CLASSES.NodicsError("ERR_PROCESS_00028"); };
    if (scope !== "ownedStarts" || Object.keys(input).length !== 2 || !Array.isArray(candidates) ||
        !candidates.length || candidates.length > 100) fail();
    const access = this.delegationAccess(request, scope, false);
    const requested = new Map();
    for (const item of candidates) {
      if (!this.isCode(item?.code) || Object.keys(item).length !== 2 || requested.has(item.code) ||
          !Number.isSafeInteger(item.version) || item.version < 1) fail();
      requested.set(item.code, item.version);
    }
    const selection = () => CONFIG.get("process")?.runtime?.internalStarts?.enabled;
    const enabled = selection();
    if (enabled !== undefined && enabled !== true) fail();
    const proof = await owner.open(request, "workflow", scope);
    const { entries } = proof;
    const retained = this.retainedDelegations(entries, enabled, code => this.isCode(code), fail);
    const eligible = candidates.filter(item => !retained || entries.includes(item.code));
    const read = async (service, query) => {
      const response = await service.get(this.serviceRequest(request, {
        query, options: { recursive: false, skipItemCache: true },
        searchOptions: { pageSize: eligible.length + 1, pageNumber: 1 },
      }));
      if (!isCompleteGeneratedFind(response, eligible.length) ||
          response.result.some(row => row.tenant !== undefined && row.tenant !== request.tenant)) fail();
      return response.result;
    };
    const starts = [];
    if (eligible.length) {
      const codes = eligible.map(item => item.code);
      const definitions = await read(this.definitionService(), { code: { $in: codes } });
      const versions = await read(this.versionService(), { $or: eligible.map(({ code, version }) =>
        ({ definitionCode: code, version })) });
      const byCode = new Map(versions.map(row => [row.definitionCode, row]));
      if (byCode.size !== versions.length || versions.some(row =>
          !codes.includes(row.definitionCode) || row.version !== requested.get(row.definitionCode))) fail();
      for (const definition of definitions) {
        const { code, currentVersion, ownerModule } = definition;
        if (!codes.includes(code)) fail();
        const row = byCode.get(code);
        if (currentVersion !== requested.get(code) || !this.publishedStart(definition, row)) continue;
        if (!retained && (!this.serviceReview(row, ownerModule) ||
            !SERVICE.DefaultProcessActionAdapterRegistryService.matchesOwnerContribution(row, ownerModule))) continue;
        starts.push({ code, version: currentVersion });
      }
    }
    const equal = require("node:util").isDeepStrictEqual;
    if (await owner.assertCurrent(proof, request, "workflow", scope) !== true || selection() !== enabled ||
        owner !== SERVICE.DefaultRuntimeReceiverApprovalService || !equal(input, this.bodyOf(request)) ||
        !equal(access, this.delegationAccess(request, scope, false))) fail();
    return { code: "SUC_PROCESS_00000", data: { starts } };
  },

  /**
   * Pins a single delegation to its authenticated receiver and operation. A retained
   * approval bounds the selection. Absence requires an explicit Workflow decision.
   * @param {Object} request Signed runtime or administrator request.
   * @param {string} scope Owned start or cross-Enterprise dispatch.
   * @param {string} code Exact published definition or business Enterprise.
   * @param {Object} [version] Published immutable version for an owned start.
   * @param {string} [sourceModule] Verified owner of that definition.
   * @param {"inspect"|"change"} [management] Recheck the owner action even for a currently disabled target.
   * @returns {Promise<Object>} Private control and repeated authority check.
   */
  workflowDelegation: async function (request, scope, code, version, sourceModule, management) {
    const start = scope === "ownedStarts";
    const fail = () => { throw new CLASSES.NodicsError(start ? "ERR_PROCESS_00028" : "ERR_PROCESS_00019",
      "Process runtime credential belongs to another deployment or enterprise"); };
    const validCode = value => start ? this.isCode(value) :
      typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,191}$/.test(value);
    if ((!start && scope !== "remoteActionEnterprises") || !validCode(code)) fail();
    const owner = SERVICE.DefaultRuntimeReceiverApprovalService;
    const manage = management !== undefined;
    const change = management === "change";
    if (manage && !change && management !== "inspect") fail();
    const admin = manage && this.delegationAccess(request, scope, change, code);
    const selection = () => start ? CONFIG.get("process")?.runtime?.internalStarts?.enabled :
      CONFIG.get("process")?.remoteActions?.runtimeEnterpriseScope?.enabled;
    const enabled = selection();
    if (enabled !== undefined && enabled !== true) fail();
    const target = start ? { sourceModule, definitionCode: code, version: version.version, checksum: version.checksum ?? null }
      : { enterpriseCode: code };
    const args = [request, "workflow", scope, target];
    const tenant = request.tenant;
    const actor = structuredClone(request.authData);
    const control = await owner.operationControl(...args);
    const proof = await owner.open(request, "workflow", scope, {
      requireAdopted: !manage && control.enabled !== true,
    });
    const entries = proof.entries;
    const retained = this.retainedDelegations(entries, enabled, validCode, fail);
    if (retained && !entries.includes(code)) fail();
    const authorized = control.enabled ?? retained;
    // Only the service decision can authorize dispatch. A local pause is
    // independent of that decision and cannot reopen a disabled assignment.
    const localArgs = [request, "workflow", scope, { enterpriseCode: code, participation: true }];
    const local = !start && authorized ? await owner.operationControl(...localArgs) : undefined;
    const admitted = authorized && local?.enabled !== false;
    if (!manage && !admitted) fail();
    const verifyTarget = () => {
      if (manage && !require("node:util").isDeepStrictEqual(admin, this.delegationAccess(request, scope, change, code))) fail();
      if (selection() !== enabled || owner !== SERVICE.DefaultRuntimeReceiverApprovalService ||
          tenant !== request.tenant || !require("node:util").isDeepStrictEqual(actor, request.authData)) fail();
      if (start && !retained) {
        const registry = SERVICE.DefaultProcessActionAdapterRegistryService;
        registry.verifyOwnerContribution(version, sourceModule);
        if (!this.serviceReview(version, sourceModule)) fail();
      }
      if (!start &&
          (!NODICS.getActiveEnterprises().includes(code) || NODICS.getTenantForEnterprise(code) !== request.tenant)) fail();
    };
    verifyTarget();
    const verify = async () => {
      if (await owner.assertCurrent(proof, request, "workflow", scope) !== true ||
          !require("node:util").isDeepStrictEqual(control, await owner.operationControl(...args)) ||
          (local && !require("node:util").isDeepStrictEqual(local, await owner.operationControl(...localArgs)))) fail();
      verifyTarget();
    };
    return { args, proof, verify, admitted, authorized, control, retained, localArgs, local };
  },

  /** Lists active Profile placements only within the administrator's signed partition. */
  workflowDelegationOptions: async function (request) {
    const owner = SERVICE.DefaultRuntimeReceiverApprovalService;
    const scope = "remoteActionEnterprises";
    const access = this.delegationAccess(request, scope, false);
    const selection = () => CONFIG.get("process")?.remoteActions?.runtimeEnterpriseScope?.enabled;
    const enabled = selection();
    if (enabled !== undefined && enabled !== true) owner.fail();
    const proof = await owner.open(request, "workflow", scope);
    const retained = enabled === true || proof.entries.length > 0;
    const enterprises = NODICS.getActiveEnterprises().filter(code =>
      owner.visibleEnterprise(access, code) && (!retained || proof.entries.includes(code))).sort();
    if (await owner.assertCurrent(proof, request, "workflow", scope) !== true || selection() !== enabled ||
        owner !== SERVICE.DefaultRuntimeReceiverApprovalService ||
        !require("node:util").isDeepStrictEqual(access, this.delegationAccess(request, scope, false)) ||
        !enterprises.every(code => owner.visibleEnterprise(access, code))) owner.fail();
    return { code: "SUC_PROCESS_00000", data: { enterprises } };
  },

  /** Enforce the exact side of the shared inspection route even for a local service call. */
  delegationAccess: function (request, scope, change, code) {
    const owner = SERVICE.DefaultRuntimeReceiverApprovalService;
    const start = scope === "ownedStarts";
    if (!start && scope !== "remoteActionEnterprises") owner.fail();
    const permission = change ? "process.definition.publish" : start ? "process.definition.read" : "profile.enterpriseAccess.search";
    const access = owner.administration(request, "processManagement", permission, change,
      { moduleName: "workflow", scopeCode: scope }, {
        ...(!start && { enterprise: "profile.enterpriseAccess.search" }),
        change: "process.definition.publish",
      });
    if ((start && !access.receiver) || (!start && code !== undefined && !owner.visibleEnterprise(access, code))) owner.fail();
    return access;
  },

  /** Inspects or changes one delegation. The owner derives its receiver, partition and published version identity. */
  manageWorkflowDelegation: async function (request, change) {
    const owner = SERVICE.DefaultRuntimeReceiverApprovalService;
    const input = structuredClone(this.bodyOf(request));
    const { scope, code, version, expectedCode, enabled, expectedRevision, reason } = input;
    const start = scope === "ownedStarts";
    if (start && change === false && Object.hasOwn(input, "candidates"))
      return this.serviceStartOptions(request, input);
    const access = this.delegationAccess(request, scope, change, code);
    const fail = () => { throw new CLASSES.NodicsError("ERR_PROCESS_00028"); };
    const fields = ["scope", "code", ...(start ? ["version"] : []),
      ...(change ? ["expectedCode", "enabled", "expectedRevision", "reason"] : [])];
    if (!fields.every(key => Object.hasOwn(input, key)) || Object.keys(input).length !== fields.length) fail();
    const resolve = async () => {
      if (!start) return [];
      if (!this.isCode(code) || !Number.isSafeInteger(version) || version < 1) fail();
      const definition = await this.readOwnedStartRecord(request, this.definitionService(), { code });
      const row = await this.readOwnedStartRecord(request, this.versionService(), { definitionCode: code, version });
      // New enrollment follows the current version. An older exact grant must still be withdrawable.
      if (!this.publishedStart(definition, row) || (change && enabled === true && definition.currentVersion !== version)) fail();
      return [row, definition.ownerModule];
    };
    const [row, moduleName] = await resolve();
    const state = await this.workflowDelegation(request, scope, code, row, moduleName, change ? "change" : "inspect");
    const verify = async () => {
      const equal = require("node:util").isDeepStrictEqual;
      if (start && !equal([row, moduleName], await resolve())) fail();
      await state.verify();
      if (owner !== SERVICE.DefaultRuntimeReceiverApprovalService || !equal(input, this.bodyOf(request)) ||
          !equal(access, this.delegationAccess(request, scope, change, code))) fail();
    };
    const own = !start && !access.platform;
    const canChange = access.canChange && (!own || state.authorized);
    const current = own && state.local ? state.local : state.control;
    const selected = own ? state.admitted : state.authorized;
    const receipt = own ? "operation-" + owner.digest([state.control, current.code]) : current.code;
    if (change && (!canChange || expectedCode !== receipt || enabled === selected)) fail();
    if (!change) await verify();
    const result = change ? await owner.changeOperationControl(...(own ? state.localArgs : state.args),
      { enabled, expectedRevision, reason }, verify, access) : current;
    return { code: "SUC_PROCESS_00000", data: {
      code, scope, canChange, ...(own && { participation: true }), ...(start ? { version, moduleName } : {}), expectedCode: receipt,
      revision: result.revision, enabled: change ? result.enabled : selected,
    } };
  },

  /**
   * Starts an explicitly allowed published definition for its authorised service owner.
   * @param {Object} request Router-verified scoped service request; runtimeOperation
   * contains sourceModule, definitionCode, version, instanceCode and context only.
   * @returns {Promise<Object>} Existing Process start/replay result. This may write an
   * instance, task and audit through the existing lifecycle; it grants no domain access.
   * @throws {CLASSES.NodicsError} Missing policy, source authority or published evidence.
   * @override Narrow deployment selections without weakening source, version or scope checks.
   */
  startOwnedInstance: async function (request) {
    const policy = structuredClone(CONFIG.get("process")?.runtime?.internalStarts);
    const input = structuredClone(this.bodyOf(request));
    const fail = () => {
      throw new CLASSES.NodicsError("ERR_PROCESS_00028");
    };
    if (
      !policy ||
      (policy.enabled !== undefined && policy.enabled !== true) ||
      typeof policy.permission !== "string" ||
      !policy.permission ||
      !Number.isSafeInteger(policy.maximumContextBytes) ||
      policy.maximumContextBytes < 1 ||
      policy.maximumContextBytes > 65536
    )
      fail();
    if (
      !input ||
      typeof input !== "object" ||
      Array.isArray(input) ||
      Object.keys(input).length !== 5 ||
      Object.keys(input).some(
        (key) =>
          ![
            "sourceModule",
            "definitionCode",
            "version",
            "instanceCode",
            "context",
          ].includes(key),
      ) ||
      typeof input.sourceModule !== "string" ||
      !/^[A-Za-z][A-Za-z0-9_.-]{0,127}$/.test(input.sourceModule) ||
      !this.isCode(input.definitionCode) ||
      !this.isCode(input.instanceCode) ||
      !Number.isSafeInteger(input.version) ||
      input.version < 1
    )
      fail();
    const authority = SERVICE.DefaultServiceTokenService;
    if (!authority || typeof authority.requireRuntimePrincipal !== "function")
      fail();
    const auth = authority.requireRuntimePrincipal(request, "workflow");
    const original = structuredClone({ tenant: request.tenant, authData: request.authData });
    authority.requireRuntimePrincipal(request, input.sourceModule);
    if (
      auth.principalType !== "service" ||
      !Array.isArray(auth.permissions) ||
      !auth.permissions.includes(policy.permission)
    )
      fail();
    const definition = await this.readOwnedStartRecord(
      request,
      this.definitionService(),
      { code: input.definitionCode },
    );
    const version = await this.readOwnedStartRecord(
      request,
      this.versionService(),
      { definitionCode: input.definitionCode, version: input.version },
    );
    if (
      definition.code !== input.definitionCode ||
      definition.ownerModule !== input.sourceModule ||
      definition.status !== "PUBLISHED" ||
      definition.active === false ||
      version.definitionCode !== input.definitionCode ||
      version.version !== input.version ||
      version.status !== "PUBLISHED" ||
      version.active === false
    )
      fail();
    const delegation = await this.workflowDelegation(request, "ownedStarts", input.definitionCode, version, input.sourceModule);
    const context = input.context,
      allowed = version.policy && version.policy.contextAllowlist;
    if (
      !context ||
      typeof context !== "object" ||
      Array.isArray(context) ||
      !Array.isArray(allowed) ||
      (!delegation.retained && (!auth.entCode || context.enterpriseCode !== auth.entCode ||
        typeof context.requestedBy !== "string" || !context.requestedBy.trim())) ||
      Object.keys(context).some((key) => !allowed.includes(key)) ||
      Buffer.byteLength(JSON.stringify(context), "utf8") >
        policy.maximumContextBytes ||
      (context.enterpriseCode !== undefined &&
        context.enterpriseCode !== auth.entCode)
    )
      fail();
    await delegation.verify();
    const equal = require("node:util").isDeepStrictEqual;
    if (!equal(original, { tenant: request.tenant, authData: request.authData }) ||
        !equal(policy, CONFIG.get("process")?.runtime?.internalStarts) ||
        !equal(input, this.bodyOf(request)))
      fail();
    return this.startInstance({
      ...request,
      runtimeOperation: {
        definitionCode: input.definitionCode,
        version: input.version,
        instanceCode: input.instanceCode,
        context: JSON.parse(JSON.stringify(context)),
      },
    });
  },

  /**
   * Retires one waiting human review after its signed domain owner closes the source.
   * @param {Object} request Scoped service context with exact source, instance and closure identity.
   * @returns {Promise<Object>} Confirmed retirement or a competing decision requiring inspection.
   * @throws {CLASSES.NodicsError} Invalid ownership, ambiguous tasks or unconfirmed persistence.
   * @override Keep cancellation narrow; never substitute generic cancellation or steal remote actions.
   */
  retireOwnedReview: async function (request) {
    const input = this.bodyOf(request);
    const policy = ((CONFIG.get("process") || {}).runtime || {})
      .internalRetirements;
    const fail = () => {
      throw new CLASSES.NodicsError("ERR_PROCESS_00028");
    };
    const equal = require("node:util").isDeepStrictEqual;
    if (
      !policy ||
      policy.enabled !== true ||
      !Array.isArray(policy.allowedDefinitions) ||
      typeof policy.permission !== "string" ||
      !policy.permission ||
      !input ||
      Object.keys(input).length !== 4 ||
      Object.keys(input).some(
        (key) =>
          !["sourceModule", "instanceCode", "closureCode", "context"].includes(
            key,
          ),
      ) ||
      typeof input.sourceModule !== "string" ||
      !/^[A-Za-z][A-Za-z0-9_.-]{0,127}$/.test(input.sourceModule) ||
      !this.isCode(input.instanceCode) ||
      !this.isCode(input.closureCode) ||
      !input.context ||
      Array.isArray(input.context) ||
      typeof input.context !== "object" ||
      Object.keys(input.context).length > 64 ||
      Buffer.byteLength(JSON.stringify(input.context), "utf8") > 16384
    )
      fail();
    const authority = SERVICE.DefaultServiceTokenService;
    if (typeof authority?.requireRuntimePrincipal !== "function") fail();
    const auth = authority.requireRuntimePrincipal(request, "workflow");
    authority.requireRuntimePrincipal(request, input.sourceModule);
    if (
      auth.principalType !== "service" ||
      !Array.isArray(auth.permissions) ||
      !auth.permissions.includes(policy.permission)
    )
      fail();
    let instance = await this.readOwnedStartRecord(
      request,
      this.instanceService(),
      { code: input.instanceCode },
    );
    const definition = await this.readOwnedStartRecord(
      request,
      this.definitionService(),
      { code: instance.definitionCode },
    );
    const version = await this.readOwnedStartRecord(
      request,
      this.versionService(),
      {
        definitionCode: instance.definitionCode,
        version: instance.version,
      },
    );
    if (
      instance.code !== input.instanceCode ||
      instance.startCompleted !== true ||
      definition.code !== instance.definitionCode ||
      definition.ownerModule !== input.sourceModule ||
      !policy.allowedDefinitions.includes(instance.definitionCode) ||
      version.definitionCode !== instance.definitionCode ||
      version.version !== instance.version ||
      !equal(instance.context, input.context) ||
      input.context.enterpriseCode !== auth.entCode
    )
      fail();
    const evidence = {
      sourceModule: input.sourceModule,
      closureCode: input.closureCode,
    };
    let task = await this.readOwnedStartRecord(request, this.taskService(), {
      instanceCode: instance.code,
    });
    const taskNode = this.findNode(version.graph || {}, task.nodeCode);
    if (
      task.instanceCode !== instance.code ||
      !taskNode ||
      taskNode.type !== "TASK" ||
      !this.policyOf(version, taskNode).actorPolicy
    )
      fail();
    // A completed competing review remains read-only even after its instance advanced.
    if (
      task.status === "COMPLETED" &&
      !task.domainRetirement &&
      !instance.domainRetirement
    )
      return {
        code: "SUC_PROCESS_00000",
        data: { status: "DECISION_IN_PROGRESS", instanceCode: instance.code },
      };
    if (
      !["WAITING", "CANCELLED"].includes(instance.status) ||
      (instance.activeRemoteAction &&
        ["READY", "CLAIMED"].includes(instance.activeRemoteAction.status))
    )
      fail();
    const node = this.findNode(version.graph || {}, instance.currentNode);
    if (
      !node ||
      node.type !== "TASK" ||
      !this.policyOf(version, node).actorPolicy
    )
      fail();
    if (
      task.instanceCode !== instance.code ||
      task.nodeCode !== instance.currentNode
    )
      fail();
    if (
      instance.status === "CANCELLED" &&
      !equal(instance.domainRetirement, evidence)
    )
      fail();
    if (task.status !== "CANCELLED") {
      if (
        instance.status !== "WAITING" ||
        !["OPEN", "CLAIMED", "ESCALATED"].includes(task.status)
      )
        fail();
      try {
        const response = await this.writeRetirement(
          this.taskService(),
          this.serviceRequest(request, {
            query: {
              code: task.code,
              instanceCode: task.instanceCode,
              nodeCode: task.nodeCode,
              status: task.status,
              domainRetirement: { $exists: false },
              assignee:
                task.assignee === undefined
                  ? { $exists: false }
                  : task.assignee,
            },
            model: {
              $set: {
                status: "CANCELLED",
                cancelledAt: new Date(),
                cancelledBy: this.getActor(request),
                domainRetirement: evidence,
              },
            },
          }),
        );
        this.assertTaskTransitionWrite(response);
      } catch (error) {
        const observed = await this.readTaskTransition(request, task.code);
        if (observed.status === "COMPLETED")
          return {
            code: "SUC_PROCESS_00000",
            data: {
              status: "DECISION_IN_PROGRESS",
              instanceCode: instance.code,
            },
          };
        if (
          observed.status !== "CANCELLED" ||
          !equal(observed.domainRetirement, evidence)
        )
          throw error;
      }
      task = await this.readTaskTransition(request, task.code);
    }
    if (
      task.status !== "CANCELLED" ||
      !equal(task.domainRetirement, evidence) ||
      task.instanceCode !== instance.code ||
      task.nodeCode !== instance.currentNode
    )
      fail();
    if (instance.status !== "CANCELLED") {
      try {
        const response = await this.writeRetirement(
          this.instanceService(),
          this.serviceRequest(request, {
            query: {
              code: instance.code,
              definitionCode: instance.definitionCode,
              version: instance.version,
              startCompleted: true,
              domainRetirement: { $exists: false },
              status: "WAITING",
              currentNode: instance.currentNode,
              context: instance.context,
              activeRemoteAction:
                instance.activeRemoteAction === undefined
                  ? { $exists: false }
                  : instance.activeRemoteAction,
            },
            model: {
              $set: {
                status: "CANCELLED",
                cancelledAt: new Date(),
                cancelledBy: this.getActor(request),
                domainRetirement: evidence,
              },
            },
          }),
        );
        this.assertTaskTransitionWrite(response);
      } catch (error) {
        const observed = await this.readOwnedStartRecord(
          request,
          this.instanceService(),
          { code: instance.code },
        );
        if (
          observed.status !== "CANCELLED" ||
          !equal(observed.domainRetirement, evidence)
        )
          throw error;
      }
      instance = await this.readOwnedStartRecord(
        request,
        this.instanceService(),
        { code: instance.code },
      );
    }
    if (
      instance.status !== "CANCELLED" ||
      !equal(instance.domainRetirement, evidence) ||
      !equal(instance.context, input.context) ||
      instance.definitionCode !== definition.code ||
      instance.version !== version.version ||
      instance.startCompleted !== true ||
      instance.currentNode !== task.nodeCode
    )
      fail();
    return {
      code: "SUC_PROCESS_00000",
      data: {
        status: "RETIRED",
        instanceCode: instance.code,
        taskCode: task.code,
      },
    };
  },

  /**
   * Starts a published process definition once and creates the first task when needed.
   *
   * @param {Object} request Nodics request context.
   * @returns {Promise<Object>} Started instance and first task summary.
   */
  startInstance: async function (request, scheduledFiring) {
    const admission = SERVICE.DefaultModuleRegistrationAgentService;
    if (!admission || typeof admission.assertModuleOperational !== "function") {
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00018",
        "Process operational authority is unavailable",
      );
    }
    await admission.assertModuleOperational(
      "workflow",
      this.getTenant(request),
    );
    let body = this.bodyOf(request);
    if (body.instanceCode !== undefined) {
      this.assertCode(body.instanceCode);
      const found = await this.readOwnedStartRecord(request, this.instanceService(), { code: body.instanceCode }, true);
      if (found) return this.replayStart(request, body, found, scheduledFiring);
    }
    let version = await this.resolveStartVersion(request, body);
    if (version.definitionCode === "cmsPublicationApproval") {
      const approval = SERVICE.DefaultProcessPublicationApprovalService;
      approval.assertFixedStart(request);
      if (approval.requiresEmployeeStart(version)) await approval.assertEmployeeStart(request);
    }
    let instanceModel = {
      code: body.instanceCode || this.runtimeCode(version.definitionCode),
      active: true,
      name: body.name || version.name || version.definitionCode,
      definitionCode: version.definitionCode,
      version: version.version,
      status: "RUNNING",
      context: this.manualReviewStartContext(request, version, body.context),
      currentNode: "start",
      startedAt: new Date(),
      ...(request.authData?.principalType === "human" && request.authData.tokenType === "access" &&
          !request.authData.isSystem && !request.authData.runtimeScope && request.authData.loginId &&
          request.authData.tenant === this.getTenant(request) && request.authData.entCode &&
          (!request.authData.enterpriseCode || request.authData.enterpriseCode === request.authData.entCode)
        ? { startEnterpriseCode: request.authData.entCode } : {}),
      ...(childStarts.has(request) ? { parentWaitCode: childStarts.get(request) } : {}),
      startFingerprint: this.startFingerprint(request, body, version),
      startCompleted: false,
      ...(scheduledFiring ? { scheduledFiring } : {}),
    };
    if (version.graph?.nodes?.some(node => node.type === "SUB_PROCESS" ||
        (node.type === "TIMER" && node.timer?.delayMs !== 0)) &&
        (!instanceModel.startEnterpriseCode || scheduledFiring)) {
      throw new CLASSES.NodicsError("ERR_PROCESS_00029", "Durable waits require a signed Enterprise start");
    }
    let saved;
    try {
      // Explicit insert intent prevents primary-query generation from upserting a competing start.
      const write = this.serviceRequest(request, { model: instanceModel, options: { insertOnly: true } });
      if (instanceModel.startEnterpriseCode) enterpriseStarts.add(write);
      if (scheduledFiring) scheduledInserts.add(write);
      try {
        saved = await this.instanceService().save(write);
      } finally {
        enterpriseStarts.delete(write);
        scheduledInserts.delete(write);
      }
    } catch (error) {
      const found = await this.readOwnedStartRecord(request, this.instanceService(), { code: instanceModel.code }, true);
      if (found) return this.replayStart(request, body, found, scheduledFiring);
      throw error;
    }
    const created = confirmedGeneratedInsertRow(saved);
    if (!created || (created.tenant !== undefined && created.tenant !== this.getTenant(request)) ||
      created.startEnterpriseCode !== instanceModel.startEnterpriseCode ||
      created?.code !== instanceModel.code || created.startFingerprint !== instanceModel.startFingerprint ||
      created.definitionCode !== version.definitionCode || created.version !== version.version ||
      created.startCompleted !== false ||
      (saved.errors && (!Array.isArray(saved.errors) || saved.errors.length)))
      throw new CLASSES.NodicsError("ERR_PROCESS_00027");
    const instance = await this.readOwnedStartRecord(request, this.instanceService(), { code: instanceModel.code });
    if (instance.startFingerprint !== instanceModel.startFingerprint || instance.startCompleted !== false ||
        instance.definitionCode !== version.definitionCode || instance.version !== version.version)
      throw new CLASSES.NodicsError("ERR_PROCESS_00027");
    await this.audit(request, {
      definitionCode: instance.definitionCode,
      instanceCode: instance.code,
      eventType: "process.instance.started",
      metadata: { version: instance.version },
    });
    let entered = await this.enterNode(
      request,
      instance,
      version,
      this.firstRuntimeNode(version.graph || {}),
      body,
    );
    const completed = await this.instanceService().update(
      this.serviceRequest(request, {
        query: {
          code: instance.code,
          startFingerprint: instanceModel.startFingerprint,
          startCompleted: false,
        },
        model: { $set: { startCompleted: true } },
      }),
    );
    if (!isConfirmedGeneratedRevisionUpdate(completed)) {
      throw new CLASSES.NodicsError("ERR_PROCESS_00027");
    }
    const confirmed = await this.readOwnedStartRecord(request, this.instanceService(), { code: instanceModel.code });
    if (confirmed.startFingerprint !== instanceModel.startFingerprint || confirmed.startCompleted !== true)
      throw new CLASSES.NodicsError("ERR_PROCESS_00027");
    entered.instance = Object.assign({}, entered.instance, {
      startCompleted: true,
    });
    return { code: "SUC_PROCESS_00007", data: entered };
  },

  /**
   * Loads a process task by code.
   *
   * @param {Object} request Nodics request context.
   * @param {string} taskCode Task code.
   * @returns {Promise<Object>} Process task.
   */
  requireTask: async function (request, taskCode) {
    const task = await this.readOwnedStartRecord(request, this.taskService(), { code: this.assertCode(taskCode) }, true);
    if (!task)
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00008",
        "Process task was not found",
      );
    return task;
  },

  /**
   * Loads a process instance by code.
   *
   * @param {Object} request Nodics request context.
   * @param {string} instanceCode Instance code.
   * @returns {Promise<Object>} Process instance.
   */
  requireInstance: async function (request, instanceCode) {
    const instance = await this.readOwnedStartRecord(request, this.instanceService(), { code: this.assertCode(instanceCode) }, true);
    if (!instance)
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00007",
        "Process instance was not found",
      );
    return instance;
  },

  /** Loads one Process-owned recovery incident. */
  requireIncident: async function (request, incidentCode) {
    const incident = await this.readOwnedStartRecord(request, this.incidentService(), { code: this.assertCode(incidentCode) }, true);
    if (!incident)
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00022",
        "Process recovery incident was not found",
      );
    return incident;
  },

  /** Restores a local decision adapter's execution from the unique completed predecessor TASK in the pinned graph, never the retry caller's decision. @param {Object} request Current authorized operation context. @param {Object} execution Engine-selected action. @returns {Promise<Object>} Fresh instance/context, original task decision and actor evidence. */
  completedDecisionExecution: async function (request, execution) {
    const fail = () => {
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00019",
        "Completed action decision evidence is unavailable",
      );
    };
    const response = await this.instanceService().get(
      this.serviceRequest(request, {
        query: { code: this.assertCode(execution?.instance?.code) },
        options: { recursive: false, skipItemCache: true },
        searchOptions: { pageSize: 2, pageNumber: 1 },
      }),
    );
    if (
      !isCompleteGeneratedFind(response, 1) ||
      response.result.some(row => row.tenant !== undefined && row.tenant !== this.getTenant(request)) ||
      response.error ||
      response.errors ||
      response.success === false ||
      !Array.isArray(response.result) ||
      response.result.length !== 1
    )
      fail();
    const instance = response.result[0];
    if (
      instance.code !== execution.instance.code ||
      !["RUNNING", "WAITING"].includes(instance.status) ||
      instance.definitionCode !== execution.version?.definitionCode ||
      instance.version !== execution.version?.version
    )
      fail();
    const version = await this.requireVersion(
      request,
      instance.definitionCode,
      instance.version,
    );
    const graph = version.graph || {};
    const node = this.findNode(graph, execution.node?.code);
    if (
      !node ||
      node.type !== "ACTION" ||
      !require("node:util").isDeepStrictEqual(
        node.action,
        execution.node.action,
      )
    )
      fail();
    const predecessors = new Set(),
      visited = new Set(),
      pending = [node.code];
    while (pending.length) {
      const code = pending.pop();
      if (visited.has(code)) continue;
      visited.add(code);
      const incoming = (graph.transitions || []).filter(
        (item) => item.target === code,
      );
      if (!incoming.length) fail();
      for (const edge of incoming) {
        const source = this.findNode(graph, edge.source);
        if (source?.type === "TASK") predecessors.add(source.code);
        else if (source?.type === "DECISION") pending.push(source.code);
        else fail();
      }
    }
    if (predecessors.size !== 1) fail();
    const taskNode = [...predecessors][0];
    if (![taskNode, node.code].includes(instance.currentNode)) fail();
    const tasks = await this.taskService().get(
      this.serviceRequest(request, {
        query: {
          instanceCode: instance.code,
          nodeCode: taskNode,
          status: "COMPLETED",
        },
        options: { recursive: false, skipItemCache: true },
        searchOptions: { pageSize: 2, pageNumber: 1 },
      }),
    );
    if (
      !isCompleteGeneratedFind(tasks, 1) ||
      tasks.result.some(row => row.tenant !== undefined && row.tenant !== this.getTenant(request)) ||
      tasks.error ||
      tasks.errors ||
      tasks.success === false ||
      !Array.isArray(tasks.result) ||
      tasks.result.length !== 1
    )
      fail();
    const task = await this.readTaskTransition(request, tasks.result[0].code);
    const taskPolicy = this.policyOf(version, this.findNode(graph, taskNode));
    if (
      task.status !== "COMPLETED" ||
      task.instanceCode !== instance.code ||
      task.nodeCode !== taskNode ||
      typeof task.completedBy !== "string" ||
      !task.completedBy ||
      !task.completedAt ||
      !Number.isFinite(new Date(task.completedAt).getTime()) ||
      typeof task.decision?.approved !== "boolean" ||
      Object.keys(task.decision).some(
        (key) =>
          ![
            "approved",
            "reason",
            "outcome",
            "action",
            "approvals",
            "emergencyOverride",
            "transitionCode",
            "targetNodeCode",
          ].includes(key),
      ) ||
      (task.decision.reason !== undefined &&
        (typeof task.decision.reason !== "string" ||
          task.decision.reason.length > 1000)) ||
      (task.decision.approved === false &&
        taskPolicy.requireReasonOnReject === true &&
        !task.decision.reason?.trim())
    )
      fail();
    // Legacy clients retain descriptive labels with the approved decision.
    // Typed approval contracts remain approved/reason-only; labels are never a
    // substitute for the stored boolean, actor or pinned graph-path proof.
    if (
      Object.hasOwn(task.decision, "outcome") &&
      (this.taskDecisionContract(
        taskPolicy,
      ) ||
        typeof task.decision.outcome !== "string" ||
        !task.decision.outcome.trim() ||
        task.decision.outcome.length > 256)
    )
      fail();
    if (
      Object.hasOwn(task.decision, "action") &&
      (this.taskDecisionContract(
        taskPolicy,
      ) ||
        task.decision.action !== (task.decision.approved ? "APPROVE" : "REJECT"))
    )
      fail();
    let next = this.nextNode(graph, taskNode, { decision: task.decision });
    const path = new Set();
    while (next?.type === "DECISION" && !path.has(next.code)) {
      path.add(next.code);
      next = this.nextNode(graph, next.code, { decision: task.decision });
    }
    if (next?.code !== node.code) fail();
    return Object.assign({}, execution, {
      instance,
      version,
      node,
      context: structuredClone(instance.context || {}),
      decision: structuredClone(task.decision),
      completedTask: {
        code: task.code,
        nodeCode: task.nodeCode,
        completedBy: task.completedBy,
        completedAt: task.completedAt,
      },
    });
  },

  /** Verifies the original operator permission and tenant before any new requeue reads. */
  assertDeadLetterRequeueOperator: function (request) {
    const auth = request.authData;
    const tenant = request.tenant;
    const codeOf = value => typeof value === "string" ? value : value?.code;
    if (auth?.principalType !== "human" || auth.tokenType !== "access" || auth.isSystem || auth.runtimeScope ||
        typeof auth.loginId !== "string" || !auth.loginId ||
        typeof tenant !== "string" || !tenant || auth.tenant !== tenant ||
        [request.tenantCode, auth.tenantCode, codeOf(request.enterprise?.tenant)]
          .some(value => value !== undefined && value !== tenant) ||
        typeof auth.entCode !== "string" || !auth.entCode ||
        [request.entCode, request.enterpriseCode, codeOf(request.enterprise), auth.enterpriseCode]
          .some(value => value !== undefined && value !== auth.entCode))
      throw new CLASSES.NodicsError("ERR_PROCESS_00023", "Process dead-letter requeue is unavailable");
    SERVICE.DefaultProcessInstanceCommandReceiptService.authorize(request, "retry");
  },

  /** Verifies the failed node and its immutable Enterprise before opening or resuming a recovery cycle. */
  assertIncidentOwner: async function (request, instance, incident) {
    this.assertDeadLetterRequeueOperator(request);
    let enterprise = instance.startEnterpriseCode;
    if (!enterprise) {
      // Only the Workflow manual-review contract verified Enterprise at historical start.
      const version = await this.requireVersion(request, instance.definitionCode, instance.version);
      if (version.contributionOwner === "workflow" && version.policy?.startIdentity === "SIGNED_EMPLOYEE")
        enterprise = instance.context?.enterpriseCode;
    }
    if (enterprise !== request.authData.entCode || incident.code !== instance.incidentCode ||
        incident.instanceCode !== instance.code || !instance.currentNode || incident.nodeCode !== instance.currentNode ||
        [instance, incident].some(row => row.tenant !== undefined && row.tenant !== request.tenant ||
          row.enterpriseCode !== undefined && row.enterpriseCode !== enterprise))
      throw new CLASSES.NodicsError("ERR_PROCESS_00023", "Process incident ownership is unconfirmed");
  },

  /** Resolves the receiver and partition from the authenticated request. Permanent revocation always wins. */
  requeueAdmission: async function (request, change = false, forRetry = false) {
    this.assertDeadLetterRequeueOperator(request);
    const owner = SERVICE.DefaultRuntimeReceiverApprovalService;
    const unavailable = () => new CLASSES.NodicsError("ERR_PROCESS_00023", "Process dead-letter requeue is unavailable");
    if (!owner) throw unavailable();
    const scope = "operatorDeadLetterRequeue";
    const actor = structuredClone(request.authData);
    const policy = CONFIG.get("process")?.runtime?.deadLetterRequeue;
    const enabled = policy?.enabled;
    const maximumRequeues = Number(policy?.maximumRequeues);
    if (![true, false, null, undefined].includes(enabled) ||
        !Number.isSafeInteger(maximumRequeues) || maximumRequeues < 1 || maximumRequeues > 10) throw unavailable();
    // Reuse the effective retry route for operator status. Internal retries already verify the exact incident.
    const authorize = async () => {
      if (forRetry) {
        if (change) throw unavailable();
        return;
      }
      const routes = SERVICE.DefaultProcessCommandCapabilityService;
      const security = SERVICE.DefaultSecuredRequestPipelineService;
      const groups = security.getEffectiveUserGroupCodes(actor.userGroups || []);
      if (actor.accessRestriction !== undefined || actor.apiKeyScopes !== undefined ||
          groups.includes(CONFIG.get("identityGovernance")?.principalPolicy?.serviceGroup) ||
          await routes.routeAuthorization(request, "retryInstance") !== "AUTHORIZED") throw unavailable();
      if (enabled !== false && security.hasPlatformFullAccess(request) &&
          await routes.routeAuthorization(request, "changeRequeueAdmission") === "AUTHORIZED")
        return owner.administration(request, "processManagement", "process.instance.retry", change,
          { moduleName: "workflow", scopeCode: scope });
      if (change) throw unavailable();
    };
    const access = await authorize();
    const mayManage = access?.receiver === true && access.canChange === true;
    if (change && !mayManage) throw unavailable();
    const proof = await owner.open(request, "workflow", scope);
    const approved = proof.entries.length === 1 && proof.entries[0] === "deadLetterRequeue";
    if (!approved && proof.entries.length) throw unavailable();
    const args = [request, "workflow", scope, {}];
    const verify = async () => {
      const equal = require("node:util").isDeepStrictEqual;
      if (await owner.assertCurrent(proof, request, "workflow", scope) !== true ||
          !equal(access, await authorize()) || !equal(actor, request.authData) ||
          owner !== SERVICE.DefaultRuntimeReceiverApprovalService) throw unavailable();
      this.assertDeadLetterRequeueOperator(request);
      const current = CONFIG.get("process")?.runtime?.deadLetterRequeue;
      if (current?.enabled !== enabled || Number(current?.maximumRequeues) !== maximumRequeues) throw unavailable();
    };
    const control = change
      ? await owner.changeOperationControl(...args, this.bodyOf(request), verify, access)
      : await owner.operationControl(...args);
    if (forRetry && control.revision !== (await owner.operationControl(...args)).revision) throw unavailable();
    await verify();
    return { code: "SUC_PROCESS_00000", data: {
      enabled: enabled !== false && (control.enabled ?? (approved || enabled === true)),
      mayManage, maximumRequeues, ...(mayManage && { revision: control.revision }),
    } };
  },

  /** Rechecks the exact control revision just before the incident compare-and-set. */
  authorizeDeadLetterRequeue: async function (request, enabled, maximumRequeues) {
    const admission = await this.requeueAdmission(request, false, true);
    const policy = CONFIG.get("process")?.runtime?.deadLetterRequeue;
    if (!admission.data.enabled ||
        policy?.enabled !== enabled || admission.data.maximumRequeues !== maximumRequeues)
      throw new CLASSES.NodicsError("ERR_PROCESS_00023", "Process dead-letter requeue is unavailable");
    this.assertDeadLetterRequeueOperator(request);
  },

  /** Retries the failed ACTION of one Process instance under bounded policy. Decision adapters restore original completed-task evidence through the registry. */
  retryInstance: async function (request) {
    let body = this.bodyOf(request);
    if (body.requeueDeadLetter === true) this.assertDeadLetterRequeueOperator(request);
    let requeuedInRequest = false;
    let instance = await this.requireInstance(
      request,
      request.instanceCode || body.instanceCode,
    );
    if (body.waitCode !== undefined) {
      return this.resumeRuntimeWait(request, instance, body);
    }
    if (instance.status !== "FAILED" || !instance.incidentCode)
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00023",
        "Process instance is not retryable",
      );
    let incident = await this.requireIncident(request, instance.incidentCode);
    if (
      (body.requeueDeadLetter === true && (body.expectedAttempt !== incident.attempt ||
        body.incidentCode !== incident.code || body.expectedRequeueCount !== (incident.requeueCount ?? 0))) ||
      (body.expectedAttempt !== undefined &&
        Number(body.expectedAttempt) !== incident.attempt)
    ) {
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00024",
        "Process incident changed; refresh before retrying",
      );
    }
    if (incident.status === "OPEN" && incident.nextRetryAt != null) {
      const dueAt = new Date(incident.nextRetryAt).getTime();
      if (!Number.isFinite(dueAt) || Date.now() < dueAt)
        throw new CLASSES.NodicsError("ERR_PROCESS_00023", "Incident retry is not yet due");
    }
    if (body.requeueDeadLetter === true || incident.status === "OPEN" && incident.requeueCount > 0)
      await this.assertIncidentOwner(request, instance, incident);
    if (body.requeueDeadLetter === true) {
      const policy =
        ((CONFIG.get("process") || {}).runtime || {}).deadLetterRequeue || {};
      const maximumRequeues = Number(policy.maximumRequeues);
      const requeueCount = Number(incident.requeueCount || 0);
      const reason = typeof body.reason === "string" ? body.reason.trim() : "";
      if (
        incident.status !== "DEAD_LETTER" ||
        incident.attempt < incident.maximumAttempts ||
        !Number.isSafeInteger(maximumRequeues) ||
        maximumRequeues < 1 ||
        maximumRequeues > 10 ||
        !Number.isSafeInteger(requeueCount) ||
        requeueCount < 0 ||
        requeueCount >= maximumRequeues ||
        !reason ||
        reason.length > 1000
      ) {
        throw new CLASSES.NodicsError(
          "ERR_PROCESS_00023",
          "Process dead-letter requeue is unavailable",
        );
      }
      await this.authorizeDeadLetterRequeue(request, policy.enabled, maximumRequeues);
      const requeuedAt = new Date();
      const requeued = await this.incidentService().update(
        this.serviceRequest(request, {
          query: {
            code: incident.code,
            instanceCode: instance.code,
            nodeCode: instance.currentNode,
            status: "DEAD_LETTER",
            attempt: incident.attempt,
            requeueCount: incident.requeueCount === undefined
              ? { $exists: false } : incident.requeueCount,
          },
          model: {
            $set: {
              status: "OPEN",
              attempt: 0,
              requeueCount: requeueCount + 1,
              lastRequeuedAt: requeuedAt,
              lastRequeueReason: reason,
              nextRetryAt: undefined,
            },
          },
        }),
      );
      let requeuedCount =
        SERVICE.DefaultModelsUpdateInitializerService.getAffectedCount(requeued);
      if (requeuedCount !== 1) {
        throw new CLASSES.NodicsError(
          "ERR_PROCESS_00024",
          "Process incident changed; refresh before retrying",
        );
      }
      incident = Object.assign({}, incident, {
        status: "OPEN",
        attempt: 0,
        requeueCount: requeueCount + 1,
        lastRequeuedAt: requeuedAt,
        lastRequeueReason: reason,
      });
      requeuedInRequest = true;
      await this.audit(request, {
        definitionCode: instance.definitionCode,
        instanceCode: instance.code,
        eventType: "process.incident.requeued",
        metadata: {
          incidentCode: incident.code,
          requeueCount: incident.requeueCount,
          reason,
          correlationId: body.correlationId,
        },
      });
    } else if (incident.status === "DEAD_LETTER") {
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00023",
        "Process incident retry policy is exhausted",
      );
    }
    if (
      !requeuedInRequest &&
      incident.status === "OPEN" &&
      incident.attempt === 0 &&
      Number.isSafeInteger(incident.requeueCount) &&
      incident.requeueCount > 0 &&
      typeof incident.lastRequeueReason === "string" &&
      incident.lastRequeueReason.trim()
    ) {
      await this.audit(request, {
        definitionCode: instance.definitionCode,
        instanceCode: instance.code,
        eventType: "process.incident.requeueResumed",
        metadata: {
          incidentCode: incident.code,
          requeueCount: incident.requeueCount,
          reason: incident.lastRequeueReason,
          correlationId: body.correlationId,
        },
      });
    }
    if (
      incident.status !== "OPEN" ||
      incident.attempt >= incident.maximumAttempts
    ) {
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00023",
        "Process incident retry policy is exhausted",
      );
    }
    let version = await this.requireVersion(
      request,
      instance.definitionCode,
      instance.version,
    );
    let node = this.findNode(version.graph || {}, incident.nodeCode);
    if (!node || node.type !== "ACTION")
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00023",
        "Process incident ACTION node is unavailable",
      );
    let nextAttempt = incident.attempt + 1;
    let claimed = await this.incidentService().update(
      this.serviceRequest(request, {
        query: {
          code: incident.code,
          attempt: incident.attempt,
          status: incident.status,
          ...(incident.requeueCount > 0 && {
            requeueCount: incident.requeueCount, instanceCode: instance.code, nodeCode: instance.currentNode,
          }),
        },
        model: { $set: { status: "RETRYING", attempt: nextAttempt } },
      }),
    );
    if (!isConfirmedGeneratedRevisionUpdate(claimed))
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00024",
        "Process incident changed; refresh before retrying",
      );
    this.assertTaskTransitionWrite(await this.instanceService().update(
      this.serviceRequest(request, {
        query: { code: instance.code, status: "FAILED", incidentCode: incident.code },
        model: {
          $set: { status: "RUNNING", retryCount: nextAttempt - 1 },
        },
      }),
    ));
    try {
      await this.executeActionNode(request, instance, version, node, body);
      let resolvedAt = new Date();
      await this.incidentService().update(
        this.serviceRequest(request, {
          query: { code: incident.code, attempt: nextAttempt },
          model: {
            $set: {
              status: "RESOLVED",
              resolvedAt: resolvedAt,
              nextRetryAt: undefined,
            },
          },
        }),
      );
      await this.audit(request, {
        definitionCode: instance.definitionCode,
        instanceCode: instance.code,
        eventType: "process.incident.resolved",
        metadata: { incidentCode: incident.code, attempt: nextAttempt },
      });
      let entered = await this.enterNode(
        request,
        Object.assign({}, instance, {
          status: "RUNNING",
          retryCount: nextAttempt - 1,
        }),
        version,
        this.nextNode(version.graph || {}, node.code, body),
        body,
      );
      return {
        code: "SUC_PROCESS_00012",
        data: Object.assign(
          {
            incident: Object.assign({}, incident, {
              status: "RESOLVED",
              attempt: nextAttempt,
              resolvedAt: resolvedAt,
            }),
          },
          entered,
        ),
      };
    } catch (error) {
      let policy = this.retryPolicy(node);
      let exhausted = nextAttempt >= incident.maximumAttempts;
      let lastErrorAt = new Date();
      await this.incidentService().update(
        this.serviceRequest(request, {
          query: { code: incident.code, attempt: nextAttempt },
          model: {
            $set: {
              status: exhausted ? "DEAD_LETTER" : "OPEN",
              errorCode: error.code || "ERR_PROCESS_00019",
              lastErrorAt: lastErrorAt,
              nextRetryAt: exhausted
                ? undefined
                : new Date(lastErrorAt.getTime() + policy.delayMs),
            },
          },
        }),
      );
      await this.instanceService().update(
        this.serviceRequest(request, {
          query: { code: instance.code },
          model: {
            $set: {
              status: "FAILED",
              failureCode: error.code || "ERR_PROCESS_00019",
              retryCount: nextAttempt - 1,
            },
          },
        }),
      );
      await this.audit(request, {
        definitionCode: instance.definitionCode,
        instanceCode: instance.code,
        eventType: exhausted
          ? "process.incident.deadLettered"
          : "process.incident.retryFailed",
        outcome: "failure",
        metadata: {
          incidentCode: incident.code,
          attempt: nextAttempt,
          errorCode: error.code || "ERR_PROCESS_00019",
        },
      });
      throw error;
    }
  },

  /** Executes a declarative domain-owned compensation adapter. */
  compensateInstance: async function (request) {
    let body = this.bodyOf(request);
    let instance = await this.requireInstance(
      request,
      request.instanceCode || body.instanceCode,
    );
    if (instance.status !== "FAILED" || !instance.incidentCode)
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00025",
        "Process instance is not compensatable",
      );
    let incident = await this.requireIncident(request, instance.incidentCode);
    let version = await this.requireVersion(
      request,
      instance.definitionCode,
      instance.version,
    );
    let node = this.findNode(version.graph || {}, incident.nodeCode);
    if (!node || !node.compensation)
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00025",
        "Process node has no declarative compensation adapter",
      );
    if (!["OPEN", "DEAD_LETTER"].includes(incident.status) ||
        incident.instanceCode !== instance.code || incident.nodeCode !== instance.currentNode ||
        ["COMPLETED", "IN_PROGRESS"].includes(instance.compensationStatus))
      throw new CLASSES.NodicsError("ERR_PROCESS_00025");
    this.assertTaskTransitionWrite(await this.incidentService().update(
      this.serviceRequest(request, {
        query: { code: incident.code, instanceCode: instance.code, status: incident.status, attempt: incident.attempt },
        model: { $set: { status: "COMPENSATING" } },
      }),
    ));
    this.assertTaskTransitionWrite(await this.instanceService().update(
      this.serviceRequest(request, {
        query: { code: instance.code, incidentCode: incident.code, status: "FAILED" },
        model: { $set: { compensationStatus: "IN_PROGRESS" } },
      }),
    ));
    let dispatched = false;
    try {
      let result = await this.actionAdapterRegistryService().execute(request, {
        instance: instance,
        version: version,
        node: Object.assign({}, node, {
          action: node.compensation,
        }),
        context: instance.context || {},
        payload: body.payload || {},
      });
      dispatched = true;
      let compensatedAt = new Date();
      this.assertTaskTransitionWrite(await this.incidentService().update(
        this.serviceRequest(request, {
          query: { code: incident.code, status: "COMPENSATING" },
          model: {
            $set: {
              status: "COMPENSATED",
              compensatedAt: compensatedAt,
            },
          },
        }),
      ));
      this.assertTaskTransitionWrite(await this.instanceService().update(
        this.serviceRequest(request, {
          query: { code: instance.code, status: "FAILED", incidentCode: incident.code, compensationStatus: "IN_PROGRESS" },
          model: { $set: { compensationStatus: "COMPLETED" } },
        }),
      ));
      await this.audit(request, {
        definitionCode: instance.definitionCode,
        instanceCode: instance.code,
        eventType: "process.incident.compensated",
        metadata: {
          incidentCode: incident.code,
          adapter:
            node.compensation.moduleName + "." + node.compensation.operation,
        },
      });
      return {
        code: "SUC_PROCESS_00013",
        data: {
          instanceCode: instance.code,
          incidentCode: incident.code,
          compensationStatus: "COMPLETED",
          result: result,
        },
      };
    } catch (error) {
      // A lost write acknowledgement must not re-open a completed effect.
      if (dispatched) throw error;
      await this.incidentService().update(
        this.serviceRequest(request, {
          query: { code: incident.code, status: "COMPENSATING" },
          model: {
            $set: {
              status: "DEAD_LETTER",
              errorCode: error.code || "ERR_PROCESS_00019",
            },
          },
        }),
      );
      await this.instanceService().update(
        this.serviceRequest(request, {
          query: { code: instance.code },
          model: { $set: { compensationStatus: "FAILED" } },
        }),
      );
      await this.audit(request, {
        definitionCode: instance.definitionCode,
        instanceCode: instance.code,
        eventType: "process.incident.compensationFailed",
        outcome: "failure",
        metadata: {
          incidentCode: incident.code,
          errorCode: error.code || "ERR_PROCESS_00019",
        },
      });
      throw error;
    }
  },

  /**
   * Claims an open task for the authenticated actor or provided assignee.
   *
   * @param {Object} request Nodics request context.
   * @returns {Promise<Object>} Claimed task summary.
   */
  claimTask: async function (request) {
    let body = this.bodyOf(request);
    let task = await this.requireTask(
      request,
      request.taskCode || body.taskCode,
    );
    if (task.status !== "OPEN")
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00012",
        "Process task transition is not allowed",
      );
    const actor = this.getActor(request);
    const assignee = body.assignee || actor;
    // The exact authenticated employee identity can be an email login, unlike a queue code.
    if (assignee !== actor || typeof actor !== "string" || !/^[^\s\p{Cc}]{1,256}$/u.test(actor))
      this.assertCode(assignee);
    const instance = await this.requireInstance(request, task.instanceCode);
    if (!["RUNNING", "WAITING"].includes(instance.status))
      throw new CLASSES.NodicsError("ERR_PROCESS_00013");
    const version = await this.requireVersion(
      request,
      instance.definitionCode,
      instance.version,
    );
    const node = this.findNode(version.graph || {}, task.nodeCode);
    const policy = Object.assign(
      {},
      this.policyOf(version, node),
      task.approvalPolicy || {},
    );
    this.assertTaskActor(request, instance, policy);
    if (policy.actorPolicy !== undefined && assignee !== this.getActor(request))
      throw new CLASSES.NodicsError("ERR_PROCESS_00029");
    const claimed = await this.taskService().update(
      this.serviceRequest(request, {
        query: {
          code: task.code,
          status: "OPEN",
          instanceCode: task.instanceCode,
          nodeCode: task.nodeCode,
          assignee:
            task.assignee === undefined ? { $exists: false } : task.assignee,
        },
        model: { $set: { status: "CLAIMED", assignee: assignee } },
      }),
    );
    if (
      !claimed ||
      !isConfirmedGeneratedRevisionUpdate(claimed) ||
      claimed.success === false ||
      claimed.error ||
      (claimed.errors &&
        (!Array.isArray(claimed.errors) || claimed.errors.length)) ||
      SERVICE.DefaultModelsUpdateInitializerService.getAffectedCount(
        claimed,
      ) !== 1
    )
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00012",
        "Task claim was not exactly acknowledged",
      );
    const saved = await this.readTaskTransition(request, task.code);
    if (
      saved.status !== "CLAIMED" ||
      saved.assignee !== assignee ||
      saved.instanceCode !== task.instanceCode ||
      saved.nodeCode !== task.nodeCode
    )
      throw new CLASSES.NodicsError("ERR_PROCESS_00012");
    await this.audit(request, {
      instanceCode: task.instanceCode,
      eventType: "process.task.claimed",
      metadata: { taskCode: task.code, assignee: assignee },
    });
    return {
      code: "SUC_PROCESS_00008",
      data: saved,
    };
  },

  /**
   * Assigns or reassigns an open/claimed/escalated task.
   *
   * @param {Object} request Nodics request context.
   * @returns {Promise<Object>} Assigned task summary.
   */
  assignTask: async function (request) {
    let body = this.bodyOf(request);
    let task = await this.requireTask(
      request,
      request.taskCode || body.taskCode,
    );
    if (!["OPEN", "CLAIMED", "ESCALATED"].includes(task.status))
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00012",
        "Process task transition is not allowed",
      );
    let assignee = body.assignee;
    this.assertCode(assignee);
    const response = await this.taskService().update(
      this.serviceRequest(request, {
        query: {
          code: task.code,
          status: task.status,
          instanceCode: task.instanceCode,
          nodeCode: task.nodeCode,
          assignee:
            task.assignee === undefined ? { $exists: false } : task.assignee,
        },
        model: { $set: { assignee: assignee } },
      }),
    );
    this.assertTaskTransitionWrite(response);
    const saved = await this.readTaskTransition(request, task.code);
    if (
      saved.status !== task.status ||
      saved.instanceCode !== task.instanceCode ||
      saved.nodeCode !== task.nodeCode ||
      saved.assignee !== assignee
    )
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00012",
        "Task assignment is unconfirmed; inspect without replay",
      );
    await this.audit(request, {
      instanceCode: task.instanceCode,
      eventType: "process.task.assigned",
      metadata: { taskCode: task.code, assignee: assignee },
    });
    return {
      code: "SUC_PROCESS_00008",
      data: saved,
    };
  },

  /**
   * Completes a task and advances the owning process instance.
   *
   * @param {Object} request Nodics request context.
   * @returns {Promise<Object>} Completed task and next runtime state.
   */
  completeTask: async function (request) {
    let body = this.bodyOf(request);
    let task = await this.requireTask(
      request,
      request.taskCode || body.taskCode,
    );
    if (!["OPEN", "CLAIMED", "ESCALATED"].includes(task.status))
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00012",
        "Process task transition is not allowed",
      );
    let instance = await this.requireInstance(request, task.instanceCode);
    if (!["RUNNING", "WAITING"].includes(instance.status))
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00013",
        "Process instance transition is not allowed",
      );
    let version = await this.requireVersion(
      request,
      instance.definitionCode,
      instance.version,
    );
    let currentNode = this.findNode(version.graph || {}, task.nodeCode);
    let policyEvidence = this.assertTaskCompletionPolicy(
      request,
      task,
      instance,
      version,
      currentNode,
      body,
    );
    let nextNode = currentNode
      ? this.nextNode(version.graph || {}, currentNode.code, body)
      : undefined;
    let completedAt = new Date();
    const completed = await this.taskService().update(
      this.serviceRequest(request, {
        query: {
          code: task.code,
          status: task.status,
          instanceCode: task.instanceCode,
          nodeCode: task.nodeCode,
          assignee:
            task.assignee === undefined ? { $exists: false } : task.assignee,
        },
        model: {
          $set: {
            status: "COMPLETED",
            decision: body.decision || {},
            completedAt: completedAt,
            completedBy: this.getActor(request),
          },
        },
      }),
    );
    this.assertTaskTransitionWrite(completed);
    const saved = await this.readTaskTransition(request, task.code);
    if (
      saved.status !== "COMPLETED" ||
      saved.instanceCode !== task.instanceCode ||
      saved.nodeCode !== task.nodeCode ||
      saved.assignee !== task.assignee ||
      saved.completedBy !== this.getActor(request) ||
      new Date(saved.completedAt).getTime() !== completedAt.getTime() ||
      !require("node:util").isDeepStrictEqual(
        saved.decision,
        body.decision || {},
      )
    )
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00012",
        "Task completion is unconfirmed; inspect without replay",
      );
    await this.audit(request, {
      definitionCode: instance.definitionCode,
      instanceCode: instance.code,
      eventType: "process.task.completed",
      metadata: {
        taskCode: task.code,
        nodeCode: task.nodeCode,
        approvalPolicy: policyEvidence,
      },
    });
    let nextState = await this.enterNode(
      request,
      instance,
      version,
      nextNode,
      body,
    );
    return {
      code: "SUC_PROCESS_00008",
      data: Object.assign(
        {
          task: saved,
        },
        nextState,
      ),
    };
  },

  /** Rejects failed or ambiguous task acknowledgements before audit or advancement. @param {Object} response Generated owner write envelope. @returns {void} Requires acknowledged exactly-one mutation. */
  assertTaskTransitionWrite: function (response) {
    if (
      !response ||
      !isConfirmedGeneratedRevisionUpdate(response) ||
      response.error ||
      response.errors ||
      response.success === false ||
      response.result?.acknowledged !== true ||
      SERVICE.DefaultModelsUpdateInitializerService.getAffectedCount(
        response,
      ) !== 1
    )
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00012",
        "Task transition is unconfirmed; inspect without replay",
      );
  },
  /** Reads one transitioned task through its existing generated owner, bypassing stale item cache. @param {Object} request Original authorized context. @param {string} code Inspected task code. @returns {Promise<Object>} Exactly one freshly acknowledged owner record. */
  readTaskTransition: async function (request, code) {
    const response = await this.taskService().get(
      this.serviceRequest(request, {
        query: { code: this.assertCode(code) },
        options: { recursive: false, skipItemCache: true },
        searchOptions: { pageSize: 2, pageNumber: 1 },
      }),
    );
    if (
      !response ||
      !isCompleteGeneratedFind(response, 1) ||
      response.result.some(row => row.tenant !== undefined && row.tenant !== this.getTenant(request)) ||
      response.error ||
      response.errors ||
      response.success === false ||
      !Array.isArray(response.result) ||
      response.result.length !== 1 ||
      response.result[0]?.code !== code
    )
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00012",
        "Task readback is unconfirmed; inspect without replay",
      );
    return response.result[0];
  },

  /**
   * Cancels a human task without cancelling the owning instance.
   *
   * @param {Object} request Nodics request context.
   * @returns {Promise<Object>} Cancelled task summary.
   */
  cancelTask: async function (request) {
    let body = this.bodyOf(request);
    let task = await this.requireTask(
      request,
      request.taskCode || body.taskCode,
    );
    if (!["OPEN", "CLAIMED", "ESCALATED"].includes(task.status))
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00012",
        "Process task transition is not allowed",
      );
    const instance = await this.requireInstance(request, task.instanceCode);
    const version = await this.requireVersion(
      request,
      instance.definitionCode,
      instance.version,
    );
    const node = this.findNode(version.graph || {}, task.nodeCode);
    const policy = Object.assign(
      {},
      this.policyOf(version, node),
      task.approvalPolicy || {},
    );
    // A generic task cancellation is not a domain withdrawal or review decision.
    if (
      this.policyOf(version, node).actorPolicy !== undefined ||
      policy.actorPolicy !== undefined
    )
      throw new CLASSES.NodicsError("ERR_PROCESS_00029");
    const cancelledAt = new Date();
    const response = await this.taskService().update(
      this.serviceRequest(request, {
        query: {
          code: task.code,
          status: task.status,
          instanceCode: task.instanceCode,
          nodeCode: task.nodeCode,
          assignee:
            task.assignee === undefined ? { $exists: false } : task.assignee,
        },
        model: {
          $set: {
            status: "CANCELLED",
            cancellationReason: body.reason,
            cancelledAt,
            cancelledBy: this.getActor(request),
          },
        },
      }),
    );
    this.assertTaskTransitionWrite(response);
    const saved = await this.readTaskTransition(request, task.code);
    if (
      saved.status !== "CANCELLED" ||
      saved.instanceCode !== task.instanceCode ||
      saved.nodeCode !== task.nodeCode ||
      saved.assignee !== task.assignee ||
      saved.cancelledBy !== this.getActor(request) ||
      saved.cancellationReason !== body.reason ||
      new Date(saved.cancelledAt).getTime() !== cancelledAt.getTime()
    )
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00012",
        "Task cancellation is unconfirmed; inspect without replay",
      );
    await this.audit(request, {
      instanceCode: task.instanceCode,
      eventType: "process.task.cancelled",
      metadata: { taskCode: task.code, reason: body.reason },
    });
    return {
      code: "SUC_PROCESS_00008",
      data: saved,
    };
  },

  /**
   * Cancels a running or waiting process instance and any open tasks.
   *
   * @param {Object} request Nodics request context.
   * @returns {Promise<Object>} Cancelled instance summary.
   */
  cancelInstance: async function (request) {
    let body = this.bodyOf(request);
    let instance = await this.requireInstance(
      request,
      request.instanceCode || body.instanceCode,
    );
    if (instance.runtimeWait?.type === "SUB_PROCESS" && instance.runtimeWait.dispatched) {
      const child = await this.readWaitChild(request, instance);
      if (!child || !(child.status === "CANCELLED" ||
          (child.status === "FAILED" && child.compensationStatus === "COMPLETED"))) {
        throw new CLASSES.NodicsError("ERR_PROCESS_00013", "Resolve the original child before cancelling its parent");
      }
    }
    if (!["CREATED", "RUNNING", "WAITING"].includes(instance.status))
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00013",
        "Process instance transition is not allowed",
      );
    const version = await this.requireVersion(
      request,
      instance.definitionCode,
      instance.version,
    );
    if (
      version.policy?.actorPolicy !== undefined ||
      (version.graph?.nodes || []).some(
        (node) => this.policyOf(version, node).actorPolicy !== undefined,
      )
    )
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00029",
        "Governed review cancellation requires a domain contract",
      );
    let cancelledAt = new Date();
    const cancelled = await this.instanceService().update(
      this.serviceRequest(request, {
        query: {
          code: instance.code,
          status: instance.status,
          definitionCode: instance.definitionCode,
          version: instance.version,
          ...(instance.runtimeWait ? { "runtimeWait.code": instance.runtimeWait.code,
            "runtimeWait.dispatched": instance.runtimeWait.dispatched ?? { $exists: false } } : {}),
        },
        model: {
          $set: {
            status: "CANCELLED",
            completedAt: cancelledAt,
            cancellationReason: body.reason,
          },
        },
      }),
    );
    this.assertTaskTransitionWrite(cancelled);
    const cancelledTasks = await this.taskService().update(
      this.serviceRequest(request, {
        query: { instanceCode: instance.code, status: "OPEN" },
        model: {
          $set: {
            status: "CANCELLED",
            cancelledAt: cancelledAt,
            cancellationReason: "INSTANCE_CANCELLED",
          },
        },
        options: { recursive: true },
      }),
    );
    const cleanup = confirmedModuleResult(cancelledTasks, "SUC_UPD_00000");
    if (
      cleanup?.acknowledged !== true || !Number.isSafeInteger(cleanup.modifiedCount) ||
      cleanup.modifiedCount < 0 || cleanup.matchedCount !== cleanup.modifiedCount ||
      cleanup.upsertedId != null || (cleanup.upsertedCount ?? 0) !== 0 ||
      [cancelledTasks, cleanup].some(result => result.writeConcernError ||
        [result.writeErrors, result.writeConcernErrors].some(errors =>
          errors !== undefined && (!Array.isArray(errors) || errors.length)))
    )
      throw new CLASSES.NodicsError("ERR_PROCESS_00027");
    const saved = await this.readOwnedStartRecord(
      request,
      this.instanceService(),
      { code: instance.code },
    );
    if (
      saved.status !== "CANCELLED" ||
      saved.definitionCode !== instance.definitionCode ||
      saved.version !== instance.version ||
      saved.cancellationReason !== body.reason
    )
      throw new CLASSES.NodicsError("ERR_PROCESS_00027");
    const remaining = await this.taskService().get(
      this.serviceRequest(request, {
        query: { instanceCode: instance.code, status: "OPEN" },
        options: { recursive: false, skipItemCache: true },
        searchOptions: { pageSize: 1, pageNumber: 1 },
      }),
    );
    if (
      !remaining ||
      !isCompleteGeneratedFind(remaining, 0) ||
      remaining.result.some(row => row.tenant !== undefined && row.tenant !== this.getTenant(request)) ||
      remaining.error ||
      remaining.success === false ||
      !Array.isArray(remaining.result) ||
      remaining.result.length
    )
      throw new CLASSES.NodicsError("ERR_PROCESS_00027");
    await this.audit(request, {
      definitionCode: instance.definitionCode,
      instanceCode: instance.code,
      eventType: "process.instance.cancelled",
      metadata: { reason: body.reason },
    });
    return {
      code: "SUC_PROCESS_00009",
      data: saved,
    };
  },

  /**
   * Lists Process-owned trigger metadata while preserving Cron ownership of actual jobs.
   *
   * @param {Object} request Nodics request context.
   * @returns {Promise<Object>} Trigger metadata list.
   */
  listTriggers: async function (request) {
    return SERVICE.DefaultProcessOperationsInspectionService.listTriggers(request);
  },

  /**
   * Creates Process-owned trigger metadata after verifying the referenced
   * definition exists. Cron remains responsible for actual job execution.
   *
   * @param {Object} request Nodics request context.
   * @returns {Promise<Object>} Created trigger summary.
   */
  createTrigger: async function (request) {
    let body = this.bodyOf(request);
    if (!this.triggerService())
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00014",
        "Process trigger service is unavailable",
      );
    let definitionCode = this.assertCode(body.definitionCode);
    let definition = await this.requireDefinition(request, definitionCode);
    let triggerModel = {
      code: body.code || this.runtimeCode(definitionCode + "-trigger"),
      active: body.active !== false,
      name: body.name || definition.name || definitionCode,
      definitionCode: definitionCode,
      version: body.version ? Number(body.version) : undefined,
      triggerType: body.triggerType || "CRON",
      ownerModule: body.ownerModule || "nodics.process",
      cronJobCode: body.cronJobCode,
      status: this.assertTriggerStatus(body.status || "DRAFT"),
      schedule: body.schedule || {},
      lastObservedAt: new Date(),
    };
    this.assertCode(triggerModel.code);
    if (triggerModel.cronJobCode) this.assertCode(triggerModel.cronJobCode);
    const scheduled = globalThis.SERVICE?.DefaultProcessScheduledActionService;
    if (scheduled) {
      await scheduled.bindSubject(request, triggerModel, definition);
      const identity = await scheduled.relationshipId(request, triggerModel);
      if (identity) triggerModel.scheduledRelationshipId = identity;
    }
    const write = this.serviceRequest(request, { model: triggerModel, options: { insertOnly: true } });
    const response = triggerModel.scheduledSubjectApproval || triggerModel.scheduledRelationshipId ?
      await scheduled.writeTrigger(this.triggerService(), 'save', write)
      : await this.triggerService().save(write);
    if (
      !response ||
      confirmedGeneratedInsertRow(response)?.code !== triggerModel.code ||
      response.error ||
      response.errors ||
      response.success === false ||
      response.result?.code !== triggerModel.code
    )
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00017",
        "Trigger creation is unconfirmed; inspect without replay",
      );
    const trigger = await this.requireTrigger(request, triggerModel.code);
    if (
      Object.entries(triggerModel).some(
        ([key, value]) =>
          value !== undefined &&
          JSON.stringify(trigger[key]) !== JSON.stringify(value),
      )
    )
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00017",
        "Trigger creation readback is unconfirmed; inspect without replay",
      );
    await this.audit(request, {
      definitionCode: definitionCode,
      eventType: "process.trigger.created",
      metadata: {
        triggerCode: trigger.code,
        triggerType: trigger.triggerType,
        cronJobCode: trigger.cronJobCode,
      },
    });
    return { code: "SUC_PROCESS_00010", data: trigger };
  },

  /**
   * Updates Process-owned trigger metadata without moving scheduler behavior
   * into Process or Axis.
   *
   * @param {Object} request Nodics request context.
   * @returns {Promise<Object>} Updated trigger summary.
   */
  updateTrigger: async function (request) {
    let body = this.bodyOf(request);
    let triggerCode = this.assertCode(request.triggerCode || body.code);
    if (!this.triggerService())
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00014",
        "Process trigger service is unavailable",
      );
    let allowed = [
      "name",
      "version",
      "triggerType",
      "cronJobCode",
      "status",
      "schedule",
      "active",
    ];
    let update = {};
    allowed.forEach((key) => {
      if (Object.prototype.hasOwnProperty.call(body, key))
        update[key] = body[key];
    });
    let existingTrigger = await this.requireTrigger(request, triggerCode);
    if (existingTrigger.status === "ARCHIVED")
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00017",
        "Archived process trigger cannot be updated",
      );
    if (update.cronJobCode) this.assertCode(update.cronJobCode);
    if (update.status) this.assertTriggerStatus(update.status);
    update.lastObservedAt = new Date();
    const saved = await this.transitionTrigger(
      request,
      existingTrigger,
      update,
    );
    await this.audit(request, {
      eventType: "process.trigger.updated",
      metadata: {
        triggerCode: triggerCode,
        status: update.status,
        cronJobCode: update.cronJobCode,
      },
    });
    return {
      code: "SUC_PROCESS_00010",
      data: Object.fromEntries(
        ["code", ...Object.keys(update)].map((key) => [key, saved[key]]),
      ),
    };
  },

  /**
   * Archives trigger metadata rather than deleting it so operations teams can
   * retain evidence of schedule relationships.
   *
   * @param {Object} request Nodics request context.
   * @returns {Promise<Object>} Archived trigger summary.
   */
  archiveTrigger: async function (request) {
    let triggerCode = this.assertCode(
      request.triggerCode || this.bodyOf(request).code,
    );
    let existingTrigger = await this.requireTrigger(request, triggerCode);
    let archivedAt = new Date();
    if (existingTrigger.status === "ARCHIVED")
      throw new CLASSES.NodicsError("ERR_PROCESS_00017");
    const saved = await this.transitionTrigger(request, existingTrigger, {
      active: false,
      status: "ARCHIVED",
      archivedAt,
    });
    await this.audit(request, {
      eventType: "process.trigger.archived",
      metadata: {
        triggerCode: triggerCode,
        previousStatus: existingTrigger.status,
      },
    });
    return {
      code: "SUC_PROCESS_00010",
      data: {
        code: saved.code,
        active: saved.active,
        status: saved.status,
        archivedAt: saved.archivedAt,
      },
    };
  },

  /** Admits a remote scheduler only for a selected active Cron relationship. */
  fireScheduledTrigger: function (request) {
    const principal = SERVICE.DefaultServiceTokenService.requireRuntimePrincipal(request, "cronjob");
    SERVICE.DefaultServiceTokenService.requireRuntimePrincipal(request, "workflow");
    const input = this.bodyOf(request);
    const selected = CONFIG.get("process")?.remoteCronTriggers || {};
    if (!Object.hasOwn(selected, request.triggerCode) || selected[request.triggerCode] !== true ||
        principal.isSystem || principal.principalType !== "service" ||
        !principal.permissions?.includes("process.trigger.execute") ||
        !input.context?.cronJobCode || input.context.source !== "cronjob" ||
        input.context.cronJobTenant !== request.tenant ||
        (input.context.enterpriseCode !== undefined && input.context.enterpriseCode !== principal.entCode) ||
        Object.keys(input).some(key => !["context", "correlationId", "instanceCode", "version"].includes(key))) {
      throw new CLASSES.NodicsError("ERR_PROCESS_00020", "Scheduled trigger caller is unavailable");
    }
    return this.executeTrigger(request, true);
  },

  /**
   * Executes a Process-owned trigger by starting the referenced process
   * definition. Cron or another authorized scheduler may call this endpoint,
   * but Process remains the owner of instance creation and audit evidence.
   *
   * @param {Object} request Nodics request context.
   * @returns {Promise<Object>} Trigger execution and started instance summary.
   */
  executeTrigger: async function (request, scheduled = false) {
    let body = this.bodyOf(request);
    let trigger = await this.requireTrigger(
      request,
      request.triggerCode || body.triggerCode,
    );
    if (scheduled && (trigger.triggerType !== "CRON" || body.context?.source !== "cronjob" ||
        !body.context.cronJobCode || body.context.cronJobTenant !== request.tenant ||
        (body.context.enterpriseCode !== undefined && body.context.enterpriseCode !== request.authData?.entCode) ||
        trigger.cronJobCode !== body.context.cronJobCode ||
        (body.version !== undefined && body.version !== trigger.version))) {
      throw new CLASSES.NodicsError("ERR_PROCESS_00020", "Scheduled trigger binding differs");
    }
    if (trigger.active === false || trigger.status !== "ACTIVE") {
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00020",
        "Process trigger is not active",
      );
    }
    let correlationId =
      body.correlationId ||
      body.idempotencyKey ||
      this.runtimeCode(trigger.code + "-correlation");
    await this.audit(request, {
      definitionCode: trigger.definitionCode,
      eventType: "process.trigger.execution.requested",
      metadata: {
        triggerCode: trigger.code,
        cronJobCode: trigger.cronJobCode,
        correlationId: correlationId,
      },
    });
    try {
      const firing = request.job && await SERVICE.DefaultProcessScheduledActionService?.capture(request, trigger, body);
      let started = await this.startInstance(
        Object.assign({}, request, {
          runtimeOperation: firing ? {
            definitionCode: trigger.definitionCode, version: trigger.version, instanceCode: firing.instanceCode,
            context: firing.context,
          } : Object.assign({}, body.runtimeOperation || {}, {
            definitionCode: trigger.definitionCode,
            version: body.version || trigger.version,
            instanceCode: body.instanceCode,
            context: Object.assign({}, body.context || {}, {
              triggerCode: trigger.code,
              cronJobCode: trigger.cronJobCode,
              correlationId: correlationId,
            }),
          }),
        }), firing,
      );
      await this.audit(request, {
        definitionCode: trigger.definitionCode,
        eventType: "process.trigger.execution.completed",
        metadata: {
          triggerCode: trigger.code,
          correlationId: correlationId,
          instanceCode:
            started &&
            started.data &&
            started.data.instance &&
            started.data.instance.code,
        },
      });
      return {
        code: "SUC_PROCESS_00011",
        data: {
          trigger: trigger,
          correlationId: correlationId,
          execution: started.data,
        },
      };
    } catch (error) {
      await this.audit(request, {
        definitionCode: trigger.definitionCode,
        eventType: "process.trigger.execution.failed",
        outcome: "failure",
        metadata: {
          triggerCode: trigger.code,
          correlationId: correlationId,
          errorCode: error.code || "ERR_PROCESS_00020",
        },
      });
      throw error;
    }
  },

  /**
   * Offer an operator continuation only when both native operations and durable recording are authorized.
   * @param {Object} request Original detail request.
   * @param {Object} instance Owner-loaded instance.
   * @returns {Promise<Object|undefined>} One occurrence, never a credential or action input.
   */
  continuation: async function (request, instance) {
    const auth = request.authData, wait = instance.runtimeWait;
    if (!wait || !this.isCode(wait.code) || instance.status !== "WAITING" || !instance.startCompleted ||
        instance.currentNode !== wait.nodeCode || instance.scheduledFiring || instance.domainRetirement ||
        !auth?.loginId || auth.principalType !== "human" || auth.tokenType !== "access" ||
        auth.isSystem || auth.runtimeScope || !auth.tenant || auth.tenant !== request.tenant ||
        !auth.entCode || auth.entCode !== instance.startEnterpriseCode ||
        (auth.enterpriseCode && auth.enterpriseCode !== auth.entCode) ||
        !["TIMER", "SUB_PROCESS"].includes(wait.type)) return;
    try {
      const snapshot = structuredClone(auth), routes = SERVICE.DefaultProcessCommandCapabilityService;
      if (SERVICE.DefaultModelCommandReceiptService.enabled("workflow") !== true ||
          await routes.routeAuthorization(request, "retryInstance") !== "AUTHORIZED" ||
          await routes.routeAuthorization(request, "inspectInstanceCommand") !== "AUTHORIZED") return;
      await SERVICE.DefaultProcessInstanceCommandReceiptService.authorize(request, "retry");
      if (!require("node:util").isDeepStrictEqual(snapshot, request.authData) || request.tenant !== snapshot.tenant) return;
      if (wait.type === "TIMER") {
        if (new Date(wait.dueAt).toISOString() !== wait.dueAt) return;
        return { type: wait.type, code: wait.code, dueAt: wait.dueAt, ready: Date.now() >= Date.parse(wait.dueAt) };
      }
      return { type: wait.type, code: wait.code, ready: true };
    } catch { return; }
  },

  /**
   * Reads an instance together with tasks and audit timeline.
   *
   * @param {Object} request Nodics request context.
   * @returns {Promise<Object>} Aggregated runtime detail.
   */
  getInstanceDetail: async function (request) {
    let instance = await this.requireInstance(request, request.instanceCode);
    const inspection = SERVICE.DefaultProcessOperationsInspectionService;
    const query = { instanceCode: instance.code };
    const page = { pageSize: 100, pageNumber: 1, sort: { createdAt: 1 } };
    const tasks = await inspection.readInspectionPage(this.taskService(), request, query, { ...page });
    const auditEvents = await inspection.readInspectionPage(this.auditService(), request, query, { ...page }, "ERR_PROCESS_00006", "_id");
    return {
      code: "SUC_PROCESS_00000",
      data: {
        instance: { ...instance, continuation: await this.continuation(request, instance) },
        tasks: await this.projectTaskDecisions(request, tasks.result),
        auditEvents: auditEvents.result,
      },
    };
  },
};
