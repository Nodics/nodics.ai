/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nDynamo/config/properties
 * @description Defines default nDynamo configuration used during module startup and layering.
 * @layer config
 * @owner dynamo
 * @override Project, environment, server, node, tenant, or customer layers may override these defaults through Nodics configuration layering.
 * @property {Object} schemaAccessPolicy Identifies the tenant that stores schema access rules.
 * @property {Object} runtimePropertyGovernance Controls visibility, persistence and scheduled activation of runtime changes.
 * @property {Object} tooling Registers commands supplied by this module for the Nodics CLI.
 * @property {Object} apiExposure Defines route categories for dynamo. The router checks exposure separately from caller permissions.
 * @property {Object} dataResetProvider Lists dynamo resources for an explicitly authorized reset. This inventory cannot enable reset.
 */
module.exports = {
  schemaAccessPolicy: {
    policyTenant: "default",
  },
  runtimePropertyGovernance: {
    readFence: { enabled: false, owners: {} },
    scheduledActivation: {
      enabled: false,
      maximumBatch: 25,
    },
    persistence: {
      enabled: true,
      requireDurableJournal: false,
      maximumChanges: 1000,
      maximumBytes: 1048576,
    },
    sensitivePathPatterns: [
      "password",
      "passwd",
      "secret",
      "token",
      "api[-_]?key",
      "private[-_]?key",
      "credential",
    ],
  },
  tooling: {
    commands: {
      "governance:report": {
        description:
          "Generate effective runtime configuration governance and override reports.",
        handler: "@nTooling/node-script",
        script:
          "src/service/tooling/defaultGovernanceReportGeneratorService.js",
      },
    },
  },
  apiExposure: {
    categories: {
      dynamicClass: {
        enabled: false,
      },
    },
  },
  dataResetProvider: {
    contributions: {
      dynamo: {
        serviceNames: {
          DefaultClassConfigurationService: true,
          DefaultConfigurationActivationLogService: true,
          DefaultConfigurationActivationRequestService: true,
          DefaultPipelineService: true,
          DefaultRouterConfigurationService: true,
          DefaultSchemaAccessPolicyService: true,
          DefaultSchemaConfigurationService: true,
        },
      },
    },
  },
};
