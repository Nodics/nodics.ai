/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";

/**
 * @module nodics.process/modules/workflow/config/properties
 * @description Defines workflow module configuration defaults.
 * @layer config
 * @owner workflow
 * @override Projects and customer overlays may extend workflow capability defaults through standard Nodics configuration layering.
 */
module.exports = {
  commandReceipts: {
    enabled: {
      $config: "env",
      definition: {
        $config: "ref",
        module: "database",
        path: "commandReceipts.launchInputs.enabled",
      },
    },
    owners: {
      workflow: {
        $config: "env",
        definition: {
          $config: "ref",
          path: "commandReceipts.launchInputs.workflow",
        },
      },
    },
    launchInputs: {
      workflow: {
        name: "NODICS_WORKFLOW_RECEIPTS_ENABLED",
        aliases: ["NODICS_LOCAL_WORKFLOW_RECEIPTS_ENABLED"],
        type: "boolean",
      },
    },
  },

  // Inert inventory; an allowed local server must explicitly select this capability.
  dataResetProvider: {
    contributions: {
      workflow: {
        serviceNames: {
          DefaultProcessAuditEventService: true,
          DefaultProcessDefinitionService: true,
          DefaultProcessDefinitionVersionService: true,
          DefaultProcessIncidentService: true,
          DefaultProcessInstanceService: true,
          DefaultProcessTaskService: true,
          DefaultProcessTriggerService: true,
        },
      },
    },
  },

  process: {
    remoteCronTriggers: {},
    taskQueue: {
      defaultPageSize: 25,
      maximumPageSize: 100,
    },
    runtime: {
      deadLetterRequeue: {
        // Null leaves exact deployment admission to the adopted owner decision.
        enabled: null,
        maximumRequeues: 1,
      },
      internalRetirements: {
        enabled: false,
        allowedDefinitions: [],
        permission: "process.instance.retire.internal",
      },
      internalStarts: {
        allowedDefinitions: [],
        permission: "process.instance.start.internal",
        maximumContextBytes: 16384,
      },
    },
    definitionContributions: {
      maximumDefinitionsPerContribution: 50,
      // Customer policy may assign existing TASK nodes; it cannot replace graphs or identities.
      reviewerAssignments: {},
      // Disabled by default; exact migration evidence is required. See ../llm/contracts/README.md.
      ownershipTransitions: [],
    },
    actionAdapters: {
      definitions: {
        "nodics.process.noop": {
          moduleName: "process",
          operation: "noop",
          description: "Safe no-op adapter for framework smoke tests and beginner demos",
        },
        "cms.applyPublicationDecision": {
          moduleName: "cms",
          operation: "applyPublicationDecision",
          service: "DefaultProcessPublicationDecisionCallbackService",
          method: "applyPublicationDecision",
          requiresCompletedTask: true,
        },
      },

      enabled: true,
      allowedActions: ["nodics.process.noop"],
    },
    remoteActions: {
      maximumExecutionAgeMs: 30000,
      timeoutMs: 10000,
      runtimeEnterpriseScope: {
        enterpriseCodes: [],
      },
      targets: {},
    },
    publicationDecisionCallback: {
      target: {
        targetAuthority: { publication: "STAGED" },
        moduleName: "cms",
        timeoutMs: 10000,
        maxAttempts: 2,
      },
    },

    designer: {
      maximumNodesPerDefinition: 250,
      maximumTransitionsPerDefinition: 500,
    },
  },
  apiExposure: {
    categories: {
      processManagement: {
        enabled: true,
      },
    },
  },

  data: {
    dataReleases: {
      installers: {
        PROCESS_DEFINITION: "DefaultProcessDefinitionContributionService",
      },
      contributionDefaults: {
        workflow: {
          accessDefinitions: {
            "$config": "replace",
            "value": [
              "permissionCatalogue"
            ]
          },
        },
      },
    },
  },
};
