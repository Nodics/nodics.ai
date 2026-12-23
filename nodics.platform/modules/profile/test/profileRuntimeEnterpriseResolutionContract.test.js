/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics. Copyright (c) 2026. Governed by the root LICENSE. */
'use strict';
/**
 * @module profile/test/profileRuntimeEnterpriseResolutionContract
 * @description Exercises real nService, secured-route, Profile placement and generated ACL owners with
 *   isolated verification/persistence ports, not installed qualification.
 * @layer test
 * @owner profile
 * @override Extend the profile test fixtures and expectations when this owner contract changes.
 */
const test = require('node:test'), assert = require('node:assert/strict');
const foundation = '../../../..';
const provider = require(foundation + '/nodics.foundation/modules/nService/src/service/profile/defaultEnterpriseProviderService');
const moduleService = require(foundation + '/nodics.foundation/modules/nService/src/service/module/defaultModuleService');
const runtime = require(foundation + '/nodics.foundation/modules/nAuth/src/service/identity/defaultServiceTokenService');
const secured = require(foundation + '/nodics.foundation/modules/nRouter/src/service/request/defaultSecuredRequestPipelineService');
const publicPipeline = require(foundation + '/nodics.foundation/modules/nRouter/src/service/request/defaultNonSecuredRequestPipelineService');
const initializer = require(foundation + '/nodics.foundation/modules/nDatabase/database/src/service/procs/get/defaultModelsGetInitializerService');
const access = require(foundation + '/nodics.foundation/modules/nDatabase/database/src/service/schema/defaultSchemaAccessHandlerService');
const ownership = require(foundation + '/nodics.foundation/modules/nDatabase/database/src/service/access/defaultRecordOwnershipPolicyService');
const identity = require(foundation + '/nodics.foundation/modules/nAuth/src/service/identity/defaultIdentityGovernanceService');
const source = require('../src/service/enterprise/defaultEnterpriseService');
const approvalsOwner = require('../src/service/identity/defaultRuntimeCallerApprovalService');
const scopeGovernance = require('../src/service/identity/defaultPrincipalScopeGovernanceService');
const facade = require('../src/facade/enterprise/defaultEnterpriseFacade');
const controller = require('../src/controller/enterprise/defaultEnterpriseController');
const route = require('../src/router/routers').profile.loadDefaults.resolveRuntimeEnterprise;

function fixture(t) {
    const previous = Object.fromEntries(['CONFIG', 'SERVICE', 'FACADE', 'CLASSES', 'NODICS', 'UTILS'].map(key => [key, global[key]]));
    t.after(() => Object.assign(global, previous));
    const placement = { projectCode: 'reviewed-project', environmentCode: 'reviewed-local',
        serverCode: 'commerceServer', instanceCode: 'commerce-1' };
    const grant = { code: 'business-approval', scopeType: 'RUNTIME_ENTERPRISE_RESOLUTION',
        principalType: 'service', principalCode: 'apiAdmin', tenantCode: 'default', enterpriseCode: 'default',
        scopeCode: 'BUSINESS_ONLINE', permissionCode: 'profile.enterprise.search', inheritanceMode: 'DIRECT',
        effect: 'ALLOW', status: 'ACTIVE', active: true, runtimeScope: structuredClone(placement), revision: 1 };
    const grants = [grant];
    const policy = { ...require('../config/properties').profileRuntimeEnterpriseResolution };
    const auth = { tenant: 'default', entCode: 'default', principalType: 'service', tokenType: 'service', serviceId: 'apiAdmin',
        runtimeInstanceId: placement.instanceCode, runtimeScope: { ...placement,
            assignmentCode: runtime.runtimeDeploymentGrantCode(placement.environmentCode, placement.serverCode) },
        modules: ['profile'], userGroups: [], permissions: ['profile.enterprise.search'] };
    const enterprise = { code: 'BUSINESS_ONLINE', active: true, tenant: { code: 'default', active: true }, revision: 4, privateData: 'excluded' };
    const tenant = { code: 'default', active: true, revision: 2, properties: { privateData: 'excluded' } };
    const settings = { defaultTenant: 'default', profileModuleName: 'profile', runtimeRole: { code: 'COHOST', publication: 'OPERATIONAL' },
        profileRuntimeEnterpriseResolution: policy,
        identityGovernance: { systemAccessGroups: ['serviceAccountUserGroup'] },
        authSecurity: { internalToken: { runtimeAccessGroups: ['serviceAccountUserGroup'] } },
        accessPoints: { readAccessPoint: 1, fullAccessPoint: 10 },
        principalAuthorizationScopes: require('../config/properties').principalAuthorizationScopes,
        defaultAuthDetail: { entCode: 'default' } };
    const state = { reads: [], calls: [], authorities: 0, localProfile: true };
    global.CONFIG = { get: key => settings[key] };
    global.CLASSES = { NodicsError: class extends Error { constructor(code) { super(code); this.code = code; } } };
    global.UTILS = { isBlank: value => !value || typeof value === 'object' && !Object.keys(value).length };
    global.NODICS = { getEnvironmentName: () => placement.projectCode, isModuleActive: name => state.localProfile && name === 'profile',
        getSelectedEnvironmentName: () => placement.environmentCode, getServerState: () => 'started',
        getInternalAuthToken: selected => { assert.equal(selected, 'default'); return 'isolated-runtime-token'; } };
    global.SERVICE = { DefaultModuleService: { ...moduleService },
        DefaultServiceTokenService: runtime, DefaultSchemaAccessHandlerService: access,
        DefaultRuntimeCallerApprovalService: approvalsOwner,
        DefaultPrincipalScopeGovernanceService: scopeGovernance,
        DefaultRecordOwnershipPolicyService: ownership,
        DefaultIdentityGovernanceService: { ...identity, getSystemAuthData: function () {
            state.authorities++; return identity.getSystemAuthData.call(this);
        } },
        DefaultAuthorizationProviderService: { authorizeToken: async input => {
            assert.equal(input.authToken, 'isolated-runtime-token'); return { code: 'SUC_AUTH_00000', result: structuredClone(auth) };
        } },
        DefaultEnterpriseTenantProvisioningService: require('../src/service/enterprise/defaultEnterpriseTenantProvisioningService'),
        DefaultEnterpriseTeamAdministrationService: require('../src/service/enterprise/defaultEnterpriseTeamAdministrationService'),
        DefaultEnterpriseMembershipService: require('../src/service/enterprise/defaultEnterpriseMembershipService'),
        DefaultEnterpriseRegistrationService: require('../src/service/enterprise/defaultEnterpriseRegistrationService'),
        DefaultEnterpriseManagementService: require('../src/service/enterprise/defaultEnterpriseManagementService'),
        DefaultTenantProvisioningGuardService: require('../src/service/enterprise/defaultTenantProvisioningGuardService'),
        DefaultLoggerService: { runSensitiveOperation: (_request, action) => action() },
    };
    const generated = name => async input => {
        input.schemaModel = { moduleName: 'profile', schemaName: name,
            rawSchema: { accessGroups: require('../config/properties').schemaPolicies.profile.administrative.accessGroups } };
        await new Promise((resolve, reject) => initializer.checkAccess.call({ ...initializer, LOG: { debug() {} } }, input, {}, {
            nextSuccess: resolve, error: (_r, _s, error) => reject(error),
        }));
        state.reads.push(input);
        if (state.onRead) await state.onRead(input);
        const records = name === 'enterprise' ? [enterprise] : name === 'tenant' ? [tenant] : grants;
        const result = records.filter(row => Object.entries(input.query).every(([key, value]) => {
            const stored = key.split('.').reduce((entry, part) => entry?.[part], row);
            return (name === 'enterprise' && key === 'tenant' ? stored?.code ?? stored : stored) === value;
        }));
        return { code: 'SUC_FIND_00000', result: structuredClone(result) };
    };
    const owner = { ...source, get: generated('enterprise') };
    SERVICE.DefaultEnterpriseService = owner; SERVICE.DefaultTenantService = { get: generated('tenant') };
    SERVICE.DefaultPrincipalScopeAssignmentService = { get: generated('principalScopeAssignment') };
    global.FACADE = { DefaultEnterpriseFacade: facade };
    SERVICE.DefaultModuleService.invokeModule = async invocation => {
        state.calls.push(invocation);
        assert.equal(invocation.local, false); assert.equal(invocation.connectionName, undefined);
        assert.equal(invocation.moduleName, 'profile');
        assert.deepEqual(invocation.targetAuthority, { publication: 'OPERATIONAL' });
        assert.deepEqual(invocation.header, { 'x-enterprise-code': auth.entCode });
        assert.equal(invocation.authToken, 'isolated-runtime-token');
        assert.deepEqual(invocation.secureTransport, { required: true });
        assert.equal(invocation.followRedirects, false);
        const transport = moduleService.buildRuntimeRegistryRequest(invocation,
            { endpoint: 'http://profile-owner.test/nodics/profile', httpsEndpoint: 'https://profile-owner.test:4431/nodics/profile' },
            { ...invocation.header, ...moduleService.buildInternalAuthorizationHeader(invocation) });
        moduleService.assertSecureTransport(transport);
        assert.equal(new URL(transport.uri).origin, 'https://profile-owner.test:4431');
        assert.equal(transport.headers.Authorization, 'Bearer isolated-runtime-token');
        const request = { tenant: auth.tenant, entCode: auth.entCode, authData: structuredClone(auth), moduleName: 'profile', router: route,
            httpRequest: { body: structuredClone(transport.body), headers: transport.headers } };
        const previous = state.localProfile;
        state.localProfile = true;
        try {
            await new Promise((resolve, reject) => secured.checkAccess(request, {}, {
                nextSuccess: resolve, error: (_r, _s, error) => reject(error),
            }));
            return await controller.resolveRuntimeEnterprise(request);
        } finally { state.localProfile = previous; }
    };
    const request = () => ({ tenant: auth.tenant, entCode: auth.entCode, authData: structuredClone(auth),
        payload: { contractVersion: 1, enterpriseCode: enterprise.code } });
    return { owner, auth, grant, grants, placement, policy, settings, enterprise, tenant, state, request };
}

test('nService public namespace uses original group-free deployment through secured Profile and exact generated placement', async t => {
    const f = fixture(t), auth = structuredClone(f.auth);
    f.state.localProfile = false;
    const incoming = { entCode: f.enterprise.code, authData: { principalType: 'customer', loginId: 'original-buyer' },
        payload: { tenant: 'untrusted' } }, before = structuredClone(incoming);
    assert.deepEqual(await provider.loadEnterprise(incoming), { code: f.enterprise.code, active: true, tenant: { code: 'default', active: true } });
    assert.equal(f.state.calls.length, 1);
    assert.deepEqual(f.state.reads.map(request => request.schemaModel.schemaName),
        ['principalScopeAssignment', 'enterprise', 'tenant', 'enterprise', 'tenant', 'principalScopeAssignment']);
    assert.deepEqual(f.state.calls[0].requestBody, { contractVersion: 1, enterpriseCode: f.enterprise.code });
    assert.equal(f.state.calls[0].apiName, '/internal/enterprise/resolve');
    assert.equal(f.state.calls[0].request.authData.isSystem, undefined);
    assert.deepEqual(f.state.calls[0].request.authData.userGroups, []);
    assert(f.state.reads.every(r => r.tenant === 'default' && r.authData.isSystem === true && r.options.skipItemCache === true));
    assert.deepEqual(incoming, before); assert.deepEqual(f.auth, auth);
});

test('local Operational Profile uses its directory service without remote fallback', async t => {
    const f = fixture(t);
    NODICS.getInternalAuthToken = () => assert.fail('Local Profile read must not fetch a runtime credential');
    const incoming = { entCode: f.enterprise.code, authData: { principalType: 'customer' } };
    const before = structuredClone(incoming);
    assert.deepEqual(await provider.loadEnterprise(incoming), f.enterprise);
    assert.equal(f.state.calls.length, 0);
    assert.equal(f.state.reads.length, 1);
    assert.deepEqual(f.state.reads[0].options, {recursive:true, skipItemCache:true});
    assert(f.state.reads.every(r => r.options.skipItemCache === true));
    const [read] = f.state.reads;
    assert.deepEqual(read.query, { code: f.enterprise.code });
    assert.equal(read.tenant, f.auth.tenant);
    assert.equal(read.authData.isSystem, true);
    assert.deepEqual(incoming, before);
    delete SERVICE.DefaultEnterpriseService.get;
    await assert.rejects(provider.loadEnterprise(incoming));
    assert.equal(f.state.calls.length, 0);
});

test('strict runtime bootstrap enterprise lookup still refuses another business enterprise', async t => {
    const f = fixture(t);
    await assert.rejects(f.owner.getRuntimeEnterprise({ ...f.request(), entCode: f.enterprise.code }), { code: 'ERR_AUTH_00003' });
    assert.equal(f.state.reads.length, 0); assert.equal(f.state.authorities, 0);
});

test('invalid proofs and unmatched approvals refuse before Enterprise or Tenant reads', async t => {
    const mutations = {
        disabled: f => { f.policy.enabled = false; }, missingPolicy: f => { delete f.settings.profileRuntimeEnterpriseResolution; },
        publication: f => { f.settings.runtimeRole.publication = 'STAGED'; }, permission: f => { f.auth.permissions = []; },
        human: f => { f.auth.principalType = 'human'; f.auth.tokenType = 'access'; },
        anonymous: f => { f.auth.principalType = 'anonymous'; f.auth.tokenType = undefined; },
        system: f => { f.auth.isSystem = true; }, module: f => { f.auth.modules = []; },
        tenant: f => { f.auth.tenant = 'foreign'; }, deploymentEnterprise: f => { f.auth.entCode = 'foreign'; },
        alias: f => { f.auth.enterpriseCode = 'foreign'; }, staleInstance: f => { f.auth.runtimeInstanceId = 'foreign'; },
        foreignProject: f => { f.auth.runtimeScope.projectCode = 'foreign'; },
        foreignServer: f => { f.auth.runtimeScope.serverCode = 'foreign'; }, foreignAssignment: f => { f.auth.runtimeScope.assignmentCode = 'foreign'; },
        foreignEnvironment: f => { f.auth.runtimeScope.environmentCode = 'foreign'; },
        service: f => { f.auth.serviceId = 'foreign'; }, business: f => { f.grant.scopeCode = 'FOREIGN'; },
        duplicate: f => { f.grants.push(structuredClone(f.grant)); }, wildcard: f => { f.grant.scopeCode = '*'; },
        revoked: f => { f.grant.active = false; }, denied: f => { f.grant.effect = 'DENY'; },
        expired: f => { f.grant.effectiveTo = '2001-01-01T00:00:00Z'; },
        future: f => { f.grant.effectiveFrom = '3000-01-01T00:00:00Z'; },
        missing: f => { f.grants.length = 0; },
        legacy: f => { f.grants.length = 0; f.policy.callers = [f.grant]; },
    };
    for (const [name, mutate] of Object.entries(mutations)) await t.test(name, async t => {
        const f = fixture(t); mutate(f);
        await assert.rejects(f.owner.resolveRuntimeEnterprise(f.request()), { code: 'ERR_AUTH_00003' });
        assert(f.state.reads.every(read => read.schemaModel.schemaName === 'principalScopeAssignment'));
    });
});

test('caller body cannot supply tenant, arbitrary selectors or replacement authentication', async t => {
    const f = fixture(t);
    for (const extra of [{ tenant: 'foreign' }, { query: {} }, { authData: { isSystem: true } }, { options: {} }]) {
        const r = f.request(); Object.assign(r.payload, extra);
        await assert.rejects(f.owner.resolveRuntimeEnterprise(r), { code: 'ERR_AUTH_00003' });
    }
    const r = f.request(); r.enterpriseCode = f.enterprise.code;
    await assert.rejects(f.owner.resolveRuntimeEnterprise(r), { code: 'ERR_AUTH_00003' });
    assert.equal(f.state.reads.length, 0); assert.equal(f.state.authorities, 0);
});

test('inactive, missing, duplicate or changing placement and approval never become a tenant binding', async t => {
    for (const kind of ['enterpriseInactive', 'missingTenant', 'tenantInactive', 'drift', 'policyDrift', 'authDrift', 'selectorDrift',
        'revokedDuringRead', 'approvalRevisionDrift', 'failedEnvelope', 'duplicateTenant'])
        await t.test(kind, async t => {
            const f = fixture(t), r = f.request();
            if (kind === 'enterpriseInactive') f.enterprise.active = false;
            if (kind === 'missingTenant') f.enterprise.tenant.code = 'missing';
            if (kind === 'tenantInactive') f.tenant.active = false;
            if (kind === 'failedEnvelope') SERVICE.DefaultTenantService.get = async () => ({ code: 'ERR_FIND', result: [f.tenant] });
            if (kind === 'duplicateTenant') SERVICE.DefaultTenantService.get = async () => ({ code: 'SUC_FIND_00000', result: [f.tenant, f.tenant] });
            f.state.onRead = async () => {
                if (f.state.reads.length !== 3) return;
                if (kind === 'drift') f.enterprise.revision++;
                if (kind === 'revokedDuringRead') f.grant.status = 'INACTIVE';
                if (kind === 'approvalRevisionDrift') f.grant.revision++;
                if (kind === 'policyDrift') f.policy.enabled = false;
                if (kind === 'authDrift') r.authData.entCode = 'foreign';
                if (kind === 'selectorDrift') r.payload.enterpriseCode = 'FOREIGN';
            };
            await assert.rejects(f.owner.resolveRuntimeEnterprise(r));
        });
});

test('nService independently rejects malformed or overbroad remote owner placement', async t => {
    const f = fixture(t);
    f.state.localProfile = false;
    for (const result of [[], [{ code: 'FOREIGN', active: true, tenant: { code: 'default', active: true } }],
        [{ code: f.enterprise.code, active: true, tenant: { code: '*', active: true } }],
        [{ code: f.enterprise.code, active: true, tenant: { code: 'dedicated', active: true, properties: {} } }],
        [{ code: f.enterprise.code, active: false, tenant: { code: 'default', active: true } }]]) {
        SERVICE.DefaultModuleService.invokeModule = async () => ({ code: 'SUC_FIND_00000', result });
        await assert.rejects(provider.loadEnterprise({ entCode: f.enterprise.code }), { code: 'ERR_ENT_00000' });
    }
});


test("local ownership and explicit publication override physical role labels without bypassing admission", async t => {
  const f = fixture(t);
  SERVICE.DefaultRouterService = { getModuleServerConfig: () => ({ getOptions: () => ({ remoteOnly: true }) }) };
  await assert.rejects(f.owner.resolveRuntimeEnterprise(f.request()));
  assert.equal(f.state.reads.length, 0);
  SERVICE.DefaultRouterService = { getModuleServerConfig: () => ({ getOptions: () => ({ remoteOnly: false }) }) };
  for (const publication of [undefined, "STAGED", "ONLINE"]) {
    f.settings.runtimeRole.publication = publication;
    await assert.rejects(f.owner.resolveRuntimeEnterprise(f.request()));
  }
  f.settings.runtimeRole = { code: "UNRELATED_PHYSICAL_NAME", publication: "OPERATIONAL" };
  await f.owner.resolveRuntimeEnterprise(f.request());
});

test('new approvals and revocations apply without reloading the runtime for either tenant placement', async t => {
    for (const tenant of ['default', 'dedicated-tenant']) await t.test(tenant, async t => {
        const f = fixture(t);
        f.state.localProfile = false;
        f.enterprise.code = 'NEW_BUSINESS';
        f.enterprise.tenant = tenant;
        f.tenant.code = tenant;
        const config = structuredClone(f.settings);
        const incoming = { entCode: f.enterprise.code };
        await assert.rejects(provider.loadEnterprise(incoming), { code: 'ERR_AUTH_00003' });

        const newGrant = { ...structuredClone(f.grant), code: 'new-business-approval', scopeCode: f.enterprise.code };
        f.grants.push(newGrant);
        SERVICE.DefaultEnterpriseProviderService = provider;
        const pipeline = { ...publicPipeline, LOG: { debug() {}, error() {} } };
        await new Promise((resolve, reject) => pipeline.loadEnterprise(incoming, {}, {
            nextSuccess: resolve, error: (_request, _response, error) => reject(error),
        }));
        assert.equal(incoming.tenant, tenant);
        assert.deepEqual(incoming.enterprise, { code: 'NEW_BUSINESS', active: true, tenant: { code: tenant, active: true } });
        assert(f.state.calls.every(call => call.request.tenant === 'default' && call.header['x-enterprise-code'] === 'default'));
        assert.deepEqual(f.settings, config);

        newGrant.status = 'INACTIVE';
        await assert.rejects(provider.loadEnterprise(incoming), { code: 'ERR_AUTH_00003' });
    });
});

test('Profile Sample installers insert missing operation-specific approvals and preserve revocation', async t => {
    const selection = [
        ['RUNTIME_ENTERPRISE_RESOLUTION', 'RUNTIME_ENTERPRISE_LOOKUP', 'profile.enterprise.search', 'runtimeEnterpriseLookup.json', 'order'],
        ['RUNTIME_CUSTOMER_EVIDENCE', 'RUNTIME_CUSTOMER_EVIDENCE', 'profile.customer.reference.read', 'runtimeCustomerEvidence.json', 'eWaste'],
    ];
    for (const [scopeType, installer, permission, payload, callerModule] of selection)
        for (const mode of ['Sample', 'review']) await t.test(scopeType + ' via ' + mode, async t => {
        const f = fixture(t);
        f.grants.length = 0;
        const operator = { principalType: 'human', tokenType: 'access', loginId: 'platform-admin',
            tenant: 'default', entCode: 'default' };
        const request = { tenant: 'default', authData: operator, contribution: {
            dataType: 'sample', selectionPolicy: 'EXPLICIT', installer,
        } };
        SERVICE.DefaultIdentityCatalogueGovernanceService = {
            authorize: async (request, options) => {
                assert.equal(request.authData, operator);
                assert.deepEqual(options, { fullAccess: true });
            },
        };
        SERVICE.DefaultIdentityCatalogueService = { tenant: () => 'default',
            requirePermissions: async permissions => { assert.deepEqual(permissions, [permission]); },
        };
        SERVICE.DefaultDeploymentModuleOwnershipService = {
            operationCaller: (target, operation, publication) => {
                assert.equal(target, 'profile');
                assert.equal(operation.permission, permission);
                assert.equal(operation.key, '/internal/customer-evidence');
                assert.equal(publication, 'OPERATIONAL');
                return { caller: callerModule, placement: f.placement };
            },
            functionalModuleReceiver: (module, publication) => {
                assert.equal(module, callerModule);
                assert.equal(publication, 'OPERATIONAL');
                return { projectCode: f.placement.projectCode, environment: f.placement.environmentCode, server: f.placement.serverCode };
            },
            runtimePlacements: () => [{ ...f.placement, modules: ['profile', callerModule] }],
        };
        SERVICE.DefaultRuntimeAuthorizationService = require('../src/service/identity/defaultRuntimeAuthorizationService');
        SERVICE.DefaultDataReleaseService = { readContributionPayload: async (release, actualInstaller, file) => {
            assert.equal(release, request.contribution);
            assert.equal(actualInstaller, installer);
            assert.equal(file, payload);
            return { callerModule, principalCode: 'apiAdmin', enterprises: [f.enterprise.code] };
        } };
        SERVICE.DefaultPrincipalSecurityStampGovernanceService = {
            inventory: async (_service, tenant, query) => {
                assert.equal(tenant, 'default');
                if (query.code?.$in) return f.grants.filter(grant => query.code.$in.includes(grant.code));
                return f.grants.filter(grant => grant.code === query.code);
            },
        };
        SERVICE.DefaultPrincipalScopeAssignmentService.save = async input => {
            scopeGovernance.validateSave(input);
            await scopeGovernance.prepareScopeSave(input);
            assert(input.options.insertOnly);
            f.grants.push(structuredClone(input.model));
            return { code: 'SUC_SAVE_00000', result: structuredClone(input.model) };
        };

        await assert.rejects(approvalsOwner.installContribution({ ...request, authData: { principalType: 'service' } }));
        await assert.rejects(scopeGovernance.prepareScopeSave({ tenant: 'default', authData: {}, model: f.grant }));
        if (scopeType === 'RUNTIME_CUSTOMER_EVIDENCE') {
            const graph = SERVICE.DefaultDeploymentModuleOwnershipService;
            const original = graph.operationCaller;
            graph.operationCaller = () => undefined;
            await assert.rejects(approvalsOwner.preflightContribution(request), { code: 'ERR_AUTH_00003' });
            graph.operationCaller = () => ({ caller: callerModule, placement: { ...f.placement, serverCode: 'other' } });
            await assert.rejects(approvalsOwner.preflightContribution(request), { code: 'ERR_AUTH_00003' });
            graph.operationCaller = original;
            f.tenant.code = 'dedicated-tenant';
            f.enterprise.tenant.code = 'dedicated-tenant';
            await assert.rejects(approvalsOwner.preflightContribution(request), { code: 'ERR_AUTH_00003' });
            f.tenant.code = 'default';
            f.enterprise.tenant.code = 'default';
        }
        assert.deepEqual(await approvalsOwner.preflightContribution(request), { ready: true, approvals: 1, retained: 0 });
        assert.equal(f.grants.length, 0);
        const command = (action, preview) => approvalsOwner.reviewCaller({ tenant: 'default', authData: operator,
            httpRequest: { body: { action, enterpriseCode: f.enterprise.code, ...(preview && { preview }) } } },
        callerModule === 'order' ? 'lookup' : 'evidence');
        if (mode === 'review') {
            SERVICE.DefaultRuntimeReceiverApprovalService = require(foundation +
                '/nodics.foundation/modules/nAuth/src/service/identity/defaultRuntimeReceiverApprovalService');
            const { preview } = await command('enable');
            assert.match(preview, /^[a-f0-9]{64}$/);
            await assert.rejects(command('enable', '0'.repeat(64)));
            assert.equal(f.grants.length, 0);
            assert.deepEqual(await command('enable', preview), { saved: true });
            await assert.rejects(command('enable', preview));
        } else assert.deepEqual(await approvalsOwner.installContribution(request), { data: { added: 1, retained: 0 } });
        const created = f.grants[0];
        assert.deepEqual(created.runtimeScope, f.placement);
        assert.equal(created.scopeCode, f.enterprise.code);
        assert.equal(created.tenantCode, 'default');
        assert.equal(created.permissionCode, permission);
        assert.equal(created.scopeType, scopeType);
        f.auth.permissions = [permission];
        await approvalsOwner.requireApproval(scopeType, f.auth, f.enterprise.code);

        const edit = { tenant: 'default', authData: operator, query: { code: created.code } };
        await assert.rejects(scopeGovernance.validateUpdate({ ...edit, model: { scopeCode: 'OTHER' } }));
        await assert.rejects(scopeGovernance.validateUpdate({ ...edit, authData: {}, model: { status: 'INACTIVE' } }));
        await assert.rejects(scopeGovernance.prepareRuntimeScopeRemoval(edit));
        await scopeGovernance.validateUpdate({ ...edit, model: { status: 'INACTIVE' } });
        if (mode === 'review') {
            SERVICE.DefaultPrincipalScopeAssignmentService.update = async input => {
                assert.equal(input.query.code, created.code);
                await scopeGovernance.validateUpdate(input);
                Object.assign(created, input.model.$set);
                return { code: 'SUC_UPD_00000', result: { matchedCount: 1, modifiedCount: 1 } };
            };
            SERVICE.DefaultDeploymentModuleOwnershipService.operationCaller = () => undefined;
            const { preview } = await command('disable');
            assert.match(preview, /^[a-f0-9]{64}$/);
            assert.deepEqual(await command('disable', preview), { saved: true });
            assert.equal((await command('enable')).preview, undefined);
        } else created.status = 'INACTIVE';
        assert.deepEqual(await approvalsOwner.installContribution(request), { data: { added: 0, retained: 1 } });
        await assert.rejects(approvalsOwner.requireApproval(scopeType, f.auth, f.enterprise.code), { code: 'ERR_AUTH_00003' });
        assert.equal(scopeGovernance.resolveAssignments(f.auth, f.grants).scopeCount, 0);
    });
});
