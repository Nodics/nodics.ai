/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nService/test/profileEnterpriseInvocationContract
 * @description Verifies Profile enterprise lookup uses the shared local/remote
 * module invocation boundary.
 * @layer test
 * @owner nService
 * @override Add project-specific cases in the contributing module’s test suite.
 */

const assert = require('assert');

class NodicsError extends Error {
    constructor(code, message, fallbackCode) {
        if (code instanceof Error) {
            super(code.message);
            this.code = fallbackCode || code.code;
        } else {
            super(message || String(code));
            this.code = code;
        }
    }
}

let calls = [];
let localCalls = 0;
const recordInvocation = (options) => {
    calls.push(options);
    return Promise.resolve({
        code: 'SUC_FIND_00000',
        success: true,
        result: [
            { code: 'enterprise-a', active: true, tenant: { code: 'default', active: true } }
        ]
    });
};
global.CLASSES = { NodicsError };
global.CONFIG = {
    get: key => ({
        profileModuleName: 'profile',
        defaultTenant: 'default'
    }[key]),
    getProperties: () => ({}),
    setProperties: function () {}
};
global._ = { merge: Object.assign };
global.SERVICE = {
    DefaultInternalAuthenticationProviderService: { fetchInternalAuthToken: async () => ({ authToken: 'retained-runtime-proof' }) },
    DefaultAuthorizationProviderService: { authorizeToken: async () => ({ code: 'SUC_AUTH_00000', result: { tenant: 'default', entCode: 'enterprise-a' } }) },
    DefaultLoggerService: { runSensitiveOperation: async (context, work) => work() },
    DefaultIdentityGovernanceService: {
        getSystemAuthData: () => ({
            isSystem: true,
            userGroups: ['serviceAccountUserGroup'],
            permissions: []
        })
    },
    DefaultModuleService: {
        isLocalModuleActive: name => name === 'profile',
        isCurrentRuntimeAuthority: target => target.publication === 'OPERATIONAL',
        invokeLocalModule: options => {
            localCalls++;
            calls.push(options);
            return Promise.resolve({code:options.request,active:true,tenant:{code:'default',active:true}});
        },
        invokeModule: recordInvocation
    }
};

const provider = require('../src/service/profile/defaultEnterpriseProviderService');
const handler = Object.assign({}, require('../src/service/enterprise/defaultEnterpriseHandlerService'), {
    LOG: { error: function () {} }
});

(async function () {
    let enterprise = await provider.loadEnterprise({ moduleName: 'checkout', entCode: 'enterprise-a' });
    assert.strictEqual(enterprise.code, 'enterprise-a');
    assert.strictEqual(localCalls, 1);
    assert.strictEqual(calls[0].moduleName, 'profile');
    assert.strictEqual(calls[0].serviceName, 'DefaultEnterpriseService');
    assert.strictEqual(calls[0].operationName, 'retrieveEnterprise');
    assert.strictEqual(calls[0].apiName, undefined);
    assert.equal(calls[0].request,'enterprise-a');
    const invoke = SERVICE.DefaultModuleService.invokeLocalModule;
    for (const record of [{code:'other',active:true,tenant:{code:'default',active:true}},
        {code:'enterprise-a',active:false,tenant:{code:'default',active:true}},
        {code:'enterprise-a',active:true,tenant:{code:'default',active:false}}]) {
        SERVICE.DefaultModuleService.invokeLocalModule = async () => record;
        await assert.rejects(provider.loadEnterprise({entCode:'enterprise-a'}),{code:'ERR_ENT_00000'});
    }
    SERVICE.DefaultModuleService.invokeLocalModule = invoke;

    let enterprises = await handler.fetchEnterprise();
    assert.strictEqual(enterprises.length, 1);
    assert.strictEqual(localCalls, 1);
    assert.strictEqual(calls[1].moduleName, 'profile');
    assert.strictEqual(calls[1].serviceName, 'DefaultEnterpriseService');
    assert.strictEqual(calls[1].operationName, 'getRuntimeEnterprise');
    assert.strictEqual(calls[1].apiName, '/enterprise/get');
    assert.deepStrictEqual(calls[1].request, {
        tenant: 'default',
        entCode: 'enterprise-a', authData: { tenant: 'default', entCode: 'enterprise-a' }
    });
    assert.deepStrictEqual(calls[1].requestBody, {});
    assert.strictEqual(calls[1].authToken, 'retained-runtime-proof');
    assert.deepStrictEqual(calls[1].header, { 'x-enterprise-code': 'enterprise-a' });
    assert.strictEqual(calls[1].maxAttempts, 1);

    const issuer = SERVICE.DefaultInternalAuthenticationProviderService;
    const verifier = SERVICE.DefaultAuthorizationProviderService;
    const logger = SERVICE.DefaultLoggerService;
    const transport = SERVICE.DefaultModuleService;
    const original = [issuer.fetchInternalAuthToken, verifier.authorizeToken,
        logger.runSensitiveOperation, transport.invokeModule];
    const stages = ['ISSUE_RUNTIME_CREDENTIAL', 'VERIFY_RUNTIME_CREDENTIAL',
        'ENTER_PRIVATE_CONTEXT', 'INVOKE_ENTERPRISE_INVENTORY', 'VALIDATE_ENTERPRISE_INVENTORY'];
    const diagnostics = [];
    handler.LOG.error = message => diagnostics.push(message);
    for (const stage of stages) {
        [issuer.fetchInternalAuthToken, verifier.authorizeToken,
            logger.runSensitiveOperation, transport.invokeModule] = original;
        const fail = async () => { throw new Error('private bearer and tenant details'); };
        if (stage === stages[0]) issuer.fetchInternalAuthToken = fail;
        if (stage === stages[1]) verifier.authorizeToken = fail;
        if (stage === stages[2]) logger.runSensitiveOperation = fail;
        if (stage === stages[3]) transport.invokeModule = fail;
        if (stage === stages[4]) transport.invokeModule = async () => ({ code: 'SUC_FIND_00000', result: [] });
        await assert.rejects(handler.fetchEnterprise(), error =>
            error.code === 'ERR_TNT_PROVISIONING_HELD' && !error.message.includes('private bearer'));
        assert.strictEqual(diagnostics.pop(), 'Tenant startup held at ' + stage);
    }
    handler.LOG.error = () => { throw new Error('logger unavailable'); };
    await assert.rejects(handler.fetchEnterprise(), error => error.code === 'ERR_TNT_PROVISIONING_HELD');
    [issuer.fetchInternalAuthToken, verifier.authorizeToken,
        logger.runSensitiveOperation, transport.invokeModule] = original;
    handler.LOG.error = function () {};

    let activeTenants = [];
    let bootstrapRequest;
    let issuedTokenRequest;
    global.NODICS = {
        addActiveEnterprise: function () {},
        removeActiveEnterprise: function () {},
        getActiveTenants: () => activeTenants,
        addActiveTenant: tenant => activeTenants.push(tenant),
        isModuleActive: () => true,
        getActiveModules: () => ['profile'],
        getModules: () => ({ profile: {} }),
        getSelectedEnvironmentName: () => 'local',
        getServerName: () => 'platformServer',
        getNodeName: () => 'default',
        addInternalAuthToken: function () {}
    };
    global.SERVICE.DefaultDatabaseConnectionHandlerService = {
        createDatabaseConnection: () => Promise.resolve(true)
    };
    global.SERVICE.DefaultDatabaseConfigurationService = {
        getDatabaseActiveModules: () => [], getDatabaseConfiguration() {}
    };
    global.SERVICE.DefaultEnterpriseTenantProvisioningService = {
        prepare: async value => value.tenant
    };
    global.SERVICE.DefaultDatabaseModelHandlerService = {
        buildModelsForTenant: () => Promise.resolve(true)
    };
    global.SERVICE.DefaultMandatoryIdentityBootstrapService = {
        prepareTenant: async request => { bootstrapRequest = request; }
    };
    global.SERVICE.DefaultInternalAuthenticationProviderService = {
        fetchInternalAuthToken: tenant => {
            issuedTokenRequest = { tenant };
            return Promise.resolve({ authToken: 'service-token' });
        }
    };
    handler.LOG.debug = function () {};
    await handler.buildEnterprise([{
        code: 'enterprise-b',
        active: true,
        tenant: { code: 'tenant-b', active: true, properties: {} }
    }]);
    assert.deepStrictEqual(bootstrapRequest, {
        tenant: 'tenant-b', modules: ['profile'], source: 'tenant-startup'
    });
    assert.strictEqual(issuedTokenRequest.tenant, 'tenant-b');

    global.NODICS.getInternalAuthToken = () => 'signed-runtime-token';
    global.SERVICE.DefaultServiceTokenService = { requireRuntimePrincipal: () => {} };
    global.SERVICE.DefaultAuthorizationProviderService.authorizeToken = async () => ({
        code: 'SUC_AUTH_00000',
        result: { tenant: 'default', entCode: 'default', principalType: 'service',
            permissions: ['profile.enterprise.search'] }
    });
    global.SERVICE.DefaultModuleService.isLocalModuleActive = () => false;
    global.SERVICE.DefaultModuleService.invokeModule = async options => {
        assert.deepStrictEqual(options.targetAuthority, { publication: 'OPERATIONAL' });
        assert.strictEqual(options.connectionName, undefined);
        assert.deepStrictEqual(options.secureTransport, { required: true });
        assert.strictEqual(options.followRedirects, false);
        assert.deepStrictEqual(options.header, { 'x-enterprise-code': 'default' });
        assert.deepStrictEqual(options.requestBody, { contractVersion: 1, enterpriseCode: 'foreign-enterprise' });
        throw Object.assign(new Error('owner detail'), { code: 'ERR_AUTH_00003', status: 500 });
    };
    await assert.rejects(provider.loadRuntimeEnterprise({ entCode: 'foreign-enterprise' }),
        error => error instanceof NodicsError && error.code === 'ERR_AUTH_00003' && error.message !== 'owner detail');
    await assert.rejects(provider.loadEnterprise({ entCode: 'foreign-enterprise' }),
        error => error instanceof NodicsError && error.code === 'ERR_AUTH_00003' && error.message !== 'owner detail');

    const ownEnterprise = { code: 'default', active: true, tenant: { code: 'default', active: true } };
    global.SERVICE.DefaultModuleService.invokeModule = async options => {
        assert.strictEqual(options.operationName, 'getRuntimeEnterprise');
        assert.strictEqual(options.methodName, 'GET');
        assert.strictEqual(options.apiName, '/enterprise/get');
        assert.strictEqual(options.authToken, 'signed-runtime-token');
        assert.deepStrictEqual(options.header, { 'x-enterprise-code': 'default' });
        assert.deepStrictEqual(options.requestBody, {});
        assert.deepStrictEqual(options.secureTransport, { required: true });
        return { code: 'SUC_FIND_00000', result: [ownEnterprise] };
    };
    assert.deepStrictEqual(await provider.loadEnterprise({ entCode: 'default' }), ownEnterprise);
    ownEnterprise.tenant.code = 'foreign-tenant';
    await assert.rejects(provider.loadEnterprise({ entCode: 'default' }), { code: 'ERR_ENT_00000' });

    const placements = new Map([['retailer', 'dedicated-a'], ['issuer', 'default']]);
    const checked = { ...provider, loadEnterprise: async ({ entCode }) => ({
        code: entCode, active: true, tenant: { code: placements.get(entCode), active: true }
    }) };
    assert.equal(await checked.resolveEnterpriseTenant('retailer'), 'dedicated-a');
    assert.equal(await checked.resolveEnterpriseTenant('issuer'), 'default');
    placements.set('retailer', 'dedicated-b');
    assert.equal(await checked.resolveEnterpriseTenant('retailer'), 'dedicated-b');
    await assert.rejects(checked.resolveEnterpriseTenant('unknown'), { code: 'ERR_ENT_00000' });

    // A self-read must never inherit a server credential, including on an owner refusal.
    const security = require('../../nRouter/src/service/request/defaultSecuredRequestPipelineService');
    const definition = require('../../../../nodics.platform/modules/profile/src/router/routers').profile.principalScopes.mine;
    const route = { ...definition, moduleName: 'profile', active: true, method: 'get' };
    const human = { principalType: 'human', tokenType: 'access', loginId: 'operator', entCode: 'retailer',
        tenant: 'dedicated-b', userGroups: ['employeeUserGroup'], permissions: [definition.permission] };
    const actor = () => ({ authToken: 'original-proof', tenant: human.tenant, authData: structuredClone(human),
        httpRequest: { body: { code: 'business-input' }, headers: { authorization: 'Bearer original-proof' } } });
    const proof = () => ({ principalType: 'human', principalCode: human.loginId,
        enterprise: { code: human.entCode, displayName: 'Retailer' }, scopeCount: 0, scopes: [], deniedScopes: [] });
    const before = CONFIG.get;
    CONFIG.get = key => key === 'identityGovernance' ? { principalPolicy: { serviceGroup: 'serviceAccountUserGroup' } } : before(key);
    let exposed = true, revoked = false, signed = human, attempts = 0, inventory = 0;
    let issued = 0, local, during = () => {}, result = proof;
    global.NODICS.getRouter = (key, moduleName) =>
        key === 'profile_principalscopes_mine' && moduleName === 'profile' ? route : undefined;
    global.NODICS.getInternalAuthToken = () => { issued++; throw Error('Unexpected service credential'); };
    SERVICE.DefaultEnterpriseHandlerService = { fetchEnterprise: async () => { inventory++; return []; } };
    SERVICE.DefaultSecuredRequestPipelineService = security;
    SERVICE.DefaultRequestHandlerPipelineService = {
        getBearerToken: value => value?.match(/^Bearer (\S+)$/)?.[1],
        getApiExposureCategory: value => value.apiExposure,
        isApiExposureEnabled: category => exposed && category === definition.apiExposure,
    };
    SERVICE.DefaultAuthorizationProviderService.authorizeToken = async ({ authToken }) => {
        if (authToken !== 'original-proof' || revoked) throw Error('private failure');
        return { code: 'SUC_SYS_00000', result: structuredClone(signed) };
    };
    transport.isLocalModuleActive = name => local && name === 'profile';
    transport.isCurrentRuntimeAuthority = target => target.publication === 'OPERATIONAL';
    transport.invokeLocalModule = async options => {
        attempts++;
        assert(local);
        assert.equal(options.serviceName, 'DefaultPrincipalScopeGovernanceService');
        assert.equal(options.operationName, 'getCurrentPrincipalScopes');
        assert.deepEqual(options.request, { tenant: human.tenant, authData: human, authorization: 'Bearer original-proof' });
        during();
        return result();
    };
    transport.invokeModule = async options => {
        attempts++;
        assert(!local);
        assert.equal(options.local, false);
        assert.equal(options.moduleName, 'profile');
        assert.deepEqual(options.targetAuthority, { publication: 'OPERATIONAL' });
        assert.equal(options.apiName, '/identity/scopes/me');
        assert.equal(options.methodName, 'GET');
        assert.deepEqual(options.request, { tenant: human.tenant });
        assert.equal(options.requestBody, undefined);
        assert.equal(options.authToken, 'original-proof');
        assert.deepEqual(options.header, { 'x-enterprise-code': human.entCode });
        assert.deepEqual(options.secureTransport, { required: true });
        assert.equal(options.maxAttempts, 1);
        assert.equal(options.followRedirects, false);
        during();
        return { code: 'SUC_PRFL_00000', data: result() };
    };
    const resolve = (input, code = human.entCode) => provider.resolveEnterpriseTenant(code, input);
    const denied = (input, code) => assert.rejects(resolve(input, code),
        error => error.code === 'ERR_AUTH_00003' && !error.message.includes('private'));
    for (local of [true, false]) {
        for (human.tenant of ['default', 'dedicated-b']) {
            assert.equal(await resolve(actor()), human.tenant);
            const bearer = actor();
            delete bearer.authToken;
            bearer.authorization = 'Bearer original-proof';
            assert.equal(await resolve(bearer), human.tenant);
        }
        const privateEntry = { ...actor(), router: { requestPrivacy: { sensitive: true } } };
        SERVICE.DefaultLoggerService.assertSensitiveRequest = input => assert.equal(input, privateEntry);
        assert.equal(await resolve(privateEntry), human.tenant);
        const count = attempts;
        await denied({ ...privateEntry });
        for (const patch of [{ permissions: [] }, { permissions: ['profile.enterprise.search'] },
            { userGroups: ['employeeUserGroup', 'serviceAccountUserGroup'] }, { userGroups: ['customerUserGroup'] },
            { principalType: 'customer' }, { isSystem: true }, { tokenType: 'service' }, { runtimeScope: {} },
            { accessRestriction: {} }, { apiKeyScopes: [] }, { enterpriseCode: 'sibling' }, { tenantCode: 'other' }]) {
            signed = { ...human, ...patch };
            await denied({ ...actor(), authData: structuredClone(signed) });
        }
        signed = human;
        await denied(actor(), 'sibling');
        await denied({ ...actor(), tenant: 'other' });
        await denied({ ...actor(), authToken: '' });
        await denied({ ...actor(), authorization: 'Bearer conflicting' });
        await denied({ ...actor(), headers: { 'X-Enterprise-Code': 'sibling' } });
        await denied({ ...actor(), authData: { ...human, permissions: ['*'] } });
        if (local) {
            exposed = false;
            await denied(actor());
            exposed = true;
            route.active = false;
            await denied(actor());
            route.active = true;
        }
        assert.equal(attempts, count);
        for (const invalid of [undefined, { error: 'private' }, { principalType: 'service' },
            { principalCode: 'someoneElse' }, { enterprise: { code: 'sibling' } },
            { tenantCode: 'other' }, { deniedScopes: null }, { failed: true }, { scopeCount: 1 }]) {
            result = () => invalid && { ...proof(), ...invalid };
            await denied(actor());
        }
        result = () => { throw Error('private failure'); };
        await denied(actor());
        result = proof;
        during = () => { signed = { ...human, permissions: [] }; };
        await denied(actor());
        signed = human;
        const edited = actor();
        during = () => { edited.authData.entCode = 'sibling'; };
        await denied(edited);
        during = () => { revoked = true; };
        await denied(actor());
        during = () => {};
        await denied(actor());
        revoked = false;
    }
    assert.equal(inventory, 0);
    assert.equal(issued, 0);

    console.log('Profile enterprise module invocation contract validated');
})().catch(error => {
    console.error(error);
    process.exit(1);
});
