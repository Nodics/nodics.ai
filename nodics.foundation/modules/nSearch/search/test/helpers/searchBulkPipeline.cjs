/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module search/test/helpers/searchBulkPipeline
 * @description Exercises the routed bulk service, scoped owner hooks, real pipeline terminals and Elasticsearch model with an isolated client.
 * @layer test
 * @owner search
 * @override Extend the cases when adding a bulk operation while preserving receiver and tenant scope.
 */
const assert = require('node:assert/strict');
const modules = '../../../../';

/** Runs the registered Search bulk pipeline against owner definitions and an isolated client. */
module.exports = async function verifySearchBulkPipeline() {
    const log = { debug() {}, error() {}, warn() {} };
    require(modules + 'nConfig/config/prescripts').addStringCamelCaseFunction();
    global.UTILS = { ...require(modules + 'nConfig/src/utils/utils'), ...require(modules + 'nCommon/src/utils/utils'),
        isObject: require('lodash').isPlainObject };
    global.ENUMS = { InterceptorType: { search: { key: 'search' } } };
    const defaultErrorCodes = { ...require(modules + 'nCommon/config/properties').defaultErrorCodes,
        ...require('../../config/properties').defaultErrorCodes };
    global.CONFIG = { get: key => key === 'defaultErrorCodes' ? defaultErrorCodes : undefined };
    global.CLASSES = { NodicsError: require(modules + 'nCommon/src/lib/nodicsError'),
        PipelineNode: require(modules + 'nPipeline/src/lib/pipelineNode'), PipelineHead: require(modules + 'nPipeline/src/lib/pipelineHead') };
    CLASSES.SearchError = require('../../src/lib/searchError');
    global.PIPELINE = { ...require(modules + 'nPipeline/src/pipelines/pipelines'), ...require('../../src/pipelines/pipelines') };
    const statuses = require('../../src/utils/statusDefinitions');
    const hooks = names => Object.fromEntries(names.map(name => [name, {
        index: 1, trigger: name.startsWith('pre') ? 'preDoBulk' : 'postDoBulk', handler: 'BulkHooks.' + name
    }]));
    const calls = [];
    const handler = phase => async (request, response) => {
        calls.push(phase);
        assert.equal(request.authData.serviceId, 'batchPrincipal');
        if (phase.startsWith('post')) assert.equal(response.success.result.items.length, 1);
        if (request.refuse === phase) throw new Error('Bulk owner refusal');
    };
    global.SERVICE = {
        DefaultLoggerService: { ...require(modules + 'nConfig/src/service/DefaultLoggerService'), createLogger: () => log },
        DefaultStatusService: { get: key => statuses[key] || { code: 500, message: key } },
        DefaultPipelineService: { ...require(modules + 'nPipeline/src/service/pipeline/defaultPipelineService'), LOG: log },
        DefaultDoBulkModelsInitializerService: { ...require('../../src/service/procs/doBulk/defaultDoBulkModelsInitializerService'), LOG: log },
        DefaultSearchConfigurationService: { ...require('../../src/service/config/defaultSearchConfigurationService'), validators: {}, interceptors: {}, LOG: log },
        DefaultValidatorService: require(modules + 'nValidator/src/service/validator/defaultValidatorService'),
        DefaultValidatorConfigurationService: { ...require(modules + 'nValidator/src/service/config/defaultValidatorConfigurationService'), LOG: log,
            rawValidators: { tenantA: { search: { product: hooks(['preValidator','postValidator']) } } } },
        DefaultInterceptorConfigurationService: { ...require(modules + 'nCommon/src/service/config/defaultInterceptorConfigurationService'),
            rawInterceptors: { search: { product: hooks(['preInterceptor','postInterceptor']) } } },
        DefaultInterceptorService: require(modules + 'nCommon/src/service/interceptor/defaultInterceptorService'),
        BulkHooks: Object.fromEntries(['preValidator','postValidator','preInterceptor','postInterceptor'].map(phase => [phase,handler(phase)]))
    };
    const service = require('../../src/service/common');
    const provider = require('../../../elastic/src/schemas/elasticSearchModel').default;
    const client = { async bulk(query) { calls.push('provider'); assert.equal(query.index,'products'); return { items: [{index:{status:201}}] }; } };
    const model = { moduleName:'catalog', indexName:'product', indexDef:{indexName:'products', cache:{enabled:true}}, LOG:log,
        searchEngine:{ getOptions: () => ({}), getConnection: () => client } };
    provider.defineDefaultDoBulk(model);
    global.NODICS = { getActiveTenants: () => ['tenantA','tenantB'], getModels: () => ({mdlnm:{indexName:'product', schemaName:'ProductRecord'}}),
        getSearchModel: (owner,tenant,index) => { assert.equal(owner,'catalog'); assert.equal(index,'product'); return model; } };
    const cacheKeys = new Set();
    const invalidations = [];
    const cacheConfiguration = require(modules + 'nCache/cache/src/service/config/defaultCacheConfigurationService');
    const localCache = { ...require(modules + 'nCache/nodeCache/src/service/cache/defaultLocalCacheService'), LOG: log };
    SERVICE.DefaultCacheConfigurationService = {
        ...cacheConfiguration,
        channels: { catalog: { router: {}, search: {} } }
    };
    SERVICE.DefaultCacheService = {
        ...require(modules + 'nCache/cache/src/service/cache/defaultCacheService'),
        recordCacheMetric() {},
        async flushCache(options) {
            invalidations.push([options.tenant, options.channelName, options.resourceName]);
            assert.equal(options.authData.serviceId, 'batchPrincipal');
            assert.equal(options.moduleName, 'catalog');
            assert.equal(options.internalCacheOperation, true);
            await localCache.flushByPrefix({
                ...options,
                channel: { channelName: options.channelName, client: {
                    keys: () => [...cacheKeys], del: key => cacheKeys.delete(key)
                } }
            });
        }
    };
    const data = [{ index:{_id:'1'} },{ code:'item' }];
    const run = (opts = {}) => {
        calls.length = 0;
        invalidations.length = 0;
        return service.doBulk({ moduleName:'catalog', tenant:'tenantA', indexName:'product', authData:{serviceId:'batchPrincipal'}, models:data, ...opts });
    };
    for (let attempt=0; attempt<2; attempt++) {
        const result = await run();
        assert.equal(result.code,'SUC_SRCH_00000');
        assert.deepEqual(calls,['preInterceptor','preValidator','provider','postValidator','postInterceptor']);
    }
    for (const tenant of ['tenantA', 'tenantB']) {
        cacheKeys.add('search_catalog_' + tenant + '_product_query');
        cacheKeys.add('router_catalog_' + tenant + '_ProductRecord_read');
    }
    await run({tenant:'tenantB'});
    assert.deepEqual(calls,['preInterceptor','provider','postInterceptor']);
    assert.deepEqual(invalidations, [
        ['tenantB', 'router', 'ProductRecord'], ['tenantB', 'search', 'product']
    ]);
    assert.deepEqual([...cacheKeys], ['search_catalog_tenantA_product_query', 'router_catalog_tenantA_ProductRecord_read']);
    for (const [phase,expected] of [
        ['preInterceptor',['preInterceptor']],
        ['preValidator',['preInterceptor','preValidator']],
        ['postValidator',['preInterceptor','preValidator','provider','postValidator']],
        ['postInterceptor',['preInterceptor','preValidator','provider','postValidator','postInterceptor']]
    ]) {
        const node = 'apply' + phase[0].toUpperCase() + phase.slice(1) + 's';
        await assert.rejects(run({ refuse: phase }), error => {
            assert.ok(error.contexts.some(context => context.nodeName === node));
            if (phase === 'preValidator') assert.equal(error.code, 'ERR_SRCH_00007');
            if (phase === 'postValidator') assert.equal(error.code, 'ERR_SRCH_00008');
            return true;
        });
        assert.deepEqual(calls,expected);
        assert.equal(invalidations.length, phase.startsWith('post') ? 2 : 0);
    }
    await assert.rejects(run({models:[{delete:{_index:'unrelated'}}]}), error => error.code==='ERR_SRCH_00000' && error.contexts.some(c=>c.nodeName==='executeQuery'));
    assert.deepEqual(calls,['preInterceptor','preValidator']);
    await assert.rejects(run({tenant:'unregistered'}), error => error.contexts.some(c=>c.nodeName==='applyPreValidators'));
    assert.deepEqual(calls, ['preInterceptor']);

    assert.equal(invalidations.length, 0);
    model.indexDef.cache.enabled = false;
    await run();
    assert.deepEqual(invalidations, [['tenantA', 'router', 'ProductRecord']]);
    SERVICE.DefaultCacheService.flushCache = async () => { throw new Error('Optional cache unavailable'); };
    await run();
    assert.equal(calls.filter(call => call === 'provider').length, 1);
    delete SERVICE.DefaultCacheService;
    SERVICE.DefaultInterceptorConfigurationService.setRawInterceptors({});
    SERVICE.DefaultSearchConfigurationService.interceptors = {};
    await run({ tenant: 'tenantB' });
    assert.deepEqual(calls, ['provider']);

    // The index deletion uses the same generated service and tenant-scoped cache contract.
    SERVICE.DefaultDoRemoveIndexInitializerService = {
        ...require('../../src/service/procs/doRemoveIndex/defaultDoRemoveIndexInitializerService'), LOG: log
    };
    provider.defineDefaultRemoveIndex(model);
    model.indexDef.cache.enabled = true;
    model.tntCode = 'tenantA';
    let reply = { acknowledged: true };
    let refuseProvider = false;
    let refuseCache = false;
    const removeCalls = [];
    client.indices = { async delete(query) {
        assert.equal(query.index, 'products');
        removeCalls.push('delete');
        if (refuseProvider) throw new Error('offline provider');
        return reply;
    } };
    SERVICE.DefaultCacheService = { async invalidateResource(input) {
        assert.equal(input.tenant, 'tenantA');
        assert.equal(input.authData.serviceId, 'testRemover');
        assert.equal(input.moduleName, 'catalog');
        removeCalls.push(input.cacheType + ':' + input.resourceName);
        if (refuseCache) throw new Error('offline cache');
    } };
    const remove = (changes = {}) => {
        removeCalls.length = 0;
        return service.doRemoveIndex({ moduleName:'catalog', tenant:'tenantA', indexName:'product',
            authData: {tenant:'tenantA', serviceId:'testRemover'}, ...changes });
    };
    const expected = ['delete', 'router:ProductRecord', 'search:product'];
    for (const value of [{acknowledged:true}, {body:{acknowledged:true}}]) {
        reply = value;
        assert.deepEqual((await remove()).result, value);
        assert.deepEqual(removeCalls, expected);
    }
    for (const value of [{acknowledged:false}, {}, {acknowledged:'true'}]) {
        reply = value;
        await remove(); assert.deepEqual(removeCalls, ['delete']);
    }
    reply = {acknowledged:true};
    refuseProvider = true;
    await assert.rejects(remove()); assert.deepEqual(removeCalls, ['delete']);
    refuseProvider = false;
    await assert.rejects(remove({tenant:'tenantB'}));
    assert.deepEqual(removeCalls, []);
    await assert.rejects(remove({authData:{tenant:'tenantB',serviceId:'testRemover'}}));
    assert.deepEqual(removeCalls, []);
    model.indexDef.cache.enabled = false;
    await remove(); assert.deepEqual(removeCalls, expected.slice(0,2));
    model.indexDef.cache.enabled = true;
    refuseCache = true;
    await remove(); assert.deepEqual(removeCalls, expected);
    refuseCache = false;
    SERVICE.DefaultSearchConfigurationService.interceptors.product = { postDoRemoveIndex: [{handler:'RemovalHooks.check'}] };
    SERVICE.RemovalHooks = {check: async () => {removeCalls.push('post');throw new Error('post refusal');}};
    await assert.rejects(remove()); assert.deepEqual(removeCalls, [...expected,'post']);
};
