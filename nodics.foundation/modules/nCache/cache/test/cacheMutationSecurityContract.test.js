/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const assert = require('assert');
const path = require('path');
const repositoryRoot = path.resolve(__dirname, '../../../../../');

/**
 * @module cache/test/cacheMutationSecurityContract
 * @description Verifies permissioned cache mutation routes, governed administrative permissions, and tenant/module-safe service boundaries.
 * @layer test
 * @owner cache
 * @override Projects may replace administrative groups or route definitions while preserving explicit permissions and tenant/module isolation.
 */

const routerDefinitions = require('../../../nRouter/src/router/routers');
const identityCatalogueFixture = require(path.join(repositoryRoot,
    'nodics.platform/modules/profile/test/helpers/identityCatalogueFixture'));
const userGroupsData = identityCatalogueFixture.records('UserGroup');

const mutationRoutes = [
    routerDefinitions.common.flushCache.flushKey,
    routerDefinitions.common.flushCache.flushPrefix,
    routerDefinitions.common.flushCache.flushAPIAll,
    routerDefinitions.common.updateRouterCacheConfig.apiConfig,
    routerDefinitions.common.updateSchemaCacheConfig.itemConfig
];

mutationRoutes.slice(0, 3).forEach(route => {
    assert.strictEqual(route.method, 'DELETE', 'Cache flush routes must use DELETE');
    assert.strictEqual(route.permission, 'cache.flush');
});
assert.strictEqual(mutationRoutes[3].method, 'POST');
assert.strictEqual(mutationRoutes[3].permission, 'cache.configuration.router.update');
assert.strictEqual(mutationRoutes[4].method, 'POST');
assert.strictEqual(mutationRoutes[4].permission, 'cache.configuration.item.update');
mutationRoutes.forEach(route => {
    assert.deepStrictEqual(route.accessGroups, ['runtimeConfigAdminUserGroup']);
    assert.notStrictEqual(route.method, 'GET', 'Cache mutations must never be exposed as GET');
});

const cachePermissions = ['cache.flush', 'cache.configuration.router.update', 'cache.configuration.item.update'];
const permissionCodes = identityCatalogueFixture.records('Permission').filter(row => row.active === true).map(row => row.code);
cachePermissions.forEach(permission => assert(permissionCodes.includes(permission)));
const persistedAdminGroups = userGroupsData.filter(group => group.code === 'runtimeConfigAdminUserGroup');
assert.strictEqual(persistedAdminGroups.length, 1);
assert.strictEqual(persistedAdminGroups[0].active, true);
cachePermissions.forEach(permission => assert(persistedAdminGroups[0].permissions.includes(permission)));

let routeActionAuthorization = { enabled: true, strict: true, groupPermissions: {} };
global.CONFIG = { get: key => key === 'routeActionAuthorization' ? routeActionAuthorization : key === 'nodeId' ? 'test-node' : undefined };
global.ENUMS = { TargetType: { MODULE_NODES: { key: 'MODULE_NODES' } } };
global.CLASSES = {
    NodicsError: class NodicsError extends Error {
        constructor(code, message) { super(message || code); this.code = code; }
    },
    CacheError: class CacheError extends Error {
        constructor(code, message) { super(message || code); this.code = code; }
    }
};

const authorizationService = require('../../../nRouter/src/service/request/defaultSecuredRequestPipelineService');
function authorize(permissions) {
    let result = {};
    authorizationService.checkAccess({
        authData: { userGroups: ['runtimeConfigAdminUserGroup'], permissions: permissions },
        router: mutationRoutes[0]
    }, {}, {
        nextSuccess: () => { result.allowed = true; },
        error: (_request, _response, error) => { result.error = error; }
    });
    return result;
}
assert.strictEqual(authorize(['cache.flush']).allowed, true);
assert.strictEqual(authorize(['runtime.config.cleanup.execute']).error.code, 'ERR_AUTH_00003');

global.NODICS = {
    getModules: () => ({ profile: { name: 'profile' } }),
    getModule: moduleName => moduleName === 'profile' ? { name: 'profile' } : undefined,
    getActiveTenants: () => ['tenant-a']
};
const cacheService = require('../src/service/cache/defaultCacheService');
const validRequest = {
    tenant: 'tenant-a',
    moduleName: 'profile',
    authData: { tenant: 'tenant-a' },
    httpRequest: { body: {} }
};
assert.strictEqual(cacheService.validateMutationScope(validRequest), true);
assert.throws(() => cacheService.validateMutationScope(Object.assign({}, validRequest, { tenant: 'tenant-b' })), error => error.code === 'ERR_CACHE_00007');
assert.throws(() => cacheService.validateMutationScope(Object.assign({}, validRequest, { moduleName: 'unknown' })), error => error.code === 'ERR_CACHE_00007');
assert.throws(() => cacheService.validateMutationScope(Object.assign({}, validRequest, { httpRequest: { body: { tenant: 'tenant-b' } } })), error => error.code === 'ERR_CACHE_00007');
assert.throws(() => cacheService.validateMutationScope(Object.assign({}, validRequest, { httpRequest: { body: { moduleName: 'system' } } })), error => error.code === 'ERR_CACHE_00007');
assert.throws(() => cacheService.validateMutationScope(Object.assign({}, validRequest, { config: { targetModuleName: 'system' } })), error => error.code === 'ERR_CACHE_00007');

let publishedEvent;
global.SERVICE = { DefaultEventService: { publish: event => { publishedEvent = event; return Promise.resolve(true); } } };
require('node:test')('admitted local and peer Cache changes preserve original tenant and route authority', async () => {
    await cacheService.publishCacheChangeEvent(validRequest, 'apiCacheChange');
    assert.strictEqual(publishedEvent.tenant, 'tenant-a');
    assert.strictEqual(publishedEvent.target, 'profile');
    const events = require('../../../nEvent/src/service/event/defaultEventService');
    const Emitter = require('../../../nEvent/src/lib/eventService');
    const emitter = new Emitter();
    const registered = new Map();
    const module = { name: 'system', eventService: emitter, routers: {} };
    const model = { tenant: validRequest.tenant, cache: { enabled: false } };
    NODICS.getModule = name => name === module.name ? module : undefined;
    NODICS.getRouter = (name, owner) => owner === module.name ? registered.get(name) : undefined;
    NODICS.getModels = (owner, tenant) => owner === module.name && tenant === model.tenant ? { EmployeeModel: model } : {};
    NODICS.isNTestRunning = () => false;
    NODICS.getServerState = () => 'started';
    NODICS.getActiveChannel = () => 'runtime';
    const config = { event: { remotePublishEnabled: false }, routeActionAuthorization, cache: {},
        defaultErrorCodes: require('../../../nCommon/config/properties').defaultErrorCodes };
    CONFIG.get = key => config[key];
    global.UTILS = { isObject: value => Boolean(value && typeof value === 'object'), isBlank: value => !value, createModelName: () => 'EmployeeModel' };
    CLASSES.NodicsError = require('../../../nCommon/src/lib/nodicsError');
    CLASSES.EventError = require('../../../nEvent/src/lib/eventError');
    const routerOwner = require('../../../nRouter/src/service/router/defaultRouterService');
    global.SERVICE = {
        DefaultStatusService: { get: code => ({ code: '403', message: code }) },
        DefaultRequestHandlerPipelineService: require('../../../nRouter/src/service/request/defaultRequestHandlerPipelineService'),
        DefaultSecuredRequestPipelineService: authorizationService,
        DefaultRouterOperationService: { ...require('../../../nRouter/src/service/router/defaultRouterOperationService'),
            post() {}, delete() {} },
        DefaultEventService: { ...events, LOG: { debug() {}, error() {} } },
        DefaultCacheChangeListenerService: require('../src/service/event/defaultCacheChangeListenerService'),
        DefaultCachePolicyService: require('../src/service/policy/defaultCachePolicyService'),
        DefaultCacheService: cacheService
    };
    global.CONTROLLER = { DefaultEventController: require('../../../nEvent/src/controller/defaultEventController') };
    global.FACADE = { DefaultEventFacade: require('../../../nEvent/src/facade/defaultEventFacade') };
    NODICS.addRouter = (name, row) => { registered.set(name, row); module.routers[name] = row; };
    config.servers = { options: { contextRoot: 'test' } };
    for (const [groupName, group] of Object.entries(routerDefinitions.common)) {
        if (!['updateRouterCacheConfig', 'updateSchemaCacheConfig', 'flushCache'].includes(groupName)) continue;
        assert.equal(routerOwner.isCommonRouterGroupEnabled(group, module.name), true);
        assert.equal(routerOwner.isCommonRouterGroupEnabled(group, 'profile'), false);
        for (const [routerName, routerDef] of Object.entries(group)) {
            if (routerName !== 'options') routerOwner.prepareRouter({ groupName, routerName, routerDef,
                moduleName: module.name, moduleRouter: {}, urlPrefix: module.name });
        }
    }
    for (const definition of Object.values(require('../src/event/listeners').common)) emitter.registerListener(definition);
    const human = { tenant: model.tenant, entCode: 'enterprise', principalType: 'human', tokenType: 'access',
        userGroups: ['runtimeConfigAdminUserGroup'], permissions: cachePermissions };
    const local = { tenant: model.tenant, moduleName: module.name, authData: human };
    const item = { schemaName: 'employee', cache: { enabled: true } };
    const itemReply = await cacheService.updateItemCacheConfiguration({ ...local, config: item });
    assert.equal(itemReply.result.result.reason, 'remote_event_publish_disabled');
    assert.equal(model.cache.enabled, true);
    const selectedRoute = registered.get('system_flushcache_flushkey');
    await cacheService.updateRouterCacheConfiguration({ ...local, config: { routerName: 'flushKey', cache: { ttl: 31 } } });
    assert.equal(SERVICE.DefaultCachePolicyService.getApiCacheOptions(selectedRoute, model.tenant).ttl, 31);
    assert.equal(SERVICE.DefaultCachePolicyService.getApiCacheOptions(selectedRoute, 'other')?.ttl, undefined);
    config.event.remotePublishEnabled = true;
    await assert.rejects(cacheService.updateItemCacheConfiguration({ ...local, config: { ...item, cache: { enabled: false } } }));
    assert.equal(model.cache.enabled, true);
    const normalPublisher = SERVICE.DefaultEventService;
    for (const unresolved of [{ code: 'SUC_EVNT_00001' }, { code: 'SUC_EVNT_00002', result: { skipped: true } },
        { code: 'SUC_SAVE_00000' }, { code: 'SUC_EVNT_00000', success: false }]) {
        SERVICE.DefaultEventService = { publish: async () => unresolved };
        await assert.rejects(cacheService.updateItemCacheConfiguration({ ...local, config: { ...item, cache: { enabled: false } } }));
        assert.equal(model.cache.enabled, true);
    }
    SERVICE.DefaultEventService = normalPublisher;
    module.routers.other = { ...selectedRoute };
    await assert.rejects(cacheService.handleRouterCacheChangeEvent({ ...local, config: { routerName: 'flushKey', cache: { ttl: 80 } } }));
    delete module.routers.other;
    assert.equal(SERVICE.DefaultCachePolicyService.getApiCacheOptions(selectedRoute, model.tenant).ttl, 31);
    const dispatch = (name, data, actor = human, fields = {}) =>
        CONTROLLER.DefaultEventController.handleEvent({ ...local, authData: actor, httpRequest: { body: {
            tenant: model.tenant, target: module.name, sourceName: module.name, event: name, processSync: true, data, ...fields
        } } });
    let flushed;
    SERVICE.DefaultCacheService = { ...cacheService, flushCache: async request => { flushed = request; return true; } };
    const applied = await dispatch('cacheInvalidation', { channelName: 'router', prefix: 'employee' });
    assert.equal(applied.code, 'SUC_EVNT_00000');
    assert.equal(flushed.authData, human);
    assert.equal(flushed.internalCacheOperation, undefined);
    assert.equal(flushed.suppressPropagation, true);
    assert.equal(flushed.prefix, 'employee');
    // The same secured route also admits an originally authenticated API-key principal with its own action grant.
    const directKey = { tenant: human.tenant, entCode: human.entCode, person: { principalType: 'service' },
        userGroups: ['runtimeConfigAdminUserGroup'], permissions: ['cache.flush'] };
    await dispatch('cacheInvalidation', { channelName: 'router', keys: ['employee'] }, directKey);
    assert.equal(flushed.authData, directKey);
    assert.deepEqual(flushed.keys, ['employee']);
    const edit = { ...item, cache: { enabled: false } };
    await dispatch('itemCacheChange', edit);
    assert.equal(model.cache.enabled, false);
    await dispatch('apiCacheChange', { schemaName: 'flushCache', routerName: 'flushKey', cache: { ttl: 29 } });
    assert.equal(SERVICE.DefaultCachePolicyService.getApiCacheOptions(selectedRoute, model.tenant).ttl, 29);
    await assert.rejects(dispatch('itemCacheChange', item, { ...human, permissions: ['cache.flush'] }, { authData: human }));
    await assert.rejects(dispatch('itemCacheChange', item, { ...human, userGroups: ['userGroup'] }));
    await assert.rejects(dispatch('itemCacheChange', item, { ...human, principalType: 'service', tokenType: 'service',
        runtimeScope: {}, modules: ['system'] }));
    await assert.rejects(dispatch('itemCacheChange', item, human, { tenant: 'other' }));
    await assert.rejects(dispatch('itemCacheChange', item, human, { sourceName: 'other' }));
    const itemRoute = registered.get('system_updateschemacacheconfig_itemconfig');
    itemRoute.active = false;
    await assert.rejects(dispatch('itemCacheChange', item));
    itemRoute.active = true;
    itemRoute.apiExposure = { category: 'closed', requireAdmission: true };
    await assert.rejects(dispatch('itemCacheChange', item));
    assert.equal(model.cache.enabled, false);
    flushed = undefined;
    await assert.rejects(dispatch('cacheInvalidation', { channelName: 'router', keys: [] }));
    await assert.rejects(dispatch('cacheInvalidation', { channelName: 'router', prefix: '' }));
    assert.equal(flushed, undefined);
    console.log('Cache mutation security contracts validated');
});
