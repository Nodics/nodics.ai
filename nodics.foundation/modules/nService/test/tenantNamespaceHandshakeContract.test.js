/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
/** @module nService/test/tenantNamespaceHandshakeContract @description Deferred proof-bound pre-provider and remote activation-race fixtures using memory only. @layer test @owner nService
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const assert = require("node:assert/strict");
const { test, beforeEach, afterEach } = require("node:test");
const handler = require("../src/service/enterprise/defaultEnterpriseHandlerService");
const listener = require("../src/service/enterprise/defaultEnterpriseUpdateListenerService");
let previous;
beforeEach(() => { previous = Object.fromEntries(["SERVICE", "CONFIG", "NODICS", "CLASSES", "UTILS", "ENUMS", "_"].map(key => [key, global[key]])); });
afterEach(() => { for (const [key, value] of Object.entries(previous)) if (value === undefined) delete global[key]; else global[key] = value; });
function fixture() {
  global._ = require("lodash");
  global.CLASSES = { NodicsError: class extends Error { constructor(code) { super(code); this.code = code; } } };
  const candidate = { scopeKey: "deployment_test", binding: { version: 1 } };
  const state = { order: [], opened: 0, invocation: undefined, active: [], tokens: {}, enterprises: {}, config: { tenantNamespace: {} } };
  global.CONFIG = {
    get: key => key === "defaultTenant" ? "default" : key === "database" ? state.config : key === "profile" ? { tenantProvisioning: { enabled: true } } : undefined,
    getProperties: () => ({}), setProperties: properties => { if (properties.database) state.config = properties.database; },
  };
  global.NODICS = { isModuleActive: () => false, getActiveModules: () => [],
    addInternalAuthToken: (tenant, token) => { state.tokens[tenant] = token; },
    getInternalAuthTokens: () => state.tokens, getActiveTenants: () => state.active,
    addActiveEnterprise: (code, tenant) => { state.enterprises[code] = tenant; },
    getTenantForEnterprise: code => state.enterprises[code],
    addActiveTenant: tenant => state.active.push(tenant), removeActiveTenant: tenant => { state.active = state.active.filter(code => code !== tenant); } };
  const record = { code: "tenant-a", active: true, properties: { database: { tenantNamespace: {},
    tenantNamespaceBindings: { [candidate.scopeKey]: candidate.binding } } } };
  global.SERVICE = {
    DefaultInternalAuthenticationProviderService: { fetchInternalAuthToken: async tenant => {
      state.order.push("proof:" + tenant); return { authToken: "retained-proof" };
    } },
    DefaultDatabaseConfigurationService: { buildTenantNamespaceBinding: () => { state.order.push("candidate"); return candidate; },
      assertTenantNamespaceBinding: () => state.order.push("pin-admitted"), getDatabaseActiveModules: () => ["profile"], getDatabaseConfiguration: () => true },
    DefaultLoggerService: { runSensitiveOperation: async (context, work) => { state.order.push("private"); return work(); } },
    DefaultModuleService: { invokeModule: async invocation => { state.invocation = invocation; state.order.push("handshake"); return record; } },
    DefaultDatabaseConnectionHandlerService: { createDatabaseConnection: async () => { state.opened++; state.order.push("provider"); } },
    DefaultDatabaseModelHandlerService: { buildModelsForTenant: async () => true },
  };
  return { state, record, owner: { ...handler } };
}
test("default-tenant retained proof and fixed private module command precede target provider admission", async () => {
  const f = fixture(); await f.owner.prepareEnterpriseTenant({ code: "enterprise-a", tenant: { code: "tenant-a", properties: {} } });
  assert.ok(f.state.order.indexOf("handshake") < f.state.order.indexOf("provider"));
  assert.ok(f.state.order.indexOf("pin-admitted") < f.state.order.indexOf("provider"));
  const command = f.state.invocation;
  assert.equal(command.tenant, "default"); assert.equal(command.authToken, "retained-proof");
  assert.equal(command.serviceName, "DefaultEnterpriseTenantProvisioningService"); assert.equal(command.operationName, "bindWithProof");
  assert.equal(command.apiName, "/internal/tenants/tenant-a/namespace-bindings"); assert.equal(command.methodName, "POST");
  assert.equal(command.maxAttempts, 1); assert.deepEqual(command.secureTransport, { required: true });
  assert.equal(command.followRedirects, false);
  assert.deepEqual(f.state.order.filter(item => item.startsWith("proof:")), ["proof:default", "proof:tenant-a"]);
  assert.deepEqual(Object.keys(f.state.tokens), ["tenant-a"]);
});

test("actual Init, Profile bootstrap, API-key provider and grants issue target proof for ordinary business transport", async () => {
  const f = fixture();
  const provider = require("../src/service/authentication/defaultInternalAuthenticationProviderService");
  const authentication = require("../../../../nodics.platform/modules/profile/src/service/authentication/defaultAuthenticationProviderService");
  const issuer = require("../../../../nodics.platform/modules/profile/src/service/authentication/defaultInternalAuthenticationProviderService");
  const authorization = require("../../../../nodics.platform/modules/profile/src/service/identity/defaultRuntimeAuthorizationService");
  const bootstrap = require("../../../../nodics.platform/modules/profile/src/service/identity/defaultMandatoryIdentityBootstrapService");
  const provisioning = require("../../../../nodics.platform/modules/profile/src/service/enterprise/defaultEnterpriseTenantProvisioningService");
  const employee = require("../../../../nodics.platform/modules/profile/src/service/employee/defaultEmployeeService");
  const apiKeys = require("../../nAuth/src/service/identity/defaultAPIKeyCredentialService");
  const serviceToken = require("../../nAuth/src/service/identity/defaultServiceTokenService");
  const releases = require("../../nData/nImport/import/src/service/release/defaultDataReleaseService");
  const authProperties = require("../../nAuth/config/properties");
  const importProperties = require("../../nData/nImport/import/config/properties");
  const profileProperties = require("../../../../nodics.platform/modules/profile/config/properties");
  const database = require("../../nDatabase/database/src/service/config/defaultDatabaseConfigurationService");
  global.UTILS = { ...global.UTILS,
    resolveInstalledSourceDescriptor: require("../../nConfig/src/utils/utils").resolveInstalledSourceDescriptor.bind(require("../../nConfig/src/utils/utils")) };
  global.ENUMS = { ContactType: Object.fromEntries(require("../../../../nodics.platform/modules/profile/src/utils/enums").ContactType.definition.map(key => [key, { key }])) };
  const provisioningPolicy = { ...profileProperties.profile.tenantProvisioning, enabled: true };
  const migration = profileProperties.identityGovernance.migration;
  const key = "fictional-runtime-proof-not-for-deployment-only";
  const scope = { projectCode: "test.project", environmentCode: "testLocal", serverCode: "platformServer", instanceCode: "platform-1",
    modules: ["profile"], permissions: ["auth.internal.token.read", provisioningPolicy.permission] };
  assert(scope.permissions.includes(provisioningPolicy.permission));
  let placement = scope;
  const setupKey = "a".repeat(64), setupHash = "b".repeat(64);
  const scopeKey = "deployment_" + require("node:crypto").createHash("sha256")
    .update(JSON.stringify([scope.projectCode, scope.environmentCode, scope.serverCode])).digest("hex");
  const stableScope = { projectCode: scope.projectCode, environmentCode: scope.environmentCode, serverCode: scope.serverCode };
  const candidate = { scopeKey, binding: { version: 1, scope: stableScope, modules: { profile: {} } } };
  f.record.properties.database = { ...database.createTenantNamespaceIntent("tenant-a").database,
    tenantNamespaceBindings: { [scopeKey]: candidate.binding } };
  f.record.properties.enterpriseProvisioning = { version: 1, enterpriseCode: "enterprise-a", setupRequestKey: setupKey,
    setupRequestHash: setupHash, deploymentScopes: { [scopeKey]: { scope: stableScope, modules: scope.modules } } };
  const tenantProperties = {};
  CONFIG.setProperties = (properties, tenant) => { tenantProperties[tenant] = properties; if (properties.database) f.state.config = properties.database; };
  const original = CONFIG.get;
  CONFIG.get = (name, tenant) => name === "defaultAuthDetail" ? { entCode: tenantProperties[tenant]?.defaultAuthDetail?.entCode || "platform", apiKey: key }
    : name === "profile" ? { tenantProvisioning: provisioningPolicy }
    : name === "apiExposure" ? { categories: { profileTenantProvisioning: { enabled: true } } }
    : name === "runtimeIdentity" ? { instanceCode: scope.instanceCode }
    : name === "authSecurity" ? { ...structuredClone(authProperties.authSecurity),
      bootstrapIdentity: require("../../../../nodics.platform/modules/profile/config/properties").authSecurity.bootstrapIdentity,
      internalToken: { ...authProperties.authSecurity.internalToken, maximumLifetimeSeconds: 300 },
      apiKey: { ...authProperties.authSecurity.apiKey, pepper: "fictional-test-pepper-not-for-deployment-only", requireScopes: true } }
    : name === "identityGovernance" ? { migration }
    : name === "bootstrapIdentity" ? { source: "environment", adminPassword: "offline-admin-password-long-unique", servicePassword: "offline-service-password-long-unique", serviceApiKey: "offline-service-api-key-long-unique-2026" }
    : name === "data" ? importProperties.data
    : name === "runtimeRole" ? { code: "PLATFORM", publication: "OPERATIONAL" }
    : name === "environment" ? { class: "LOCAL" } : original(name, tenant);
  Object.assign(NODICS, { isModuleActive: () => true, getActiveModules: () => scope.modules,
    getNodicsHome: () => require("node:path").resolve(__dirname, "../../.."),
    getCustomHome: () => require("node:path").resolve(__dirname, "../../../.."),
    getInternalAuthToken: tenant => f.state.tokens[tenant],
    getEnvironmentName: () => scope.projectCode, getSelectedEnvironmentName: () => scope.environmentCode,
    getServerName: () => scope.serverCode,
    getModule: name => name === "profile" ? { rawSchema: require("../../../../nodics.platform/modules/profile/src/schemas/schemas").profile } : undefined,
    getRawModule: name => name === "profile" ? { name, path: require("node:path").resolve(__dirname, "../../../../nodics.platform/modules/profile") } : undefined });
  let accountActive = true;
  const proofReads = [], issuedTenants = [];
  const assignmentCode = bootstrap.runtimeDeploymentGrantCode(scope.environmentCode, scope.serverCode);
  const approvals = new Map([["default", "platform"], ["tenant-a", "enterprise-a"]].map(([tenantCode, enterpriseCode]) =>
    [tenantCode, { _id: "approval-" + tenantCode, code: assignmentCode, scopeCode: assignmentCode,
      scopeType: "RUNTIME_DEPLOYMENT", principalType: "service", principalCode: "apiAdmin", inheritanceMode: "DIRECT",
      tenantCode, enterpriseCode, active: true, status: "ACTIVE", effect: "ALLOW", runtimeScope: scope }]));
  const native = { code: "apiAdmin", loginId: "apiAdmin", active: true, principalType: "service",
    enterpriseCode: "enterprise-a",
    userGroups: [], apiKeyScopes: scope.permissions, apiKeyHash: apiKeys.digest(key), apiKeyStatus: "active",
    identityMigrationVersion: require("../../../../nodics.platform/modules/profile/data/init-v001/records/identityBootstrap/preservedServiceEmployeeData").record1.identityMigrationVersion, password: "retained-target-reference" };
  const originalNative = structuredClone(native);
  const nativeUpdates = [];
  Object.assign(SERVICE.DefaultDatabaseConfigurationService, {
    createTenantNamespaceIntent: database.createTenantNamespaceIntent,
    buildTenantNamespaceBinding: () => { f.state.order.push("candidate"); return candidate; },
    validateTenantNamespaceBindingCandidate: (admitted, expected) => {
      assert.deepEqual(admitted, candidate);
      assert.deepEqual(expected, { tenantCode: "tenant-a", ...stableScope });
      return true;
    }
  });
  Object.assign(SERVICE, {
    DefaultEnterpriseService: { retrieveEnterprise: async code => {
      assert(["platform", "enterprise-a"].includes(code));
      return { code, active: true, tenant: { code: code === "platform" ? "default" : "tenant-a", active: true } };
    }, get: async request => ({ code: "SUC_FIND_00000", result: request.query.code === "enterprise-a"
      ? [{ code: "enterprise-a", active: true, tenant: "tenant-a", setupRequestKey: setupKey, setupRequestHash: setupHash }] : [] }) },
    DefaultTenantService: { get: async request => {
      assert.equal(request.options.skipItemCache, true);
      return { code: "SUC_FIND_00000", result: request.query.code === "tenant-a" ? [f.record] : [] };
    } },
    DefaultEnterpriseTeamAdministrationService: { readEnterpriseEnvelope: (service, request) => service.get(request) },
    DefaultTenantProvisioningGuardService: { invoke: (operation, request) => SERVICE.DefaultTenantService[operation](request) },
    DefaultAPIKeyCredentialService: apiKeys,
    DefaultEmployeeService: Object.assign(Object.create(employee), {
      get: async request => {
        if (request.query.apiKeyHash) {
          assert.equal(request.query.apiKeyHash === apiKeys.digest(key), true);
          proofReads.push(request.tenant);
          assert.equal(request.query.active, true);
          const result = request.tenant === "default"
            ? (accountActive ? [{ code: "apiAdmin", loginId: "apiAdmin", enterpriseCode: "platform",
                principalType: "service", active: true, authVersion: 2, apiKeyHash: apiKeys.digest(key),
                apiKeyStatus: "active", apiKeyScopes: scope.permissions }] : [])
            : [structuredClone(native)];
          return { code: "SUC_FIND_00000", count: result.length, result };
        }
        throw new Error("Startup must not repair service principals or administrators");
      },
      update: async request => {
        assert.equal(request.tenant, "tenant-a"); assert.deepEqual(request.query, { code: "apiAdmin" });
        assert.equal(Object.keys(request.model).some(name => /password|apiKeyHash|apiKeyPrefix|\$/.test(name)), false);
        nativeUpdates.push(request.tenant); Object.assign(native, request.model);
        return { code: "SUC_UPDATE_00000", result: { acknowledged: true, matchedCount: 1 } };
      },
    }),
    DefaultIdentityMigrationAuditService: { save: async () => { throw new Error("Read-only validation cannot emit a mutation audit"); } },
    DefaultPrincipalSecurityStampGovernanceService: require("../../../../nodics.platform/modules/profile/src/service/identity/defaultPrincipalSecurityStampGovernanceService"),
    DefaultPrincipalScopeGovernanceService: require("../../../../nodics.platform/modules/profile/src/service/identity/defaultPrincipalScopeGovernanceService"),
    DefaultAuthenticationProviderService: Object.assign(Object.create(authentication), { recordAuthEvent: async () => true }),
    DefaultSchemaAuthoringPolicyService: require("../../nDatabase/database/src/service/schema/defaultSchemaAuthoringPolicyService"),
    DefaultRuntimeAuthorizationService: authorization,
    DefaultIdentityGovernanceService: { getSystemAuthData: () => ({ isSystem: true }) },
    DefaultUserStateService: { findUserState: async request => {
      assert.equal(request.tenant, "tenant-a"); assert.equal(request.loginId, "admin");
      return { active: true, attempts: 0, locked: false };
    }, save: async () => { throw new Error("Current administrator state must not be rewritten"); } },
    DefaultDeploymentModuleOwnershipService: {runtimePlacements: () => [placement],
      runtimeTopology() { return this.runtimePlacements().map(row => ({ ...row, standardIntegrations: [] })); }},
    DefaultPrincipalScopeAssignmentService: { get: async request => {
      const row = approvals.get(request.tenant);
      const result = row ? [structuredClone(row)] : [];
      assert.equal(request.query.tenantCode, request.tenant);
      assert.equal(request.query.scopeType, "RUNTIME_DEPLOYMENT");
      return { code: "SUC_FIND_00000", result, count: result.length };
    } },
    DefaultAuthorizationProviderService: { authorizeToken: async ({ authToken }) => {
      assert.equal(authToken, "fictional-issued-runtime-proof-default");
      return { code: "SUC_AUTH_00000", result: { tenant: "default", entCode: "platform", serviceId: "apiAdmin",
        tokenType: "service", runtimeInstanceId: scope.instanceCode,
        modules: scope.modules, permissions: scope.permissions, runtimeScope: { ...stableScope, instanceCode: scope.instanceCode, assignmentCode } } };
    } },
    DefaultServiceTokenService: { requireRuntimePrincipal: serviceToken.requireRuntimePrincipal, issue: async options => {
      assert.deepEqual(options.userGroups, []);
      assert.equal(options.entCode, options.tenant === "default" ? "platform" : "enterprise-a");
      assert.equal(options.runtimeScope.assignmentCode, bootstrap.runtimeDeploymentGrantCode(scope.environmentCode,scope.serverCode));
      issuedTenants.push(options.tenant); return "fictional-issued-runtime-proof-" + options.tenant;
    } },
    DefaultEnterpriseTenantProvisioningService: Object.assign(Object.create(provisioning), {
      prepare: async enterprise => ({ ...f.record, code: enterprise.tenant.code }),
    }),
    DefaultMandatoryIdentityBootstrapService: bootstrap,
    DefaultDataReleaseService: Object.assign(Object.create(releases), {
      getInstallations: async () => [],
      preparePlan: async request => {
        assert.equal(request.tenant, "tenant-a"); assert.equal(request.releaseRequest.dataType, "init");
        assert(request.releaseRequest.releaseCodes.length > 0);
        f.state.order.push("init");
        return { tenant: request.tenant, releases: request.releaseRequest.releaseCodes.map(releaseCode => ({ releaseCode })) };
      },
      operationReleases: async () => [{ status: "CURRENT", version: "0.0.1", installedVersion: "0.0.1", installedChecksum: "retained", checksum: "retained" }],
      executePreparedPlan: async () => { throw new Error("Current Init must not replay"); },
    }),
  });
  // Route the retained proof through the Profile owner before opening target providers.
  SERVICE.DefaultModuleService.isLocalModuleActive = () => true;
  SERVICE.DefaultModuleService.invokeModule = async invocation => {
    assert.equal(invocation.tenant, "default"); assert.equal(invocation.operationName, "bindWithProof");
    f.state.order.push("handshake");
    return provisioning.bindWithProof(invocation.request);
  };
  SERVICE.DefaultInternalAuthenticationProviderService = Object.assign(Object.create(provider), { getInternalAuthToken: issuer.getInternalAuthToken });
  for (const release of SERVICE.DefaultDataReleaseService.discoverReleases("init"))
    assert.equal(release.invalidManifest, undefined, release.invalidReason);
  const enterprise = { code: "enterprise-a", active: true, tenant: { code: "tenant-a", active: true } };
  await f.owner.buildEnterprise([enterprise]);
  assert.deepEqual(proofReads, ["default", "tenant-a"]);
  assert.deepEqual(issuedTenants, ["default", "tenant-a"]);
  assert.deepEqual(Object.keys(f.state.tokens), ["tenant-a"]);
  const moduleTransport = require("../src/service/module/defaultModuleService");
  const headers = moduleTransport.buildInternalAuthorizationHeader({ requireInternalAuth: true, tenant: "tenant-a", moduleName: "commsApi" });
  assert.equal(headers.Authorization, "Bearer fictional-issued-runtime-proof-tenant-a");
  assert(f.state.order.indexOf("init") > f.state.order.indexOf("provider"));
  assert(!f.state.order.includes("administrator-inventory"));
  assert.deepEqual(nativeUpdates, []);
  assert.equal(native.principalType, "service");
  assert.equal(native.apiKeyHash === originalNative.apiKeyHash, true, "Target retained credentials are not rebound");
  assert.equal(native.password === originalNative.password, true, "Service reconciliation does not touch retained password references");
  assert.equal(f.owner.isEnterpriseRuntimeReady(enterprise), true);
  const targetApproval = approvals.get("tenant-a");
  approvals.delete("tenant-a");
  await assert.rejects(SERVICE.DefaultInternalAuthenticationProviderService.fetchInternalAuthToken("tenant-a"));
  provisioningPolicy.runtimeDeploymentBootstrapEnabled = false;
  await assert.rejects(SERVICE.DefaultInternalAuthenticationProviderService.fetchInternalAuthToken("tenant-a"));
  assert.equal(issuedTenants.length, 2, "Missing target approval refuses renewal at either setting");
  provisioningPolicy.runtimeDeploymentBootstrapEnabled = profileProperties.profile.tenantProvisioning.runtimeDeploymentBootstrapEnabled;
  approvals.set("tenant-a", targetApproval);
  const originalSnapshot = structuredClone(f.record.properties.enterpriseProvisioning);
  const originalProjectRoot = bootstrap.getProjectRoot;
  const originalProjection = bootstrap.readResolvedRuntimeDeployment;
  const extension = { ...scope, modules: [...scope.modules, "commsApi"] };
  const deployment = { properties: { runtimeIdentity: { instanceCode: scope.instanceCode, remoteModules: ["commsApi"] },
    profile: { tenantProvisioning: {
      runtimeDeploymentBootstrapEnabled: provisioningPolicy.runtimeDeploymentBootstrapEnabled,
      runtimeRemoteModuleExtensions: ["commsApi"],
    } } }, modules: ["profile"] };
  bootstrap.getProjectRoot = () => "/fictional/project";
  bootstrap.readResolvedRuntimeDeployment = () => deployment;
  try {
    await assert.rejects(provisioning.authorizeRuntimeBootstrapScope("tenant-a", extension),
      { code: "ERR_PROFILE_TENANT_PROVISIONING_HELD" }, "Configuration alone cannot replace the current authenticated grant");
    placement = extension;
    await assert.rejects(provisioning.authorizeRuntimeBootstrapScope("tenant-a", extension),
      { code: "ERR_PROFILE_TENANT_PROVISIONING_HELD" }, "Placement alone cannot extend the default grant");
    approvals.get("default").runtimeScope = extension;
    assert.equal(await provisioning.authorizeRuntimeBootstrapScope("tenant-a", extension), "enterprise-a");
    for (const denied of [[], ["differentModule"]]) {
      deployment.properties.profile.tenantProvisioning.runtimeRemoteModuleExtensions = denied;
      await assert.rejects(provisioning.authorizeRuntimeBootstrapScope("tenant-a", extension),
        { code: "ERR_PROFILE_TENANT_PROVISIONING_HELD" });
    }
    deployment.properties.profile.tenantProvisioning.runtimeRemoteModuleExtensions = ["commsApi"];
    deployment.modules.push("commsApi");
    await assert.rejects(provisioning.authorizeRuntimeBootstrapScope("tenant-a", extension),
      { code: "ERR_PROFILE_TENANT_PROVISIONING_HELD" }, "Active module growth is not a remote-only upgrade");
    deployment.modules.pop();
    deployment.properties.runtimeIdentity.remoteModules = [];
    await assert.rejects(provisioning.authorizeRuntimeBootstrapScope("tenant-a", extension),
      { code: "ERR_PROFILE_TENANT_PROVISIONING_HELD" });
    assert.deepEqual(f.record.properties.enterpriseProvisioning, originalSnapshot);
  } finally {
    placement = scope;
    approvals.get("default").runtimeScope = scope;
    bootstrap.getProjectRoot = originalProjectRoot;
    bootstrap.readResolvedRuntimeDeployment = originalProjection;
  }
  for (const unapproved of [{ ...scope, projectCode: "other.project" },
    { ...scope, modules: ["unapproved"] }, { ...scope, permissions: ["unapproved.execute"] }]) {
    await assert.rejects(provisioning.authorizeRuntimeBootstrapScope("tenant-a", unapproved), { code: "ERR_PROFILE_TENANT_PROVISIONING_HELD" });
  }
  const originalSetupHash = f.record.properties.enterpriseProvisioning.setupRequestHash;
  f.record.properties.enterpriseProvisioning.setupRequestHash = "c".repeat(64);
  await assert.rejects(provisioning.authorizeRuntimeBootstrapScope("tenant-a", scope), { code: "ERR_PROFILE_TENANT_PROVISIONING_HELD" });
  f.record.properties.enterpriseProvisioning.setupRequestHash = originalSetupHash;
  assert.equal(f.owner.isEnterpriseRuntimeReady({ ...enterprise, code: "another-enterprise" }), false);
  f.owner._tenantPreparations.set("tenant-a", Promise.resolve());
  assert.equal(f.owner.isEnterpriseRuntimeReady(enterprise), false);
  f.owner._tenantPreparations.delete("tenant-a");
  const pinGuard = SERVICE.DefaultDatabaseConfigurationService.assertTenantNamespaceBinding;
  SERVICE.DefaultDatabaseConfigurationService.assertTenantNamespaceBinding = () => { throw new Error("drift"); };
  assert.equal(f.owner.isEnterpriseRuntimeReady(enterprise), false);
  SERVICE.DefaultDatabaseConfigurationService.assertTenantNamespaceBinding = pinGuard;
  const opened = f.state.opened;
  const sourceApproval = approvals.get("default");
  approvals.delete("default");
  await assert.rejects(f.owner.prepareEnterpriseTenant(enterprise));
  assert.deepEqual(issuedTenants, ["default", "tenant-a"], "Absent approval cannot issue another default token");
  approvals.set("default", sourceApproval);
  assert.equal(f.state.opened, opened, "Missing default approval refuses before another provider admission");
  accountActive = false;
  await assert.rejects(SERVICE.DefaultInternalAuthenticationProviderService.fetchInternalAuthToken("default"));
  assert.equal(issuedTenants.length, 2, "Deactivated source credentials cannot issue renewed proof");
  await assert.rejects(provisioning.authorizeRuntimeBootstrapScope("tenant-a", scope), { code: "ERR_PROFILE_TENANT_PROVISIONING_HELD" });
  await assert.rejects(f.owner.prepareEnterpriseTenant(enterprise));
  assert.equal(f.state.opened, opened, "Revoked grant refuses before another provider admission");
  assert.equal(f.owner.isEnterpriseRuntimeReady(enterprise), false);
  native.active = false;
  await assert.rejects(SERVICE.DefaultInternalAuthenticationProviderService.fetchInternalAuthToken("tenant-a"));
  assert.equal(issuedTenants.length, 2, "Deactivated target credentials cannot issue renewed proof");
});

test("missing final target proof never marks a provisioned subject complete or substitutes a default token", async () => {
  for (const result of [undefined, {}, { authToken: "" }]) {
    const f = fixture();
    let calls = 0;
    SERVICE.DefaultInternalAuthenticationProviderService.fetchInternalAuthToken = async tenant => {
      assert.equal(tenant, calls === 0 ? "default" : "tenant-a");
      return ++calls === 1 ? { authToken: "namespace-proof" } : result;
    };
    const enterprise = { code: "enterprise-a", active: true, tenant: { code: "tenant-a", active: true } };
    await assert.rejects(f.owner.buildEnterprise([enterprise]), { code: "ERR_TNT_PROVISIONING_HELD" });
    assert.equal(f.state.opened, 1);
    assert.deepEqual(f.state.active, []);
    assert.deepEqual(f.state.tokens, {});
    assert.deepEqual(f.state.enterprises, {});
    assert.equal(f.owner.isEnterpriseRuntimeReady(enterprise), false);
  }
});

test("selected subject missing namespace evidence refuses before opening providers; legacy retains its own token realm", async () => {
  const f = fixture();
  f.state.config = {};
  await assert.rejects(f.owner.prepareEnterpriseTenant({ code: "enterprise-a", tenant: { code: "tenant-a" } }), { code: "ERR_TNT_PROVISIONING_HELD" });
  assert.equal(f.state.opened, 0); assert.deepEqual(f.state.active, []);
  const original = CONFIG.get;
  CONFIG.get = (key, tenant) => key === "profile" ? { tenantProvisioning: { enabled: false } } : original(key, tenant);
  await f.owner.buildEnterprise([{ code: "enterprise-a", active: true, tenant: { code: "tenant-a", active: true } }]);
  assert.equal(f.state.tokens["tenant-a"], "retained-proof");
  assert.equal(f.state.tokens.default, undefined);
  assert.equal(f.owner.isEnterpriseRuntimeReady({ code: "enterprise-a", tenant: "tenant-a" }), true);
});
test("failed or mismatched binding prevents all target provider calls and removes provisional activation", async () => {
  for (const response of [undefined, { code: "tenant-a", active: true, properties: {} }]) {
    const f = fixture(); SERVICE.DefaultModuleService.invokeModule = async () => response;
    await assert.rejects(f.owner.prepareEnterpriseTenant({ tenant: { code: "tenant-a", properties: {} } }));
    assert.equal(f.state.opened, 0); assert.deepEqual(f.state.active, []);
  }
});
test("remote enterprise event joins canonical in-flight preparation despite provisional active tenant", async () => {
  const f = fixture(); let finish, acknowledged = false;
  NODICS.getActiveTenants = () => ["tenant-a"];
  const enterprise = { code: "tenant-a", active: true, tenant: { code: "tenant-a", active: true,
    properties: { database: { tenantNamespace: { version: 1, mode: "DERIVED", tenantCode: "tenant-a" } } } } };
  SERVICE.DefaultEnterpriseHandlerService = { fetchEnterprise: async () => [enterprise], buildEnterprise: input => {
    assert.deepEqual(input, [enterprise]); return new Promise(resolve => { finish = resolve; });
  } };
  const owner = { ...listener, LOG: { debug() {}, error() {} } };
  const result = new Promise((resolve, reject) => owner.handleAddEnterprise({ data: { enterprise } }, (error, value) => {
    acknowledged = true; if (error) reject(error); else resolve(value);
  }));
  while (!finish) await new Promise(resolve => setImmediate(resolve));
  assert.equal(acknowledged, false); finish(true); assert.equal((await result).success, true);
});
test("local and remote startup request the same private proof-bound approved inventory, not auth.entCode-only discovery", async () => {
  const f = fixture();
  SERVICE.DefaultModuleService.invokeModule = async invocation => {
    f.state.invocation = invocation;
    return { code: "SUC_PRFL_00000", result: [
      { code: "platform", active: true, tenant: { code: "default", active: true } },
      { code: "tenant-a", active: true, tenant: { code: "tenant-a", active: true, properties: { database: { tenantNamespace: {} } } } },
    ] };
  };
  assert.equal((await f.owner.fetchEnterprise()).length, 2);
  assert.equal(f.state.invocation.operationName, "inventoryWithProof");
  assert.equal(f.state.invocation.apiName, "/internal/tenants/bootstrap");
  assert.equal(f.state.invocation.tenant, "default"); assert.equal(f.state.invocation.methodName, "GET");
  assert.equal(f.state.invocation.followRedirects, false);
  assert.deepEqual(f.state.invocation.secureTransport, { required: true });
});
test("unselected/default-only deployment uses existing proof-bound enterprise lookup over verified transport with only the signed enterprise permission", async () => {
  const f = fixture(); const original = CONFIG.get;
  CONFIG.get = key => key === "profile" ? { tenantProvisioning: { enabled: false } } : original(key);
  SERVICE.DefaultAuthorizationProviderService = { authorizeToken: async () => ({ code: "SUC_AUTH_00000",
    result: { tenant: "default", entCode: "platform", permissions: ["profile.enterprise.search"] } }) };
  SERVICE.DefaultModuleService.invokeModule = async invocation => {
    f.state.invocation = invocation; return { code: "SUC_FIND_00000", result: [{ code: "platform", active: true, tenant: { code: "default", active: true } }] };
  };
  assert.equal((await f.owner.fetchEnterprise()).length, 1);
  assert.equal(f.state.invocation.operationName, "getRuntimeEnterprise");
  assert.equal(f.state.invocation.apiName, "/enterprise/get"); assert.deepEqual(f.state.invocation.secureTransport, { required: true });
  assert.equal(f.state.invocation.followRedirects, false);
  assert.deepEqual(f.state.invocation.header, { "x-enterprise-code": "platform" });
});
test("selected inventory failure or wrong runtime grant rejects without falling back to ordinary enterprise lookup", async () => {
  const f = fixture(); const commands = [];
  SERVICE.DefaultModuleService.invokeModule = async invocation => { commands.push(invocation.operationName); throw new Error("unapproved grant"); };
  await assert.rejects(f.owner.fetchEnterprise(), { code: "ERR_TNT_PROVISIONING_HELD" });
  assert.deepEqual(commands, ["inventoryWithProof"]);
});

test("non-Profile consumers resolve held startup errors through the actual layered status loader and NodicsError", async () => {
  const f = fixture();
  const path = require("node:path");
  const foundation = path.resolve(__dirname, "../../..");
  const files = require("../../nConfig/src/service/defaultFilesLoaderService");
  const statusSource = require("../src/service/status/defaultStatusService");
  const selected = ["nCommon", "nService"];
  global.NODICS = {
    ...NODICS,
    getNodicsHome: () => foundation,
    getIndexedModules: () => new Map(selected.map((name, index) => [
      index, { name, path: path.join(foundation, "modules", name) },
    ])),
  };
  global.UTILS = {
    ...require("../../nConfig/src/utils/utils"),
    ...require("../../nCommon/src/utils/utils"),
  };
  const configGet = CONFIG.get;
  CONFIG.get = (key) => key === "defaultErrorCodes"
    ? { NodicsError: "ERR_SYS_00000" } : configGet(key);
  const status = { ...statusSource, statusMap: {} };
  SERVICE.DefaultFilesLoaderService = { ...files, LOG: { debug() {} } };
  SERVICE.DefaultStatusService = status;
  global.CLASSES = { NodicsError: require("../../nCommon/src/lib/nodicsError") };
  status.loadStatusDefinitions();
  assert.equal(Object.hasOwn(status.statusMap, "ERR_PROFILE_TENANT_PROVISIONING_HELD"), false);
  assert.equal(status.get("ERR_TNT_PROVISIONING_HELD").code, "409");
  const commands = [];
  SERVICE.DefaultModuleService.invokeModule = async (invocation) => {
    commands.push(invocation.operationName);
    throw new Error("private upstream credential details must not escape");
  };
  for (const operation of [
    () => f.owner.fetchEnterprise(),
    () => f.owner.pinTenantNamespace("tenant-a"),
  ]) {
    await assert.rejects(operation(), (error) => {
      assert.equal(error.code, "ERR_TNT_PROVISIONING_HELD");
      assert.equal(error.responseCode, "409");
      assert.equal(error.message, "Tenant provisioning is held pending owner review");
      assert(!error.message.includes("Invalid error code"));
      assert(!error.message.includes("private"));
      return true;
    });
  }
  assert.deepEqual(commands, ["inventoryWithProof", "bindWithProof"]);
  assert.equal(f.state.opened, 0);
});

test("startup rejects failed, ambiguous or contradictory Profile inventory and namespace receipts", async () => {
  const f = fixture();
  const entry = { code: "platform", active: true, tenant: { code: "default", active: true } };
  for (const data of [
    { code: "SUC_SYS_00000", result: [entry] },
    { code: "SUC_PRFL_00000", failed: true, result: [entry] },
    { code: "SUC_PRFL_00000", result: [entry], data: [entry] },
    { code: "SUC_PRFL_00000", result: [entry, { ...entry, tenant: { code: "another", active: true } }] },
  ]) {
    SERVICE.DefaultModuleService.invokeModule = async () => data;
    await assert.rejects(f.owner.fetchEnterprise(), { code: "ERR_TNT_PROVISIONING_HELD" });
  }
  for (const receipt of [
    { code: "SUC_PRFL_00000", result: f.record, error: "unconfirmed" },
    { code: "SUC_SYS_00000", result: f.record },
    { code: "SUC_PRFL_00000", result: f.record, data: f.record },
  ]) {
    SERVICE.DefaultModuleService.invokeModule = async () => receipt;
    await assert.rejects(f.owner.pinTenantNamespace("tenant-a"), { code: "ERR_TNT_PROVISIONING_HELD" });
  }
  SERVICE.DefaultModuleService.invokeModule = async () => ({ code: "SUC_PRFL_00000", result: f.record });
  assert.equal(await f.owner.pinTenantNamespace("tenant-a"), f.record);
  const get = CONFIG.get;
  CONFIG.get = key => key === "profile" ? { tenantProvisioning: { enabled: false } } : get(key);
  const auth = { code: "SUC_SYS_00000", result: { tenant: "default", entCode: "platform" } };
  SERVICE.DefaultAuthorizationProviderService = { authorizeToken: async () => ({ ...auth, failed: true }) };
  await assert.rejects(f.owner.fetchEnterprise(), { code: "ERR_TNT_PROVISIONING_HELD" });
  SERVICE.DefaultAuthorizationProviderService.authorizeToken = async () => auth;
  SERVICE.DefaultModuleService.invokeModule = async () => ({ code: "SUC_FIND_00000", result: [{ ...entry, code: "foreign" }] });
  await assert.rejects(f.owner.fetchEnterprise(), { code: "ERR_TNT_PROVISIONING_HELD" });
});

test("an identity-only event cannot retire a default, active, shared or reassigned tenant", async () => {
  const f = fixture(), calls = [];
  f.state.active.push("tenant-a");
  NODICS.removeInternalAuthToken = () => calls.push("token");
  SERVICE.DefaultTenantHandlerService = { removeTenants: () => calls.push("tenant") };
  const owner = { ...listener };
  const notice = { data: { enterprise: { code: "one", tenant: { code: "tenant-a" }, active: false } } };
  function deliver(event) {
    const results = [];
    owner.handleRemoveEnterprise(event, (error, ok) => results.push(error || ok));
    assert.equal(results.length, 1);
    return results[0];
  }
  for (const event of [undefined, {}, notice, {data:{enterprise:{code:"default",tenant:{code:"default"}}}}])
    assert.equal(deliver(event).code, "ERR_EVNT_00000");
  f.state.active.length = 0;
  f.state.enterprises.one = "tenant-a";
  assert.equal(deliver(notice).success, false);
  f.state.enterprises.one = "another";
  assert.equal(deliver(notice).success, true);
  assert.equal(f.state.enterprises.one,"another");
  assert.deepEqual(calls, []);
});
test("delayed activation cannot overwrite an assignment changed during preparation", async () => {
  const f = fixture();
  f.state.active.push("tenant-a");
  f.state.enterprises.one = "new";
  let reads=0;
  SERVICE.DefaultEnterpriseHandlerService = { ...handler, fetchEnterprise: async () => [{
    code:"one", active:true, tenant:{ code:++reads === 1 ? "tenant-a":"new", active:true }
  }] };
  const event={ data: { enterprise:{code:"one", active:true, tenant:{code:"tenant-a", active:true}} }};
  const replies=[];
  await listener.handleAddEnterprise(event, (err, value) => replies.push(err || value));
  assert.equal(reads,2);
  assert.equal(replies.length,1);
  assert.equal(replies[0].code, "ERR_EVNT_00000");
  assert.equal(f.state.enterprises.one, "new");
});

test("renewal retires only a twice-confirmed dedicated mapping and never reopens its providers", async () => {
  const f = fixture(), tenant = "tenant-a", code = "one";
  const issuer = require("../src/service/authentication/defaultInternalAuthenticationProviderService");
  const get = CONFIG.get;
  CONFIG.get = key => key === "authSecurity" ? { internalToken: { renewalConcurrency: 2 } } : get(key);
  f.state.active.push("default", tenant);
  Object.assign(f.state.tokens, { default: "authority", [tenant]: "previous" });
  f.state.enterprises[code] = tenant;
  NODICS.getActiveEnterprises = () => Object.keys(f.state.enterprises);
  NODICS.removeActiveEnterprise = name => delete f.state.enterprises[name];
  NODICS.removeInternalAuthToken = name => delete f.state.tokens[name];
  const authority = { code: "platform", active: true, tenant: { code: "default", active: true } };
  const item = { code, active: false, tenant: { code: tenant, active: true } };
  let responses = [];
  SERVICE.DefaultModuleService.invokeModule = async () => ({ code: "SUC_PRFL_00000", result: [authority, ...responses.shift()] });
  SERVICE.DefaultEnterpriseHandlerService = f.owner;
  responses = [[item]];
  assert.deepEqual(await f.owner.fetchEnterprise(), [authority]);
  responses = [[item], [{ ...item, active: true }]];
  assert.equal((await f.owner.reconcileRetirements([tenant])).size, 0);
  f.state.enterprises.shared = tenant;
  responses = [[item], [item]];
  assert.equal((await f.owner.reconcileRetirements([tenant])).size, 0);
  delete f.state.enterprises.shared;
  assert.equal(f.state.tokens[tenant], "previous");
  responses = [[item], [item]];
  const renewed = await issuer.refreshInternalAuthTokens.call(SERVICE.DefaultInternalAuthenticationProviderService);
  assert.deepEqual(renewed, ["default"]);
  assert.equal(f.state.tokens[tenant], undefined);
  assert.equal(f.state.enterprises[code], undefined);
  assert.deepEqual(f.state.active, ["default", tenant]);
  responses = [[item]];
  await assert.rejects(f.owner.buildEnterprise([{ ...item, active: true }]), { code: "ERR_TNT_PROVISIONING_HELD" });
  responses = [[{ ...item, active: true }], [item]];
  await assert.rejects(f.owner.buildEnterprise([{ ...item, active: true }]), { code: "ERR_TNT_PROVISIONING_HELD" });
  assert.equal(f.state.tokens[tenant], undefined);
  assert.equal(f.state.enterprises[code], undefined);
  responses = [[{ ...item, active: true }], [{ ...item, active: true }]];
  await f.owner.buildEnterprise([{ ...item, active: true }]);
  assert.equal(f.state.enterprises[code], tenant);
  assert.equal(f.state.tokens[tenant], "retained-proof");
  assert.equal(f.state.opened, 0);
});
