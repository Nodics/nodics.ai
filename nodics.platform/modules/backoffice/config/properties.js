/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module backoffice/config/properties
 * @description Reserves layered defaults for BackOffice registry, discovery, catalogue, and bootstrap policies.
 * @layer config
 * @owner backoffice
 * @override Project, environment, server, node, tenant, or customer layers may override these defaults through Nodics configuration layering.
 * @property {Object} tooling Registers module commands and checks available to the tooling runner.
 * @property {Object} dataResetProvider Lists backoffice resources for an explicitly authorized reset. This inventory cannot enable reset.
 * @property {Object} backofficeApplicationInitialization Contributes preparation steps and selections for guided application setup.
 * @property {Object} backofficeFunctionalModuleActivationData Lists data prerequisites for activating a functional module through BackOffice.
 * @property {Object} backofficeFunctionalModuleCatalogue Bounds the number of modules examined per eligibility page.
 * @property {Object} schemaPolicies Supplies named backoffice policy fragments that nDatabase merges before schema inheritance.
 * @property {Object} backofficeAxisPolicy Defines employee workspace lock behavior and allowed idle times.
 * @property {Object} backofficeReset Restricts reset requests by environment, confirmation and target limits.
 * @property {Object} backofficeRegistry Controls capability registration, lease expiry and the public bootstrap projection.
 */
module.exports = {
  tooling: {
        commands: {
            'acceptance:local': {
                projectHome: true,
                acceptanceContract: true,
                handler: '@nTooling/node-script',
                script: 'src/service/acceptance/defaultApplicationBootstrapAcceptanceService.mjs'
            },
            'acceptance:capability-registry': {
                projectHome: true,
                description: 'Verify canonical registration, activation visibility and state restoration through BackOffice APIs.',
                acceptanceContract: true,
                handler: '@nTooling/node-script',
                script: 'src/service/acceptance/defaultCapabilityRegistryAcceptanceService.mjs'
            }
        },
        acceptance: {
            "capabilityRegistry": {
                "requestTimeoutMs": 120000,
                "functionalModule": "nodics.process",
                "technicalModules": ["workflow", "cronjob"],
                "runtime": {
                    "role": "PROCESS"
                }
            }
        },
  },
  // Inert inventory; an allowed local server must explicitly select this capability.
  dataResetProvider: {
    contributions: {
      backoffice: {
        serviceNames: {
          DefaultBackofficeAxisPolicyService: true,
          DefaultBackofficeContractActivationService: true,
          DefaultBackofficeContractSnapshotService: true,
          DefaultBackofficeFunctionalModuleRegistrationService: true,
        },
      },
    },
  },

  backofficeApplicationInitialization: {
    projectCode: {
      $config: "env", name: "NODICS_PROJECT_CODE",
      fallback: { $config: "context", name: "projectCode" },
    },
    projectRoot: { $config: "path", base: "project", relative: "" },
    dataReleaseTimeoutMs: 360000,
    preparationStepDefaults: { batchBoundaryBefore: false },
    presentationDefaults: {
      project: { kind: "PROJECT", activationPolicy: { approvalRequiredForOnline: true, sampleDataTrigger: "USER" } },
      documentation: { kind: "DOCUMENTATION", category: "documentation",
        activationPolicy: { approvalRequiredForOnline: true, requiredDataTrigger: "USER", sampleDataTrigger: "USER" } },
    },
    readinessWorkers: 4,
    browserReadiness: { concurrency: 1, priorityBurst: 1 },
    planPresentation: {
      capabilities: { title: "Business capabilities", summary: "Required capabilities are shared with other applications that use them." },
      preparation: { title: "Data and media", summary: "The owning modules define the preparation order and required data. Optional packages remain separate." },
      publication: { title: "Review and publish", summary: "Prepare the application for publication through its governed release process." },
      publicationReview: "Review and approve publication",
      publicationPrepare: "Prepare publication",
    },
    target: {
      moduleName: "cms",
      // Historical setup profile digests include this target coordinate.
      connectionType: "abstract",
      publication: "STAGED",
      timeoutMs: 120000,
      maxAttempts: 1,
    },
    profiles: {},
    preparationReleases: {},
  },
  backofficeFunctionalModuleActivationData: {
    timeoutMs: 30000,
    modules: {},
  },
  backofficeFunctionalModuleCatalogue: {
    eligibilityPageSize: 256,
  },
  schemaPolicies: {
    backoffice: {
      contractReader: {
        accessGroups: {
          adminGroup: 10,
          runtimeConfigViewerUserGroup: 10,
          runtimeConfigAdminUserGroup: 10,
          serviceAccountUserGroup: 10,
        },
      },
      administrator: {
        accessGroups: {
          adminGroup: 10,
          runtimeConfigAdminUserGroup: 10,
          serviceAccountUserGroup: 10,
        },
      },
    },
  },
  backofficeAxisPolicy: {
    code: "axisEmployeeExperiencePolicy",
    contractVersion: 0,
    screenLockEnabled: true,
    idleTimeoutSeconds: 900,
    minimumIdleTimeoutSeconds: 60,
    maximumIdleTimeoutSeconds: 86400,
    recentNavigationLimit: 12,
    minimumRecentNavigationLimit: 1,
    maximumRecentNavigationLimit: 24,
    sessionRecoveryPresentation: {
      lockedMessage: "After unlocking, saved records and explicitly retained checkpoints can be recovered. Other unsaved edits may be lost. Actions already submitted may still complete; inspect their status before trying again.",
      expiredMessage: "Your session has expired. Sign in again to inspect saved records and retained checkpoints. Other unsaved edits may be lost. Submitted actions may have completed; inspect their status before trying again.",
    },
  },
  backofficeReset: {
    enabled: false,
    environmentAllowlist: [],
    confirmation: "RESET_LOCAL_NODICS_DATA",
    maximumTargets: 16,
    providerTimeoutMs: 30000,
  },
  backofficeRegistry: {
    documentationReaderSource: "framework",
    leaseTtlMs: 30000,
    operationalStateTtlMs: 30000,
    sweepIntervalMs: 5000,
    maxModulesPerRegistration: 512,
    store: {
      mode: "memory",
      moduleName: "backoffice",
      engineName: "redis",
      keyPrefix: {
        $config: "context",
        name: "environmentCode",
        suffix: ":registry:lease:",
        fallback: "registry:lease:",
      },
      maximumDecodedBytes: 16777216, // Derived immutable bytes only; every provider read remains fresh.
    },
    compatibility: {
      registryContractVersion: 1,
      minimumClientContractVersion: 0,
    },
    publicBootstrap: {
      enabled: true,
      contractVersion: 1,
      requiredModules: {
        profile: "profile",
        cms: {
          moduleName: "cms",
          runtimeRole: "ONLINE",
        },
      },
      optionalModules: {
        engagement: "engagementApi",
        editorial: {
          moduleName: "editorial",
          runtimeRole: "ONLINE",
        },
        localization: "localizationApi",
      },
    },
    discovery: {
      enabled: true,
      timeoutMs: 3000,
      refreshIntervalMs: 300000,
      maxResponseBytes: 5242880,
      maxPaths: 5000,
      maxOperations: 10000,
      allowedHosts: [],
    },
    availability: {
      enabled: true,
      timeoutMs: 1000,
      refreshIntervalMs: 10000,
      failureRetryIntervalMs: 5000,
      maxConcurrentObservations: 32,
      maxQueuedObservations: 10000,
      failureBackoffMultiplier: 2,
      maxFailureBackoffMs: 60000,
      staleAfterMs: 30000,
      maxResponseBytes: 65536,
      allowRedirects: false,
      allowedHosts: [],
      events: {
        enabled: true,
        emitInitialState: false,
        publisherService: "DefaultEventService",
        eventName: "backoffice.availability.changed",
        target: "backoffice",
        type: "ASYNC",
      },
    },
    uiComposition: {
      enabled: true,
      providerRole: "UI_COMPOSITION_PROVIDER",
      preferredModule: null,
    },
    contractHistory: {
      enabled: true,
      historyLimit: 50,
      retentionPerModule: 25,
      diagnosticsLimit: 1000,
      automaticClassifications: ["INITIAL", "UNCHANGED", "NON_BREAKING"],
      approvalClassifications: ["POTENTIALLY_BREAKING", "BREAKING"],
    },
    audit: {
      enabled: true,
      failClosed: false,
      publisherService: null,
      requireAcknowledgement: false,
    },
    administration: {
      refreshWindowMs: 60000,
      refreshMaxPerWindow: 5,
      idempotencyTtlMs: 60000,
      maxIdempotencyEntries: 1000,
    },
    operations: {
      requireDistributedStore: false,
      minimumSamples: 10,
      hardening: {
        enabled: false,
        requireHttpsOnly: true,
        requireHostAllowlists: true,
        requireStrictAudit: true,
        requireStrictAlerts: true,
      },
      alerts: {
        enabled: false,
        failClosed: false,
        requireAcknowledgement: false,
        publisherService: null,
      },
      thresholds: {
        availabilityFailurePercent: 25,
        availabilityQueuePercent: 80,
        discoveryFailurePercent: 25,
        storeErrors: 1,
        conditionalDeleteConflicts: 10,
        refreshThrottles: 1,
      },
      repair: {
        providerCapabilityTtlMs: 30000,
        maximumIntentBytes: 16384,
      },
      evidence: {
        presentation: {
                "openLabel": "Inspect readiness",
                "title": "Operational readiness",
                "description": "Compare the same owner-reported state while working in any workspace. This view does not grant permission to run an action.",
                "refreshLabel": "Refresh readiness",
                "closeLabel": "Close",
                "loadingMessage": "Checking readiness with the owning services…",
                "errorMessage": "Readiness could not be loaded. Refresh to try again.",
                "checkedAtLabel": "Checked at",
                "receiptLabel": "Evidence receipt",
                "buildLabel": "Running build",
                "stateLabel": "Status",
                "nextActionLabel": "Next action",
                "historicalMessage": "Previous observations are historical evidence. Actions always recheck current owner permissions and prerequisites."
        },

        snapshotRetentionMs: 604800000,
        acknowledgementValidityMs: 86400000,
        maximumAcknowledgements: 256,
        snapshotBlockerLimit: 512,
        timelineLimit: 20,
      },
      startupValidation: {
        enabled: true,
        bootstrapChecks: [
          {
            code: "BOOTSTRAP_IDENTITY_PRESENT",
            owner: "nAuth",
            ownerType: "AUTHENTICATION",
            path: "bootstrapIdentity.source",
            message: "Bootstrap identity source is resolved.",
            action: "If missing after a schema reset, restart the platform runtime and verify the owning layered configuration.",
          },
          {
            code: "BOOTSTRAP_ADMIN_PASSWORD_PRESENT",
            owner: "nAuth",
            ownerType: "AUTHENTICATION",
            path: "bootstrapIdentity.adminPassword",
            message: "Bootstrap administrator password path is resolved.",
            action: "If missing after a schema reset, repair the profile init data or owning private configuration before Axis login.",
          },
          {
            code: "RUNTIME_API_KEY_PRESENT",
            owner: "nAuth",
            ownerType: "AUTHENTICATION",
            path: "defaultAuthDetail.apiKey",
            message: "Runtime API key path is resolved.",
            action: "If missing after a schema reset, repair the server-level runtime credential before runtime-to-runtime calls.",
          },
        ],
        requiredProperties: [],
        defaultValueRisks: [
          {
            code: "LOCAL_SAMPLE_BOOTSTRAP_IDENTITY",
            owner: "nAuth",
            ownerType: "AUTHENTICATION",
            path: "bootstrapIdentity.source",
            match: "SAMPLE_OR_LOCAL_STRING",
            severity: "WARNING",
            dismissible: true,
            auditRequired: true,
            message: "Local or sample bootstrap identity is active.",
            action: "Replace bootstrap identity through the owning server or external private configuration before non-local use.",
          },
          {
            code: "LOCAL_SAMPLE_ADMIN_PASSWORD",
            owner: "nAuth",
            ownerType: "AUTHENTICATION",
            path: "bootstrapIdentity.adminPassword",
            match: "SAMPLE_OR_LOCAL_STRING",
            severity: "WARNING",
            dismissible: true,
            auditRequired: true,
            message: "A local or sample bootstrap admin password is active.",
            action: "Rotate the bootstrap admin password through the owning server or external private configuration before non-local use.",
          },
          {
            code: "LOCAL_SAMPLE_RUNTIME_API_KEY",
            owner: "nAuth",
            ownerType: "AUTHENTICATION",
            path: "defaultAuthDetail.apiKey",
            match: "SAMPLE_OR_LOCAL_STRING",
            severity: "WARNING",
            dismissible: true,
            auditRequired: true,
            message: "A local or sample runtime API key is active.",
            action: "Rotate runtime API keys through server-level or external private configuration before non-local use.",
          },
        ],
      },
    },
    allowedSchemes: ["http", "https"],
    clientSafeMetadata: [
      "moduleName",
      "displayName",
      "parentModule",
      "canonicalIdentity",
      "functionalModuleIdentity",
      "instanceId",
      "environment",
      "server",
      "node",
      "version",
      "moduleKind",
      "runtimeRole",
      "capabilities",
      "clientCallable",
      "endpoint",
      "healthPath",
      "state",
      "lastSeenAt",
      "backoffice",
    ],
  },
};
