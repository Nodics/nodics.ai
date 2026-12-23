/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module backoffice/test/backofficeApplicationInitializationContract
 * @description Protects profile qualification, human initiation, projection, and fixed Staged routing.
 * @layer test
 * @owner backoffice
 * @override Extend the backoffice test fixtures and expectations when this owner contract changes.
 */
const assert = require("node:assert/strict");
const controller = require("../src/controller/defaultBackofficeApplicationInitializationController");
const service = require("../src/service/defaultBackofficeApplicationInitializationService");
const routes = require("../src/router/routers").backoffice
  .applicationInitialization;
const statusDefinitions = require("../src/utils/statusDefinitions");

class NodicsError extends Error {
  constructor(code, message) {
    if (code && typeof code === "object") {
      super(code.message);
      this.code = code.code;
      this.metadata = code.metadata;
      this.causes = code.causes;
    } else {
      super(message);
      this.code = code;
    }
  }
  static cleanContext(context) {
    return Object.fromEntries(
      Object.entries(context || {}).filter(
        ([, value]) => value !== undefined && value !== null && value !== "",
      ),
    );
  }
}
global.CLASSES = { NodicsError };
global.CONFIG = {
  get: (key) =>
    key === "backofficeApplicationInitialization"
      ? {
          target: require("../config/properties").backofficeApplicationInitialization.target,
          projectCode: "example.project",
          projectRoot: require("node:path").resolve(__dirname, "../../../.."),
          operatorOrigin: "https://operator.example.test",
          profiles: {
            nexus: {
              code: "nexus",
              type: "WEBSITE_BUNDLE",
              owner: "nexus.web",
              applicationCode: "nexus",
              siteCode: "nexusCorporateSite",
              baselineCode: "nexus",
              target: {
                moduleName: "cms",
                connectionName: "wcmsStaged",
              },
            },
            frameworkdocs: {
              code: "frameworkdocs",
              type: "DOCUMENTATION_BUNDLE",
              owner: "nodics.docs",
              applicationCode: "axis",
              siteCode: "nodicsDocumentationSite",
              baselineCode: "frameworkdocs",
              contentPackCode: "nodicsDocumentation",
              target: {
                moduleName: "cms",
                connectionName: "wcmsStaged",
              },
            },
            nexusneedssetup: {
              code: "nexusneedssetup",
              type: "WEBSITE_BUNDLE",
              owner: "nexus.web",
              applicationCode: "nexus",
              siteCode: "nexusCorporateSite",
              baselineCode: "nexus",
              dataPackages: [
                {
                  code: "nexus.web:nexusCorporateMediaReferences",
                  kind: "Corporate media references",
                  required: true,
                  trigger: "ACTIVATION",
                  dataType: "core",
                  targetServer: "wcmsStaged",
                  targetRuntimeRole: "WCMS_STAGED",
                },
              ],
              target: {
                moduleName: "cms",
                connectionName: "wcmsStaged",
              },
            },
            agoraapparel: {
              code: "agoraapparel",
              type: "STOREFRONT_DOMAIN_BUNDLE",
              owner: "agora.apparel",
              applicationCode: "agora",
              siteCode: "agoraApparelSite",
              baselineCode: "agoraapparel",
              presentation: {
                requiredFunctionalModules: [
                  { code: "nodics.commerce", label: "Commerce capability" },
                ],
              },
              dataPackages: [
                {
                  code: "agora.apparel:agoraApparelContentCatalog",
                  kind: "Storefront content",
                  required: true,
                  trigger: "USER",
                  dataType: "sample",
                  targetServer: "wcmsStaged",
                  targetRuntimeRole: "WCMS_STAGED",
                },
                {
                  code: "agora.apparel:agoraApparelMediaAssets",
                  type: "MEDIA_ASSET_MANIFEST",
                  kind: "Storefront media files",
                  required: true,
                  trigger: "USER",
                  targetServer: "wcmsStaged",
                  targetRuntimeRole: "WCMS_STAGED",
                  manifestPath:
                    "nodics.platform/modules/backoffice/test/fixtures/applicationMediaAssets/assetManifest.js",
                },
                {
                  code: "agora.apparel:agoraApparelCommerceCatalog",
                  kind: "Commerce catalog",
                  required: true,
                  trigger: "USER",
                  dataType: "sample",
                  targetServer: "commerceStaged",
                  targetRuntimeRole: "COMMERCE_STAGED",
                },
              ],
              target: {
                moduleName: "cms",
                connectionName: "wcmsStaged",
              },
            },
          },
        }
      : key === "servers"
        ? {
            wcmsStaged: {
              abstractEndpoint: { httpHost: "127.0.0.1", httpPort: 4312 },
            },
          }
        : undefined,
};
global.NODICS = { getInternalAuthToken: () => "service-token" };
// Routing integration is covered separately against the canonical deployment alias owner.
service.applicationTargetBinding = (connectionName) => ({
  connectionName,
  targetAuthority: { server: connectionName, publication: "STAGED" },
});
let moduleInvocationHandler = async (request) => ({
  data: {
    readiness: "IMPORTED",
    releaseCode: "nexus.web:nexusCorporateSite",
    releaseVersion: "0.0.0",
    releaseStatus: "CURRENT",
  },
  request,
});
let operationSequence = [];
let fetchUrls = [];
let functionalModuleRecords = {
  "nodics.commerce": {
    functionalModule: "nodics.commerce",
    displayName: "Commerce",
    registeredVersion: "0.0.0",
    registrationState: "REGISTERED",
    enabled: true,
    runtimeState: "ACTIVE",
  },
};
const actor = { loginId: "admin", principalId: "admin", principalType: "human", tokenType: "access", tenant: "default", entCode: "default", userGroups: ["runtimeConfigAdminUserGroup"], permissions: ["backoffice.application.initialization.initiate", "backoffice.application.initialization.rollback", "backoffice.application.initialization.retire", "backoffice.application.initialization.reconcileApproval"] };
global.SERVICE = {
  DefaultBackofficeAdministrativeSecurityService: require('../src/service/security/defaultBackofficeAdministrativeSecurityService'),
  DefaultSecuredRequestPipelineService: require('../../../../nodics.foundation/modules/nRouter/src/service/request/defaultSecuredRequestPipelineService'),
  DefaultModuleService: {
    ...require("../../../../nodics.foundation/modules/nService/src/service/module/defaultModuleService"),
    invokeModule: (request) => {
      assert.deepEqual(request.secureTransport, { required: true });
      assert.equal(request.followRedirects, false);
      return request.apiName === '/storage/readiness' ? Promise.resolve({ data: {
      contractVersion: 1, owner: 'media', evidenceKind: 'PERSISTED_CURRENT_METADATA', checkedAt: new Date().toISOString(),
      items: request.requestBody.assets.map(asset => ({ mediaCode: asset.mediaCode, checksum: asset.checksum,
        versionId: 1, exists: true, metadataMatched: true, storedBytesVerified: false }))
    } }) : moduleInvocationHandler(request);
    },
  },
  DefaultFunctionalModuleCatalogueService: {
    getRecord: async (_project, functionalModule) =>
      functionalModuleRecords[functionalModule],
  },
  DefaultBackofficeRegistryService: {
    resolveRuntimeOwner: async (options) => ({
      endpoint:
        "https://runtime.example.test/nodics/" +
        String(options.moduleName || "unknown"),
    }),
  },
};
let mediaPrepared = false;
global.fetch = async (url, options) => {
  assert.equal(new URL(url).protocol, "https:");
  assert.equal(options.redirect, "error");
  const inspecting = String(url).endsWith("/inspect");
  operationSequence.push(inspecting ? "media:inspect" : "media:upload");
  fetchUrls.push(String(url));
  const data = inspecting ? { contractVersion: 1, mediaCode: "sample-product-media", versioned: true, exists: mediaPrepared, unchanged: mediaPrepared,
      versionId: mediaPrepared ? 0 : undefined }
    : { code: "sample-product-media", versionId: 0, checksumAlgorithm: "sha256",
        checksum: require("node:crypto").createHash("sha256").update(Buffer.from(await options.body.get("file").arrayBuffer())).digest("hex") };
  if (!inspecting) mediaPrepared = true;
  return { ok: true, text: async () => JSON.stringify({ data }) };
};

(async () => {
  const importGroup = { targetServer: "wcmsStaged", targetRuntimeRole: "WCMS_STAGED", dataType: "sample", steps: [{ code: "example:sample" }] };
  const operator = { tenant: "default", authData: { ...actor }, httpRequest: { headers: { authorization: "Bearer operator-token" } } };
  const originalResolver = SERVICE.DefaultBackofficeRegistryService.resolveRuntimeOwner;
  const originalTargetBinding = service.applicationTargetBinding;
  try {
    service.applicationTargetBinding = () => ({ connectionName: "target" });
    SERVICE.DefaultBackofficeRegistryService.resolveRuntimeOwner = async () => ({
      endpoint: "http://runtime.test/nodics/media", httpsEndpoint: "https://runtime.test/nodics/media",
    });
    assert.equal(await service.moduleBaseUrl("target", "media"), "https://runtime.test/nodics");
    SERVICE.DefaultBackofficeRegistryService.resolveRuntimeOwner = async () => ({ endpoint: "http://runtime.test/nodics/media" });
    await assert.rejects(service.moduleBaseUrl("target", "media"), { code: "ERR_AUTH_00001" });
  } finally {
    SERVICE.DefaultBackofficeRegistryService.resolveRuntimeOwner = originalResolver;
    service.applicationTargetBinding = originalTargetBinding;
  }
  const importRequests = [];
  const originalInvocation = moduleInvocationHandler;
  moduleInvocationHandler = (request) => {
    importRequests.push(request);
    return originalInvocation(request);
  };
  try {
    const executed = await service.invokeDataReleaseOperation("execute", importGroup, operator);
    const checked = await service.invokeDataReleaseOperation("preflight", importGroup, operator);
    assert.equal(executed.readiness, "IMPORTED");
    assert.equal(checked.readiness, "IMPORTED");
    assert.deepEqual(importRequests.map(request => request.apiName), ["/sample/install", "/sample/validate"]);
    for (const request of importRequests) {
      assert.equal(request.header.Authorization, "Bearer operator-token");
      assert.equal(request.request.originalRequest, operator);
      assert.deepEqual(request.secureTransport, { required: true });
    }
  } finally {
    moduleInvocationHandler = originalInvocation;
  }
  for (const rejected of [
    { ...operator, httpRequest: { headers: {} } },
    { ...operator, httpRequest: { headers: { authorization: "Basic invalid" } } },
    { ...operator, authData: { principalId: "service", tokenType: "service" } },
    { ...operator, authData: {} },
  ]) assert.throws(() => service.invokeDataReleaseOperation("execute", importGroup, rejected), error => error.code === "ERR_BOF_00082");
  assert.strictEqual(service.operatorOrigin({}), "https://operator.example.test");
  assert.strictEqual(service.operatorOrigin({ httpRequest: { headers: { origin: "https://selected.example.test" } } }), "https://selected.example.test");
  for (const origin of ["null", "javascript:alert(1)", "https://user:secret@example.test", "https://example.test/path", "https://example.test/"]) {
    assert.throws(() => service.operatorOrigin({ httpRequest: { headers: { origin } } }), error => error.code === "ERR_BOF_00083");
  }
  const originalConfigGet = CONFIG.get;
  CONFIG.get = key => key === "backofficeApplicationInitialization" ? {} : originalConfigGet(key);
  assert.throws(() => service.operatorOrigin({}), error => error.code === "ERR_BOF_00083");
  CONFIG.get = originalConfigGet;
  assert.deepStrictEqual(
    statusDefinitions.ERR_BOF_00084,
    {
      code: "400",
      message: "Application initialization content pack is unavailable",
    },
    "Application initialization content-pack errors must have a registered BackOffice status definition",
  );
  let status = await service.status("nexus", {
    tenant: "default",
    authData: { ...actor },
    httpRequest: { headers: { authorization: "Bearer operator-token" } },
  });
  assert.strictEqual(status.owner, "nexus.web");
  assert.strictEqual(status.siteCode, "nexusCorporateSite");
  assert.deepStrictEqual(status.allowedActions, ["INITIALIZE"]);
  await assert.rejects(
    service.initiate("nexus", {
      tenant: "default",
      authData: { principalId: "svc", tokenType: "service" },
    }),
    (error) => error.code === "ERR_BOF_00082",
  );
  await assert.rejects(
    service.status("../unsafe", { tenant: "default", authData: {} }),
    (error) => error.code === "ERR_BOF_00080",
  );
  assert.strictEqual(
    routes.applicationInitializationStatus.permission,
    "backoffice.application.initialization.view",
  );
  assert.strictEqual(
    routes.initiateApplicationInitialization.permission,
    "backoffice.application.initialization.initiate",
  );
  assert.strictEqual(
    routes.reconcileApplicationApproval.permission,
    "backoffice.application.initialization.reconcileApproval",
  );
  let prepared = controller.prepare({
    requestId: "request-controller",
    httpRequest: {
      params: { profileCode: "nexus" },
      body: {
        forceRefresh: true,
        reason: "Replay current development baseline",
        correlationId: "corr-1",
      },
    },
  });
  assert.strictEqual(prepared.applicationInitialization.forceRefresh, true);
  assert.strictEqual(prepared.correlationId, "corr-1");
  let initiateRequest;
  moduleInvocationHandler = async (request) => {
    initiateRequest = request;
    return {
      data: {
        readiness: "PUBLICATION_PENDING",
        releaseCode: "nexus.web:nexusCorporateSite",
        releaseVersion: "0.0.0",
        releaseStatus: "CURRENT",
        publication: { state: "PENDING_APPROVAL" },
      },
    };
  };
  await service.initiate("nexus", {
    tenant: "default",
    requestId: "request-initiate",
    applicationInitialization: {
      forceRefresh: true,
      reason: "Replay current development baseline",
    },
    authData: { ...actor },
    httpRequest: { headers: { authorization: "Bearer operator-token" } },
  });
  assert.deepStrictEqual(initiateRequest.targetAuthority, {
    server: "wcmsStaged", publication: "STAGED",
  });
  assert.strictEqual(initiateRequest.requestBody.forceRefresh, true);
  assert.strictEqual(
    initiateRequest.local,
    false,
    "HTTP publication operations must retain route governance in consolidated runtimes",
  );
  let reconcileStatusRequest;
  let reconcileRequest;
  moduleInvocationHandler = async (request) => {
    if (request.methodName === "GET") {
      reconcileStatusRequest = request;
      return {
        data: {
          readiness: "PUBLICATION_PENDING",
          releaseCode: "nexus.web:nexusCorporateSite",
          releaseVersion: "0.0.0",
          releaseStatus: "CURRENT",
          publication: {
          code: "cmsBaseline_nexus_0_0_0",
          state: "PENDING_APPROVAL",
          revision: 1,
          workflowRef: "workflow-cmsBaseline_nexus_0_0_0-1",
          approvalDiagnostic: {
            status: "TASK_REFERENCE_MISSING",
            workflowRef: "workflow-cmsBaseline_nexus_0_0_0-1",
            taskCode: "missing-approval-task",
            taskStatus: "MISSING",
          },
        },
      },
    };
    }
    reconcileRequest = request;
    return {
      data: {
        readiness: "PUBLICATION_PENDING",
        releaseCode: "nexus.web:nexusCorporateSite",
        releaseVersion: "0.0.0",
        releaseStatus: "CURRENT",
        publication: {
          code: "cmsBaseline_nexus_0_0_0",
          state: "PENDING_APPROVAL",
          revision: 1,
          workflowRef: "workflow-cmsBaseline_nexus_0_0_0-1",
          approvalDiagnostic: {
            source: "PUBLICATION_APPROVAL",
            publicationCode: "cmsBaseline_nexus_0_0_0",
            publicationRevision: 1,
            workflowRef: "workflow-cmsBaseline_nexus_0_0_0-1",
            status: "WAITING_REVIEWER",
            taskStatus: "OPEN",
            taskCode: "approval-task",
          },
        },
      },
    };
  };
  const missingTaskStatus = await service.status("nexus", {
    tenant: "default", authData: { ...actor },
    httpRequest: { headers: { authorization: "Bearer operator-token" } },
  });
  assert(missingTaskStatus.capability.blockers.some(blocker => blocker.code === "APPROVAL_TASK_MISSING" &&
    blocker.repair.available === true && blocker.repair.operation === "applicationInitialization.reconcileApproval"),
    "A retained workflow reference must not hide missing-task recovery");
  const reconciled = await service.reconcileApproval("nexus", {
    tenant: "default",
    requestId: "request-reconcile",
    applicationInitialization: {
      reason: "Repair missing approval task",
      correlationId: "repair-corr-1",
    },
    authData: { ...actor },
    httpRequest: { headers: { authorization: "Bearer operator-token" } },
  });
  assert.strictEqual(
    reconcileStatusRequest.apiName,
    "/publication/baselines/nexus",
  );
  assert.strictEqual(
    reconcileRequest.apiName,
    "/publication/baselines/nexus/reconcile-approval",
    "Approval reconciliation must not replay baseline installation",
  );
  assert.strictEqual(reconcileRequest.requestBody.forceRefresh, undefined);
  assert.deepStrictEqual(reconcileRequest.requestBody.approvalRepairBinding, {
    source: "PUBLICATION_APPROVAL",
    publicationCode: "cmsBaseline_nexus_0_0_0",
    publicationRevision: 1,
    workflowRef: "workflow-cmsBaseline_nexus_0_0_0-1",
    taskCode: "missing-approval-task",
    taskStatus: "MISSING",
    approvalStatus: "TASK_REFERENCE_MISSING",
  });
  assert.strictEqual(
    reconcileRequest.idempotencyKey,
    "nexus:reconcileApproval:repair-corr-1",
  );
  assert.deepStrictEqual(reconciled.repair, {
    action: "RECONCILE_APPROVAL_TASK",
    status: "REPAIRED_OR_REPLAYED",
    idempotent: true,
    previousWorkflowRef: "workflow-cmsBaseline_nexus_0_0_0-1",
    workflowRef: "workflow-cmsBaseline_nexus_0_0_0-1",
    previousApprovalStatus: "TASK_REFERENCE_MISSING",
    approvalStatus: "WAITING_REVIEWER",
    previousTaskCode: "missing-approval-task",
    taskCode: "approval-task",
    publicationCode: "cmsBaseline_nexus_0_0_0",
    message:
      "Publication approval workflow was reconciled. Review the Process task for decision.",
  });
  const repaired = reconciled.publication;
  for (const mismatch of [{revision:2}, {code:"wrong"}, {workflowRef:"another"},
    {approvalDiagnostic:{...repaired.approvalDiagnostic,taskStatus:"COMPLETED"}}]) {
    assert.strictEqual(service.approvalRepairProjection("reconcileApproval", missingTaskStatus,
      {publication:{...repaired,...mismatch}}).status, "NEEDS_PROCESS_REVIEW");
  }
  moduleInvocationHandler = async () => ({data:{
    readiness:"BLOCKED", releaseStatus:"CURRENT", releaseCode:"nexus.web:nexusCorporateSite", releaseVersion:"0.0.0",
    publication:{state:"ONLINE",code:"site",revision:5},
    publicationDiagnostic:{status:"ONLINE_PAYLOAD_UNAVAILABLE",severity:"BLOCKED",publicationCode:"site",
      message:"Restore the original content",repair:{available:false,action:"REVIEW_ONLINE_POINTER"}}
  }});
  const withheld = await service.status("nexus",{tenant:"default",authData:{...actor}});
  assert.deepStrictEqual(withheld.allowedActions, []);
  assert(withheld.capability.blockers.some(item => item.code === "ONLINE_PAYLOAD_UNAVAILABLE"));
  let preparationCalls = [];
  const installedSelections = new Set();
  operationSequence = [];
  fetchUrls = [];
  moduleInvocationHandler = async (request) => {
    preparationCalls.push(request);
    operationSequence.push(request.moduleName + ":" + request.apiName);
    if (request.moduleName === "import") {
      if (request.apiName.endsWith("/install"))
        for (const code of request.requestBody.releaseCodes) installedSelections.add(code);
      return {
        data: {
          releases: request.requestBody.releaseCodes.map((code) => ({
            releaseCode: code,
            version: "0.0.0",
            status: installedSelections.has(code)
              ? "CURRENT"
              : "NOT_INSTALLED",
          })),
        },
      };
    }
    return {
      data: {
        readiness: "PUBLICATION_PENDING",
        releaseCode: "agora.apparel:agoraApparelContentCatalog",
        releaseVersion: "0.0.2",
        releaseStatus: "CURRENT",
        publication: { state: "PENDING_APPROVAL" },
      },
    };
  };
  await service.initiate("agoraapparel", {
    tenant: "default",
    requestId: "request-agora",
    applicationInitialization: {
      reason: "Initialize complete Agora Apparel application bundle",
    },
    authData: { ...actor },
    httpRequest: { headers: { authorization: "Bearer operator-token" } },
  });
  assert.deepStrictEqual(
    preparationCalls.map((call) => call.apiName),
    [
      "/sample/validate",
      "/sample/validate",
      "/sample/install",
      "/sample/install",
      "/sample/validate",
      "/sample/validate",
      "/publication/baselines/agoraapparel/initiate",
    ],
  );
  assert.deepStrictEqual(
    preparationCalls
      .filter((call) => call.moduleName === "import")
      .map((call) => call.connectionName)
      .sort(),
    [
      "commerceStaged",
      "commerceStaged",
      "commerceStaged",
      "wcmsStaged",
      "wcmsStaged",
      "wcmsStaged",
    ],
  );
  for (const call of preparationCalls.filter((call) => call.moduleName === "import")) {
    assert.equal(call.serviceName, "DefaultDataReleaseService");
    assert.equal(call.operationName, "dispatchGovernedRelease");
    assert.equal(call.local, undefined);
    assert.deepEqual(call.secureTransport, { required: true });
  }
  assert.equal(preparationCalls.at(-1).local, false);
  assert.strictEqual(
    preparationCalls.at(-1).requestBody.forceRefresh,
    true,
    "A changed setup dependency must force a fresh baseline publication request",
  );
  assert.deepStrictEqual(
    preparationCalls.at(-1).requestBody.mediaCodes,
    ["sample-product-media"],
    "Application-owned media assets must travel with the governed baseline publication request",
  );
  assert(
    operationSequence.indexOf("media:upload") <
      operationSequence.indexOf("import:/sample/install"),
    "Application media must be uploaded before WCMS content imports bind media references",
  );
  assert.deepStrictEqual(fetchUrls, [
    "https://runtime.example.test/nodics/media/v0/storage/upload/inspect",
    "https://runtime.example.test/nodics/media/v0/storage/upload",
  ]);
  moduleInvocationHandler = async (request) => {
    if (request.moduleName === "import") {
      return {
        data: {
          releases: request.requestBody.releaseCodes.map((code) => ({
            releaseCode: code,
            version: "0.0.0",
            status: "CURRENT",
          })),
        },
      };
    }
    return {
      data: {
        readiness: "READY",
        releaseCode: "agora.apparel:agoraApparelContentCatalog",
        releaseVersion: "0.0.2",
        releaseStatus: "CURRENT",
        publication: { state: "ONLINE" },
      },
    };
  };
  functionalModuleRecords = {
    "nodics.commerce": {
      functionalModule: "nodics.commerce",
      displayName: "Commerce",
      registeredVersion: "0.0.0",
      registrationState: "AVAILABLE",
      enabled: false,
      runtimeState: "ACTIVE",
    },
  };
  let blockedAgora = await service.status("agoraapparel", {
    tenant: "default",
    requestId: "request-agora-blocked",
    authData: { ...actor },
    httpRequest: { headers: { authorization: "Bearer operator-token" } },
  });
  assert.strictEqual(
    blockedAgora.readiness,
    "BLOCKED",
    "An Online WCMS baseline must not make Agora ready while required Commerce capability is not registered",
  );
  assert.deepStrictEqual(
    blockedAgora.allowedActions,
    [],
    "Blocked application setup must not advertise initialize, retire, or rollback actions as if the app is complete",
  );
  assert.strictEqual(blockedAgora.preparation.status, "BLOCKED");
  assert.strictEqual(blockedAgora.capability.status, "NEEDS_ATTENTION");
  assert.strictEqual(blockedAgora.capability.subject.type, "APPLICATION_CAPABILITY");
  assert.strictEqual(blockedAgora.capability.subject.code, "agoraapparel");
  assert.strictEqual(blockedAgora.capability.source, "backoffice.applicationInitialization");
  assert.strictEqual(blockedAgora.capability.stale, false);
  assert.ok(Date.parse(blockedAgora.capability.lastEvaluatedAt));
  assert.strictEqual(blockedAgora.capability.businessStatus, "NEEDS_ATTENTION");
  assert.strictEqual(blockedAgora.capability.group, "PROJECT_ACCELERATOR");
  assert(
    blockedAgora.capability.blockers.some(
      (blocker) =>
        blocker.blockerCode === "MISSING_DEPENDENCY" &&
        blocker.code === "MISSING_DEPENDENCY" &&
        blocker.severity === "BLOCKED" &&
        blocker.ownerType === "MODULE_REGISTRY" &&
        blocker.source === "MODULE_REGISTRY" &&
        blocker.action === "Prepare required dependency" &&
        /required framework or accelerator capability/.test(blocker.disabledReason) &&
        blocker.repair &&
        blocker.repair.available === false &&
        blocker.repair.eligibility === "NOT_AVAILABLE" &&
        blocker.repair.operation === "moduleRegistry.prepareDependency",
    ),
    "Blocked application setup must expose capability-level guided recovery evidence",
  );
  assert(
    blockedAgora.capability.dependencies.some(
      (dependency) =>
        dependency.kind === "MODULE" &&
        dependency.code === "nodics.commerce" &&
        dependency.status === "NOT_STARTED" &&
        dependency.classification === "FUNCTIONAL_MODULE" &&
        dependency.evidence &&
        dependency.evidence.runtimeState === "ACTIVE" &&
        dependency.evidence.runtimeEvidence &&
        dependency.evidence.runtimeEvidence.status === "ACTIVE",
    ),
    "Capability readiness must expose backend-owned dependency status for required modules",
  );
  assert(
    blockedAgora.capability.dependencies.some(
      (dependency) =>
        dependency.kind === "DATA_RELEASE" &&
        dependency.code === "agora.apparel:agoraApparelContentCatalog" &&
        dependency.classification === "SAMPLE_DEMO" &&
        dependency.dataType === "sample" &&
        dependency.trigger === "USER",
    ),
    "Capability readiness must classify data packages for business-facing setup guidance",
  );
  assert(
    blockedAgora.capability.dependencies.some(
      (dependency) =>
        dependency.kind === "MEDIA" &&
        dependency.code === "agora.apparel:agoraApparelMediaAssets" &&
        dependency.classification === "MEDIA_ASSET_MANIFEST",
    ),
    "Capability readiness must classify media package dependencies distinctly",
  );
  assert(
    blockedAgora.capability.dependencyGraph.nodes.some(
      (node) =>
        node.id === "MODULE:nodics.commerce" &&
        node.evidence &&
        node.evidence.runtimeEvidence &&
        node.evidence.runtimeEvidence.source === "FUNCTIONAL_MODULE_CATALOGUE",
    ),
    "Capability readiness must expose a compact dependency graph for Axis pages",
  );
  assert.strictEqual(
    blockedAgora.capability.publicationSummary.runtime,
    "AVAILABLE",
  );
  assert(
    blockedAgora.preparation.steps.some(
      (step) =>
        step.type === "FUNCTIONAL_MODULE" &&
        step.code === "nodics.commerce" &&
        step.status === "NOT_REGISTERED",
    ),
  );
  functionalModuleRecords = {
    "nodics.commerce": {
      functionalModule: "nodics.commerce",
      displayName: "Commerce",
      registeredVersion: "0.0.0",
      registrationState: "REGISTERED",
      enabled: true,
      runtimeState: "OFFLINE",
      observedServers: [],
    },
  };
  const offlineCommerceStatus = await service.status("agoraapparel", {
    tenant: "default",
    requestId: "request-agora-runtime-offline",
    authData: { ...actor },
    httpRequest: { headers: { authorization: "Bearer operator-token" } },
  });
  assert(
    offlineCommerceStatus.capability.dependencies.some(
      (dependency) =>
        dependency.kind === "MODULE" &&
        dependency.code === "nodics.commerce" &&
        dependency.status === "UNAVAILABLE" &&
        dependency.evidence &&
        dependency.evidence.runtimeEvidence &&
        dependency.evidence.runtimeEvidence.stale === true,
    ),
    "Offline required modules must carry stale runtime evidence into capability dependencies",
  );
  functionalModuleRecords = {
    "nodics.commerce": {
      functionalModule: "nodics.commerce",
      displayName: "Commerce",
      registeredVersion: "0.0.0",
      registrationState: "REGISTERED",
      enabled: true,
      runtimeState: "ACTIVE",
      observedServers: ["kickoffLocal:commerceServer:node-a"],
    },
  };
  let unavailableReleaseCalls = [];
  moduleInvocationHandler = async (request) => {
    unavailableReleaseCalls.push(request);
    if (request.moduleName === "import") {
      let error = new Error("Requested data release is unavailable");
      error.code = "ERR_IMP_00004";
      throw error;
    }
    throw new Error(
      "CMS publication target should not be called when application setup data is unavailable",
    );
  };
  let blockedBySetupData = await service.status("agoraapparel", {
    tenant: "default",
    requestId: "request-agora-release-blocked",
    authData: { ...actor },
    httpRequest: { headers: { authorization: "Bearer operator-token" } },
  });
  assert.strictEqual(blockedBySetupData.readiness, "BLOCKED");
  assert.strictEqual(
    blockedBySetupData.releaseCode,
    "agora.apparel:agoraApparelContentCatalog",
  );
  assert.strictEqual(blockedBySetupData.releaseVersion, "pending setup");
  assert.strictEqual(blockedBySetupData.releaseStatus, "PREPARATION_BLOCKED");
  assert.deepStrictEqual(blockedBySetupData.allowedActions, []);
  assert(
    unavailableReleaseCalls.every((call) => call.moduleName === "import"),
    "CMS publication target must not be called when required setup data is unavailable",
  );
  assert(
    !/ERR_|internal error/i.test(blockedBySetupData.message),
    "Business setup projection must not expose low-level target error codes",
  );
  assert(
    blockedBySetupData.preparation.steps.some(
      (step) =>
        step.type === "DATA_RELEASE" &&
        step.status === "UNAVAILABLE" &&
        /Ask a developer to repair data release agora\.apparel:agoraApparelContentCatalog/.test(
          step.message,
        ) &&
        !/ERR_|internal error/i.test(step.message),
    ),
  );
  assert(
    blockedBySetupData.capability.blockers.some(
      (blocker) =>
        blocker.code === "READINESS_UNAVAILABLE" &&
        blocker.severity === "REPAIR_REQUIRED" &&
        blocker.ownerType === "DATA_RELEASE" &&
        blocker.source === "IMPORT_PREFLIGHT" &&
        blocker.repair &&
        blocker.repair.available === true &&
        blocker.repair.action === "REFRESH_READINESS" &&
        blocker.repair.operation === "applicationInitialization.status" &&
        blocker.runtimeDiagnostic &&
        blocker.runtimeDiagnostic.targetModule === "import" &&
        blocker.runtimeDiagnostic.targetServer === "wcmsStaged" &&
        blocker.runtimeDiagnostic.targetRuntimeRole === "WCMS_STAGED",
    ),
    "Unavailable setup data must expose non-executing owner history review and runtime diagnostic hints without leaking target errors",
  );
  unavailableReleaseCalls = [];
  let blockedInitiateBySetupData = await service.initiate("agoraapparel", {
    tenant: "default",
    requestId: "request-agora-release-blocked-initiate",
    applicationInitialization: {
      reason: "Initialize complete Agora Apparel application bundle",
    },
    authData: { ...actor },
    httpRequest: { headers: { authorization: "Bearer operator-token" } },
  });
  assert.strictEqual(blockedInitiateBySetupData.readiness, "BLOCKED");
  assert(
    unavailableReleaseCalls.every((call) => call.moduleName === "import"),
    "Initiation must stop at preparation when required setup data is unavailable",
  );
  assert.strictEqual(
    routes.initiateApplicationInitialization.requestBody.content[
      "application/json"
    ].schema.properties.forceRefresh.type,
    "boolean",
  );
  assert.strictEqual(
    routes.prepareApplicationCapability.permission,
    "backoffice.application.initialization.initiate",
  );
  let contentPackRequest;
  moduleInvocationHandler = async (request) => {
    contentPackRequest = request;
    return request.responseSelector({
      data: { code: "nodicsDocumentation", state: "NOT_INSTALLED" },
    });
  };
  assert.strictEqual(
    (
      await service.contentPackStatus("frameworkdocs", {
        tenant: "default",
        authData: { ...actor },
    httpRequest: { headers: { authorization: "Bearer operator-token" } },
      })
    ).state,
    "NOT_INSTALLED",
  );
  assert.strictEqual(contentPackRequest.local, false);
  assert.strictEqual(contentPackRequest.connectionName, "wcmsStaged");
  assert.deepStrictEqual(contentPackRequest.targetAuthority, {
    server: "wcmsStaged", publication: "STAGED",
  });
  assert.strictEqual(contentPackRequest.moduleName, "system");
  assert.strictEqual(
    contentPackRequest.apiName,
    "/internal/content-packs/nodicsDocumentation",
  );
  await service.installContentPack("frameworkdocs", {
    tenant: "default",
    requestId: "request-1",
    authData: { ...actor },
    httpRequest: { headers: { authorization: "Bearer operator-token" } },
  });
  assert.strictEqual(contentPackRequest.methodName, "POST");
  assert.strictEqual(contentPackRequest.moduleName, "cms");
  assert.deepStrictEqual(contentPackRequest.requestBody, { requestedBy: "admin", authToken: "operator-token", correlationId: "request-1" });
  assert.strictEqual(
    contentPackRequest.apiName,
    "/publication/baselines/frameworkdocs/content-pack/imports",
  );
  assert.throws(
    () =>
      service.installContentPack("frameworkdocs", {
        tenant: "default",
        authData: { principalId: "svc", tokenType: "service" },
      }),
    (error) => error.code === "ERR_BOF_00082",
  );
  assert.strictEqual(
    routes.applicationContentPackStatus.permission,
    "backoffice.application.initialization.view",
  );
  assert.strictEqual(
    routes.installApplicationContentPack.permission,
    "backoffice.application.initialization.initiate",
  );
  moduleInvocationHandler = async () => ({
    data: {
      readiness: "ROLLED_BACK",
      releaseCode: "nexus.web:nexusCorporateSite",
      releaseVersion: "0.0.0",
      releaseStatus: "CURRENT",
    },
  });
  assert.deepStrictEqual(
    (
      await service.status("nexus", {
        tenant: "default",
        authData: { ...actor },
    httpRequest: { headers: { authorization: "Bearer operator-token" } },
      })
    ).allowedActions,
    ["INITIALIZE"],
    "A rolled-back release must advertise its governed resubmission path",
  );
  moduleInvocationHandler = async () => ({
    data: {
      readiness: "RETIRED",
      releaseCode: "nexus.web:nexusCorporateSite",
      releaseVersion: "0.0.0",
      releaseStatus: "CURRENT",
    },
  });
  assert.deepStrictEqual(
    (
      await service.status("nexus", {
        tenant: "default",
        authData: { ...actor },
    httpRequest: { headers: { authorization: "Bearer operator-token" } },
      })
    ).allowedActions,
    ["INITIALIZE"],
    "A retired release must advertise its governed re-publication path",
  );
  moduleInvocationHandler = async () => ({
    data: {
      readiness: "PUBLICATION_PENDING",
      releaseCode: "contentPack:nodicsDocumentation",
      releaseVersion: "0.16.5",
      releaseStatus: "CURRENT",
      publication: { state: "PENDING_APPROVAL" },
    },
  });
  const pendingDocsStatus = await service.status("frameworkdocs", {
    tenant: "default",
    authData: { ...actor },
    httpRequest: { headers: { authorization: "Bearer operator-token" } },
  });
  assert.deepStrictEqual(
    pendingDocsStatus.allowedActions,
    [],
    "A pending publication must not advertise a duplicate initialize action",
  );
  assert.strictEqual(pendingDocsStatus.capability.businessStatus, "APPROVAL_IN_PROGRESS");
  assert.strictEqual(
    pendingDocsStatus.capability.approvalDiagnostic.status,
    "TASK_REFERENCE_MISSING",
  );
  assert.strictEqual(
    pendingDocsStatus.capability.publicationSummary.approval,
    "TASK_REFERENCE_MISSING",
  );
  assert(
    pendingDocsStatus.capability.dependencies.some(
      (dependency) =>
        dependency.kind === "PROCESS" &&
        dependency.status === "UNAVAILABLE" &&
        dependency.evidence &&
        dependency.evidence.approvalDiagnostic &&
        dependency.evidence.approvalDiagnostic.status === "TASK_REFERENCE_MISSING",
    ),
    "Process dependency must expose backend-owned approval workflow diagnostics",
  );
  assert(
    pendingDocsStatus.capability.blockers.some(
      (blocker) =>
        blocker.code === "APPROVAL_TASK_MISSING" &&
        blocker.ownerType === "PROCESS_WORKFLOW" &&
        blocker.source === "PUBLICATION_APPROVAL" &&
        blocker.approvalDiagnostic &&
        blocker.approvalDiagnostic.status === "TASK_REFERENCE_MISSING" &&
        /no actionable Process task/.test(blocker.disabledReason) &&
        blocker.action === "Reconcile publication approval" &&
        blocker.repair &&
        blocker.repair.operation === "applicationInitialization.reconcileApproval" &&
        blocker.repair.action === "RECONCILE_APPROVAL_TASK",
    ),
    "Pending publication without a workflow reference must expose governed approval repair metadata",
  );
  moduleInvocationHandler = async () => ({
    data: {
      readiness: "PUBLICATION_PENDING",
      releaseCode: "contentPack:nodicsDocumentation",
      releaseVersion: "0.16.5",
      releaseStatus: "CURRENT",
      publication: {
        code: "cmsBaseline_frameworkdocs_0_16_5",
        state: "PENDING_APPROVAL",
        workflowRef: "cmsPublicationApproval-owner",
        approvalDiagnostic: {
          source: "PUBLICATION_APPROVAL",
          status: "TASK_ASSIGNEE_MISSING",
          workflowRef: "cmsPublicationApproval-owner",
          taskCode: "approval-task",
          taskStatus: "OPEN",
          message: "Publication approval task exists but has no assignee or review queue evidence.",
          suggestedAction: "Assign approval task",
          disabledReason: "The Process task needs assignee or queue evidence before Axis can present a decision path.",
        },
      },
      publicationDiagnostic: {
        source: "CMS_PUBLICATION",
        status: "PUBLICATION_APPROVAL_PENDING",
        severity: "WAITING",
        publicationCode: "cmsBaseline_frameworkdocs_0_16_5",
        workflowRef: "cmsPublicationApproval-owner",
        message: "The publication is waiting for governed approval.",
        suggestedAction: "Review approval queue",
      },
      publicationDependencyGraph: {
        nodes: [
          { id: "source:contentPack:nodicsDocumentation", kind: "CONTENT_PACK", status: "CURRENT" },
          { id: "publication:cmsBaseline_frameworkdocs_0_16_5", kind: "PUBLICATION", status: "PENDING_APPROVAL" },
          { id: "workflow:cmsPublicationApproval-owner", kind: "PROCESS_WORKFLOW", status: "TASK_ASSIGNEE_MISSING" },
        ],
        edges: [
          { from: "source:contentPack:nodicsDocumentation", to: "publication:cmsBaseline_frameworkdocs_0_16_5",
            relationship: "PUBLISHES_TO" },
        ],
      },
    },
  });
  const ownerDiagnosticStatus = await service.status("frameworkdocs", {
    tenant: "default",
    authData: { ...actor },
    httpRequest: { headers: { authorization: "Bearer operator-token" } },
  });
  assert.strictEqual(
    ownerDiagnosticStatus.capability.approvalDiagnostic.status,
    "TASK_ASSIGNEE_MISSING",
    "BackOffice must prefer Process-owned approval diagnostics when CMS supplies them",
  );
  assert.strictEqual(
    ownerDiagnosticStatus.capability.publicationDiagnostic.status,
    "PUBLICATION_APPROVAL_PENDING",
    "BackOffice must expose CMS-owned publication diagnostics without synthesizing publication state",
  );
  assert.strictEqual(
    ownerDiagnosticStatus.capability.dependencyGraph.nodes.some(
      (node) => node.kind === "PROCESS_WORKFLOW",
    ),
    true,
    "BackOffice must expose the CMS-owned publication dependency graph for Axis rendering",
  );
  assert(
    ownerDiagnosticStatus.capability.blockers.some(
      (blocker) =>
        blocker.code === "APPROVAL_TASK_ASSIGNEE_MISSING" &&
        blocker.action === "Assign approval task" &&
        blocker.approvalDiagnostic &&
        blocker.approvalDiagnostic.taskCode === "approval-task",
    ),
    "Owner-provided approval diagnostics must drive blocker guidance",
  );
  moduleInvocationHandler = async () => ({
    data: {
      readiness: "FAILED",
      releaseCode: "contentPack:nodicsDocumentation",
      releaseVersion: "0.16.5",
      releaseStatus: "CURRENT",
      publication: {
        code: "cmsBaseline_frameworkdocs_0_16_5",
        state: "FAILED",
        revision: 9,
        failureCode: "ACTIVATION_FAILED",
      },
      publicationDiagnostic: {
        source: "CMS_PUBLICATION",
        status: "PUBLICATION_FAILED",
        severity: "REPAIR_REQUIRED",
        publicationCode: "cmsBaseline_frameworkdocs_0_16_5",
        failureCode: "ACTIVATION_FAILED",
        message: "Publication failed before reaching Online.",
        suggestedAction: "Retry publication",
        disabledReason: "Resolve the CMS/nPublish publication diagnostic before treating this capability as Online.",
        repair: {
          available: true,
          operation: "cmsPublicationBaseline.initiate",
          action: "RETRY_PUBLICATION",
          label: "Retry publication",
          idempotent: true,
        },
      },
    },
  });
  const failedPublicationStatus = await service.status("frameworkdocs", {
    tenant: "default",
    authData: { ...actor },
    httpRequest: { headers: { authorization: "Bearer operator-token" } },
  });
  assert(
    failedPublicationStatus.capability.blockers.some(
      (blocker) =>
        blocker.code === "PUBLICATION_FAILED" &&
        blocker.source === "CMS_PUBLICATION" &&
        blocker.failureCode === "ACTIVATION_FAILED" &&
        blocker.repair &&
        blocker.repair.action === "RETRY_PUBLICATION",
    ),
    "CMS-owned publication diagnostics must become BackOffice capability blockers with repair guidance",
  );
  moduleInvocationHandler = async () => ({
    data: {
      readiness: "READY",
      releaseCode: "nexus.web:nexusCorporateSite",
      releaseVersion: "0.0.0",
      releaseStatus: "CURRENT",
    },
  });
  const readyWithoutReceipt = await service.status("nexus", {
    tenant: "default",
    authData: { ...actor },
    httpRequest: { headers: { authorization: "Bearer operator-token" } },
  });
  assert.strictEqual(readyWithoutReceipt.capability.businessStatus, "NEEDS_ATTENTION");
  assert.strictEqual(
    readyWithoutReceipt.capability.publicationSummary.online,
    "NEEDS_REPAIR",
  );
  assert(
    readyWithoutReceipt.capability.blockers.some(
      (blocker) =>
        blocker.code === "PUBLICATION_RECEIPT_MISSING" &&
        blocker.ownerType === "PUBLICATION" &&
        blocker.repair &&
        blocker.repair.operation === "publishing.reconcileReceipt",
    ),
    "Online-ready projection without publication evidence must expose receipt reconciliation guidance",
  );
  moduleInvocationHandler = async () => ({
    data: {
      readiness: "READY",
      releaseCode: "nexus.web:nexusCorporateSite",
      releaseVersion: "0.0.0",
      releaseStatus: "UPDATE_AVAILABLE",
      publication: { state: "ONLINE", previousOnlineVersion: "v0" },
    },
  });
  assert.deepStrictEqual(
    (
      await service.status("nexus", {
        tenant: "default",
        authData: { ...actor },
    httpRequest: { headers: { authorization: "Bearer operator-token" } },
      })
    ).allowedActions,
    ["INITIALIZE", "ROLLBACK", "RETIRE"],
    "An Online baseline with changed source must expose governed refresh without hiding recovery actions",
  );
  moduleInvocationHandler = async () => ({
    data: {
      readiness: "NOT_IMPORTED",
      releaseCode: "contentPack:nodicsDocumentation",
      releaseVersion: "0.16.5",
      releaseStatus: "INVALID_RELEASE",
    },
  });
  assert.deepStrictEqual(
    (
      await service.status("frameworkdocs", {
        tenant: "default",
        authData: { ...actor },
    httpRequest: { headers: { authorization: "Bearer operator-token" } },
      })
    ).allowedActions,
    [],
    "A same-version content-pack checksum conflict must not advertise initialize",
  );
  let readyCalls = [];
  moduleInvocationHandler = async (request) => {
    readyCalls.push(request);
    if (request.moduleName === "import") {
      return {
        data: {
          releases: [
            {
              releaseCode: "nexus.web:nexusCorporateMediaReferences",
              version: "0.0.0",
              status: "NOT_INSTALLED",
            },
          ],
        },
      };
    }
    return {
      data: {
        readiness: "READY",
        releaseCode: "nexus.web:nexusCorporateSite",
        releaseVersion: "0.0.7",
        releaseStatus: "CURRENT",
        publication: { state: "ONLINE" },
      },
    };
  };
  let readyButMissingSetup = await service.status("nexusneedssetup", {
    tenant: "default",
    authData: { ...actor },
    httpRequest: { headers: { authorization: "Bearer operator-token" } },
  });
  assert.deepStrictEqual(
    readyButMissingSetup.allowedActions,
    ["INITIALIZE", "RETIRE"],
    "An Online baseline with missing required setup data must still expose governed setup repair",
  );
  assert.strictEqual(
    readyButMissingSetup.preparation.status,
    "ACTION_REQUIRED",
  );
  assert.strictEqual(
    readyButMissingSetup.capability.businessStatus,
    "NEEDS_ATTENTION",
    "Online apps with required setup gaps must project a business capability attention state",
  );
  assert.strictEqual(
    readyButMissingSetup.capability.nextAction,
    "Prepare capability",
  );
  assert(
    readyButMissingSetup.capability.blockers.some(
      (blocker) =>
        blocker.code === "IMPORT_NOT_STARTED" &&
        blocker.repair &&
        blocker.repair.operation === "applicationInitialization.prepareCapability",
    ),
    "Prepare capability blockers must point at the setup-only governed operation",
  );
  assert(
    readyCalls.some(
      (call) =>
        call.moduleName === "import" && call.apiName === "/core/validate",
    ),
  );
  let setupInstalled = false;
  let prepareOnlyCalls = [];
  moduleInvocationHandler = async (request) => {
    prepareOnlyCalls.push(request);
    if (request.moduleName === "import" && request.methodName === "POST") {
      setupInstalled = true;
      return {
        data: {
          releases: request.requestBody.releaseCodes.map((code) => ({
            releaseCode: code,
            version: "0.0.0",
            status: "CURRENT",
          })),
        },
      };
    }
    if (request.moduleName === "import") {
      return {
        data: {
          releases: [
            {
              releaseCode: "nexus.web:nexusCorporateMediaReferences",
              version: "0.0.0",
              status: setupInstalled ? "CURRENT" : "NOT_INSTALLED",
            },
          ],
        },
      };
    }
    return {
      data: {
        readiness: "READY",
        releaseCode: "nexus.web:nexusCorporateSite",
        releaseVersion: "0.0.7",
        releaseStatus: "CURRENT",
        publication: { state: "ONLINE" },
      },
    };
  };
  const preparedOnly = await service.prepare("nexusneedssetup", {
    tenant: "default",
    requestId: "request-prepare-only",
    authData: { ...actor },
    httpRequest: { headers: { authorization: "Bearer operator-token" } },
  });
  assert.strictEqual(preparedOnly.preparation.status, "CURRENT");
  assert.strictEqual(
    preparedOnly.preparationOperation.operation,
    "applicationInitialization.prepareCapability",
  );
  assert.strictEqual(preparedOnly.preparationOperation.capabilityCode, "nexusneedssetup");
  assert.strictEqual(preparedOnly.preparationOperation.afterStatus, "CURRENT");
  assert.strictEqual(preparedOnly.preparationOperation.attempted, true);
  assert.strictEqual(preparedOnly.preparationOperation.stepCount, 1);
  assert.strictEqual(typeof preparedOnly.preparationOperation.changed, "boolean");
  assert(
    prepareOnlyCalls.some(
      (call) => call.moduleName === "import" && call.methodName === "POST",
    ),
    "Prepare-only operation must install required setup data",
  );
  assert(
    !prepareOnlyCalls.some(
      (call) =>
        call.moduleName === "cms" &&
        call.methodName === "POST" &&
        /\/initiate$/.test(call.apiName),
    ),
    "Prepare-only operation must not submit the publication approval request",
  );
  moduleInvocationHandler = async () => {
    let error = new Error("CMS baseline release qualification failed");
    error.code = "CMS_BASELINE_RELEASE_INVALID";
    error.responseCode = "409";
    throw error;
  };
  await assert.rejects(
    service.initiate("nexus", {
      tenant: "default",
      requestId: "request-2",
      authData: { ...actor },
    httpRequest: { headers: { authorization: "Bearer operator-token" } },
    }),
    (error) => {
      assert.strictEqual(error.code, "ERR_BOF_00085");
      assert.strictEqual(
        error.metadata.targetCode,
        "CMS_BASELINE_RELEASE_INVALID",
      );
      assert.strictEqual(
        error.metadata.targetMessage,
        "CMS baseline release qualification failed",
      );
      assert.strictEqual(error.metadata.targetResponseCode, "409");
      assert.strictEqual(
        error.message,
        "Application setup data is invalid or unavailable. Ask a developer to repair the configured baseline release before retrying.",
      );
      return true;
    },
  );
  moduleInvocationHandler = async () => {
    let error = new Error("Failed due to some internal error");
    error.code = "ERR_SYS_00000";
    error.responseCode = "500";
    error.remoteMessage = "Content-pack import is already running";
    error.remoteResponse = {
      code: "ERR_IMP_00003",
      message: "Content-pack import is already running",
    };
    throw error;
  };
  await assert.rejects(
    service.initiate("nexus", {
      tenant: "default",
      requestId: "request-running",
      authData: { ...actor },
    httpRequest: { headers: { authorization: "Bearer operator-token" } },
    }),
    (error) => {
      assert.strictEqual(error.code, "ERR_BOF_00085");
      assert.strictEqual(
        error.metadata.targetMessage,
        "Content-pack import is already running",
      );
      assert.strictEqual(
        error.message,
        "Content-pack import is already running",
      );
      assert.deepStrictEqual(error.causes, [
        {
          code: "ERR_IMP_00003",
          message: "Content-pack import is already running",
        },
      ]);
      return true;
    },
  );
  moduleInvocationHandler = async () => {
    throw new Error("Transport target returned an invalid release");
  };
  await assert.rejects(
    service.initiate("nexus", {
      tenant: "default",
      requestId: "request-3",
      authData: { ...actor },
    httpRequest: { headers: { authorization: "Bearer operator-token" } },
    }),
    (error) => {
      assert.strictEqual(error.code, "ERR_BOF_00085");
      assert.strictEqual(
        error.message,
        "Application setup data is invalid or unavailable. Ask a developer to repair the configured baseline release before retrying.",
      );
      assert.strictEqual(
        error.metadata.targetMessage,
        "Transport target returned an invalid release",
      );
      return true;
    },
  );
  console.log("BackOffice application initialization contract validated");
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
