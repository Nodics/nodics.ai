/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module copilotKnowledge/src/schemas/schemas
 * @description Private generated persistence for source-maintenance authorization and completion receipts.
 * @layer schema
 * @owner copilotKnowledge
 * @override Preserve private receipt identity and audit evidence; never expose generic browser mutation routes.
 */
module.exports = {
  copilotKnowledge: {
    copilotKnowledgeRuntimeReceiverApproval: {
      super: "runtimeReceiverApprovalRecord",
      model: true,
      service: { enabled: true },
      runtimeReceiverApprovalScopes: {
        workflowSourceRefresh: null,
      },
    },
    copilotKnowledgeBase: {
      super: "base",
      model: true,
      isVersionedEnabled: false,
      service: { enabled: true },
      router: { enabled: false },
      cache: { enabled: false },
      event: { enabled: false },
      search: { enabled: false },
      backoffice: { enabled: false },
      indexes: {
        composite: {
          projectCode: { name: "projectCode", enabled: true },
          environmentCode: { name: "environmentCode", enabled: true },
          tenantCode: { name: "tenantCode", enabled: true },
          enterpriseCode: { name: "enterpriseCode", enabled: true },
          kind: { name: "kind", enabled: true },
        },
        individual: {
          baseIdentity: { name: "code", enabled: true, options: { unique: true } },
        },
      },
      definition: {
        code: { type: "string", required: true, description: "Stable Knowledge identity." },
        projectCode: { type: "string", required: true, description: "Owning project." },
        environmentCode: { type: "string", required: true, description: "Owning environment." },
        tenantCode: { type: "string", required: true, description: "Canonical Enterprise tenant." },
        enterpriseCode: { type: "string", required: true, description: "Exact enterprise scope or private legacy partition." },
        kind: { type: "string", required: true, enum: ["BASE", "MIGRATION"], description: "Authored base or migrated source catalogue." },
        revision: { type: "int", required: true, description: "Compare-and-set version of this record." },
        draft: { type: "object", description: "Proposed base name and exact source and field selections." },
        previousApproval: { type: "object", description: "One prior approved selection for a fresh draft review, without content or serving rights." },
        approved: { type: "object", description: "Reviewed definition, approving principal and build evidence." },
        activation: { type: "object", description: "The latest approved serving decision and its administrator." },
        legacy: { type: "object", description: "Lossless snapshot of the migrated source and group policy." },
      },
    },
    copilotKnowledgeMaintenance: {
      super: "base",
      model: true,
      service: { enabled: true },
      router: { enabled: false },
      cache: { enabled: false },
      event: { enabled: false },
      search: { enabled: false },
      indexes: {
        composite: {
          tenantCode: { name: "tenantCode", enabled: true },
          enterpriseCode: { name: "enterpriseCode", enabled: true },
          sourceCode: { name: "sourceCode", enabled: true },
          occurredAt: { name: "occurredAt", enabled: true },
          code: { name: "code", enabled: true },
        },
        individual: {
          receiptIdentity: {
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
          description: "Immutable maintenance receipt identity.",
        },
        operationCode: {
          type: "string",
          required: true,
          description:
            "Correlates authorization and completion receipts; not a replay credential.",
        },
        tenantCode: {
          type: "string",
          required: true,
          description: "Trusted tenant partition.",
        },
        enterpriseCode: {
          type: "string",
          required: true,
          description: "Employee enterprise context.",
        },
        principalCode: {
          type: "string",
          required: true,
          description: "Authenticated employee authorizing maintenance.",
        },
        sourceCode: {
          type: "string",
          required: true,
          description:
            "Governed source identity; no filesystem or index query.",
        },
        reviewDigest: {
          type: "string",
          required: true,
          description: "Reviewed source/policy/routing/revision fingerprint.",
        },
        revision: {
          type: "int",
          required: true,
          description: "Observed Discovery manifest revision.",
        },
        stage: {
          type: "string",
          required: true,
          description:
            "CLEANUP_AUTHORIZED, CLEANUP_COMPLETED, WRITER_RETIREMENT_AUTHORIZED or WRITER_RETIREMENT_COMPLETED; absent completion remains uncertain.",
        },
        occurredAt: {
          type: "string",
          required: true,
          description: "UTC ISO receipt timestamp.",
        },
      },
    },
  },
};

// Model-purpose presentation belongs to this schema owner; it grants no operations.
module.exports.copilotKnowledge.copilotKnowledgeMaintenance.backoffice = Object.assign({ description: "Private Knowledge maintenance authorisation and completion evidence. Use Knowledge inspection and reviewed owner commands; generic record operations are unavailable." }, module.exports.copilotKnowledge.copilotKnowledgeMaintenance.backoffice);

module.exports.copilotKnowledge.copilotKnowledgeDelegationControl = {
    super: 'runtimeDelegationControl', model: true, service: { enabled: true }, router: { enabled: false },
    delegationWorkspace: { label: 'Knowledge', permission: 'copilot.knowledge.source.manage', category: 'runtimeConfiguration', order: 1862, perRole: true },
    delegationActions: {
        workflowSourceRefresh: { receiver: 'OPERATIONAL', choices: [{
            label: 'Refresh an eligible Knowledge source', field: 'Source code', versioned: true, currentEnterprise: true,
            resolver: 'DefaultCopilotKnowledgeWorkflowService.reviewSourceRefresh',
        }] },
    },
};
