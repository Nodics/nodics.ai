/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nPublish/config/properties
 * @description Defines publication lifecycle, receiver approval, provider selection and reconciliation defaults.
 * @layer config
 * @owner publish
 * @override Project modules may provide later properties for customer publishing behavior.
 * @property {Object} data Maps release types to their owner installation handlers.
 * @property {Object} dataResetProvider Lists publish resources for an explicitly authorized reset. This inventory cannot enable reset.
 * @property {Object} publish Supplies publication workflow, delivery and reconciliation settings to the publication service.
 * @property {Object} apiExposure Defines route categories for publish. The router checks exposure separately from caller permissions.
 * @property {Object} backofficeApplicationInitialization Identifies publish releases used by guided preparation before application activation.
 */
module.exports = {
  data: { dataReleases: { installers: { PUBLICATION_DELIVERY_POLICY_DRAFTS: "DefaultPublicationDeliverySelectionService" } } },
  // Inert inventory; an allowed local server must explicitly select this capability.
  dataResetProvider: {
    contributions: {
      publish: {
        serviceNames: {
          DefaultPublicationAuditService: true,
          DefaultPublicationRequestService: true,
        },
      },
    },
  },

  publish: {
    approvalWorkflow: {
      // Null resolves the unique Operational Workflow owner from deployment metadata.
      target: { connectionName: null, connectionType: "abstract", targetAuthority: { publication: "OPERATIONAL" } },
    },
    setup: {
      maximumItems: 256, maximumBytes: 524288, permissions: {},
      observation: {
        // Native observation requires an adopted owner recipe. False explicitly disables it.
        enabled: null,
        maximumPlanBytes: 524288,
        maximumSourceBytes: 8388608,
        maximumSourcePayloadBytes: 4194304,
        plans: {},
        // Null derives admission from the coordinator's existing reviewed profile selection.
        callers: null,
        targetObservers: {},
      },
    },
    lifecycle: {
      // Existing cross-domain operator admission; all other callers require domain scope.
      operatorAccessGroups: {
        get: ["runtimeConfigAdminUserGroup", "commerceSetupPublisherUserGroup"],
        rollback: ["runtimeConfigAdminUserGroup"],
      },
      transitions: {
        STAGED: ["VALIDATING"],
        VALIDATING: ["VALIDATED", "FAILED"],
        VALIDATED: ["PENDING_APPROVAL", "APPROVED"],
        PENDING_APPROVAL: ["APPROVED", "REJECTED"],
        APPROVED: ["ACTIVATING"],
        ACTIVATING: ["ONLINE", "FAILED"],
        ONLINE: ["VALIDATING", "ROLLING_BACK", "WITHDRAWING"],
        ROLLING_BACK: ["ROLLED_BACK", "FAILED"],
        WITHDRAWING: ["WITHDRAWN", "FAILED"],
        FAILED: ["VALIDATING", "ROLLING_BACK", "WITHDRAWING"],
        ROLLED_BACK: ["VALIDATING"],
        WITHDRAWN: ["VALIDATING"],
        REJECTED: ["VALIDATING"],
      },
      maxDependencies: 10000,
    },
    reconciliation: {
      batchSize: 100,
      maxDurationMs: 5000,
      stuckAfterMs: 300000,
      alertFailureCount: 1,
      correlationSearchLimit: 100,
    },
    providers: {
      domainAdapters: {},
      repositoryProvider: "DefaultPublicationRepositoryService",
      versionProvider: null,
      versionProviders: {},
      workflowProvider: null,
      workflowProviders: {},
    },
  },
  apiExposure: {
    categories: {
      publicationLifecycle: {
        enabled: true,
      },
    },
  },
  backofficeApplicationInitialization: {
    preparationReleases: {
      publish: {
        "publish:accessGroups": {
          "kind": "Enterprise role definition prerequisite",
          "required": true,
          "trigger": "USER"
        }
      },
    },
  },
};
