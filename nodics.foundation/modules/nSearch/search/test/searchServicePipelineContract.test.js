/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module search/test/searchServicePipelineContract.test
 * @description Verifies search model selection, pipeline dispatch and cache hooks for bulk operations.
 * @layer test
 * @owner search
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const assert = require('assert');

const calls = [];

global.CLASSES = {
    SearchError: class SearchError extends Error {
        constructor(error, message) {
            super(message || (error && error.message) || error);
            this.code = typeof error === 'string' ? error : error && error.code;
        }
    }
};

global.NODICS = {
    getModels: function () {
        return {
            mdlnm: {
                indexName: 'enterprise'
            }
        };
    },
    getSearchModel: function (moduleName, tenant, indexName) {
        return {
            moduleName,
            tenant,
            indexName,
            indexDef: {}
        };
    }
};

global.SERVICE = {
    DefaultPipelineService: {
        start: function (pipelineName, request, response) {
            calls.push({ pipelineName, request, response });
            return Promise.resolve({ pipelineName, request, response });
        }
    },
    DefaultIndexerService: {
        prepareIndexer: function (request) {
            calls.push({ pipelineName: 'prepareIndexer', request });
            return Promise.resolve({ pipelineName: 'prepareIndexer', request });
        }
    }
};

const service = require('../src/service/common');

async function assertPipeline(operation, expectedPipeline) {
    calls.length = 0;
    const request = {
        tenant: 'tenantA',
        moduleName: 'profile',
        indexName: 'enterprise'
    };

    const result = await service[operation](request);

    assert.strictEqual(calls.length, 1, `${operation} should dispatch once`);
    assert.strictEqual(calls[0].pipelineName, expectedPipeline);
    assert.strictEqual(calls[0].request, request);
    assert.strictEqual(request.searchModel.indexName, 'enterprise');
    assert.strictEqual(result.pipelineName, expectedPipeline);
}

(async function run() {
    await assertPipeline('doRefresh', 'doRefreshIndexInitializerPipeline');
    await assertPipeline('doCheckHealth', 'doHealthCheckClusterInitializerPipeline');
    await assertPipeline('doExists', 'doExistModelInitializerPipeline');
    await assertPipeline('doGet', 'doGetModelsInitializerPipeline');
    await assertPipeline('doSearch', 'doSearchModelInitializerPipeline');
    await assertPipeline('doSave', 'doSaveModelsInitializerPipeline');
    await assertPipeline('doBulk', 'doBulkModelInitializerPipeline');
    await assertPipeline('doRemove', 'doRemoveModelsInitializerPipeline');
    await assertPipeline('doRemoveByQuery', 'doRemoveModelsByQueryInitializerPipeline');
    await assertPipeline('doGetSchema', 'doGetSchemaModelInitializerPipeline');
    await assertPipeline('doUpdateSchema', 'doUpdateSchemaModelInitializerPipeline');
    await assertPipeline('doRemoveIndex', 'doRemoveIndexInitializerPipeline');
    await assertPipeline('doIndexing', 'prepareIndexer');

    await assert.rejects(() => service.doSearch({ moduleName: 'profile' }), global.CLASSES.SearchError);

    await require('./helpers/searchBulkPipeline.cjs')();
    const getModels = NODICS.getModels, getSearchModel = NODICS.getSearchModel;
    let registryReads = 0;
    NODICS.getModels = (...args) => { registryReads++; return getModels(...args); };
    calls.length = 0;
    try {
        for (const operation of ['doSearch', 'doBulk', 'doIndexing']) {
            await assert.rejects(service[operation]({ tenant: 'first', authData: { tenant: 'other' } }),
                error => error.code === 'ERR_SRCH_00003');
        }
        assert.strictEqual(registryReads, 0);
        const input = { tenant: 'first', authData: { tenant: 'first' }, moduleName: 'catalogue', indexName: 'items' };
        for (const model of [undefined, { tntCode: 'second' }, { moduleName: 'other' }]) {
            NODICS.getSearchModel = name => name === 'catalogue' ? model : undefined;
            await assert.rejects(service.doGet(input), error => error.code === 'ERR_SRCH_00003');
        }
        assert.strictEqual(calls.length, 0);
        const current = { moduleName: 'productionOwner', tntCode: input.tenant, indexName: input.indexName };
        NODICS.getSearchModel = name => ['catalogue', 'productionOwner'].includes(name) ? current : undefined;
        assert.strictEqual(service.getSearchModel(input), current);
    } finally {
        NODICS.getModels = getModels;
        NODICS.getSearchModel = getSearchModel;
    }
    const stage = require('../src/service/procs/doBulk/defaultDoBulkModelsInitializerService');
    const invalidations = [];
    global.SERVICE.DefaultCacheService = { invalidateResource: async input => invalidations.push(input) };
    const receipt = { success: { code: 'SUC_SRCH_00000', result: { body: { errors: true } } } };
    const bulkRequest = { tenant: 'selected', authData: { tenant: 'selected' },
        searchModel: { moduleName: 'catalogue', tntCode: 'selected', indexName: 'articles', indexDef: { cache: { enabled: true } } } };
    let continuations = 0;
    const route = { nextSuccess() { continuations++; } };
    await stage.updateCache({ ...bulkRequest, tenant: 'other' }, receipt, route);
    await stage.updateCache({ ...bulkRequest, authData: { tenant: 'other' } }, receipt, route);
    await stage.updateCache(bulkRequest, { success: { ...receipt.success, failed: true } }, route);
    assert.equal(invalidations.length, 0);
    await stage.updateCache(bulkRequest, receipt, route);
    assert.deepEqual(invalidations.map(input => [input.tenant, input.cacheType]), [['selected', 'router'], ['selected', 'search']]);
    assert.equal(continuations, 4);
    console.log('Search service pipeline and routed bulk hooks validated');
})().catch((error) => {
    console.error(error);
    process.exit(1);
});
