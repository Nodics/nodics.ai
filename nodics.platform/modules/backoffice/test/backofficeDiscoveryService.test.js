/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module backoffice/test/backofficeDiscoveryService
 * @description Validates bounded OpenAPI normalization, authority filtering, hashing, change classification,
 *   and safe snapshot preservation.
 * @layer test
 * @owner backoffice
 * @override Extend the backoffice test fixtures and expectations when this owner contract changes.
 */
const assert = require('assert');

let policy = { ...require('../config/properties').backofficeRegistry.discovery, enabled: true, maxPaths: 10, maxOperations: 10, allowedHosts: ['cms.example'], refreshIntervalMs: 60000 };
global.CONFIG = { get: key => key === 'backofficeRegistry' ? { allowedSchemes: ['https'], discovery: policy } :
    key === 'defaultTenant' ? 'default' : undefined };
global.NODICS = { getInternalAuthToken: tenant => tenant === 'default' ? 'internal-token' : undefined };
let fetchedRequest;
global.SERVICE = { DefaultModuleService: {
    buildExternalRequest: options => Object.assign({ headers: options.header }, options),
    fetch: request => { fetchedRequest = request; return Promise.resolve({ openapi: '3.0.3', paths: {} }); }
} };
const definition = require('../src/service/discovery/defaultBackofficeDiscoveryService');
const service = Object.assign({}, definition, { _snapshots: new Map(), _inflight: new Map(),
    _metrics: { attempts: 0, successes: 0, failures: 0, breakingChanges: 0, lastSuccessAt: null, lastFailureAt: null } });

const registration = { moduleName: 'cms', instanceId: 'runtime-1', clientCallable: true,
    endpoint: 'https://cms.example/nodics/cms', backoffice: { discovery: {
        openApiPath: '/nodics/system/v0/contract/openapi/internal', contractVersion: 0
    } } };
const operation = (id, method, permissions) => ({ operationId: id, 'x-nodics': {
    moduleName: 'cms', schemaName: 'cmsPage', operation: method, permissions: permissions || []
} });
const document = paths => ({ openapi: '3.0.3', paths: paths });

async function run() {
    assert.strictEqual(service.buildContractUrl(registration), 'https://cms.example/nodics/system/v0/contract/openapi/internal');
    assert.throws(() => service.buildContractUrl(Object.assign({}, registration, { endpoint: 'https://evil.example/nodics/cms' })));
    assert.throws(() => service.buildContractUrl(Object.assign({}, registration, { endpoint: 'file:///tmp/contract' })));
    await assert.rejects(service.fetchContract({ ...registration, endpoint: 'http://cms.example/nodics/cms' }), /verified HTTPS/);
    await service.fetchContract({ ...registration, endpoint: 'http://cms.example/nodics/cms', httpsEndpoint: registration.endpoint });
    assert.deepEqual(fetchedRequest.secureTransport, { required: true });
    assert.strictEqual(fetchedRequest.header.Authorization, 'Bearer internal-token');
    assert.strictEqual(fetchedRequest.followRedirects, false);
    assert.strictEqual(fetchedRequest.maxResponseBytes, 5242880);

    let initial = await service.discover(registration, document({
        '/nodics/cms/v0/page': { get: operation('cms_page_get', 'get'), post: operation('cms_page_post', 'save') },
        '/nodics/profile/v0/user': { get: { operationId: 'profile_user_get', 'x-nodics': { moduleName: 'profile' } } }
    }));
    assert.strictEqual(initial.changeClassification, 'INITIAL');
    assert.strictEqual(initial.operations.length, 2, 'normalization must retain only operations owned by the registered module');
    assert.deepStrictEqual(initial.schemas, ['cmsPage']);
    assert.strictEqual(initial.hash.length, 64);
    let singularPermission = service.normalizeOpenApi(registration, document({
        '/nodics/cms/v0/page': { get: { operationId: 'cms_page_get', 'x-nodics': {
            moduleName: 'cms', permission: 'cms.page.read', permissions: ['cms.catalogue.read']
        } } }
    }));
    assert.deepStrictEqual(singularPermission.operations[0].permissions,
        ['cms.catalogue.read', 'cms.page.read'],
        'normalization must preserve both singular and plural route permissions');

    let expanded = await service.discover(registration, document({
        '/nodics/cms/v0/page': { get: operation('cms_page_get', 'get'), post: operation('cms_page_post', 'save') },
        '/nodics/cms/v0/site': { get: operation('cms_site_get', 'get') }
    }));
    assert.strictEqual(expanded.changeClassification, 'NON_BREAKING');
    let acceptedHash = expanded.hash;

    let afterPermissionChange = await service.discover(registration, document({
        '/nodics/cms/v0/page': { get: operation('cms_page_get', 'get', ['cms.page.read']), post: operation('cms_page_post', 'save') },
        '/nodics/cms/v0/site': { get: operation('cms_site_get', 'get') }
    }));
    assert.strictEqual(afterPermissionChange.hash, acceptedHash, 'permission changes must remain pending and preserve the safe snapshot');
    assert.strictEqual(afterPermissionChange.latestChangeClassification, 'POTENTIALLY_BREAKING');
    assert(afterPermissionChange.candidateHash && afterPermissionChange.candidateHash !== acceptedHash);

    let afterBreaking = await service.discover(registration, document({
        '/nodics/cms/v0/page': { get: operation('cms_page_get', 'get') }
    }));
    assert.strictEqual(afterBreaking.hash, acceptedHash, 'breaking discovery must preserve the last safe active snapshot');
    assert.strictEqual(afterBreaking.latestChangeClassification, 'BREAKING');
    assert(afterBreaking.candidateHash && afterBreaking.candidateHash !== acceptedHash);

    await assert.rejects(service.discover(registration, { openapi: '2.0', paths: {} }));
    policy.maxOperations = 1;
    await assert.rejects(service.discover(registration, document({ '/nodics/cms/v0/page': {
        get: operation('cms_page_get', 'get'), post: operation('cms_page_post', 'save')
    } })));
    assert.strictEqual(service.getDiagnostics().failures, 2);
    assert.strictEqual(service.reconcileActiveModules([]), 1, 'orphaned process discovery state must be removed');
    assert.strictEqual(service.getSnapshot('cms'), undefined);
    let observedRequests = [];
    const reportingPrincipal = { tokenType: 'service', serviceId: 'runtime-1', runtimeScope: {}, userGroups: [] };
    const ownerAuth = { isSystem: true, userGroups: ['configuredOwnerGroup'] };
    SERVICE.DefaultBackofficeContractRepositoryService = {
        getReconciliationRequest: request => ({ tenant: request.tenant, authData: ownerAuth }),
        getActiveSnapshot: async (_module, request) => { observedRequests.push(request); return undefined; },
        recordDiscovery: async (_snapshot, request) => { observedRequests.push(request); return { state: 'ACTIVE' }; }
    };
    await service.discover(registration, document({ '/nodics/cms/v0/page': { get: operation('cms_page_get', 'get') } }), { authData: reportingPrincipal });
    assert.equal(observedRequests.length, 2);
    assert(observedRequests.every(request => request.tenant === 'default' && request.authData === ownerAuth));
    assert.deepStrictEqual(reportingPrincipal.userGroups, [], 'Background persistence must not add groups to the reporting token');
    assert.equal(observedRequests[1].sourceInstanceId, 'runtime-1');
    console.log('BackOffice discovery service validated');
}

run().catch(error => { console.error(error); process.exit(1); });
