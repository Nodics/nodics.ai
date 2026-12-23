/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module backoffice/test/backofficeRegistryService
 * @description Validates idempotent leases, safe discovery projection, expiry, deregistration, and invalid registration rejection.
 * @layer test
 * @owner backoffice
 * @override Project registry storage implementations must preserve these observed-state invariants.
 */
const assert = require("assert");
let serverEndpoints = {};

global.CONFIG = {
  get: (key) =>
    key === "backofficeRegistry"
      ? {
          uiComposition: require("../config/properties").backofficeRegistry.uiComposition,
          maxModulesPerRegistration: require("../config/properties").backofficeRegistry.maxModulesPerRegistration,
          leaseTtlMs: 20,
          operationalStateTtlMs: 30000,
          sweepIntervalMs: 1000,
          allowedSchemes: ["http", "https"],
          requireBoundServiceIdentity: true,
          store: {
            mode: "memory",
            moduleName: "backoffice",
            engineName: "redis",
            keyPrefix: "registry:lease:",
          },
          compatibility: {
            registryContractVersion: 1,
            minimumClientContractVersion: 0,
          },
          publicBootstrap: {
            enabled: true,
            contractVersion: 0,
            requiredModules: {
              profile: "profile",
              cms: { moduleName: "cms", server: "wcmsOnlineServer", runtimeRole: "ONLINE" },
            },
            optionalModules: { engagement: "engagementApi" },
            uiComposition: {
              site: "axisCmsSite",
              catalog: "axisContentCatalog",
              defaultPublicPage: "/login",
              defaultAuthenticatedPage: "/dashboard",
              locale: "en",
              channel: "web",
              fallbackMode: "STATIC_RECOVERY_SHELL",
            },
          },
          clientSafeMetadata: [
            "moduleName",
            "instanceId",
            "environment",
            "server",
            "node",
            "runtimeRole",
            "clientCallable",
            "endpoint",
            "state",
            "lastSeenAt",
            "backoffice",
          ],
        }
      : key === "servers"
        ? serverEndpoints
      : undefined,
};
let storeDefinition = require("../src/service/registry/defaultBackofficeRegistryStoreService");
let store = Object.assign({}, storeDefinition, { _instances: new Map() });
let contractService = require("../src/service/contract/defaultBackofficeContractService");
let auditEvents = [];
let discoveryAuthData = [];
let diagnosticsAuthData;
let availabilitySchedules = [];
global.SERVICE = {
  DefaultSecuredRequestPipelineService: require("../../../../nodics.foundation/modules/nRouter/src/service/request/defaultSecuredRequestPipelineService"),
  DefaultFunctionalModuleCatalogueService: {
    reconcileRuntimeBatch: () => Promise.resolve([]),
    buildLeaseFunctionalModuleIndex: (batch) => Object.fromEntries(
      (batch.registrations || []).map(item => [item.moduleName,
        item.functionalModule && item.functionalModule.identity || 'nodics.foundation']),
    ),
    reconcileActiveRuntimeLeases: () => Promise.resolve(0),
  },
  DefaultAxisExperiencePolicyService: {
    getEffective: () =>
      Promise.resolve({
        contractVersion: 0,
        screenLockEnabled: true,
        idleTimeoutSeconds: 900,
        recentNavigationLimit: 12,
        revision: 0,
        source: "DEFAULT",
      }),
  },
  DefaultBackofficeAdministrativeSecurityService: {
    validate: () => true,
    getAuditContext: () => ({ principalId: "operator" }),
    executeRefresh: (request, moduleName, executor) => executor(),
  },
  DefaultBackofficeRegistryStoreService: store,
  DefaultBackofficeContractService: contractService,
  DefaultBackofficeAuditService: {
    record: (event) => {
      auditEvents.push(event);
      return Promise.resolve(event);
    },
  },
  DefaultBackofficeOperationalReadinessService: {
    assess: () => ({
      state: "READY",
      checkedAt: "2026-07-27T00:00:00.000Z",
      alerts: [],
    }),
    publishAssessment: () => Promise.resolve(false),
    startupValidationWithEvidence: () => ({
      state: "READY",
      checkedAt: "2026-07-27T00:00:00.000Z",
      source: "backoffice.operationalReadiness",
      summary: { total: 0, errors: 0, warnings: 0, info: 0, dismissible: 0, acknowledged: 0 },
      bootstrapChecks: { total: 0, ready: 0, missing: 0, needsAttention: 0, checks: [] },
      findings: [],
    }),
    operationalReadinessReport: (request, context) => ({
      contractVersion: 1,
      state: "NEEDS_ATTENTION",
      checkedAt: "2026-07-27T00:00:00.000Z",
      source: "backoffice.operationalReadiness",
      summary: { total: 2, blockers: 1, READY: 1, NOT_EXPOSED: 1 },
      sections: [
        {
          key: "bootstrap",
          title: "Bootstrap and admin access",
          businessStatus: "READY",
          ownerModule: "backoffice",
          source: "BACKOFFICE_STARTUP_VALIDATION",
          route: "/dashboard",
          summary: { findingCount: (context.startupValidation.summary || {}).total },
          blockers: [],
          nextAction: "Startup validation is clear.",
        },
        {
          key: "imports",
          title: "Data import releases",
          businessStatus: "NOT_EXPOSED",
          ownerModule: "import",
          source: "NIMPORT_RELEASE_READINESS",
          route: "/operations/imports-exports",
          summary: { exposed: false },
          blockers: [{
            blockerCode: "IMPORTS_READINESS_NOT_EXPOSED",
            code: "IMPORTS_READINESS_NOT_EXPOSED",
            severity: "NEEDS_ATTENTION",
            ownerType: "import",
            source: "NIMPORT_RELEASE_READINESS",
            action: "Open Data Releases",
            message: "Data import releases does not yet expose a canonical BackOffice readiness section.",
            disabledReason: "Data import releases does not yet expose a canonical BackOffice readiness section.",
            repair: { available: false, operation: "import.exposeReadiness", action: "EXPOSE_READINESS_CONTRACT", eligibility: "NOT_AVAILABLE", label: "Open Data Releases" },
            suggestedAction: "Open Data Releases",
          }],
          nextAction: "Open Data Releases",
        },
      ],
    }),
  },
  DefaultBackofficeContractRepositoryService: {
    getOperationalDiagnostics: (request) => {
      diagnosticsAuthData = request && request.authData;
      return Promise.resolve({
        persistenceStatus: "AVAILABLE",
        pendingApprovals: 1,
        activeSelections: 2,
      });
    },
  },
  DefaultBackofficeAvailabilityService: {
    scheduleObservation: (registration) => {
      availabilitySchedules.push(registration.instanceId);
      return Promise.resolve(true);
    },
    observe: (registration) => {
      availabilitySchedules.push("refresh:" + registration.instanceId);
      return Promise.resolve(true);
    },
    getModuleAvailability: (instances) => ({
      state: "UP",
      activeInstances: instances.length,
      healthyInstances: instances.length,
      unavailableInstances: 0,
      unknownInstances: 0,
    }),
    getInstanceAvailability: (instanceId) =>
      instanceId === "runtime-1"
        ? {
            state: "UP",
            freshness: "FRESH",
            observedAt: "2026-07-27T00:00:00.000Z",
          }
        : {
            state: "UNKNOWN",
            freshness: "MISSING",
            reasonCode: "OBSERVATION_MISSING",
          },
    getDiagnostics: () => ({ trackedInstances: 1, inflight: 0, metrics: {} }),
    removeInstance: () => true,
  },
  DefaultBackofficeDiscoveryService: {
    isDiscoveryEligible: function (registration) {
      return require('../src/service/discovery/defaultBackofficeDiscoveryService').isDiscoveryEligible.call(
        { getConfiguration: () => ({ enabled: true }) }, registration);
    },
    scheduleDiscovery: (registration, authData) => {
      discoveryAuthData.push(authData);
      return Promise.resolve(true);
    },
    discover: (registration, document, authData) => {
      discoveryAuthData.push(authData);
      return Promise.resolve(true);
    },
    getSnapshot: (moduleName) =>
      moduleName === "cms"
        ? { moduleName: "cms", hash: "contract-hash", operations: [] }
        : undefined,
    getDiagnostics: () => ({ attempts: 1, successes: 1 }),
  },
  DefaultRuntimeRegistryResolverService: require("../../../../nodics.foundation/modules/nService/src/service/module/defaultRuntimeRegistryResolverService"),
  DefaultRouterService: {
    prepareUrl: ({ moduleName, connectionName }) => {
      const endpoints = {
        profile: "http://profile:3000/nodics/profile",
        cms: "http://cms:3040/nodics/cms",
        wcmsOnlineServer: "http://cms:3040/nodics/cms",
      };
      return endpoints[connectionName] || endpoints[moduleName] || "";
    },
  },
};
global.CLASSES = { NodicsError: class NodicsError extends Error {} };

const definition = require("../src/service/registry/defaultBackofficeRegistryService");
const service = Object.assign({}, definition, {
  _store: store,
  _metrics: {
    registrations: 0,
    renewals: 0,
    deregistrations: 0,
    expirations: 0,
    rejected: 0,
  },
  _sweepTimer: null,
});
SERVICE.DefaultBackofficeRegistryService = service;
SERVICE.DefaultBackofficeCapabilityRegistryService = require('../src/service/registry/defaultBackofficeCapabilityRegistryService');

async function run() {
  let registration = {
    moduleName: "cms",
    displayName: "Content Management",
    parentModule: "nodics.wcms",
    canonicalIdentity: "nodics.wcms/modules/cms",
    instanceId: "cms-1",
    endpoint: "http://cms:3040/nodics/cms",
    httpsEndpoint: "https://cms:3041/nodics/cms",
    version: "0.0.0",
    capabilities: ["router"],
    authorityClaims: [
      {
        kind: "schema",
        moduleName: "cms",
        claimName: "cmsPage",
        authorityContext: "wcms.content",
      },
    ],
    clientCallable: true,
    leaseTtlMs: 1000,
    backoffice: {
      enabled: true,
      capabilityId: "content-management",
      displayName: "Content",
      category: "content",
      contractVersion: 0,
      minimumClientContractVersion: 0,
      roles: ["UI_COMPOSITION_PROVIDER"],
      discovery: {
        openApiPath: "/nodics/system/v0/contract/openapi/internal",
        contractVersion: 0,
      },
      uiComposition: {
        site: "nodicsBackOffice",
        catalog: "nodicsBackOfficeContentCatalog",
        defaultPage: "backofficeDashboard",
        fallbackMode: "STATIC_RECOVERY_SHELL",
      },
      requiredPermissions: ["cms.backoffice.view"],
      navigation: [
        {
          id: "cms-sites",
          label: "Websites",
          route: "/content/websites",
          workbenchPresentation: {
            summary: "Manage websites, catalogs, and publishing readiness from one governed workspace.",
            defaultColumns: ["code", "name", "active"],
          },
          workbenchTarget: {
            moduleName: "cms",
            schemaName: "cmsDocumentationPublicationState",
            governanceService: "DefaultCmsDocumentationGovernanceService",
            validationRoute: "/documentation/governance/validate",
            publicationHandoffRoute: "/documentation/governance/publication-handoff",
          },
          lifecycleActions: [
            {
              id: "publish-site",
              label: "Publish site",
              intent: "PUBLISH",
              permission: "publish.lifecycle.create",
              summary: "Publish a CMS Site through the CMS-owned lifecycle.",
              targetStatuses: ["DRAFT"],
              featureState: "PREVIEW",
            },
          ],
        },
      ],
    },
  };
  let identity = {
    tokenType: "service",
    runtimeInstanceId: "cms-1",
      runtimeScope: { projectCode: "default", environmentCode: "kickoffLocal", serverCode: "wcmsOnlineServer", instanceCode: "cms-1", assignmentCode: "scope-cms-1" },
    modules: ["cms"],
    userGroups: ["serviceAccountUserGroup"],
  };
  for (const leaseTtlMs of [0, null, false, 1.5, "invalid"]) {
    await assert.rejects(service.register({ body: { ...registration, leaseTtlMs }, authData: identity }),
      /ERR_BOF_00000/);
  }
  const validConfiguration = service.getConfiguration;
  for (const allowedSchemes of ["https", null, []]) {
    service.getConfiguration = () => ({ ...validConfiguration.call(service), allowedSchemes });
    assert.equal(service.validateRegistration(registration), false);
  }
  service.getConfiguration = validConfiguration;
  let first = await service.register({
    _runtimeCoordinates: { runtimeRole: { code: "WCMS", publication: "ONLINE" } },
    body: registration,
    authData: identity,
  });
  assert.strictEqual(first.data.moduleName, "cms");
  assert.strictEqual(first.data.backoffice.capabilityId, "content-management");
  let resolvedOwner = await service.resolveRuntimeOwner({
    moduleName: "cms",
    targetAuthority: { server: "wcmsOnlineServer", publication: "ONLINE" },
  });
  assert.strictEqual(resolvedOwner.server, identity.runtimeScope.serverCode, "Signed deployment scope supplies canonical coordinates for direct registrations");
  const beforeRejection = store._instances.size;
  for (const coordinates of [{ project: 'unapproved' }, { environment: 'unapproved' }, { server: 'unapproved' }]) {
    await assert.rejects(service.register({ body: { ...registration, ...coordinates }, authData: identity }), /ERR_AUTH_00003/);
    await assert.rejects(service.registerBatch({ instanceId: registration.instanceId, registrations: [registration], ...coordinates }, identity), /ERR_BOF_00000/);
  }
  assert.strictEqual(store._instances.size, beforeRejection, "Rejected coordinates cannot write leases");
  await service.register({
    body: registration,
    authData: identity,
    _runtimeCoordinates: { environment: "kickoffLocal", server: "wcmsOnlineServer", node: "default", runtimeRole: { code: "WCMS", publication: "ONLINE" } },
  });
  resolvedOwner = await service.resolveRuntimeOwner({
    moduleName: "cms",
    targetAuthority: { server: "wcmsOnlineServer", publication: "ONLINE" },
  });
  assert.strictEqual(resolvedOwner.endpoint, registration.endpoint);
  assert.strictEqual(resolvedOwner.httpsEndpoint, registration.httpsEndpoint);
  assert.strictEqual(resolvedOwner.server, "wcmsOnlineServer");
  assert.strictEqual(resolvedOwner.authorityClaims[0].authorityKey, "schema:cms:cmsPage@wcms.content");
  assert.strictEqual(
    store._instances.size,
    1,
    "lease renewal must be idempotent",
  );
  let runtimeSnapshot = await service.runtimeRegistrySnapshot({ authData: { permissions: ["backoffice.registry.view"] } });
  assert.strictEqual(runtimeSnapshot.data.ownerCount, 1);
  assert.strictEqual(runtimeSnapshot.data.owners[0].moduleName, "cms");
  assert.strictEqual(runtimeSnapshot.data.owners[0].authorityClaims[0].authorityKey, "schema:cms:cmsPage@wcms.content");
  assert.strictEqual(runtimeSnapshot.data.owners[0].httpsEndpoint, registration.httpsEndpoint);
  const [normalizedOwner] = SERVICE.DefaultRuntimeRegistryResolverService.getSnapshot().owners;
  assert.strictEqual(normalizedOwner.moduleName, "cms");
  assert.strictEqual(normalizedOwner.httpsEndpoint, registration.httpsEndpoint);
  assert.strictEqual(service._metrics.renewals, 1);

  let list = await service.list({
    authData: { permissions: ["cms.backoffice.view", "publish.lifecycle.create"] },
  });
  assert.strictEqual(list.data.modules.cms.length, 1);
  assert.strictEqual(
    list.data.modules.cms[0].backoffice.navigation[0].lifecycleActions[0]
      .intent,
    "PUBLISH",
    "BackOffice registration must preserve bounded declarative lifecycle actions for Axis rendering",
  );
  assert.strictEqual(
    list.data.modules.cms[0].backoffice.navigation[0].workbenchPresentation.summary,
    "Manage websites, catalogs, and publishing readiness from one governed workspace.",
    "BackOffice registration must preserve bounded workbench summary text for Axis rendering",
  );
  assert.strictEqual(
    list.data.modules.cms[0].backoffice.navigation[0].workbenchTarget.validationRoute,
    "/documentation/governance/validate",
    "BackOffice registration must preserve bounded documentation governance route metadata",
  );
  const permission = "cms.backoffice.view";
  const granted = { permissions: [permission], apiKeyScopes: [permission] };
  const capability = { backoffice: { requiredPermissions: [permission] } };
  assert.equal(service.canDiscoverCapability(granted, capability), true);
  assert.equal(service.canDiscoverCapability({ ...granted, apiKeyScopes: [] }, capability), false);
  assert.equal(service.allowsPermissions({ permissions: ["*"], runtimeScope: {} }, [permission]), false);
  assert.equal(service.allowsPermissions({ permissions: [], userGroupPermissions: [permission] }, permission), false);
  let readonlyCatalogue = service.buildCatalogue(
    { cms: [{ backoffice: registration.backoffice }] },
    1,
    { permissions: ["cms.backoffice.view"] },
  );
  assert.deepStrictEqual(
    readonlyCatalogue.cms.navigation[0].lifecycleActions,
    [],
    "BackOffice catalogue must omit lifecycle actions outside the caller's permissions",
  );
  assert.strictEqual(
    (await service.list({ authData: { permissions: [] } })).data.modules.cms,
    undefined,
    "discovery must omit modules the caller is not authorized to use",
  );
  await assert.rejects(
    service.register({
    _runtimeCoordinates: { runtimeRole: { code: "WCMS", publication: "ONLINE" } },
      body: {
        moduleName: "cms",
        instanceId: "bad",
        endpoint: "file:///secret",
        clientCallable: true,
      },
      authData: {
        tokenType: "service",
        runtimeInstanceId: "bad",
      runtimeScope: { projectCode: "default", environmentCode: "kickoffLocal", serverCode: "platformServer", instanceCode: "bad", assignmentCode: "scope-bad" },
        modules: ["cms"],
      },
    }),
  );
  await assert.rejects(
    service.register({
    _runtimeCoordinates: { runtimeRole: { code: "WCMS", publication: "ONLINE" } },
      body: {
        moduleName: "cms",
        instanceId: "bad",
        endpoint: "https://user:secret@cms.example/nodics/cms",
        clientCallable: true,
      },
      authData: {
        tokenType: "service",
        runtimeInstanceId: "bad",
      runtimeScope: { projectCode: "default", environmentCode: "kickoffLocal", serverCode: "platformServer", instanceCode: "bad", assignmentCode: "scope-bad" },
        modules: ["cms"],
      },
    }),
    "registered endpoints must never contain credentials that public bootstrap could disclose",
  );
  await assert.rejects(
    service.register({
    _runtimeCoordinates: { runtimeRole: { code: "WCMS", publication: "ONLINE" } },
      body: registration,
      authData: {
        tokenType: "service",
        runtimeInstanceId: "other",
      runtimeScope: { projectCode: "default", environmentCode: "kickoffLocal", serverCode: "platformServer", instanceCode: "other", assignmentCode: "scope-other" },
        modules: ["cms"],
      },
    }),
  );

  await assert.rejects(
    service.deregister({
      params: { instanceId: "cms-1" },
      authData: {
        tokenType: "service",
        runtimeInstanceId: "other",
      runtimeScope: { projectCode: "default", environmentCode: "kickoffLocal", serverCode: "platformServer", instanceCode: "other", assignmentCode: "scope-other" },
      },
    }),
  );
  await service.deregister({
    params: { instanceId: "cms-1" },
    body: { moduleName: "cms" },
    authData: identity,
  });
  assert.strictEqual(store._instances.size, 0);

  await service.register({
    body: registration,
    authData: identity,
    _runtimeCoordinates: { environment: "kickoffLocal", server: "wcmsOnlineServer", node: "default", runtimeRole: { code: "WCMS", publication: "ONLINE" } },
  });
  let profileRegistration = {
    moduleName: "profile",
    displayName: "Profile and Identity",
    parentModule: "nodics.platform",
    canonicalIdentity: "nodics.platform/modules/profile",
    instanceId: "profile-1",
    endpoint: "http://profile:3000/nodics/profile",
    clientCallable: true,
    leaseTtlMs: 1000,
  };
  await service.register({
    _runtimeCoordinates: { runtimeRole: { code: "WCMS", publication: "ONLINE" } },
    body: profileRegistration,
    authData: {
      tokenType: "service",
      runtimeInstanceId: "profile-1",
      runtimeScope: { projectCode: "default", environmentCode: "kickoffLocal", serverCode: "platformServer", instanceCode: "profile-1", assignmentCode: "scope-profile-1" },
      modules: ["profile"],
      userGroups: ["serviceAccountUserGroup"],
    },
  });
  await service.register({
    _runtimeCoordinates: { runtimeRole: { code: "WCMS", publication: "ONLINE" } },
    body: {
      moduleName: "engagementApi",
      displayName: "Engagement API",
      parentModule: "nodics.engagement",
      canonicalIdentity: "nodics.engagement/modules/engagementApi",
      instanceId: "engagement-1",
      endpoint: "http://engagement:4340/nodics/engagement",
      clientCallable: true,
      leaseTtlMs: 1000,
    },
    authData: {
      tokenType: "service",
      runtimeInstanceId: "engagement-1",
      runtimeScope: { projectCode: "default", environmentCode: "kickoffLocal", serverCode: "platformServer", instanceCode: "engagement-1", assignmentCode: "scope-engagement-1" },
      modules: ["engagementApi"],
      userGroups: ["serviceAccountUserGroup"],
    },
  });
  await service.register({
    body: Object.assign({}, registration, {
      instanceId: "cms-staged-1",
      endpoint: "http://cms-staged:4312/nodics/cms",
      authorityClaims: [{
        kind: "schema",
        moduleName: "cms",
        claimName: "cmsPage",
        authorityContext: "wcms.content.staged",
      }],
    }),
    authData: Object.assign({}, identity, { runtimeInstanceId: "cms-staged-1", runtimeScope: { ...identity.runtimeScope, instanceCode: "cms-staged-1", serverCode: "wcmsStagedServer" } }),
    _runtimeCoordinates: { environment: "kickoffLocal", server: "wcmsStagedServer", node: "default", runtimeRole: { code: "WCMS", publication: "STAGED" } },
  });
  let publicBootstrap = await service.publicBootstrap({
    headers: { "x-nodics-client-contract-version": "1" },
  });
  assert.deepStrictEqual(publicBootstrap.data.endpoints, {
    profile: "http://profile:3000/nodics/profile",
    cms: "http://cms:3040/nodics/cms",
    engagement: "http://engagement:4340/nodics/engagement",
  });
  assert.deepStrictEqual(publicBootstrap.data.endpointRoles, { cms: "ONLINE" });
  const httpsBootstrap = await service.publicBootstrap({
    headers: { "x-nodics-client-contract-version": "1" },
    httpRequest: { secure: true },
  });
  assert.strictEqual(httpsBootstrap.data.endpoints.cms, registration.httpsEndpoint);
  assert.strictEqual(httpsBootstrap.data.endpoints.profile, publicBootstrap.data.endpoints.profile,
    "A receiver without an observed HTTPS listener retains its registered endpoint");
  serverEndpoints = { wcmsOnlineServer: { browserEndpoint: "https://axis-cms.example.com/" } };
  assert.strictEqual((await service.publicBootstrap({ headers: { "x-nodics-client-contract-version": "1" } })).data.endpoints.cms,
    "https://axis-cms.example.com/nodics/cms", "Owning server metadata may replace only the browser-facing origin");
  serverEndpoints = {};
  assert.strictEqual(publicBootstrap.data.uiComposition.site, "axisCmsSite");
  assert.strictEqual(
    service.clientEndpoint({ endpoint: registration.endpoint, httpsEndpoint: registration.httpsEndpoint }, {
      httpRequest: { secure: false, headers: { "x-forwarded-proto": "https" } },
    }),
    registration.endpoint,
    "An untrusted forwarding header does not select an HTTPS endpoint",
  );
  assert.strictEqual(
    JSON.stringify(publicBootstrap).includes("instanceId"),
    false,
    "public bootstrap must not disclose registry topology",
  );
  assert.strictEqual(
    JSON.stringify(publicBootstrap).includes("lastSeenAt"),
    false,
    "public bootstrap must not disclose lease metadata",
  );
  await assert.rejects(
    service.publicBootstrap({
      headers: { "x-nodics-client-contract-version": "2" },
    }),
  );
  store._instances.delete(JSON.stringify(["default", "kickoffLocal", "platformServer", "engagementApi", "engagement-1"]));
  store._instances.delete(JSON.stringify(["default", "kickoffLocal", "platformServer", "profile", "profile-1"]));
  store._instances.delete(JSON.stringify(["default", "kickoffLocal", "wcmsStagedServer", "cms", "cms-staged-1"]));
  const setupBootstrap = await service.publicBootstrap({
    headers: { "x-nodics-client-contract-version": "1" },
  });
  assert.deepStrictEqual(
    setupBootstrap.data.endpoints,
    {
      profile: "http://profile:3000/nodics/profile",
      cms: "http://cms:3040/nodics/cms",
    },
    "fresh bootstrap must use configured runtime endpoints until required leases register",
  );
  assert.deepStrictEqual(
    setupBootstrap.data.bootstrapState,
    {
      state: "SETUP_REQUIRED",
      moduleStates: { profile: "UNOBSERVED", cms: "UP" },
      missingRequiredModules: ["profile"],
    },
  );
  store._instances.get(JSON.stringify(["default", "kickoffLocal", "wcmsOnlineServer", "cms", "cms-1"])).expiresAt = Date.now() - 1;
  await service.expireStale();
  assert.strictEqual(store._instances.size, 0);
  assert.strictEqual(service._metrics.expirations, 1);

  let batch = await service.register({
    _runtimeCoordinates: { runtimeRole: { code: "WCMS", publication: "ONLINE" } },
    body: {
      instanceId: "runtime-1",
      environment: "local",
      server: "cms-server",
      node: "cms-node",
      runtimeRole: { code: "WCMS", publication: "ONLINE" },
      registrations: [
        {
          moduleName: "nodics.wcms",
          displayName: "Content",
          canonicalIdentity: "nodics.wcms",
          instanceId: "runtime-1",
          moduleKind: "group",
          clientCallable: false,
        },
        {
          moduleName: "cms",
          displayName: "Content Management",
          parentModule: "nodics.wcms",
          canonicalIdentity: "nodics.wcms/modules/cms",
          instanceId: "runtime-1",
          endpoint: "http://cms/nodics/cms",
          clientCallable: true,
          backoffice: registration.backoffice,
        },
        {
          moduleName: "nodics.process",
          displayName: "Business Process & Automation",
          canonicalIdentity: "nodics.process",
          instanceId: "runtime-1",
          moduleKind: "group",
          clientCallable: false,
        },
        {
          moduleName: "workflow",
          displayName: "Workflow",
          parentModule: "nodics.process",
          canonicalIdentity: "nodics.process/modules/workflow",
          instanceId: "runtime-1",
          clientCallable: false,
          capabilities: ["schema", "service", "router"],
        },
        {
          moduleName: "media",
          displayName: "Media Management",
          parentModule: "nodics.wcms",
          canonicalIdentity: "nodics.wcms/modules/media",
          instanceId: "runtime-1",
          clientCallable: false,
          capabilities: ["schema", "service"],
          backoffice: {
            enabled: true,
            capabilityId: "media-operations",
            displayName: "Media Operations",
            requiredPermissions: ["media.backoffice.read"],
            navigation: [
              {
                id: "media-operations",
                label: "Media Operations",
                requiredPermissions: ["media.backoffice.read"],
              },
              {
                id: "media-formats",
                parentId: "media-operations",
                label: "Media Formats",
                requiredPermissions: ["media.backoffice.read"],
                workbenchTarget: {
                  moduleName: "media",
                  schemaName: "mediaFormat",
                },
              },
            ],
          },
        },
      ],
    },
    authData: {
      tokenType: "service",
      runtimeInstanceId: "runtime-1",
      runtimeScope: { projectCode: "default", environmentCode: "local", serverCode: "cms-server", instanceCode: "runtime-1", assignmentCode: "scope-runtime-1" },
      modules: ["nodics.wcms", "cms", "nodics.process", "workflow", "media"],
      userGroups: ["serviceAccountUserGroup"],
    },
  });
  assert.strictEqual(batch.data.registeredModules, 5);
  assert.deepStrictEqual(
    {
      environment: store._instances.get(JSON.stringify(["default", "local", "cms-server", "cms", "runtime-1"])).environment,
      server: store._instances.get(JSON.stringify(["default", "local", "cms-server", "cms", "runtime-1"])).server,
      node: store._instances.get(JSON.stringify(["default", "local", "cms-server", "cms", "runtime-1"])).node,
    },
    { environment: "local", server: "cms-server", node: "cms-node" },
    "runtime coordinates must remain available for sanitized telemetry",
  );
  assert.deepStrictEqual(
    discoveryAuthData.slice(-2).map((authData) => authData.userGroups),
    [["serviceAccountUserGroup"], ["serviceAccountUserGroup"]],
    "batch discovery must preserve authenticated service groups",
  );
  assert(
    availabilitySchedules.includes("runtime-1"),
    "client-callable batch registration must schedule availability observation",
  );
  let adminList = await service.adminList({
    query: { environment: "local", state: "UP", limit: "10" },
  });
  assert.strictEqual(adminList.data.total, 5);
  assert.strictEqual(adminList.data.items[0].environments[0], "local");
  let cmsSummary = adminList.data.items.find(
    (item) => item.moduleName === "cms",
  );
  assert.strictEqual(cmsSummary.displayName, "Content Management");
  assert.strictEqual(cmsSummary.parentModule, "nodics.wcms");
  assert.strictEqual(cmsSummary.canonicalIdentity, "nodics.wcms/modules/cms");
  assert.deepStrictEqual(
    service.aggregateModuleAvailability([
      {
        availability: {
          state: "UP",
          activeInstances: 1,
          healthyInstances: 1,
          unavailableInstances: 0,
          unknownInstances: 0,
        },
      },
      {
        availability: {
          state: "UNAVAILABLE",
          activeInstances: 1,
          healthyInstances: 0,
          unavailableInstances: 1,
          unknownInstances: 0,
        },
      },
    ]),
    {
      state: "DEGRADED",
      activeInstances: 2,
      healthyInstances: 1,
      unavailableInstances: 1,
      unknownInstances: 0,
    },
    "group readiness must derive from observed non-group descendants",
  );
  await assert.rejects(() => service.adminList({ query: { limit: "101" } }));
  let adminDetail = await service.adminDetail({
    params: { moduleName: "cms" },
  });
  assert.strictEqual(adminDetail.data.displayName, "Content Management");
  assert.strictEqual(adminDetail.data.instances.length, 1);
  assert.deepStrictEqual(
    {
      environment: adminDetail.data.instances[0].environment,
      server: adminDetail.data.instances[0].server,
      node: adminDetail.data.instances[0].node,
    },
    { environment: "local", server: "cms-server", node: "cms-node" },
    "administrative detail must expose only the safe runtime coordinates required to distinguish instances",
  );
  assert.deepStrictEqual(
    adminDetail.data.instances[0].availability,
    {
      state: "UP",
      freshness: "FRESH",
      observedAt: "2026-07-27T00:00:00.000Z",
    },
    "administrative detail must merge sanitized instance readiness without exposing raw probe data",
  );
  let httpAdminDetail = await service.adminDetail({
    httpRequest: { params: { moduleName: "cms" } },
  });
  assert.strictEqual(
    httpAdminDetail.data.moduleName,
    "cms",
    "HTTP router path parameters must resolve through the wrapped request contract",
  );
  let refreshed = await service.refresh({
    params: { moduleName: "cms" },
    authData: { principalId: "operator" },
  });
  assert.strictEqual(refreshed.data.refreshedInstances, 1);
  assert(availabilitySchedules.includes("refresh:runtime-1"));
  await assert.rejects(() =>
    service.refresh({ params: { moduleName: "missing" }, authData: {} }),
  );
  list = await service.list({
    authData: { permissions: ["cms.backoffice.view"] },
  });
  assert.strictEqual(
    list.data.modules.workflow,
    undefined,
    "non-API modules must not appear in client discovery",
  );
  assert.strictEqual(
    list.data.modules.media,
    undefined,
    "BackOffice metadata modules must still require their own permissions",
  );
  list = await service.list({
    authData: { permissions: ["media.backoffice.read"] },
  });
  assert.strictEqual(
    list.data.modules.media[0].clientCallable,
    false,
    "schema-backed BackOffice modules must not be promoted to direct endpoint-callable modules",
  );
  assert.strictEqual(
    list.data.modules.media[0].endpoint,
    undefined,
    "schema-backed BackOffice modules must not expose invented endpoints",
  );
  assert.strictEqual(
    list.data.modules.media[0].backoffice.navigation[1].workbenchTarget.schemaName,
    "mediaFormat",
    "BackOffice-visible schema-backed modules should remain discoverable for Axis navigation",
  );
  let diagnostics = await service.diagnostics({
    authData: { userGroups: ["runtimeConfigAdminUserGroup"] },
  });
  assert.strictEqual(
    diagnostics.data.activeInstances,
    5,
    "diagnostics must retain all active module leases",
  );
  assert.strictEqual(diagnostics.data.runtimeRegistry.ownerCount, 1);
  assert.strictEqual(diagnostics.data.contracts.pendingApprovals, 1);
  assert.deepStrictEqual(diagnosticsAuthData.userGroups, [
    "runtimeConfigAdminUserGroup",
  ]);
  let bootstrap = await service.bootstrap({
    tenant: "default",
    authData: { permissions: ["cms.backoffice.view", "backoffice.registry.view"] },
    headers: { "x-nodics-client-contract-version": "1" },
  });
  assert.strictEqual(bootstrap.data.compatibility.registryContractVersion, 1);
  assert.strictEqual(bootstrap.data.compatibility.status, "DEGRADED");
  assert.strictEqual(
    bootstrap.data.catalogue.cms.compatibility.status,
    "DEGRADED",
  );
  assert.strictEqual(
    service.evaluateCompatibility(
      { contractVersion: 0, minimumClientContractVersion: 0 },
      1,
    ).status,
    "INCOMPATIBLE",
  );
  assert.strictEqual(
    service.evaluateCompatibility(
      { contractVersion: 0, minimumClientContractVersion: 0 },
      2,
    ).status,
    "COMPATIBLE",
  );
  assert.strictEqual(bootstrap.data.availability.cms.activeInstances, 1);
  assert.strictEqual(bootstrap.data.availability.cms.state, "UP");
  assert.strictEqual(
    bootstrap.data.catalogue.cms.contract.hash,
    "contract-hash",
  );
  assert.strictEqual(bootstrap.data.uiComposition.providerModule, "cms");
  assert.strictEqual(
    bootstrap.data.uiComposition.fallbackMode,
    "STATIC_RECOVERY_SHELL",
  );
  assert.strictEqual(bootstrap.data.axisPolicy.idleTimeoutSeconds, 900);
  assert.strictEqual(bootstrap.data.axisPolicy.recentNavigationLimit, 12);
  assert.strictEqual(bootstrap.data.startupValidation.state, "READY");
  assert.strictEqual(bootstrap.data.startupValidation.source, "backoffice.operationalReadiness");
  assert.strictEqual(bootstrap.data.operationalReadiness.state, "NEEDS_ATTENTION");
  assert(
    bootstrap.data.operationalReadiness.sections.some(section => section.key === "imports" && section.blockers[0].suggestedAction),
    "bootstrap must expose canonical readiness sections with blocker guidance",
  );
  assert(Array.isArray(bootstrap.data.documentationSources));
  assert.strictEqual(bootstrap.data.tenantCode, "default");
  assert.strictEqual(
    bootstrap.data.modules.workflow,
    undefined,
    "bootstrap must never expose modules that are not browser callable",
  );
  assert.strictEqual(
    bootstrap.data.catalogue.workflow,
    undefined,
    "bootstrap catalogue must contain only authorized BackOffice-discoverable modules",
  );
  assert.strictEqual(
    bootstrap.data.catalogue.media,
    undefined,
    "bootstrap catalogue must keep unauthorized BackOffice modules hidden",
  );
  let mediaBootstrap = await service.bootstrap({
    tenant: "default",
    authData: { permissions: ["media.backoffice.read"] },
    headers: { "x-nodics-client-contract-version": "1" },
  });
  assert.strictEqual(
    mediaBootstrap.data.catalogue.media.navigation[1].workbenchTarget.schemaName,
    "mediaFormat",
    "bootstrap must expose authorized schema-backed BackOffice navigation even when the owning module has no router",
  );
  assert.strictEqual(
    mediaBootstrap.data.modules.media[0].endpoint,
    undefined,
    "bootstrap must not invent HTTP endpoints for schema-backed BackOffice modules",
  );
  assert.strictEqual(
    JSON.stringify(bootstrap).includes("expiresAt"),
    false,
    "bootstrap must not expose internal lease-expiry state",
  );
  let navigationMetadata = {
    requiredPermissions: ["backoffice.registry.view"],
    navigation: [
      {
        id: "administration",
        requiredPermissions: ["system.schema.view"],
      },
      {
        id: "workbench",
        parentId: "administration",
        requiredPermissions: ["system.schema.view"],
      },
      { id: "registry", requiredPermissions: ["backoffice.registry.view"] },
      { id: "hidden", featureState: "HIDDEN" },
    ],
  };
  let authorizedCatalogue = service.buildCatalogue(
    {
      backoffice: [{ backoffice: navigationMetadata }],
    },
    1,
    {
      permissions: ["backoffice.registry.view", "system.schema.view"],
    },
  );
  assert.deepStrictEqual(
    authorizedCatalogue.backoffice.navigation.map((item) => item.id),
    ["administration", "workbench", "registry"],
    "bootstrap should retain every navigation item independently authorized for the employee",
  );
  let restrictedCatalogue = service.buildCatalogue(
    {
      backoffice: [{ backoffice: navigationMetadata }],
    },
    1,
    { permissions: ["backoffice.registry.view"] },
  );
  assert.deepStrictEqual(
    restrictedCatalogue.backoffice.navigation.map((item) => item.id),
    ["registry"],
    "bootstrap must remove unauthorized parents, their orphaned descendants, and hidden features",
  );
  let crossModuleCatalogue = service.buildCatalogue(
    {
      "nodics.wcms": [
        {
          backoffice: {
            navigation: [
              { id: "content-operations", label: "Content Operations" },
            ],
          },
        },
      ],
      media: [
        {
          backoffice: {
            navigation: [
              {
                id: "media-assets",
                label: "Media Assets",
                parentId: "content-operations",
                parentModuleName: "nodics.wcms",
              },
            ],
          },
        },
      ],
    },
    1,
    { permissions: [] },
  );
  assert.deepStrictEqual(
    crossModuleCatalogue.media.navigation.map((item) => item.id),
    ["media-assets"],
    "bootstrap must retain explicit cross-module children when their authorized parent is present",
  );
  let missingCrossModuleParentCatalogue = service.buildCatalogue(
    {
      media: [
        {
          backoffice: {
            navigation: [
              {
                id: "media-assets",
                label: "Media Assets",
                parentId: "content-operations",
                parentModuleName: "nodics.wcms",
              },
            ],
          },
        },
      ],
    },
    1,
    { permissions: [] },
  );
  assert.deepStrictEqual(
    missingCrossModuleParentCatalogue.media.navigation,
    [],
    "bootstrap must remove explicit cross-module children when their authorized parent is absent",
  );
  assert.deepStrictEqual(
    service
      .buildDocumentationSources(
        {
          backoffice: {
            documentation: [
              { id: "public-guide", label: "Guide", order: 1 },
              {
                id: "restricted-guide",
                label: "Restricted",
                order: 2,
                requiredPermissions: ["docs.private"],
              },
            ],
          },
        },
        { permissions: [] },
      )
      .map((item) => item.id),
    ["public-guide"],
    "documentation aggregation must permission-filter module-owned sources",
  );
  let documentationComposition = service.buildEffectiveNavigationComposition(
    {
      backoffice: {
        navigation: [
          {
            id: "documentation-dashboard",
            label: "Dashboard",
            route: "/docs",
            group: { id: "documentation", label: "Documentation", order: 1600 },
            featureState: "ACTIVE",
          },
          {
            id: "documentation-framework",
            label: "Framework",
            route: "/docs/framework",
            group: { id: "documentation", label: "Documentation", order: 1600 },
            featureState: "ACTIVE",
          },
          {
            id: "documentation-swaggers",
            label: "Swaggers",
            route: "/docs/swaggers",
            group: { id: "documentation", label: "Documentation", order: 1600 },
            featureState: "ACTIVE",
          },
        ],
      },
    },
    { backoffice: { state: "UP" } },
    { permissions: [] },
    {},
    {
      byRoute: {
        "/docs/framework": { ready: false },
        "/docs/swaggers": { ready: false },
      },
    },
  );
  assert.strictEqual(
    documentationComposition.navigation.find((item) => item.id === "documentation-dashboard").featureState,
    "ACTIVE",
    "documentation dashboard must remain reachable while documentation is being initialized",
  );
  assert(
    documentationComposition.navigation
      .filter((item) => item.route !== "/docs")
      .every((item) => item.featureState === "DISABLED"),
    "documentation product links must stay disabled until their publication source is Online-ready",
  );
  documentationComposition = service.buildEffectiveNavigationComposition(
    {
      backoffice: {
        navigation: [
          {
            id: "documentation-framework",
            label: "Framework",
            route: "/docs/framework",
            group: { id: "documentation", label: "Documentation", order: 1600 },
            featureState: "ACTIVE",
          },
        ],
      },
    },
    { backoffice: { state: "UP" } },
    { permissions: [] },
    {},
    { byRoute: { "/docs/framework": { ready: true } } },
  );
  assert.strictEqual(
    documentationComposition.navigation[0].featureState,
    "ACTIVE",
    "documentation product links must unlock once their publication source is Online-ready",
  );
  let governedWorkspaceRequest = {
    tenant: "compositionTenant",
    _projectCode: "compositionProject",
    authData: { enterpriseCode: "default" },
  };
  service.getNavigationCompositionState(governedWorkspaceRequest).published = {
    composition: {
      groups: [{ id: "profile", label: "Profile", order: 100 }],
      navigation: [
        {
          id: "enterprises",
          label: "Enterprises",
          route: "/profile/enterprises",
          moduleName: "profile",
          group: { id: "profile", label: "Profile", order: 100 },
          featureState: "ACTIVE",
        },
      ],
    },
  };
  let workspaceComposition = service.buildEffectiveNavigationComposition(
    {
      profile: {
        navigation: [
          {
            id: "enterprises",
            label: "Enterprises",
            route: "/profile/enterprises",
            group: { id: "profile", label: "Profile", order: 100 },
            featureState: "ACTIVE",
            backendWorkspace: {
              contractVersion: 0,
              title: "Enterprise and User Management",
              renderer: "axis.workspace.backend-operations",
              tabs: [{ id: "enterprises", label: "Enterprises", sections: [] }],
            },
          },
        ],
      },
    },
    { profile: { state: "UP" } },
    { permissions: [], enterpriseCode: "default" },
    governedWorkspaceRequest,
    {},
  );
  assert(
    workspaceComposition.navigation[0].backendWorkspace,
    "published navigation must inherit the module-owned backend workspace unless business metadata overrides it",
  );
  await assert.rejects(() =>
    Promise.resolve().then(() =>
      service.bootstrap({
        authData: { permissions: [] },
        headers: { "x-nodics-client-contract-version": "invalid" },
      }),
    ),
  );

  store.clear();
  let duplicateAuthorityRegistration = Object.assign({}, registration, {
    instanceId: "cms-authority-owner-1",
    leaseTtlMs: 10000,
    authorityClaims: [{
      kind: "schema",
      moduleName: "cms",
      claimName: "cmsPage",
      authorityContext: "wcms.duplicate",
    }],
  });
  await service.register({
    body: duplicateAuthorityRegistration,
    authData: {
      tokenType: "service",
      runtimeInstanceId: "cms-authority-owner-1",
      runtimeScope: { projectCode: "default", environmentCode: "kickoffLocal", serverCode: "authorityOwnerServer", instanceCode: "cms-authority-owner-1", assignmentCode: "scope-cms-authority-owner-1" },
      modules: ["cms"],
      userGroups: ["serviceAccountUserGroup"],
    },
    _runtimeCoordinates: { environment: "kickoffLocal", server: "authorityOwnerServer", node: "default", runtimeRole: { code: "WCMS", publication: "ONLINE" } },
  });
  await assert.rejects(() =>
    service.register({
      body: Object.assign({}, duplicateAuthorityRegistration, { instanceId: "cms-2" }),
      authData: {
        tokenType: "service",
        runtimeInstanceId: "cms-2",
      runtimeScope: { projectCode: "default", environmentCode: "kickoffLocal", serverCode: "otherWcmsServer", instanceCode: "cms-2", assignmentCode: "scope-cms-2" },
        modules: ["cms"],
        userGroups: ["serviceAccountUserGroup"],
      },
      _runtimeCoordinates: { environment: "kickoffLocal", server: "otherWcmsServer", node: "default", runtimeRole: { code: "WCMS", publication: "ONLINE" } },
    }),
    /ERR_BOF_00000/,
    "unrelated runtimes must not claim the same schema authority context",
  );

  assert(
    auditEvents.some(
      (event) => event.eventType === "backoffice.registry.registration",
    ),
  );

  let sharedStoreDefinition = require("../src/service/registry/defaultBackofficeRegistryStoreService");
  let sharedStore = Object.assign({}, sharedStoreDefinition, {
    _instances: new Map(),
  });
  let replicaOne = Object.assign({}, definition, {
    _store: sharedStore,
    _metrics: Object.assign({}, service._metrics),
  });
  let replicaTwo = Object.assign({}, definition, {
    _store: sharedStore,
    _metrics: Object.assign({}, service._metrics),
  });
  await replicaOne.register({ body: registration, authData: identity, _runtimeCoordinates: { runtimeRole: { code: "WCMS", publication: "ONLINE" } } });
  assert.strictEqual(
    (
      await replicaTwo.list({
        authData: { permissions: ["cms.backoffice.view"] },
      })
    ).data.modules.cms.length,
    1,
    "registry replicas must reconcile through the configured shared store contract",
  );
  console.log("BackOffice registry service validated");
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
