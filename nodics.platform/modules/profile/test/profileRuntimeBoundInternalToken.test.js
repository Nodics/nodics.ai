/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
/**
 * @module profile/test/profileRuntimeBoundInternalToken
 * @description Proves deployment-bound issuance and renewal through the actual Profile issuer and scope
 *   owner.
 * @layer test
 * @owner profile
 * @override Extend the profile test fixtures and expectations when this owner contract changes.
 */
const assert = require('node:assert/strict');
const { test } = require('node:test');
const authorization = require('../src/service/identity/defaultRuntimeAuthorizationService');
const issuer = require('../src/service/authentication/defaultInternalAuthenticationProviderService');
global.CLASSES = { NodicsError: class NodicsError extends Error { constructor(code, message) { super(message || code); this.code = code; } } };
const coordinates = { projectCode: 'warehouse.project', environmentCode: 'qa', serverCode: 'jobs', instanceCode: 'jobs-1' };
const permissions = ['auth.internal.token.read', 'backoffice.registry.register'];
const principal = { code: 'apiAdmin', loginId: 'apiAdmin', principalType: 'service', active: true,
    apiKeyStatus: 'active', apiKeyScopes: permissions, authVersion: 3 };
function fixture() {
    const placements = [{...coordinates, modules: ['profile', 'workflow']}];
    const issued = [];
    global.CONFIG = { get: key => key === 'defaultAuthDetail' ? {entCode: 'warehouse'} :
        require('../../../../nodics.foundation/modules/nAuth/config/properties')[key] };
    global.SERVICE = { DefaultRuntimeAuthorizationService: authorization,
        DefaultMandatoryIdentityBootstrapService: require('../src/service/identity/defaultMandatoryIdentityBootstrapService'),
        DefaultDeploymentModuleOwnershipService: {runtimePlacements: () => placements,
            runtimeTopology: () => placements.map(row => ({ ...row, standardIntegrations: [] }))},
        DefaultServiceTokenService: {issue: async options => {issued.push(options); return 'fixture';}} };
    const request = {tenant:'default', authData:{tenant:'default', entCode:'warehouse', person:structuredClone(principal),
        permissions: permissions.slice()}, headers:{'x-nodics-project':coordinates.projectCode,
        'x-nodics-environment':'qa','x-nodics-server':'jobs','x-nodics-runtime-instance':'jobs-1','x-nodics-modules':'workflow'}};
    const code = SERVICE.DefaultMandatoryIdentityBootstrapService.runtimeDeploymentGrantCode('qa', 'jobs');
    const grants = [{ code, scopeCode: code, scopeType: 'RUNTIME_DEPLOYMENT', principalType: 'service',
        principalCode: principal.code, tenantCode: 'default', enterpriseCode: 'warehouse', status: 'ACTIVE',
        effect: 'ALLOW', active: true, inheritanceMode: 'DIRECT',
        runtimeScope: { ...coordinates, modules: ['workflow'], permissions: permissions.slice(), independentPermissions: [permissions[1]] } }];
    SERVICE.DefaultPrincipalScopeGovernanceService = require('../src/service/identity/defaultPrincipalScopeGovernanceService');
    SERVICE.DefaultPrincipalScopeAssignmentService = {};
    SERVICE.DefaultPrincipalSecurityStampGovernanceService = { inventory: async () => structuredClone(grants) };
    return {request, placements, issued, grants};
}
test('moving a module requires a matching Profile grant for the destination on renewal', async () => {
    const {request, placements, issued, grants} = fixture();
    await issuer.getInternalAuthToken(request);
    placements[0].modules = ['profile'];
    placements.push({...coordinates, serverCode:'next', instanceCode:'next-1', modules:['workflow']});
    await assert.rejects(issuer.getInternalAuthToken(request));
    Object.assign(request.headers, {'x-nodics-server':'next','x-nodics-runtime-instance':'next-1'});
    await assert.rejects(issuer.getInternalAuthToken(request), { code: 'ERR_AUTH_00003' });
    const code = SERVICE.DefaultMandatoryIdentityBootstrapService.runtimeDeploymentGrantCode('qa', 'next');
    Object.assign(grants[0], { code, scopeCode: code });
    Object.assign(grants[0].runtimeScope, { serverCode: 'next', instanceCode: 'next-1' });
    await issuer.getInternalAuthToken(request);
    assert.equal(issued.length, 2);
    for (const token of issued) {
        assert.equal(token.serviceId, 'apiAdmin'); assert.deepEqual(token.permissions, permissions);
        assert.deepEqual(token.userGroups, []); assert.deepEqual(token.modules, ['workflow']);
        assert.equal(token.authVersion, 3);
    }
});
test('default renewal rejects missing, revoked, conflicting, expired and foreign grants', async () => {
    for (const mutate of [rows => rows.pop(), rows => rows.push(rows[0]), rows => rows[0].active = false,
        rows => rows[0].effect = 'DENY', rows => rows[0].status = 'INACTIVE', rows => rows[0].effectiveTo = new Date(0),
        rows => rows[0].enterpriseCode = 'other', rows => rows[0].runtimeScope.permissions = ['other']]) {
        const { request, grants, issued } = fixture();
        delete request.headers['x-nodics-modules'];
        request.headers['x-nodics-module-selection'] = 'approved';
        await issuer.getInternalAuthToken(request);
        mutate(grants);
        await assert.rejects(issuer.getInternalAuthToken(request), { code: 'ERR_AUTH_00003' });
        assert.equal(issued.length, 1);
    }
});
test('data-backed tenant issuance intersects the retained credential and current exact deployment approval', async () => {
    const {request, issued} = fixture();
    const get = CONFIG.get;
    CONFIG.get = (key, tenant) => key === 'profile' ? { tenantProvisioning: { enabled: true } } :
        key === 'database' && tenant === 'dedicated' ? { tenantNamespace: {} } : get(key, tenant);
    request.tenant = request.authData.tenant = 'dedicated';
    const code = SERVICE.DefaultMandatoryIdentityBootstrapService.runtimeDeploymentGrantCode(
        coordinates.environmentCode, coordinates.serverCode);
    let approved = [{
        scopeType: 'RUNTIME_DEPLOYMENT', scopeCode: code, code,
        principalType: 'service', principalCode: 'apiAdmin', tenantCode: 'dedicated', enterpriseCode: 'warehouse',
        active: true, status: 'ACTIVE', effect: 'ALLOW', inheritanceMode: 'DIRECT',
        effectiveTo: new Date(Date.now() + 20_000).toISOString(),
        runtimeScope: { ...coordinates, modules: ['workflow'], permissions: ['auth.internal.token.read'] },
    }];
    SERVICE.DefaultPrincipalScopeGovernanceService = require('../src/service/identity/defaultPrincipalScopeGovernanceService');
    SERVICE.DefaultPrincipalScopeAssignmentService = {};
    SERVICE.DefaultPrincipalSecurityStampGovernanceService = {
        inventory: async (service, tenant, query) => {
            assert.equal(service, SERVICE.DefaultPrincipalScopeAssignmentService);
            assert.equal(tenant, 'dedicated');
            assert.equal(query.tenantCode, tenant);
            assert.equal(query['runtimeScope.instanceCode'], coordinates.instanceCode);
            return approved;
        },
    };
    SERVICE.DefaultEnterpriseTenantProvisioningService = {
        requireBoundRuntimeApproval: async (...args) => {
            const result = await authorization.approvedDeployment(...args);
            if (!result) authorization.deny();
            return result;
        },
    };
    await issuer.getInternalAuthToken(request);
    assert.deepEqual(issued[0].permissions, ['auth.internal.token.read']);
    assert(issued[0].tokenLife <= 20);
    const [record] = approved;
    const owned = { ...request, headers: { ...request.headers, 'x-nodics-module-selection': 'approved' } };
    await assert.rejects(issuer.getInternalAuthToken(owned));
    delete owned.headers['x-nodics-modules'];
    await issuer.getInternalAuthToken(owned);
    assert.deepEqual(issued.at(-1).modules, ['workflow']);
    assert.deepEqual(issued.at(-1).permissions, ['auth.internal.token.read']);
    await assert.rejects(issuer.getInternalAuthToken({ ...owned, headers: { ...owned.headers, 'x-nodics-module-selection': '*' } }));
    for (const records of [[], [record, record], [{ ...record, effect: 'DENY' }],
        [{ ...record, active: false }], [{ ...record, effectiveTo: new Date(0).toISOString() }],
        [{ ...record, tenantCode: 'foreign' }], [{ ...record, code: 'foreign', scopeCode: 'foreign' }],
        [{ ...record, runtimeScope: { ...record.runtimeScope, modules: ['profile'] } }]]) {
        approved = records;
        await assert.rejects(issuer.getInternalAuthToken(request), { code: 'ERR_AUTH_00003' });
        if (records.length === 1 && records[0].runtimeScope.modules[0] === 'profile') {
            await issuer.getInternalAuthToken(owned);
            assert.deepEqual(issued.at(-1).modules, ['profile']);
        } else await assert.rejects(issuer.getInternalAuthToken(owned), { code: 'ERR_AUTH_00003' });
    }
    assert.equal(issued.length, 3);
    const transport = require('../../../../nodics.foundation/modules/nService/src/service/authentication/defaultInternalAuthenticationProviderService');
    const provider = { ...transport, ...issuer };
    const originalGet = CONFIG.get;
    CONFIG.get = (key, tenant) => key === 'runtimeIdentity' ? { instanceCode: coordinates.instanceCode } :
        key === 'defaultAuthDetail' ? { apiKey: 'only-in-this-test', entCode: 'warehouse' } :
        key === 'profileModuleName' ? 'profile' : originalGet(key, tenant);
    global.NODICS = { getActiveModules: () => ['profile', 'workflow'], getServerName: () => coordinates.serverCode,
        getSelectedEnvironmentName: () => coordinates.environmentCode, getEnvironmentName: () => coordinates.projectCode };
    let remote = false;
    SERVICE.DefaultAuthenticationProviderService = { authenticateAPIKey: async input => {
        assert.equal(input.apiKey, 'only-in-this-test');
        return { person: { ...principal, userGroupPermissions: [] }, tenant: 'dedicated', enterprise: { code: 'warehouse' } };
    } };
    SERVICE.DefaultModuleService = { isLocalModuleActive: () => !remote, buildRequest: input => input, fetch: async call => {
        assert.equal(call.secureTransport.required, true);
        assert.equal(call.followRedirects, false);
        assert.equal(call.apiName, '/auth/token/dedicated');
        assert.equal(call.header['x-nodics-modules'], undefined);
        assert.equal(call.header['x-nodics-module-selection'], 'approved');
        const proof = await SERVICE.DefaultAuthenticationProviderService.authenticateAPIKey({ apiKey: call.header['x-api-key'] });
        return issuer.getInternalAuthToken({ tenant: proof.tenant, headers: call.header, authData: { ...request.authData, person: proof.person } });
    } };
    for (remote of [false, true]) {
        await provider.fetchInternalAuthToken('dedicated');
        assert.deepEqual(issued.at(-1).modules, ['profile']);
        assert.deepEqual(issued.at(-1).permissions, ['auth.internal.token.read']);
    }
    approved[0].active = false;
    for (remote of [false, true]) await assert.rejects(provider.fetchInternalAuthToken('dedicated'));
    assert.equal(issued.length, 5);
});
test('issuance rejects foreign proof, personas, bearer re-issuance, wildcard and invalid placement', async () => {
    for (const mutate of [r=>r.tenant='foreign', r=>r.authData.entCode='foreign', r=>r.authData.person.enterpriseCode='foreign', r=>r.authData.person.loginId='another',
        r=>r.authData.person.principalType='human', r=>r.authData.person.active=false, r=>r.authData.person.apiKeyStatus='revoked',
        r=>r.authData.person.apiKeyExpiresAt=new Date(0), r=>r.authData.person.apiKeyScopes=[], r=>r.authData.tokenType='service', r=>r.authData.permissions.push('*'),
        r=>r.headers['x-nodics-project']='other',r=>r.headers['x-nodics-runtime-instance']='other',
        r=>r.headers['x-nodics-modules']='workflow,workflow', r=>r.headers['x-nodics-modules']='alien']) {
        const {request,issued}=fixture(); mutate(request);
        await assert.rejects(issuer.getInternalAuthToken(request),{code:'ERR_AUTH_00003'});assert.equal(issued.length,0);
    }
});
test('startup and renewal use the same authenticated account for local and remote Profile ownership', async () => {
    const {placements, issued} = fixture();
    const transport = require('../../../../nodics.foundation/modules/nService/src/service/authentication/defaultInternalAuthenticationProviderService');
    const policy = require('../../../../nodics.foundation/modules/nAuth/config/properties');
    global.CONFIG = {get: key => ({...policy, defaultAuthDetail:{entCode:'warehouse',apiKey:'fixture-only'},
        runtimeIdentity:{instanceCode:'jobs-1'}, profileModuleName:'profile'})[key]};
    global.NODICS = {getActiveModules:()=>['workflow'],getServerName:()=> 'jobs',getSelectedEnvironmentName:()=> 'qa',
        getEnvironmentName:()=>coordinates.projectCode};
    let remote = false, authenticatedTenant = 'default', proofs = 0;
    SERVICE.DefaultAuthenticationProviderService = {authenticateAPIKey:async input => {
        assert.equal(input.apiKey,'fixture-only'); proofs++;
        return {person:{...principal,userGroupPermissions:['group.permission']},tenant:authenticatedTenant,enterprise:{code:'warehouse'}};
    }};
    SERVICE.DefaultModuleService = {isLocalModuleActive:()=>!remote,buildRequest:input=>input,fetch:async call=>{
        const proof=await SERVICE.DefaultAuthenticationProviderService.authenticateAPIKey({apiKey:call.header['x-api-key']});
        return issuer.getInternalAuthToken({tenant:'default',headers:call.header,authData:{person:proof.person,tenant:proof.tenant,
            entCode:proof.enterprise.code,permissions:[...proof.person.apiKeyScopes,...proof.person.userGroupPermissions]}});
    }};
    const provider={...transport,...issuer};
    await provider.fetchInternalAuthToken('default');
    remote=true;
    await provider.fetchInternalAuthToken('default');
    assert.deepEqual(issued[0],issued[1]);
    assert.deepEqual(issued[0].permissions, permissions);
    authenticatedTenant='other'; await assert.rejects(provider.fetchInternalAuthToken('default'));
    remote=false; await assert.rejects(provider.fetchInternalAuthToken('default'));
    authenticatedTenant='default'; placements[0].modules=[];
    await assert.rejects(provider.fetchInternalAuthToken('default'));
    assert.equal(proofs,5); assert.equal(issued.length,2);
});
test('missing issuer policy refuses instead of installing local lifetime or module defaults', async () => {
    for (const key of ['maximumLifetimeSeconds','maxDeclaredModules','routePermission','moduleNamePattern']) {
        const {request,issued}=fixture();
        const policy={...CONFIG.get('authSecurity').internalToken}; delete policy[key];
        global.CONFIG={get:name=>name==='authSecurity'?{internalToken:policy}:{entCode:'warehouse'}};
        await assert.rejects(issuer.getInternalAuthToken(request),{code:'ERR_AUTH_00003'});
        assert.equal(issued.length,0);
    }
});

test('refresh rejects unauthenticated provenance and bounds independent duties by the direct approval', async () => {
    const { request, grants } = fixture();
    const record = grants[0].runtimeScope;
    const first = await authorization.authorize(request);
    assert.deepEqual(first.permissions, permissions);
    assert.equal(Object.hasOwn(first.runtimeScope, 'independentPermissions'), false);
    delete record.independentPermissions;
    request.authData.independentPermissions = [permissions[1]];
    assert.deepEqual((await authorization.authorize(request)).permissions, [permissions[0]]);
    for (const value of [[], ['other'], [permissions[1], permissions[1]], '*']) {
        record.independentPermissions = value;
        await assert.rejects(authorization.authorize(request), { code: 'ERR_AUTH_00003' });
    }
});

test('two nodes share the signed server code but cannot exchange Profile assignments', async () => {
    const { request, placements, grants } = fixture();
    const nodes = ['blue', 'green'].map(nodeCode => ({ ...coordinates, serverCode: 'poolServer',
        instanceCode: 'pool-' + nodeCode, nodeCode, modules: ['workflow'], remoteModules: [], remoteModuleGrants: ['profile'], startupTargets: ['profile'] }));
    SERVICE.DefaultDeploymentModuleOwnershipService.runtimeTopology = () => nodes.map(row => ({ ...row, standardIntegrations: [] }));
    placements.splice(0, 1, ...nodes.map(row => ({ ...row, modules: ['workflow', 'profile'] })));
    const get = CONFIG.get;
    CONFIG.get = key => key === 'defaultEnterprise' ? 'warehouse' : get(key);
    const models = require('../src/service/identity/defaultDeploymentAccessService').startupModels('default');
    assert.notEqual(models[0].code, models[1].code);
    const code = SERVICE.DefaultMandatoryIdentityBootstrapService.runtimeDeploymentGrantCode('qa', 'poolServer');
    for (const index of [0, 1]) {
        Object.assign(request.headers, { 'x-nodics-server': 'poolServer', 'x-nodics-runtime-instance': nodes[index].instanceCode });
        grants[0] = models[index];
        const token = await authorization.authorize(request);
        assert.equal(token.runtimeScope.assignmentCode, code);
        assert.equal(token.runtimeInstanceId, nodes[index].instanceCode);
        grants[0] = models[1 - index];
        await assert.rejects(authorization.authorize(request), { code: 'ERR_AUTH_00003' });
    }
});
