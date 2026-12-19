/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.process/modules/workflow/src/schemas/schemas
 * @description Defines governed persistence models for process definitions, immutable versions, runtime instances, human tasks, and audit evidence.
 * @layer schema
 * @owner workflow
 * @override Customer process overlays may extend these schemas through later schema fragments while preserving lifecycle and audit semantics.
 */
module.exports = {
  workflow: {
    workflowOperationControl: {
      super: "runtimeOperationControl", model: true, service: { enabled: true },
    },
    workflowRuntimeReceiverApproval: {
      super: "runtimeReceiverApprovalRecord",
      model: true,
      service: { enabled: true },
      runtimeReceiverApprovalValidators: {
        deployedActionAdapters: "DefaultProcessActionAdapterRegistryService.validateDeployedActionApproval",
        additionalActionAdapters: "DefaultProcessActionAdapterRegistryService.validateActionReceivers",
      },
      runtimeReceiverApprovalScopes: {
        ownedStarts: ["process", "runtime", "internalStarts", "allowedDefinitions"],
        remoteActionEnterprises: ["process", "remoteActions", "runtimeEnterpriseScope", "enterpriseCodes"],
        deployedActionAdapters: null,
        additionalActionAdapters: null,
        operatorDeadLetterRequeue: null,
      },
    },
    processCommandReceipt: {
      super: "commandReceipt",
      model: true,
      service: { enabled: true },
    },
    processDefinition: {
      super: "base",
      model: true,
      service: { enabled: true },
      cache: { enabled: false },
      router: { groups: { schemaOperations: true }, enabled: true },
      search: { enabled: true, idPropertyName: "code" },
      definition: {
        description: {
          type: "string",
          required: false,
          description:
            "Business-readable description of the governed process definition",
        },
        status: {
          type: "string",
          required: true,
          default: "DRAFT",
          enum: ["DRAFT", "PUBLISHED", "DEPRECATED", "ARCHIVED"],
          description: "Lifecycle state of the definition aggregate",
        },
        category: {
          type: "string",
          required: false,
          description:
            "Business category such as commerce, fulfilment, support, onboarding, or governance",
        },
        ownerModule: {
          type: "string",
          required: false,
          description:
            "Optional domain module that contributes or primarily consumes this process",
        },
        contributionOwner: {
          type: "string",
          required: false,
          description: "Module that owns the installed definition contribution",
        },
        contributionCode: {
          type: "string",
          required: false,
          description: "Stable destination-qualified contribution identity",
        },
        contributionVersion: {
          type: "string",
          required: false,
          description: "Installed immutable contribution release version",
        },
        contributionChecksum: {
          type: "string",
          required: false,
          description: "Installed immutable contribution release checksum",
        },
        policy: {
          type: "object",
          required: false,
          description:
            "Domain-owned secure workflow policy defaults customizable by later contributions",
        },
        currentVersion: {
          type: "int",
          required: true,
          default: 0,
          description: "Latest published immutable version number",
        },
        draftRevision: {
          type: "int",
          required: true,
          default: 1,
          description:
            "Mutable draft revision used for optimistic editing and audit",
        },
        graph: {
          type: "object",
          required: true,
          description:
            "Backend-owned draft workflow graph containing declarative nodes and transitions",
        },
        designer: {
          type: "object",
          required: false,
          description:
            "Optional visual-editor metadata such as node positions; not runtime truth",
        },
        validation: {
          type: "object",
          required: false,
          description:
            "Last validation result and diagnostics for the draft graph",
        },
        publishedAt: {
          type: "date",
          required: false,
          description: "Timestamp when the current version became published",
        },
        archivedAt: {
          type: "date",
          required: false,
          description: "Timestamp when the definition was archived",
        },
      },
    },
    processDefinitionVersion: {
      backoffice: { mutationMode: "READ_ONLY", operations: ["search", "read"] },
      super: "base",
      model: true,
      service: { enabled: true },
      cache: { enabled: false },
      router: { groups: { schemaOperations: true }, enabled: true },
      search: { enabled: true, idPropertyName: "code" },
      definition: {
        definitionCode: {
          type: "string",
          required: true,
          description: "Stable code of the owning process definition",
        },
        version: {
          type: "int",
          required: true,
          description: "Immutable version number within one process definition",
        },
        status: {
          type: "string",
          required: true,
          default: "PUBLISHED",
          enum: ["PUBLISHED", "DEPRECATED", "ARCHIVED"],
          description: "Lifecycle state of the immutable published version",
        },
        graph: {
          type: "object",
          required: true,
          description: "Published backend-validated workflow graph",
        },
        designer: {
          type: "object",
          required: false,
          description: "Published visual-editor metadata copied from the draft",
        },
        checksum: {
          type: "string",
          required: true,
          description: "Deterministic checksum of the published graph contract",
        },
        contributionOwner: {
          type: "string",
          required: false,
          description: "Module owning the source contribution for this version",
        },
        contributionCode: {
          type: "string",
          required: false,
          description: "Source contribution identity for this version",
        },
        contributionVersion: {
          type: "string",
          required: false,
          description: "Source contribution release version for this version",
        },
        contributionChecksum: {
          type: "string",
          required: false,
          description: "Source contribution checksum for this version",
        },
        policy: {
          type: "object",
          required: false,
          description:
            "Published workflow policy defaults bound to this immutable version",
        },
        publishedBy: {
          type: "string",
          required: false,
          description: "Authenticated actor that published this version",
        },
        publishedAt: {
          type: "date",
          required: true,
          description: "Timestamp when this version was published",
        },
      },
    },
    processInstance: {
      backoffice: { mutationMode: "READ_ONLY", operations: ["search", "read"] },
      super: "base",
      model: true,
      service: { enabled: true },
      cache: { enabled: false },
      router: { groups: { schemaOperations: true }, enabled: true },
      search: { enabled: true, idPropertyName: "code" },
      definition: {
        runtimeWait: {
          type: "object", required: false,
          description: "Workflow-owned one-use transition with a due time or an exact child instance and version.",
        },
        parentWaitCode: {
          type: "string", required: false,
          description: "Private Workflow linkage to the waiting parent occurrence, independent of the submitted context.",
        },
        scheduledFiring: {
          type: "object", required: false,
          description: "Workflow-owned evidence of an actual Cron firing under the original approved scope.",
        },
        startEnterpriseCode: {
          type: "string", required: false,
          description: "Signed Enterprise bound by Workflow at start, independent of editable context.",
        },
        startFingerprint: {
          type: "string",
          required: false,
          description:
            "Process-owned SHA-256 of immutable start input and authenticated scope; absent on historical instances",
        },
        startCompleted: {
          type: "boolean",
          required: false,
          description:
            "Process-owned evidence that initial node entry finished; incomplete starts must not be blindly replayed",
        },
        definitionCode: {
          type: "string",
          required: true,
          description: "Process definition code used by this instance",
        },
        version: {
          type: "int",
          required: true,
          description: "Published version used by this instance",
        },
        status: {
          type: "string",
          required: true,
          default: "CREATED",
          enum: [
            "CREATED",
            "RUNNING",
            "WAITING",
            "COMPLETED",
            "FAILED",
            "CANCELLED",
          ],
          description: "Runtime lifecycle state",
        },
        context: {
          type: "object",
          required: false,
          description:
            "Bounded runtime context snapshot; secrets and raw payloads are prohibited",
        },
        currentNode: {
          type: "string",
          required: false,
          description: "Current node code for runtime diagnostics",
        },
        activeRemoteAction: {
          type: "object",
          required: false,
          description:
            "Process-owned expiring single-claim execution context for the active remote action; never supplied by graph or customer callbacks",
        },
        incidentCode: {
          type: "string",
          required: false,
          description:
            "Current Process-owned recovery incident, when execution has failed",
        },
        failureCode: {
          type: "string",
          required: false,
          description: "Stable redacted failure code for the current incident",
        },
        retryCount: {
          type: "int",
          required: true,
          default: 0,
          description:
            "Number of governed retry attempts performed for this instance",
        },
        compensationStatus: {
          type: "string",
          required: true,
          default: "NONE",
          enum: ["NONE", "PENDING", "IN_PROGRESS", "COMPLETED", "FAILED"],
          description:
            "Orchestration view of domain-owned compensation execution",
        },
        startedAt: {
          type: "date",
          required: false,
          description: "Runtime start timestamp",
        },
        completedAt: {
          type: "date",
          required: false,
          description: "Runtime completion timestamp",
        },
      },
    },
    processIncident: {
      super: "base",
      model: true,
      service: { enabled: true },
      cache: { enabled: false },
      router: { groups: { schemaOperations: true }, enabled: true },
      search: { enabled: true, idPropertyName: "code" },
      definition: {
        instanceCode: {
          type: "string",
          required: true,
          description: "Failed process instance owned by this incident",
        },
        definitionCode: {
          type: "string",
          required: true,
          description: "Process definition used by the failed instance",
        },
        version: {
          type: "int",
          required: true,
          description: "Immutable process version used by the failed instance",
        },
        nodeCode: {
          type: "string",
          required: true,
          description: "ACTION node that failed",
        },
        status: {
          type: "string",
          required: true,
          default: "OPEN",
          enum: [
            "OPEN",
            "RETRYING",
            "RESOLVED",
            "COMPENSATING",
            "COMPENSATED",
            "DEAD_LETTER",
          ],
          description: "Governed incident and recovery lifecycle",
        },
        errorCode: {
          type: "string",
          required: true,
          description:
            "Stable redacted error code; raw exception payloads are prohibited",
        },
        attempt: {
          type: "int",
          required: true,
          default: 1,
          description:
            "Current execution attempt including the initial failure",
        },
        maximumAttempts: {
          type: "int",
          required: true,
          default: 3,
          description: "Bounded maximum attempts declared by policy",
        },
        requeueCount: {
          type: "int",
          required: true,
          default: 0,
          description:
            "Number of explicitly governed dead-letter requeues performed",
        },
        lastRequeuedAt: {
          type: "date",
          required: false,
          description: "Timestamp of the latest governed dead-letter requeue",
        },
        lastRequeueReason: {
          type: "string",
          required: false,
          description: "Bounded operator reason for the latest dead-letter requeue",
        },
        nextRetryAt: {
          type: "date",
          required: false,
          description: "Earliest policy-calculated retry timestamp",
        },
        adapter: {
          type: "object",
          required: false,
          description: "Declarative failed domain adapter reference",
        },
        compensationAdapter: {
          type: "object",
          required: false,
          description:
            "Declarative domain-owned compensation adapter reference",
        },
        correlationId: {
          type: "string",
          required: false,
          description: "Caller correlation identifier for evidence tracing",
        },
        evidence: {
          type: "object",
          required: false,
          description: "Bounded redacted recovery evidence",
        },
        lastErrorAt: {
          type: "date",
          required: true,
          description: "Timestamp of the latest failed attempt",
        },
        resolvedAt: {
          type: "date",
          required: false,
          description: "Timestamp when retry resolved the incident",
        },
        compensatedAt: {
          type: "date",
          required: false,
          description: "Timestamp when domain compensation completed",
        },
      },
    },
    processTask: {
      backoffice: { mutationMode: "READ_ONLY", operations: ["search", "read"] },
      super: "base",
      model: true,
      service: { enabled: true },
      cache: { enabled: false },
      router: { groups: { schemaOperations: true }, enabled: true },
      search: { enabled: true, idPropertyName: "code" },
      definition: {
        instanceCode: {
          type: "string",
          required: true,
          description: "Owning process instance code",
        },
        nodeCode: {
          type: "string",
          required: true,
          description: "Workflow node that created the task",
        },
        assignee: {
          type: "string",
          required: false,
          description: "Assigned user, group, or queue",
        },
        status: {
          type: "string",
          required: true,
          default: "OPEN",
          enum: ["OPEN", "CLAIMED", "COMPLETED", "CANCELLED", "ESCALATED"],
          description: "Human-task lifecycle state",
        },
        dueAt: {
          type: "date",
          required: false,
          description: "Optional task due timestamp",
        },
        assignmentPolicy: {
          type: "string",
          required: false,
          description:
            "Published workflow assignment policy applied to the task",
        },
        escalationPolicy: {
          type: "object",
          required: false,
          description:
            "Published workflow escalation policy and fallback queue evidence",
        },
        approvalPolicy: {
          type: "object",
          required: false,
          description:
            "Published approval policy including required approvals, rejection reason, and emergency override settings",
        },
        decision: {
          type: "object",
          required: false,
          description:
            "Completed decision evidence captured from the human task",
        },
        completedAt: {
          type: "date",
          required: false,
          description: "Owner-confirmed human task completion timestamp",
        },
        completedBy: {
          type: "string",
          required: false,
          description: "Authenticated actor that completed the task",
        },
        cancelledAt: {
          type: "date",
          required: false,
          description: "Owner-confirmed human task cancellation timestamp",
        },
        cancelledBy: {
          type: "string",
          required: false,
          description: "Authenticated actor that cancelled the task",
        },
        cancellationReason: {
          type: "string",
          required: false,
          description:
            "Retained reason for an allowed non-governed task cancellation",
        },
      },
    },
    processTrigger: {
      super: "base",
      model: true,
      service: { enabled: true },
      cache: { enabled: false },
      router: { groups: { schemaOperations: true }, enabled: true },
      search: { enabled: true, idPropertyName: "code" },
      definition: {
        definitionCode: {
          type: "string",
          required: true,
          description: "Process definition started by this scheduled trigger",
        },
        version: {
          type: "int",
          required: false,
          description:
            "Optional pinned process version; empty means latest published version",
        },
        triggerType: {
          type: "string",
          required: true,
          default: "CRON",
          enum: ["CRON", "EVENT", "MANUAL"],
          description:
            "Trigger source type without transferring source-module ownership",
        },
        ownerModule: {
          type: "string",
          required: true,
          default: "nodics.process",
          description: "Module that owns this trigger metadata record",
        },
        cronJobCode: {
          type: "string",
          required: false,
          description:
            "Optional nodics.process job code consumed as schedule metadata",
        },
        status: {
          type: "string",
          required: true,
          default: "DRAFT",
          enum: ["DRAFT", "ACTIVE", "PAUSED", "ARCHIVED"],
          description:
            "Trigger lifecycle state managed by Process metadata APIs",
        },
        scheduledRelationshipId: {
          type: "string", required: false,
          description: "Process-owned identity for one explicit transition of a scheduled owner relationship.",
        },
        scheduledSubjectApproval: {
          type: "object", required: false,
          description: "Process-owned original employee and immutable subject of an owner-authorized scheduling command.",
        },
        schedule: {
          type: "object",
          required: false,
          description:
            "Browser-safe schedule summary; authoritative cron execution stays in nodics.process",
        },
        lastObservedAt: {
          type: "date",
          required: false,
          description:
            "Last time this trigger relationship was observed or refreshed",
        },
      },
    },
    processAuditEvent: {
      super: "super",
      model: true,
      service: { enabled: true },
      cache: { enabled: false },
      router: { groups: { schemaOperations: true }, enabled: true },
      search: { enabled: true, idPropertyName: "_id" },
      definition: {
        definitionCode: {
          type: "string",
          required: false,
          description: "Related process definition code",
        },
        instanceCode: {
          type: "string",
          required: false,
          description: "Related process instance code",
        },
        eventType: {
          type: "string",
          required: true,
          description: "Audit event type",
        },
        outcome: {
          type: "string",
          required: true,
          description:
            "Audit outcome such as success, denied, skipped, or failed",
        },
        actor: {
          type: "string",
          required: false,
          description: "Authenticated actor or service identity",
        },
        metadata: {
          type: "object",
          required: false,
          description: "Redacted, bounded diagnostic metadata",
        },
      },
    },
  },
};
module.exports.workflow.processInstance.definition.domainRetirement = {
  type: "object",
  required: false,
  description:
    "Private signed-source closure and exact review-task retirement evidence.",
};
module.exports.workflow.processTask.definition.domainRetirement = {
  type: "object",
  required: false,
  description:
    "Private original closure identity for acknowledged cancellation and same-command recovery.",
};
// Private execution evidence; generic authoring cannot manufacture attempt history.
module.exports.workflow.processActionAttemptRecord = {
  super: "base",
  model: true,
  service: { enabled: true },
  router: { enabled: false },
  cache: { enabled: false },
  search: { enabled: false },
  event: { enabled: false },
  backoffice: { mutationMode: "READ_ONLY", operations: [] },
  indexes: {
    individual: {
      attemptIdentity: {
        name: "code",
        enabled: true,
        options: { unique: true },
      },
    },
  },
  definition: {
    code: {
      type: "string",
      required: true,
      description: "Exact Process execution identity.",
    },
    instanceCode: {
      type: "string",
      required: true,
      description: "Owning instance, not a replay credential.",
    },
    definitionCode: {
      type: "string",
      required: true,
      description: "Pinned definition identity.",
    },
    version: {
      type: "int",
      required: true,
      description: "Pinned published version.",
    },
    moduleName: {
      type: "string",
      required: true,
      description: "Authorized target module.",
    },
    actionKey: {
      type: "string",
      required: true,
      description: "Published action identity.",
    },
    enterpriseCode: {
      type: "string",
      required: true,
      description: "Authenticated runtime enterprise.",
    },
    projectCode: {
      type: "string",
      required: true,
      description: "Authenticated runtime project.",
    },
    environmentCode: {
      type: "string",
      required: true,
      description: "Authenticated runtime environment.",
    },
    context: {
      type: "object",
      required: true,
      description:
        "Bounded target-only context; never projected to arbitrary employees.",
    },
    status: {
      type: "string",
      required: true,
      description:
        "Observed READY, CLAIMED, COMPLETED or FAILED; not mutation authority.",
    },
    expiresAt: {
      type: "int",
      required: true,
      description: "Original action expiry; expiry never grants replay.",
    },
    startedAt: {
      type: "string",
      required: true,
      description: "UTC attempt creation time.",
    },
    completedAt: {
      type: "string",
      required: false,
      description: "UTC terminal evidence time, absent when uncertain.",
    },
  },
};

// Model-purpose presentation belongs to this schema owner; it grants no operations.
module.exports.workflow.processDefinition.backoffice = Object.assign({ description: "Workflow definition authoring and lifecycle. Published versions and runtime execution remain Process-governed." }, module.exports.workflow.processDefinition.backoffice);
module.exports.workflow.processDefinitionVersion.backoffice = Object.assign({ description: "Immutable published workflow definition versions retained for exact runtime execution." }, module.exports.workflow.processDefinitionVersion.backoffice);
module.exports.workflow.processInstance.backoffice = Object.assign({ description: "Workflow execution state and original context. Use Process commands for transitions and recovery." }, module.exports.workflow.processInstance.backoffice);
module.exports.workflow.processIncident.backoffice = Object.assign({ description: "Workflow exceptions and their recovery evidence. Inspect before explicitly retrying permitted work." }, module.exports.workflow.processIncident.backoffice);
module.exports.workflow.processTask.backoffice = Object.assign({ description: "Human work items, assignments and decisions. Use the authorised task queue and decision commands." }, module.exports.workflow.processTask.backoffice);
module.exports.workflow.processTrigger.backoffice = Object.assign({ description: "Approved event or command entry points for starting a Process workflow. Scheduling remains Cron-owned." }, module.exports.workflow.processTrigger.backoffice);
module.exports.workflow.processAuditEvent.backoffice = Object.assign({ description: "Retained workflow execution and decision history. Audit evidence is not execution authority." }, module.exports.workflow.processAuditEvent.backoffice);

module.exports.workflow.workflowDelegationControl = {
    super: 'runtimeDelegationControl', model: true, service: { enabled: true }, router: { enabled: false },
    delegationWorkspace: { label: 'Workflow', permission: 'process.definition.publish', category: 'processManagement', order: 1864 },
    delegationActions: {
        additionalActionAdapters: { receiver: 'OPERATIONAL', optionalCollection: true, choices: [{
            label: 'Dispatch an owner action', field: 'Action and destination',
            options: 'DefaultProcessActionAdapterRegistryService.actionReceivers',
            resolver: 'DefaultProcessActionAdapterRegistryService.reviewActionReceiver',
        }] },
    },
};
