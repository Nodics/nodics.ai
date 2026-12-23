/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nService/test/moduleInvocationContract
 * @description Verifies the shared local-versus-remote module invocation
 * contract used by split-runtime services.
 * @layer test
 * @owner nService
 * @override Add project-specific cases in the contributing module’s test suite.
 */

const assert = require('assert');
const { isDeepStrictEqual } = require('node:util');

class NodicsError extends Error {
    constructor(code, message) {
        const input = typeof code === 'object' && code !== null ? code : { code, message };
        super(input.message || String(input.code));
        this.code = input.code;
        this.metadata = input.metadata;
    }
    static cleanContext(context) {
        return Object.fromEntries(Object.entries(context || {}).filter(([, value]) => value !== undefined && value !== null && value !== ''));
    }
    addContext(context) {
        this.contexts = this.contexts || [];
        this.contexts.push(NodicsError.cleanContext(context));
        return this;
    }
}

let activeModules = ['inventory'];
let availableEndpoints = ['profile'];
let capturedRequest;
let fetchedRequest;
let registryOwners = [];
let remoteOnlyConnections = [];

global.CLASSES = {
    NodicsError: NodicsError
};
global.CONFIG = {
    get: key => {
        if (key === 'backofficeRegistration') return { maxModulesPerRegistration: 8 };
        if (key === 'defaultContentType') return 'application/json';
        if (key === 'defaultTenant') return 'default';
        if (key === 'contextRoot') return 'nodics';
        if (key === 'runtimeRole') return { code: 'INVENTORY', publication: 'OPERATIONAL' };
        if (key === 'serviceCommunication') return {
            timeoutMs: 1000,
            connectionPool: {},
            retry: { maxAttempts: 1 },
            circuitBreaker: { enabled: false }
        };
        return undefined;
    }
};
global.NODICS = {
    isModuleActive: moduleName => activeModules.includes(moduleName),
    getInternalAuthToken: tenant => tenant === 'default' ? 'service-token' : undefined
};
global.UTILS = {
    isBlank: value => !value || Object.keys(value).length === 0
};
global.SERVICE = {
    DefaultInventoryService: {
        reserve: request => Promise.resolve({ mode: 'local', sku: request.sku })
    },
    DefaultModulesConfigurationService: {
        isAvailableModuleConfig: moduleName => availableEndpoints.includes(moduleName)
    },
    DefaultRouterService: {
        getModuleServerConfig: connection => ({ getOptions: () => ({ remoteOnly: remoteOnlyConnections.includes(connection) }) }),
        prepareUrl: (options, peer) => {
            capturedRequest = options;
            const origin = options.secured ? 'https://remote.test:4301' : 'http://remote.test';
            return origin + '/nodics/' + (peer?.prefix || options.moduleName);
        }
    },
    DefaultRuntimeRegistryResolverService: {
        resolveOwner: options => Promise.resolve(registryOwners.find(owner => owner.moduleName === options.moduleName))
    }
};

const definition = require('../src/service/module/defaultModuleService');
const service = Object.assign({}, definition, {
    LOG: { debug: function () {} },
    fetch: request => {
        fetchedRequest = request;
        return Promise.resolve({ result: [{ code: 'ENT' }] });
    }
});

(async function () {
    const protectedOptions = {
        moduleName: 'profile', apiName: '/internal/tenants/bootstrap', methodName: 'GET',
        followRedirects: false, secureTransport: { required: true }
    };
    const staticRequest = service.buildRequest(protectedOptions);
    assert.strictEqual(staticRequest.uri, 'https://remote.test:4301/nodics/profile/v0/internal/tenants/bootstrap');
    service.assertSecureTransport(staticRequest);
    const owner = { endpoint: 'http://registry.test:4300/nodics/profile', httpsEndpoint: 'https://registry.test:4301/nodics/profile' };
    const registered = service.buildRuntimeRegistryRequest(protectedOptions, owner, {});
    assert.strictEqual(registered.uri, 'https://registry.test:4301/nodics/profile/v0/internal/tenants/bootstrap');
    service.assertSecureTransport(registered);
    const params = new URLSearchParams({ storeCode: 'STORE', q: 'term&x=2 #?', locale: 'ar-AE' });
    const queryCall = { ...protectedOptions, params };
    for (const request of [service.buildRequest(queryCall), service.buildRuntimeRegistryRequest(queryCall, owner, {})]) {
        const selected = new URL(service.resolveFetchUri(request));
        assert.deepStrictEqual(Object.fromEntries(selected.searchParams), Object.fromEntries(params));
        assert.strictEqual(request.uri, selected.origin + selected.pathname);
    }
    assert.strictEqual(staticRequest.json, true);
    assert.strictEqual(registered.json, true);
    assert.strictEqual(service.buildRequest({ ...protectedOptions, responseType: false }).json, false);
    assert.strictEqual(service.buildRuntimeRegistryRequest({ ...protectedOptions, responseType: false }, owner, {}).json, false);
    const legacy = service.buildRuntimeRegistryRequest(protectedOptions, { endpoint: owner.endpoint }, {});
    assert.throws(() => service.assertSecureTransport(legacy), { code: 'ERR_AUTH_00001' });

    let local = await service.invokeModule({
        moduleName: 'inventory',
        serviceName: 'DefaultInventoryService',
        operationName: 'reserve',
        request: { sku: 'SKU-1' }
    });
    assert.deepStrictEqual(local, { mode: 'local', sku: 'SKU-1' });
    assert.strictEqual(fetchedRequest, undefined, 'Active modules must use local service when available');
    assert.strictEqual(service.getTransportDiagnostics().moduleInvocation.local, 1);

    await assert.rejects(() => service.invokeModule({
        moduleName: 'inventory',
        serviceName: 'DefaultMissingInventoryService',
        operationName: 'reserve',
        request: {}
    }), /Local module service is not available/);

    availableEndpoints = ['inventoryOnline'];
    let authorityRemote = await service.invokeModule({ requireInternalAuth: true,
        moduleName: 'inventory',
        connectionName: 'inventoryOnline',
        targetAuthority: { publication: 'ONLINE' },
        serviceName: 'DefaultInventoryService',
        operationName: 'reserve',
        apiName: '/inventory/reservations',
        request: { tenant: 'default', sku: 'SKU-2' },
        responseSelector: response => response.result[0]
    });
    assert.deepStrictEqual(authorityRemote, { code: 'ENT' });
    assert.strictEqual(capturedRequest.connectionName, 'inventoryOnline');
    assert.strictEqual(capturedRequest.targetAuthority.publication, 'ONLINE');
    assert.strictEqual(fetchedRequest.uri, 'https://remote.test:4301/nodics/inventory/v0/inventory/reservations');
    assert.strictEqual(service.getTransportDiagnostics().moduleInvocation.staticFallback, 1);

    availableEndpoints = ['profile'];
    assert.deepEqual(fetchedRequest.body, {}, 'A local request is never the wire body');
    let remote = await service.invokeModule({ requireInternalAuth: true,
        moduleName: 'profile',
        serviceName: 'DefaultEnterpriseService',
        operationName: 'get',
        apiName: '/enterprise',
        request: { tenant: 'default', query: { code: 'ENT' } },
        responseSelector: response => response.result[0]
    });
    assert.deepStrictEqual(remote, { code: 'ENT' });
    assert.strictEqual(capturedRequest.moduleName, 'profile');
    assert.strictEqual(capturedRequest.apiName, '/enterprise');
    assert.strictEqual(capturedRequest.methodName, 'POST');
    assert.strictEqual(fetchedRequest.headers.Authorization, 'Bearer service-token');
    assert.strictEqual(fetchedRequest.uri, 'https://remote.test:4301/nodics/profile/v0/enterprise');

    activeModules = ['inventory'];
    remoteOnlyConnections = ['inventoryRemote'];
    availableEndpoints = ['inventoryRemote'];
    const remoteOnly = await service.invokeModule({ requireInternalAuth: true,
        moduleName: 'inventory', connectionName: 'inventoryRemote',
        serviceName: 'DefaultInventoryService', operationName: 'reserve', apiName: '/inventory/reservations',
        request: { tenant: 'default', sku: 'REMOTE-ONLY' }
    });
    assert.deepStrictEqual(remoteOnly, { result: [{ code: 'ENT' }] });
    assert.equal(capturedRequest.connectionName, 'inventoryRemote');
    remoteOnlyConnections = [];
    assert.deepStrictEqual(await service.invokeModule({ requireInternalAuth: true, moduleName: 'inventory', serviceName: 'DefaultInventoryService',
        operationName: 'reserve', request: { sku: 'LOCAL-AGAIN' } }), { mode: 'local', sku: 'LOCAL-AGAIN' });
    availableEndpoints = [];
    await assert.rejects(() => service.invokeModule({ requireInternalAuth: true,
        moduleName: 'checkout',
        apiName: '/cart',
        request: { tenant: 'default' }
    }), /Remote module endpoint is unavailable/);
    try {
        await service.invokeModule({ requireInternalAuth: true,
            moduleName: 'checkout',
            targetAuthority: { publication: 'ONLINE' },
            apiName: '/cart',
            request: { tenant: 'default' }
        });
        assert.fail('Unavailable endpoint should expose runtime invocation diagnostics');
    } catch (error) {
        assert.strictEqual(error.metadata.runtimeInvocationDiagnostic.targetModule, 'checkout');
        assert.strictEqual(error.metadata.runtimeInvocationDiagnostic.targetPublication, 'ONLINE');
        assert.strictEqual(error.metadata.runtimeInvocationDiagnostic.phase, 'runtimeResolution');
        assert.strictEqual(error.metadata.runtimeInvocationDiagnostic.failureCode, 'REMOTE_ENDPOINT_UNAVAILABLE');
    }

    registryOwners = [{
        moduleName: 'checkout',
        instanceId: 'checkout-online-1',
        endpoint: 'https://registry.test/nodics/checkout',
        runtimeRole: { code: 'CHECKOUT_ONLINE', publication: 'ONLINE' },
        state: 'UP'
    }];
    let registryRemote = await service.invokeModule({ requireInternalAuth: true,
        moduleName: 'checkout',
        targetAuthority: { publication: 'ONLINE' },
        apiName: '/cart',
        methodName: 'GET',
        request: { tenant: 'default' },
        responseSelector: response => response.result[0]
    });
    assert.deepStrictEqual(registryRemote, { code: 'ENT' });
    assert.strictEqual(fetchedRequest.uri, 'https://registry.test/nodics/checkout/v0/cart');
    assert.strictEqual(fetchedRequest.nodicsContext.layer, 'runtime-registry');
    assert.strictEqual(fetchedRequest.nodicsContext.instanceId, 'checkout-online-1');
    assert.strictEqual(service.getTransportDiagnostics().moduleInvocation.runtimeRegistry, 1);
    assert.strictEqual(service.getTransportDiagnostics().moduleInvocation.lastResolution.source, 'runtimeRegistry');

    // Cold dispatch treats a module's prepared service name and remote publication independently.
    registryOwners = [];
    const online = { publication: 'ONLINE' };
    const exactNode = { ...online, environment: 'partnerEnv', server: 'newDeliveryServer', node: 'replica' };
    const scopeStore = { connectionName: 'newDelivery', prefix: 'inventory-api',
        server: 'newDeliveryServer', runtimeRole: online };
    availableEndpoints = ['newDelivery', 'differentRuntime'];
    SERVICE.DefaultDeploymentModuleOwnershipService = {
        hasStaticPeerConnection: alias => ['newDelivery', 'differentRuntime'].includes(alias),
        staticModuleReceiver: (name, authority, { connectionName }) => {
            if (name !== 'inventory' || !['newDelivery', undefined].includes(connectionName) ||
                ![online, exactNode].some(allowed => isDeepStrictEqual(authority, allowed))) return;
            return { ...scopeStore, node: authority.node };
        }
    };
    const coldRequest = { requireInternalAuth: true, moduleName: 'inventory', targetAuthority: online, apiName: '/placements',
        methodName: 'GET', local: false, secureTransport: { required: true }, followRedirects: false };
    await service.invokeModule(coldRequest);
    assert.equal(capturedRequest.connectionName, 'newDelivery');
    assert.equal(fetchedRequest.uri, 'https://remote.test:4301/nodics/inventory-api/v0/placements');
    assert.equal(fetchedRequest.headers.Authorization, 'Bearer service-token');
    assert.equal(service.getTransportDiagnostics().moduleInvocation.lastResolution.server, 'newDeliveryServer');
    await service.invokeModule({ requireInternalAuth: true, ...coldRequest, targetAuthority: exactNode, connectionName: 'newDelivery' });
    assert.equal(capturedRequest.nodeId, 'replica');
    const prior = fetchedRequest;
    for (const invalid of [
        { targetAuthority: { ...exactNode, node: 'wrong' } },
        { targetAuthority: exactNode, nodeId: 'wrong' },
        { targetAuthority: { ...exactNode, environment: 'wrong' } },
        { connectionName: 'differentRuntime' }, { connectionName: 'default' }
    ]) {
        await assert.rejects(() => service.invokeModule({ requireInternalAuth: true, ...coldRequest, ...invalid }),
            error => error.metadata.runtimeInvocationDiagnostic.phase === 'runtimeResolution');
        assert.strictEqual(fetchedRequest, prior);
    }
    registryOwners = [{ moduleName: 'inventory', endpoint: 'https://registry.test/remote/alternate-prefix',
        runtimeRole: online, server: 'newDeliveryServer' }];
    await service.invokeModule(coldRequest);
    assert.equal(fetchedRequest.uri, 'https://registry.test/remote/alternate-prefix/v0/placements');
    delete SERVICE.DefaultDeploymentModuleOwnershipService;

    registryOwners = [{ moduleName: 'workflow', instanceId: 'process-one',
        endpoint: 'https://registry.test/enterprise/process', runtimeRole: { code: 'PROCESS' }, state: 'UP' }];
    await service.invokeModule({ requireInternalAuth: true, moduleName: 'workflow', connectionName: 'processRemote', local: false,
        apiName: '/instances/example/actions/claim', request: { tenant: 'default' } });
    assert.strictEqual(fetchedRequest.uri, 'https://registry.test/enterprise/process/v0/instances/example/actions/claim');
    assert.strictEqual(fetchedRequest.nodicsContext.moduleName, 'workflow');
    assert.strictEqual(fetchedRequest.headers.Authorization, 'Bearer service-token');
    NODICS.getRawModule = name => name === 'workflow' ? { metaData: { prefix: 'process' } } : undefined;
    registryOwners[0].endpoint = 'https://registry.test';
    await service.invokeModule({ requireInternalAuth: true, moduleName: 'workflow', local: false, apiName: '/private' });
    const outcome = () => service.recentPeerOutcomes(30000).find(row => row.instanceId === 'process-one');
    assert.equal(outcome().outcome, 'RESPONDED');
    const fetch = service.fetch;
    service.fetch = async () => { throw Object.assign(new Error('private'), { status: 403 }); };
    await assert.rejects(service.invokeModule({ requireInternalAuth: true, moduleName: 'workflow', local: false, apiName: '/private' }));
    assert.equal(outcome().outcome, 'DENIED');
    assert.doesNotMatch(JSON.stringify(outcome()), /private|service-token|registry.test/);
    assert.equal(service.recentPeerOutcomes(0).length, 0);
    service.fetch = fetch;
    registryOwners[0].endpoint = 'https://registry.test';
    await service.invokeModule({ requireInternalAuth: true, moduleName: 'workflow', local: false, apiName: '/instances/example/actions/claim' });
    assert.strictEqual(fetchedRequest.uri, 'https://registry.test/nodics/process/v0/instances/example/actions/claim');
    delete NODICS.getRawModule;
    registryOwners = [];
    availableEndpoints = ['publicCatalog'];
    activeModules = [];
    assert.throws(() => service.buildInternalAuthorizationHeader({ moduleName: 'profile' }));
    assert.throws(() => service.buildInternalAuthorizationHeader({ header: { Authorization: '' }, requireInternalAuth: true }));
    assert.throws(() => service.buildInternalAuthorizationHeader({ authToken: undefined, requireInternalAuth: true }));
    await service.invokeModule({
        moduleName: 'publicCatalog',
        apiName: '/health',
        methodName: 'GET',
        request: {},
        requireInternalAuth: false
    });
    assert.strictEqual(fetchedRequest.headers.Authorization, undefined,
        'Explicit unauthenticated remote calls must not invent service credentials');
    NODICS.getInternalAuthToken = () => undefined;
    await assert.rejects(async () => {
        await service.invokeModule({
            requireInternalAuth: true, moduleName: 'secureCatalog',
            apiName: '/internal-health',
            methodName: 'GET',
            request: { tenant: 'default' }
        });
    }, error => {
        assert.strictEqual(error.metadata.runtimeInvocationDiagnostic.phase, 'credential');
        assert.strictEqual(error.metadata.runtimeInvocationDiagnostic.requiredCredential, 'internalServiceToken');
        assert.strictEqual(error.metadata.runtimeInvocationDiagnostic.targetModule, 'secureCatalog');
        return true;
    });

    console.log('Module invocation local/remote contract validated');
})().catch(error => {
    console.error(error);
    process.exit(1);
});
