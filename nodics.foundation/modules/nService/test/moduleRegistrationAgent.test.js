/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nService/test/moduleRegistrationAgent
 * @description Validates non-blocking lifecycle registration, all-active-module batching, service-token use, adaptive retry, and graceful deregistration.
 * @layer test
 * @owner nService
 * @override Project registration agents must preserve startup isolation and service identity boundaries.
 */
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

let contributor;
let requests = [];
let fixtureModuleRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-registration-agent-'));
fs.mkdirSync(path.join(fixtureModuleRoot, 'data'), { recursive: true });
fs.writeFileSync(path.join(fixtureModuleRoot, 'data', 'manifest.json'), JSON.stringify({
    contractVersion: 2,
    module: 'cms',
    sections: {
        'core-reference': {
            kind: 'DATA_RELEASE',
            dataType: 'core',
            sourceRoot: 'core-v001',
            lifecycle: 'REFERENCE',
            initialPublicationPolicy: 'NONE'
        },
        'sample-demo': {
            kind: 'DATA_RELEASE',
            dataType: 'sample',
            sourceRoot: 'sample-v001',
            lifecycle: 'SAMPLE',
            initialPublicationPolicy: 'NONE'
        },
        'z-optional-init': {
            kind: 'DATA_RELEASE',
            dataType: 'init',
            sourceRoot: 'init-v002',
            lifecycle: 'OPERATIONAL_VERSIONED',
            initialPublicationPolicy: 'NONE',
            selectionPolicy: 'EXPLICIT'
        }
    }
}), 'utf8');
global.CONFIG = { get: key => ({
    backofficeRegistration: { enabled: true, moduleName: 'backoffice', heartbeatIntervalMs: 10000,
        retryIntervalMs: 5000, operationalStateTtlMs: 30000, maxModulesPerRegistration: 512, requestTimeoutMs: 20,
        connectionName: 'default' },
    backofficeCapabilities: { cms: { enabled: true, capabilityId: 'content-management', contractVersion: 0,
        minimumClientContractVersion: 0, requiredPermissions: ['cms.backoffice.view'] } },
    runtimeRole: { code: 'WCMS_STAGED', publication: 'STAGED' },
    defaultTenant: 'default'
}[key]) };
global.NODICS = {
    getActiveModules: () => ['cms', 'utility', 'remoteProfile'],
    getModule: name => ({rawSchema: name === 'cms' ? {
        cmsPage: {model:true, service:{enabled:true}, authorityContext:'wcms.content'},
        cmsHelper: {model:false,service:{enabled:false}}
    } : {}}),
    getRawModule: name => ({ parent: 'nodics.wcms', canonicalIdentity: 'nodics.wcms/modules/' + name,
        path: name === 'cms' ? fixtureModuleRoot : undefined,
        metaData: { version: '0.0.0', prefix: name === 'cms' ? 'content' : undefined, nodics: Object.assign({
            runtime: { router: name === 'cms' }, owns: ['router']
        }, name === 'cms' ? { displayName: 'Content Management' } : {}) } }),
    getEnvironmentName: () => 'envs', getSelectedEnvironmentName: () => 'local', getServerName: () => 'cmsServer', getNodeName: () => null,
    getInternalAuthToken: () => 'service-token'
};
let refreshedRuntimeTokens = 0;
global.SERVICE = {
    DefaultInternalAuthenticationProviderService: {
        buildRuntimeIdentityHeaders: () => ({ 'x-nodics-runtime-instance': 'cms-instance' }),
        refreshInternalAuthTokens: async () => { refreshedRuntimeTokens++; return ['default']; }
    },
    DefaultRuntimeLifecycleService: { registerContributor: (name, value) => { contributor = value; } },
    DefaultHealthService: { registerReadinessContributor: (name, value) => { global.registrationReadinessContributor = value; } },
    DefaultRouterService: {
        prepareUrl: options => 'http://localhost:3040/nodics/' + options.moduleName,
        getModuleServerConfig: moduleName => ({ getOptions: () => ({ remoteOnly: moduleName === 'remoteProfile' }) })
    },
    DefaultModuleService: {
        buildRequest: options => options,
        fetch: request => { requests.push(request); return Promise.resolve({ code: 'SUC_BOF_00000', data: { instanceId: 'cms-instance', registeredModules: 2, operationalState: { instanceId: 'cms-instance', projectCode: 'envs', expiresAt: Date.now() + 30000, modules: ['cms', 'utility'].map(moduleName => ({ moduleName, enabled: true })) } } }); }
    }
};

const definition = require('../src/service/module/defaultModuleRegistrationAgentService');
const service = Object.assign({}, definition, {
    _timer: null, _running: false, _registered: [],
    _backofficeCapabilityProviders: new Map(),
    _metrics: { attempts: 0, successes: 0, failures: 0, deregistrations: 0, lastSuccessAt: null, lastFailureAt: null },
    LOG: { warn: function () {} }
});

async function run() {
    const savedGet = CONFIG.get;
    const valid = savedGet('backofficeRegistration');
    try {
        for (const [key, value] of [['heartbeatIntervalMs', 0], ['retryIntervalMs', -1], ['requestTimeoutMs', 2147483648], ['maxModulesPerRegistration', 0], ['leaseTtlMs', 999]]) {
            CONFIG.get = () => ({ ...valid, [key]: value });
            assert.throws(() => service.getConfiguration(), /incomplete/);
        }
        CONFIG.get = () => ({ enabled: false });
        assert.strictEqual(service.getConfiguration().enabled, false);
    } finally { CONFIG.get = savedGet; }
    const active = NODICS.getActiveModules;
    let route = { active: true, publicProbe: true, secured: false, method: 'get', url: '/partner/status/v2/ready' };
    try {
        NODICS.getActiveModules = () => [...active(), 'system'];
        NODICS.getRouter = (name, owner) => { assert.strictEqual(name, 'system_health_getreadiness'); assert.strictEqual(owner, 'system'); return route; };
        assert.strictEqual(service.buildRegistration('cms').healthPath, route.url);
        CONFIG.get = key => key === 'backofficeRegistration' ? { ...valid, healthPath: '/pinned' } : savedGet(key);
        assert.strictEqual(service.buildRegistration('cms').healthPath, '/pinned');
        CONFIG.get = savedGet;
        route = { ...route, secured: true };
        assert.strictEqual(service.getReadinessPath(), undefined);
        route = { ...route, secured: false, active: false };
        assert.strictEqual(service.getReadinessPath(), undefined);
    } finally { CONFIG.get = savedGet; NODICS.getActiveModules = active; delete NODICS.getRouter; }
    await service.init();
    assert(contributor, 'registration agent must use the central lifecycle');
    assert(global.registrationReadinessContributor, 'registration agent must contribute runtime readiness diagnostics');
    assert.strictEqual(contributor.ready(), true, 'ready hook must not await BackOffice network traffic');
    await new Promise(resolve => setTimeout(resolve, 5));
    assert.strictEqual(requests.length, 1, 'one bounded runtime batch should register active locally hosted modules');
    assert.deepStrictEqual(requests[0].secureTransport, { required: true });
    assert.strictEqual(requests[0].followRedirects, false);
    const evidenceAgent = { ...service, _operationalState: {
        expiresAt: Date.now() + 30000, modules: new Map([['system', true], ['dynamo', true]]) },
        assertModuleOperational: async () => ({ tenant: 'default', modules: ['system', 'dynamo'] }) };
    SERVICE.DefaultRuntimeConfigurationSchemaService = { reconcileNode: async authorize => {
        await authorize('default');
        return { state: 'CURRENT', applied: 'b'.repeat(64), expected: 'b'.repeat(64) };
    } };
    evidenceAgent.observeConfiguration(['system', 'dynamo']);
    await evidenceAgent._configurationPending;
    assert.equal(evidenceAgent.buildRegistration('system').configurationObservation.state, 'CURRENT');
    assert.equal(evidenceAgent.buildRegistration('cms').configurationObservation, undefined);
    evidenceAgent._operationalState.modules.set('dynamo', false);
    evidenceAgent.observeConfiguration(['system', 'dynamo']);
    await evidenceAgent._configurationPending;
    assert.equal(evidenceAgent.buildRegistration('system').configurationObservation.state, 'UNAVAILABLE');
    evidenceAgent._configurationObservation.expiresAt = Date.now() - 1;
    assert.equal(evidenceAgent.buildRegistration('system').configurationObservation, undefined);
    delete SERVICE.DefaultRuntimeConfigurationSchemaService;
    assert.strictEqual(requests[0].connectionName, 'default',
        'registration agent must honor an explicit BackOffice connection without creating a duplicate server alias');
    assert.strictEqual(requests[0].header.Authorization, 'Bearer service-token');
    assert(requests[0].header['Idempotency-Key']);
    assert.deepStrictEqual(requests[0].requestBody.runtimeRole,
        { code: 'WCMS_STAGED', publication: 'STAGED' });
    assert.deepStrictEqual(requests[0].requestBody.registrations.map(item => item.moduleName), ['cms', 'utility']);
    assert.deepStrictEqual(service._registered, ['cms', 'utility'],
        'remote-only dependencies must not renew local leases or advertise foreign authority claims');
    assert.strictEqual(service.getReadinessStatus().status, 'UP',
        'fresh operational state must make BackOffice registration readiness visible as UP');
    const remoteConfiguration = SERVICE.DefaultRouterService.getModuleServerConfig;
    SERVICE.DefaultRouterService.getModuleServerConfig = () => ({ getOptions: () => ({ remoteOnly: false }) });
    assert.deepStrictEqual(service.getLocalModules(), ['cms', 'utility', 'remoteProfile'],
        'a later-layer topology override making a module local must make it eligible for registration');
    SERVICE.DefaultRouterService.getModuleServerConfig = remoteConfiguration;
    assert.strictEqual(requests[0].requestBody.registrations[0].clientCallable, true);
    assert.strictEqual(requests[0].requestBody.registrations[0].displayName, 'Content Management');
    assert.strictEqual(requests[0].requestBody.registrations[0].parentModule, 'nodics.wcms');
    assert.strictEqual(requests[0].requestBody.registrations[0].canonicalIdentity, 'nodics.wcms/modules/cms');
    assert.strictEqual(requests[0].requestBody.registrations[0].backoffice, undefined,
        'legacy configuration must not synthesize BackOffice navigation without a module-owned provider');
    assert.deepStrictEqual(requests[0].requestBody.registrations[0].activationDataPackages.map(item => item.code),
        ['cms:core-reference', 'cms:sample-demo', 'cms:z-optional-init']);
    assert.strictEqual(requests[0].requestBody.registrations[0].activationDataPackages[0].trigger, 'ACTIVATION');
    assert.strictEqual(requests[0].requestBody.registrations[0].activationDataPackages[0].required, true);
    assert(requests[0].requestBody.registrations[0].activationDataPackages.every(item => item.targetModule === 'cms'));
    assert.strictEqual(requests[0].requestBody.registrations[0].activationDataPackages[1].required, false);
    assert.strictEqual(requests[0].requestBody.registrations[0].activationDataPackages[1].trigger, 'USER');
    assert.strictEqual(requests[0].requestBody.registrations[0].activationDataPackages[2].required, false);
    assert.strictEqual(requests[0].requestBody.registrations[0].activationDataPackages[2].trigger, 'USER');
    assert.deepStrictEqual(requests[0].requestBody.registrations[0].authorityClaims, [{
        kind: 'schema',
        moduleName: 'cms',
        claimName: 'cmsPage',
        authorityContext: 'wcms.content'
    }, {
        kind: 'service',
        moduleName: 'cms',
        claimName: 'cmsPage',
        authorityContext: 'wcms.content'
    }]);
    assert.strictEqual(requests[0].requestBody.registrations[0].endpoint, 'http://localhost:3040/nodics/content',
        'client-callable registration endpoint must follow the router prefix when a module declares one');
    let provider = { getCapability: () => ({ enabled: true, capabilityId: 'service-owned-content',
        displayName: 'Service-owned content', category: 'content', icon: 'content', contractVersion: 0,
        minimumClientContractVersion: 0, roles: ['FUNCTIONAL_CAPABILITY_PROVIDER'] }) };
    assert.strictEqual(service.registerBackofficeCapabilityProvider('cms', provider), true);
    assert.strictEqual(service.buildRegistration('cms').backoffice.capabilityId, 'service-owned-content',
        'concrete module service must take precedence over legacy capability configuration');
    assert.throws(() => service.registerBackofficeCapabilityProvider('cms', { getCapability: () => ({}) }),
        /Duplicate BackOffice capability provider/);
    CONFIG.get = key => ({ backofficeRegistration: { enabled: true, moduleName: 'backoffice',
        heartbeatIntervalMs: 10000, retryIntervalMs: 5000, operationalStateTtlMs: 30000, maxModulesPerRegistration: 512 }, backofficeCapabilities: {
        cms: { enabled: false, capabilityId: 'environment-disabled' }
    }, defaultTenant: 'default' }[key]);
    assert.strictEqual(service.buildRegistration('cms').backoffice, undefined,
        'later layered configuration must be able to disable module BackOffice exposure');
    assert.strictEqual(requests[0].requestBody.registrations[1].clientCallable, false);
    assert.strictEqual(requests[0].requestBody.registrations[1].endpoint, undefined);
    assert.strictEqual(requests[0].requestBody.registrations[1].displayName, 'utility',
        'modules without UI display metadata must still produce valid bounded registration names');
    await contributor.drain();
    assert.strictEqual(requests.length, 2, 'drain should attempt one instance-wide deregistration');
    assert.strictEqual(requests[1].connectionName, requests[0].connectionName);
    assert.deepStrictEqual(requests[1].secureTransport, { required: true });
    assert.strictEqual(requests[1].followRedirects, false);
    assert.strictEqual(service._timer, null);

    NODICS.getInternalAuthToken = () => undefined;
    assert.strictEqual(await service.runRegistration(), false, 'missing service identity must not fail runtime startup');
    service._operationalState = null;
    assert.strictEqual(service.getReadinessStatus().status, 'DOWN',
        'missing operational state must be visible to System Information as runtime readiness degradation');

    assert.strictEqual(service.isRefreshableAuthorizationFailure({ code: 'ERR_AUTH_00001' }), false,
        'pre-dispatch transport and trust refusals must not request a new credential');
    let staleAttempts = 0;
    let currentToken = 'stale-token';
    refreshedRuntimeTokens = 0;
    NODICS.getInternalAuthToken = () => currentToken;
    SERVICE.DefaultInternalAuthenticationProviderService.refreshInternalAuthTokens = async () => {
        refreshedRuntimeTokens++;
        currentToken = 'fresh-token';
        return ['default'];
    };
    SERVICE.DefaultModuleService.fetch = request => {
        staleAttempts++;
        if (request.header.Authorization === 'Bearer stale-token') {
            const error = new Error('Authentication token security stamp is stale');
            error.code = 'ERR_AUTH_00001';
            error.metadata = { remoteHttpFailure: { code: error.code, httpStatus: 401 } };
            return Promise.reject(error);
        }
        return Promise.resolve({ code: 'SUC_BOF_00000', data: { instanceId: 'cms-instance', registeredModules: 2, operationalState: { instanceId: 'cms-instance', projectCode: 'envs', expiresAt: Date.now() + 30000, modules: ['cms', 'utility'].map(moduleName => ({ moduleName, enabled: true })) } } });
    };
    assert.strictEqual(await service.runRegistration(), true,
        'registration must refresh stale runtime credentials and retry once');
    assert.strictEqual(refreshedRuntimeTokens, 1,
        'stale-token recovery must use the internal token owner instead of bypassing authorization');
    assert.strictEqual(staleAttempts, 2,
        'stale-token recovery must retry the same bounded registration cycle exactly once');

    staleAttempts = 0;
    refreshedRuntimeTokens = 0;
    SERVICE.DefaultModuleService.fetch = async () => {
        staleAttempts++;
        throw Object.assign(new Error('credentials unavailable'), {
            code: 'ERR_AUTH_00001',
            metadata: { remoteHttpFailure: { code: 'ERR_AUTH_00001', httpStatus: 401 } }
        });
    };
    assert.equal(await service.runRegistration(), false);
    assert.equal(staleAttempts, 2, 'persistent authentication rejection cannot recurse');
    assert.equal(refreshedRuntimeTokens, 1);
    assert.equal(service._terminalRegistrationFailure, false);

    // A BackOffice restart temporarily rejects registration. The same runtime
    // must recover on its configured retry loop without restarting itself.
    NODICS.getInternalAuthToken = () => 'service-token';
    let recoveryAttempts = 0;
    CONFIG.get = key => ({ backofficeRegistration: { enabled: true, moduleName: 'backoffice',
        heartbeatIntervalMs: 20, retryIntervalMs: 5, operationalStateTtlMs: 30000, maxModulesPerRegistration: 512,
        requestTimeoutMs: 20, connectionName: 'default' }, backofficeCapabilities: {},
        runtimeRole: { code: 'WCMS_STAGED', publication: 'STAGED' }, defaultTenant: 'default' }[key]);
    SERVICE.DefaultModuleService.fetch = () => {
        recoveryAttempts++;
        return recoveryAttempts === 1 ? Promise.reject(new Error('BackOffice restarting')) : Promise.resolve({ code: 'SUC_BOF_00000', data: { instanceId: 'cms-instance', registeredModules: 2, operationalState: { instanceId: 'cms-instance', projectCode: 'envs', expiresAt: Date.now() + 30000, modules: ['cms', 'utility'].map(moduleName => ({ moduleName, enabled: true })) } } });
    };
    const recovering = Object.assign({}, definition, {
        _timer: null, _running: false, _registered: [], _backofficeCapabilityProviders: new Map(),
        _metrics: { attempts: 0, successes: 0, failures: 0, deregistrations: 0, lastSuccessAt: null, lastFailureAt: null },
        LOG: { warn: function () {} }
    });
    assert.strictEqual(recovering.start(), true);
    await new Promise(resolve => setTimeout(resolve, 16));
    await recovering.stop(false);
    assert(recoveryAttempts >= 2, 'registration must retry after BackOffice becomes available again');
    assert(recovering._metrics.failures >= 1, 'the unavailable BackOffice attempt must remain observable');
    assert(recovering._metrics.successes >= 1, 'the next retry must recover registration without a runtime restart');

    const permanent = Object.assign({}, definition, { _started: false, _terminalRegistrationFailure: false,
        _registrationPromise: null, _timer: null, _running: false, _operationalState: { expiresAt: Date.now() + 30000 },
        _metrics: { attempts: 0, successes: 0, failures: 0 }, LOG: { warn: (...args) => warnings.push(args) } });
    let permanentAttempts = 0;
    const warnings = [];
    SERVICE.DefaultModuleService.fetch = async () => {
        permanentAttempts++;
        throw Object.assign(new Error('private-invalid-descriptor-sentinel'), { code: 'ERR_BOF_00000', responseCode: 400 });
    };
    const refreshBefore = refreshedRuntimeTokens;
    permanent.start();
    await new Promise(resolve => setTimeout(resolve, 30));
    assert.equal(permanentAttempts, 1, 'permanent validation must not generate a five-second retry storm');
    assert.equal(permanent._timer, null);
    assert.equal(await permanent.runRegistration(), false);
    assert.equal(permanentAttempts, 1, 'a latched rejected cycle cannot be silently replayed');
    assert.equal(refreshedRuntimeTokens, refreshBefore);
    assert.equal(permanent.getReadinessStatus().status, 'DOWN', 'old operational evidence cannot conceal a terminal rejection');
    assert.equal(permanent.getDiagnostics().readiness.reasonCode, 'BACKOFFICE_REGISTRATION_REPAIR_REQUIRED');
    assert.equal(JSON.stringify(warnings).includes('private-invalid-descriptor-sentinel'), false);
    assert.equal(JSON.stringify(permanent.getDiagnostics()).includes('private-invalid-descriptor-sentinel'), false);
    for (const error of [{ code: 'ERR_BOF_00000', status: 503, responseCode: 400 },
        { code: 'ERR_BOF_00000', responseCode: 400, metadata: { transportFailure: { code: 'REMOTE_HTTP_503', httpStatus: 503 } } },
        { code: 'ERR_AUTH_00001', responseCode: 400 }, { code: 'ERR_SYS_00000', responseCode: 400 },
        { message: 'Invalid module registration batch', status: 400 }])
        assert.equal(permanent.isPermanentRegistrationFailure(error), false);
    assert.equal(permanent.isPermanentRegistrationFailure({ code: 'ERR_BOF_00000', status: 400 }), true);
    assert.equal(permanent.isRefreshableAuthorizationFailure(new Error('expired runtime credential')), false,
        'message text must not trigger credential refresh');
    await permanent.stop(false);
    SERVICE.DefaultModuleService.fetch = async () => ({ code: 'SUC_BOF_00000', data: { instanceId: 'cms-instance', registeredModules: 2, operationalState: { instanceId: 'cms-instance',
        projectCode: 'envs', expiresAt: Date.now() + 30000, modules: ['cms', 'utility'].map(moduleName => ({ moduleName, enabled: true })) } } });
    assert.equal(await permanent.runRegistration(), true, 'explicit stop resets the rejected cycle after operator repair');

    for (const failure of [{ code: 'ECONNREFUSED' }, { code: 'EOPENBREAKER' }, { status: 503, code: 'ERR_BOF_00000' },
        { code: 'ERR_BOF_00000', responseCode: 400, metadata: { transportFailure: { code: 'REMOTE_HTTP_503', httpStatus: 503 } } }]) {
        let attempts = 0;
        SERVICE.DefaultModuleService.fetch = async () => {
            attempts++;
            if (attempts === 1) throw Object.assign(new Error('temporary unavailable'), failure);
            return { code: 'SUC_BOF_00000', data: { instanceId: 'cms-instance', registeredModules: 2, operationalState: { instanceId: 'cms-instance', projectCode: 'envs',
                expiresAt: Date.now() + 30000, modules: ['cms', 'utility'].map(moduleName => ({ moduleName, enabled: true })) } } };
        };
        const transient = Object.assign({}, definition, { _started: false, _registrationPromise: null,
            _metrics: { attempts: 0, successes: 0, failures: 0 }, LOG: { warn() {} } });
        transient.start();
        await new Promise(resolve => setTimeout(resolve, 25));
        assert.ok(transient._metrics.successes >= 1, 'transient connection/circuit/503 failure must recover');
        assert.equal(transient._terminalRegistrationFailure, false);
        await transient.stop(false);
    }
    const state = { instanceId: 'cms-instance', projectCode: 'envs', expiresAt: Date.now() + 10000,
        modules: [{ moduleName: 'cms', enabled: true }] };
    const accepted = { code: 'SUC_BOF_00000', data: { instanceId: 'cms-instance', registeredModules: 1, operationalState: state } };
    for (const invalid of [{ ...accepted, code: 'SUC_BOF_00001' }, { ...accepted, success: false }, { ...accepted, result: {} },
        { ...accepted, data: { ...accepted.data, instanceId: 'different' } },
        { ...accepted, data: { ...accepted.data, registeredModules: 0 } }]) {
        permanent.recordOperationalState(accepted, ['cms']);
        assert.throws(() => permanent.recordOperationalState(invalid, ['cms']), /state is missing or invalid/);
        assert.equal(permanent._operationalState, null);
    }
    permanent._registered = ['cms'];
    permanent._registeredTarget = { moduleName: 'backoffice', connectionName: 'default' };
    for (const invalid of [{ code: 'ERR_BOF_00000', data: { removed: 1 } },
        { code: 'SUC_BOF_00001', data: { removed: -1 } }, { code: 'SUC_BOF_00001', data: { removed: 1 }, result: {} }]) {
        SERVICE.DefaultModuleService.fetch = async () => invalid;
        assert.equal(await permanent.deregister(), false);
    }
    SERVICE.DefaultModuleService.fetch = async () => ({ code: 'SUC_BOF_00001', data: { removed: 0 } });
    assert.equal(await permanent.deregister(), true);
    console.log('Module registration agent validated');
}

run().catch(error => { console.error(error); process.exit(1); });
