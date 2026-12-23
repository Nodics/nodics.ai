/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module import/config/properties
 * @description Defines layered import processing limits, error defaults, and the disabled-by-default governed remote source and transport registry.
 * @layer config
 * @owner import
 * @override Projects enable and register remote sources and adapters in later configuration layers without changing framework defaults.
 * @property {Object} schemaPolicies Supplies named import policy fragments that nDatabase merges before schema inheritance.
 * @property {Object} serviceCommunication Bounds remote service calls, connection reuse, retries and circuit breaking.
 * @property {Object} tooling Registers commands supplied by this module for the Nodics CLI.
 * @property {Object} dataResetProvider Lists import resources for an explicitly authorized reset. This inventory cannot enable reset.
 * @property {Object} data Defines import parsers, release handling and file staging for the data importer.
 * @property {Object} defaultErrorCodes Maps failure categories to the default codes used when reporting errors.
 * @property {Object} backofficeApplicationInitialization Identifies import releases used by guided preparation before application activation.
 */
module.exports = {
  schemaPolicies: {
    import: { executionEvidence: { accessGroups: { adminGroup: 10, serviceAccountUserGroup: 10 } } }
  },
  serviceCommunication: {
    circuitBreaker: {
      domainRefusals: {
        import: { ERR_IMP_00003: 400, ERR_IMP_00004: 404 },
      },
    },
  },
  tooling: {
    commands: {
      "acceptance:staged-sample-data": {
        acceptanceContract: true,
        projectHome: true,
        handler: "@nTooling/node-script",
        script:
          "src/service/acceptance/defaultStagedSampleAcceptanceService.mjs",
      },
    },
  },
  // Inert inventory; an allowed local server must explicitly select this capability.
  dataResetProvider: {
    contributions: {
      import: {
        serviceNames: {
          DefaultDataInstallationService: true,
          DefaultDataReleaseExecutionRecordService: true,
          DefaultImportDefinitionService: true,
          DefaultImportRunService: true,
        },
      },
    },
  },

  data: {
    import: { directory: "import" },
    dataImportPhasesLimit: 5,
    readBufferSize: 1024,
    stopImportOnFailure: false,
    batchImport: {
      enabled: false,
      size: 100,
    },
    headerBatchSize: 0,
    importGovernance: {
      duplicateProtection: true,
      duplicateStatuses: ["COMPLETED", "VALIDATED"],
      retry: {
        maxAttempts: 0,
      },
    },
    dataReleases: {
      allowedContractVersions: [1, 2],
      lifecycleMetadataRequired: true,
      contributions: [],
      installers: {},
      targetValidators: {},
      maximumFilesPerRelease: 1024,
      maximumContributionBytes: 8388608,
      maximumContributionPayloadBytes: 1048576,
      maximumModulesPerRun: 256,
      continuationHistoryLimit: 20,
      allowDowngrade: false,
      initializationProfiles: {},
      types: {
        init: {
          enabled: true,
          startupExecution: true,
          startupProfileSelections: [],
          operatorExecution: true,
        },
        core: {
          enabled: true,
          operatorExecution: true,
        },
        sample: {
          enabled: true,
          operatorExecution: true,
        },
      },
      initializationProfileDefaults: {
        foundation: {
          steps: {
            $config: "replace",
            value: [
              {
                dataType: "init",
              },
              {
                dataType: "core",
              },
            ],
          },
        },
      },
      contributionDefaults: {},
    },
    contentPacks: {
      enabled: false,
      allowedContractVersions: [0, 1, 2],
      cleanupStaging: true,
      defaults: {
        enabled: true,
        source: {
          type: "LOCAL_PROJECT",
          manifestPath: "data/manifest.json",
        },
        updatePolicy: {
          allowDowngrade: false,
          sameVersionContentChange: "REJECT",
        },
        presentation: {
          title: "Content pack",
          unavailableMessage:
            "Content has not been installed for this environment.",
          disabledMessage:
            "Content-pack imports are not enabled for this environment.",
          importAction: "Import content",
          updateAction: "Update content",
          retryAction: "Retry import",
        },
      },
    },
    remoteImport: {
      enabled: false,
      defaultTransport: null,
      defaultHeaderDataType: "core",
      cleanupStaging: true,
      policy: {
        timeoutMs: 30000,
        retries: 0,
        maxFiles: 100,
        maxFileBytes: 10485760,
        maxTotalBytes: 104857600,
        allowedExtensions: ["json", "csv", "xlsx"],
        requireChecksums: true,
      },
      transports: {},
      sources: {},
    },
  },

  defaultErrorCodes: {
    DataImportError: "ERR_IMP_00000",
  },
  backofficeApplicationInitialization: {
    preparationReleases: {
      import: {
        "import:specialAccessRoles": {
          "kind": "Sample import responsibility",
          "required": true,
          "trigger": "USER"
        }
      },
    },
  },
};
