/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module copilotKnowledge/config/properties
 * @description Defines Knowledge execution bounds, technical policies and Process integration defaults.
 * @layer config
 * @owner copilotKnowledge
 * @override Extend technical defaults for the deployment. Knowledge definitions, approvals and active revisions belong to governed owner data.
 * @property {Object} process Registers owner actions available to workflow definitions.
 * @property {Object} runtimePropertyGovernance Identifies Knowledge metadata literals safe to present in configuration views.
 * @property {Object} copilot Configures ingestion and retrieval of approved knowledge sources.
 */
module.exports = {
  process: {
    actionAdapters: {
      definitions: {
        "copilotKnowledge.refreshKnowledge": {
          remote: {
            governedOnly: true,
            callerModule: require("../src/router/routers").copilotKnowledge.workflowActions.refreshKnowledge.runtimeCallerModule,
            target: "copilotKnowledge",
            targetAuthority: { publication: "OPERATIONAL" },
            apiName: require("../src/router/routers").copilotKnowledge.workflowActions.refreshKnowledge.key,
            recordAttempts: true,
          },
        },
      },
    },
  },
  // Declare ownership without overriding existing unknown-category exposure policy.
  runtimePropertyGovernance: {
    publicMetadataLiterals: [
      {
        path: "copilot.knowledge.sourceRegistry.definitions.*.secretScanPolicy",
        values: ["REQUIRED"],
      },
    ],
  },
  copilot: {
    knowledge: {
      writerRecovery: { enabled: false, minimumPendingAgeMs: 300000 },
      legacyMigration: {
        // Source authority descriptor for the existing qualified nSearch retirement definition.
        authorityBinding: {
          moduleName: 'copilotKnowledge', serviceName: 'DefaultCopilotKnowledgeMigrationService'
        },
        enabled: false,
        erasureEnabled: false,
        plans: {},
      },
      eventRefresh: { enabled: false, publishers: [] },
      workflowRefresh: {
        enabled: false,
        manualEnabled: false,
        assignments: [],
        actionAuthority: {
          publication: "OPERATIONAL",
          timeoutMs: 10000,
        },
      },
      externalLogs: {
        enabled: false,
        maximumEvents: 100,
        maximumWindowMinutes: 60,
        sources: [],
        fields: [
          "timestamp",
          "severity",
          "message",
          "correlationId",
          "runtimeCode",
          "serviceCode",
          "categoryCode",
          "operation",
          "outcome",
          "revision",
        ],
      },
      groups: { enabled: false, definitions: [], assignments: [] },
      studio: {
        sourceScheduleDraftsEnabled: false,
        maximumSources: 40,
      },
      maximumEvidenceItems: 20,
      generationPublication: { enabled: false, incrementalEnabled: false },
      launchInputs: {
        enabled: { name: "NODICS_COPILOT_KNOWLEDGE_ENABLED", type: "boolean", fallback: false },
        ingestOnStart: { name: "NODICS_COPILOT_KNOWLEDGE_INGEST_ON_START", type: "boolean", fallback: false },
      },
      ingestion: {
        enabled: false,
        ingestOnStart: false,
        indexTenant: "default",
        startup: {
          timeoutMs: 120000,
          sourceProject: null,
          serviceId: "copilot-knowledge-startup",
          environment: { $config: "context", name: "environmentCode" },
          failOnRejectedFiles: false,
          rejectionMessage: null,
          logSummary: false,
        },
        indexConfigurationCode: "copilotKnowledge",
        indexName: "discoveryDocumentProjection",
        maximumFilesPerSource: 5000,
        maximumFileBytes: 1048576,
        maximumSourceBytes: 52428800,
        chunkCharacters: 4000,
        chunkOverlapCharacters: 400,
        allowedExtensions: [
          ".md",
          ".mdx",
          ".txt",
          ".rst",
          ".adoc",
          ".js",
          ".mjs",
          ".cjs",
          ".jsx",
          ".ts",
          ".tsx",
          ".json",
          ".yaml",
          ".yml",
          ".css",
          ".scss",
          ".html",
          ".xml",
          ".sql",
          ".graphql",
          ".gql",
          ".sh",
        ],
        excludedSegments: [
          ".git",
          "node_modules",
          "coverage",
          "dist",
          "build",
          ".nodics",
          "temp",
          require("../../../../nodics.foundation/modules/nConfig/config/properties").servers.default.storage.root,
          "llm/generated",
          "src/service/gen",
          "src/controller/gen",
          "src/facade/gen",
          "generated",
        ],
      },
      retrieval: {
        mode: "LEXICAL",
        indexConfigurationCode: "copilotKnowledge",
        defaultSize: 10,
        maximumSize: 20,
        maximumQueryCharacters: 2000,
        maximumExcerptCharacters: 4000,
        fields: ["payload.title", "payload.content", "payload.keywords"],
      },
      repositoryRoots: {
        framework: { $config: "path", base: "framework", relative: "" },
        project: { $config: "path", base: "project", relative: "" },
      },
      sourceRegistry: {
        templates: {
          employeeReadme: {
            sourceType: "README",
            classification: "INTERNAL",
            paths: ["README.md", "**/README.md"],
            allowedChannels: ["EMPLOYEE"],
            requiredPermissions: ["copilot.knowledge.internal.read"],
            secretScanPolicy: "REQUIRED",
          },
          employeeContracts: {
            sourceType: "AGENTS_CONTRACT",
            classification: "RESTRICTED",
            paths: ["AGENTS.md", "**/AGENTS.md", "**/llm/contracts/*.md"],
            allowedChannels: ["EMPLOYEE"],
            requiredPermissions: ["copilot.knowledge.restricted.read"],
            secretScanPolicy: "REQUIRED",
          },
          customerReadme: {
            sourceType: "CUSTOMER_PROJECT",
            classification: "CUSTOMER",
            paths: ["README.md", "**/README.md", "docs/**/*.md"],
            allowedChannels: ["EMPLOYEE"],
            requiredPermissions: ["copilot.knowledge.customer.read"],
            secretScanPolicy: "REQUIRED",
          },
          customerContracts: {
            sourceType: "CUSTOMER_PROJECT",
            classification: "CUSTOMER",
            paths: ["AGENTS.md", "**/AGENTS.md", "**/llm/contracts/*.md"],
            allowedChannels: ["EMPLOYEE"],
            requiredPermissions: ["copilot.knowledge.customer.read"],
            secretScanPolicy: "REQUIRED",
          },
          employeeSource: {
            sourceType: "SOURCE_CODE",
            classification: "RESTRICTED",
            allowedChannels: ["EMPLOYEE"],
            requiredPermissions: ["copilot.knowledge.restricted.read"],
            secretScanPolicy: "REQUIRED",
          },
        },
        enabled: true,
        allowedClassifications: [
          "PUBLIC",
          "CUSTOMER",
          "INTERNAL",
          "RESTRICTED",
        ],
        minimumClassificationByType: {
          PUBLISHED_DOCUMENTATION: "PUBLIC",
          INTERNAL_DOCUMENTATION: "INTERNAL",
          README: "INTERNAL",
          AGENTS_CONTRACT: "RESTRICTED",
          LLM_CONTRACT: "RESTRICTED",
          SOURCE_CODE: "RESTRICTED",
          CUSTOMER_PROJECT: "CUSTOMER",
          CURATED_MEMORY: "RESTRICTED",
          EXTERNAL_LOG: "RESTRICTED",
          DATABASE: "RESTRICTED",
        },
        definitions: [],
      },
    },
  },
};
