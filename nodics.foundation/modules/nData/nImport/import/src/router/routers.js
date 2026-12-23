/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nData/nImport/import/src/router/routers
 * @description Defines nData route registration and HTTP exposure metadata.
 * @layer router
 * @owner import
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
const releasePlanRequest = {
  type: "object",
  additionalProperties: false,
  properties: {
    continuation: {
      type: "boolean",
      description:
        "Execute at most one release in a durable owner plan; never automatically retry an uncertain command.",
    },
    executionCode: {
      type: "string",
      pattern: "^releaseExecution_[a-f0-9]{64}$",
    },
    releaseCodes: {
      type: "array",
      minItems: 1,
      maxItems: 256,
      uniqueItems: true,
      items: {
        type: "string",
        pattern: "^[A-Za-z][A-Za-z0-9._-]{0,127}:[A-Za-z][A-Za-z0-9_-]{0,127}$",
      },
    },
    modules: {
      type: "array",
      minItems: 1,
      maxItems: 256,
      uniqueItems: true,
      description:
        "Legacy selector; use releaseCodes when a module owns multiple sections.",
      items: { type: "string", pattern: "^[A-Za-z][A-Za-z0-9._-]{0,127}$" },
    },
    expectedChecksums: {
      type: "object", maxProperties: 256,
      description: "Exact source digests confirmed by the employee for selected releases.",
      additionalProperties: { type: "string", pattern: "^[a-f0-9]{64}$" },
    },
    expectedReleases: {
      type: "object",
      maxProperties: 256,
      additionalProperties: {
        type: "string",
        pattern: "^[0-9]+\\.[0-9]+\\.[0-9]+(?:[-+][A-Za-z0-9.-]+)?$",
      },
    },
  },
};

const releasePlanBody = {
  required: true,
  content: { "application/json": { schema: releasePlanRequest } },
};
const coreInstallRequest = {
  ...releasePlanRequest,
  properties: { ...releasePlanRequest.properties,
    recoverFailedRun: { type: "object", additionalProperties: false, required: ["runId", "expectedExecutionRevision"],
      description: "Original recorded single-release preparation only. The receiver must independently prove zero writes for each failed operation.",
      properties: { runId: { type: "string", pattern: "^import_[0-9a-f-]{36}$" }, expectedExecutionRevision: { type: "integer", minimum: 1 } } },
  },
};
const sampleInstallRequest = {
  ...releasePlanRequest,
  properties: { ...releasePlanRequest.properties,
    recoverOwnedMembers: {
      type: "object", additionalProperties: false,
      required: ["releaseCode", "checksum", "planHash", "proofDigest", "expectedExecutionRevision", "expectedInstallationRevision"],
      description: "Confirm the signed original receipt and independently verified owner membership before completing missing records.",
      properties: {
        releaseCode: { type: "string", pattern: "^[A-Za-z][A-Za-z0-9._-]{0,127}:[A-Za-z][A-Za-z0-9_-]{0,127}$" },
        checksum: { type: "string", pattern: "^[a-f0-9]{64}$" }, planHash: { type: "string", pattern: "^[a-f0-9]{64}$" },
        proofDigest: { type: "string", pattern: "^[a-f0-9]{64}$" },
        expectedExecutionRevision: { type: "integer", minimum: 1 }, expectedInstallationRevision: { type: "integer", minimum: 1 }
      }
    }
  }
};
const sampleOperatorSetupSchema = {
  type: "object",
  additionalProperties: false,
  required: ["enterpriseCode", "expectedVersion"],
  properties: {
    enterpriseCode: {
      type: "string",
      pattern: "^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$",
    },
    expectedVersion: { type: "string", pattern: "^[0-9]+\\.[0-9]+\\.[0-9]+$" },
  },
};
const sampleOperatorSetupBody = {
  required: true,
  content: { "application/json": { schema: sampleOperatorSetupSchema } },
};
const tenantGroupSetupBody = {
  required: true,
  content: {
    "application/json": {
      schema: {
        ...sampleOperatorSetupSchema,
        required: [...sampleOperatorSetupSchema.required, "releaseCode"],
        properties: {
          ...sampleOperatorSetupSchema.properties,
          releaseCode: releasePlanRequest.properties.releaseCodes.items,
        },
      },
    },
  },
};

module.exports = {
  import: {
    directImports: {
      importInitPost: {
        secured: true,
        accessGroups: ["userGroup"],
        permission: "import.init.run",
        apiExposure: { category: "dataImport", requireAdmission: false },
        key: "/init",
        method: "POST",
        controller: "DefaultImportController",
        operation: "importInitData",
        help: {
          requestType: "secured",
          message:
            "Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated",
          body: {
            modules:
              "Required list of modules to import initialization data from",
          },
        },
      },
      importCorePost: {
        secured: true,
        accessGroups: ["userGroup"],
        permission: "import.core.run",
        apiExposure: { category: "dataImport", requireAdmission: false },
        key: "/core",
        method: "POST",
        controller: "DefaultImportController",
        operation: "importCoreData",
        help: {
          requestType: "secured",
          message:
            "Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated",
          body: {
            modules: "Required list of modules to import core data from",
          },
        },
      },
      importSamplePost: {
        secured: true,
        accessGroups: ["userGroup"],
        permission: "import.sample.run",
        apiExposure: { category: "dataImport", requireAdmission: false },
        key: "/sample",
        method: "POST",
        controller: "DefaultImportController",
        operation: "importSampleData",
        help: {
          requestType: "secured",
          message:
            "Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated",
          body: {
            modules: "Required list of modules to import sample data from",
          },
        },
      },
      importLocalPost: {
        secured: true,
        accessGroups: ["userGroup"],
        permission: "import.local.run",
        apiExposure: { category: "dataImport", requireAdmission: false },
        key: "/local",
        method: "POST",
        controller: "DefaultImportController",
        operation: "importLocalData",
        help: {
          requestType: "secured",
          message:
            "Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated",
          body: {
            inputPath: {
              rootPath: "Absolute local import package path",
              dataPath: "Optional data file directory override",
              headerPath: "Optional header file directory override",
              successPath: "Optional success archive directory override",
              errorPath: "Optional error archive directory override",
            },
          },
        },
      },
      importMediaPost: {
        secured: true,
        accessGroups: ["userGroup"],
        permission: "import.media.run",
        apiExposure: { category: "dataImport", requireAdmission: false },
        key: "/media",
        method: "POST",
        controller: "DefaultImportController",
        operation: "importMediaData",
        help: {
          requestType: "secured",
          message:
            "Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated",
          body: {
            mediaCode: "media record code returned by the governed upload API",
            moduleName:
              "Owning module for a generic schema-backed import target",
            schemaName:
              "Owning schema/model for the records inside the uploaded file",
            operation:
              "Optional schema operation, defaults to saveAll for schema-backed imports",
            definitionCode:
              "Optional code of an active import definition in this tenant. Omit it to use moduleName and schemaName.",
            options: {
              validateOnly:
                "When true, validate media and definition staging without importing records",
            },
          },
        },
      },
    },
    dataReleases: {
      listInitExecutions: {
        secured: true,
        authTokenTypes: ["access"],
        accessGroups: ["userGroup"],
        permission: "import.release.view",
        apiExposure: { category: "dataImport", requireAdmission: false },
        key: "/init/executions",
        method: "GET",
        controller: "DefaultDataReleaseController",
        operation: "listInitExecutions",
      },
      inspectInitExecution: {
        secured: true,
        authTokenTypes: ["access"],
        accessGroups: ["userGroup"],
        permission: "import.release.view",
        apiExposure: { category: "dataImport", requireAdmission: false },
        key: "/init/executions/:executionCode",
        method: "GET",
        controller: "DefaultDataReleaseController",
        operation: "inspectInitExecution",
      },
      listCoreExecutions: {
        secured: true,
        authTokenTypes: ["access"],
        accessGroups: ["userGroup"],
        permission: "import.release.view",
        apiExposure: { category: "dataImport", requireAdmission: false },
        key: "/core/executions",
        method: "GET",
        controller: "DefaultDataReleaseController",
        operation: "listCoreExecutions",
      },
      inspectCoreExecution: {
        secured: true,
        authTokenTypes: ["access"],
        accessGroups: ["userGroup"],
        permission: "import.release.view",
        apiExposure: { category: "dataImport", requireAdmission: false },
        key: "/core/executions/:executionCode",
        method: "GET",
        controller: "DefaultDataReleaseController",
        operation: "inspectCoreExecution",
      },
      listSampleExecutions: {
        secured: true,
        authTokenTypes: ["access"],
        accessGroups: ["userGroup"],
        permission: "import.release.view",
        apiExposure: { category: "dataImport", requireAdmission: false },
        key: "/sample/executions",
        method: "GET",
        controller: "DefaultDataReleaseController",
        operation: "listSampleExecutions",
      },
      inspectSampleExecution: {
        secured: true,
        authTokenTypes: ["access"],
        accessGroups: ["userGroup"],
        permission: "import.release.view",
        apiExposure: { category: "dataImport", requireAdmission: false },
        key: "/sample/executions/:executionCode",
        method: "GET",
        controller: "DefaultDataReleaseController",
        operation: "inspectSampleExecution",
      },
      validateSampleOperatorSetup: {
        secured: true,
        authTokenTypes: ["access"],
        accessGroups: ["userGroup"],
        permission: "import.release.validate",
        apiExposure: { category: "dataImport", requireAdmission: false },
        key: "/init/sample-operator/validate",
        method: "POST",
        controller: "DefaultDataReleaseController",
        operation: "validateSampleOperatorSetup",
        requestBody: sampleOperatorSetupBody,
      },
      installSampleOperatorSetup: {
        secured: true,
        authTokenTypes: ["access"],
        accessGroups: ["userGroup"],
        permission: "import.init.run",
        apiExposure: { category: "dataImport", requireAdmission: false },
        key: "/init/sample-operator/install",
        method: "POST",
        controller: "DefaultDataReleaseController",
        operation: "installSampleOperatorSetup",
        requestBody: sampleOperatorSetupBody,
      },
      validateTenantGroupSetup: {
        secured: true,
        authTokenTypes: ["access"],
        accessGroups: ["userGroup"],
        permission: "import.release.validate",
        apiExposure: { category: "dataImport", requireAdmission: false },
        key: "/init/tenant-groups/validate",
        method: "POST",
        controller: "DefaultDataReleaseController",
        operation: "validateTenantGroupSetup",
        requestBody: tenantGroupSetupBody,
      },
      installTenantGroupSetup: {
        secured: true,
        authTokenTypes: ["access"],
        accessGroups: ["userGroup"],
        permission: "import.init.run",
        apiExposure: { category: "dataImport", requireAdmission: false },
        key: "/init/tenant-groups/install",
        method: "POST",
        controller: "DefaultDataReleaseController",
        operation: "installTenantGroupSetup",
        requestBody: tenantGroupSetupBody,
      },
      initializationProfiles: {
        secured: true,
        accessGroups: ["userGroup"],
        permission: "import.release.view",
        permissions: ["import.core.run"],
        apiExposure: { category: "dataImport", requireAdmission: false },
        key: "/initialization-profiles",
        method: "GET",
        controller: "DefaultDataReleaseController",
        operation: "getInitializationProfiles",
      },
      initializationProfile: {
        secured: true,
        accessGroups: ["userGroup"],
        permission: "import.release.view",
        permissions: ["import.core.run"],
        apiExposure: { category: "dataImport", requireAdmission: false },
        key: "/initialization-profiles/:profileCode",
        method: "GET",
        controller: "DefaultDataReleaseController",
        operation: "getInitializationProfile",
      },
      validateInitializationProfile: {
        secured: true,
        accessGroups: ["userGroup"],
        permission: "import.release.validate",
        permissions: ["import.core.run"],
        apiExposure: { category: "dataImport", requireAdmission: false },
        key: "/initialization-profiles/:profileCode/validate",
        method: "POST",
        controller: "DefaultDataReleaseController",
        operation: "validateInitializationProfile",
      },
      installInitializationProfile: {
        secured: true,
        accessGroups: ["userGroup"],
        permission: "import.core.run",
        apiExposure: { category: "dataImport", requireAdmission: false },
        key: "/initialization-profiles/:profileCode/install",
        method: "POST",
        controller: "DefaultDataReleaseController",
        operation: "installInitializationProfile",
      },
      catalogueInit: {
        secured: true,
        accessGroups: ["userGroup"],
        permission: "import.release.view",
        permissions: ["import.core.run"],
        apiExposure: { category: "dataImport", requireAdmission: false },
        key: "/init",
        method: "GET",
        controller: "DefaultDataReleaseController",
        operation: "getInitCatalogue",
      },
      catalogueCore: {
        secured: true,
        accessGroups: ["userGroup"],
        permission: "import.release.view",
        permissions: ["import.core.run"],
        apiExposure: { category: "dataImport", requireAdmission: false },
        key: "/core",
        method: "GET",
        controller: "DefaultDataReleaseController",
        operation: "getCoreCatalogue",
      },
      catalogueSample: {
        secured: true,
        accessGroups: ["userGroup"],
        permission: "import.release.view",
        permissions: ["import.core.run"],
        apiExposure: { category: "dataImport", requireAdmission: false },
        key: "/sample",
        method: "GET",
        controller: "DefaultDataReleaseController",
        operation: "getSampleCatalogue",
      },
      preflightInit: {
        secured: true,
        accessGroups: ["userGroup"],
        permission: "import.release.validate",
        permissions: ["import.core.run"],
        apiExposure: { category: "dataImport", requireAdmission: false },
        key: "/init/validate",
        method: "POST",
        controller: "DefaultDataReleaseController",
        operation: "preflightInit",
        requestBody: releasePlanBody,
      },
      preflightCore: {
        secured: true,
        accessGroups: ["userGroup"],
        permission: "import.release.validate",
        permissions: ["import.core.run"],
        apiExposure: { category: "dataImport", requireAdmission: false },
        key: "/core/validate",
        method: "POST",
        controller: "DefaultDataReleaseController",
        operation: "preflightCore",
        requestBody: releasePlanBody,
      },
      preflightSample: {
        secured: true,
        accessGroups: ["userGroup"],
        permission: "import.release.validate",
        permissions: ["import.core.run"],
        apiExposure: { category: "dataImport", requireAdmission: false },
        key: "/sample/validate",
        method: "POST",
        controller: "DefaultDataReleaseController",
        operation: "preflightSample",
        requestBody: releasePlanBody,
      },
      executeInit: {
        secured: true,
        accessGroups: ["userGroup"],
        permission: "import.init.run",
        apiExposure: { category: "dataImport", requireAdmission: false },
        key: "/init/install",
        method: "POST",
        controller: "DefaultDataReleaseController",
        operation: "executeInit",
        requestBody: releasePlanBody,
      },
      executeCore: {
        secured: true,
        accessGroups: ["userGroup"],
        permission: "import.core.run",
        apiExposure: { category: "dataImport", requireAdmission: false },
        key: "/core/install",
        method: "POST",
        controller: "DefaultDataReleaseController",
        operation: "executeCore",
        requestBody: { required: true, content: { "application/json": { schema: coreInstallRequest } } },
      },
      executeSample: {
        secured: true,
        accessGroups: ["userGroup"],
        permission: "import.sample.run",
        apiExposure: { category: "dataImport", requireAdmission: false },
        key: "/sample/install",
        method: "POST",
        controller: "DefaultDataReleaseController",
        operation: "executeSample",
        requestBody: { required: true, content: { "application/json": { schema: sampleInstallRequest } } },
      },
    },
    importRunHistory: {
      getImportRunHistory: {
        secured: true,
        accessGroups: ["userGroup"],
        permission: "import.history.view",
        permissions: ["import.core.run"],
        apiExposure: { category: "dataImport", requireAdmission: false },
        key: "/run/history",
        method: "GET",
        controller: "DefaultImportRunHistoryController",
        operation: "getImportRunHistory",
        help: {
          requestType: "secured",
          message:
            "Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated",
          query: {
            runId: "Optional import run id",
            status: "Optional import run status",
            dataType: "Optional import data type",
            tenant: "Optional tenant code",
            moduleName: "Optional module name",
            mediaCode: "Optional media code for media-backed import run lookup",
            limit: "Optional page size",
            skip: "Optional page offset",
          },
        },
      },
      getImportRun: {
        secured: true,
        accessGroups: ["userGroup"],
        permission: "import.history.detail.view",
        permissions: ["import.core.run"],
        apiExposure: { category: "dataImport", requireAdmission: false },
        key: "/run/history/:runId",
        method: "GET",
        controller: "DefaultImportRunHistoryController",
        operation: "getImportRun",
        help: {
          requestType: "secured",
          message:
            "Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated",
        },
      },
    },
  },
};
