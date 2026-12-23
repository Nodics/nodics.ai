/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module search/test/indexerServiceContract
 * @owner search
 * @layer test
 * @override Extend indexer coverage alongside changes to the registered Search pipeline.
 * @description Verifies indexer selection, scoped source paging and the file-import lifecycle.
 */
const assert = require('assert');

const calls = [];
global.UTILS = require('../../../nDatabase/database/src/utils/utils');

global.CLASSES = {
    SearchError: class SearchError extends Error {
        constructor(error, message) {
            super(message || (error && error.message) || error);
            this.code = typeof error === 'string' ? error : error && error.code;
        }
    }
};

global.SERVICE = {
    DefaultPipelineService: {
        /** Records the selected owner pipeline, request and response before returning its acknowledgement. */
        start: function (pipelineName, request, response) {
            calls.push({ pipelineName, request, response });
            return Promise.resolve({ pipelineName, request, response });
        }
    }
};

const service = require('../src/service/indexer/defaultIndexerService');

/** Verifies the typed Search failure for a missing or ambiguous indexer definition. */
async function assertIndexerFailure(result, expectedCode) {
    service.get = function () {
        return Promise.resolve(result);
    };

    await assert.rejects(() => service.prepareIndexer({
        tenant: 'tenantA',
        indexName: 'enterprise',
        indexerCode: 'EnterpriseDataIndexer'
    }), (error) => {
        assert.strictEqual(error.code, expectedCode);
        return true;
    });
}

/** Checks exact tenant and code identity using the Database owner's pagination calculation. */
async function verifyIdentityLookup(request) {
    const databaseReader = require('../../../nDatabase/database/src/service/procs/get/defaultModelsGetInitializerService');
    const priorGet = CONFIG.get;
    CONFIG.get = key => key === 'defaultPageNumber' ? 4 : key === 'defaultPageSize' ? 1 : priorGet(key);
    let definitionReads = 0;
    const available = [{code: request.indexerCode, target: {indexName: request.indexName}}];
    service.get = async selection => {
        definitionReads++;
        databaseReader.buildOptions.call({LOG: {debug() {}}}, selection, {}, {nextSuccess() {}});
        const {skip, limit} = selection.searchOptions;
        return {result: available.slice(skip, skip + limit)};
    };
    await service.prepareIndexer({...request, searchOptions: {pageNumber: 5}});
    available.push(available[0]);
    await assert.rejects(service.prepareIndexer({...request}), {code: 'ERR_SRCH_00012'});
    assert.equal(definitionReads, 2);
    for (const missing of [{indexerCode: ''}, {tenant: undefined}]) {
        await assert.rejects(service.prepareIndexer({...request, ...missing}), {code: 'ERR_SRCH_00013'});
    }
    assert.equal(definitionReads, 2);
    CONFIG.get = priorGet;
}

(async function run() {
    service.get = function (request) {
        calls.push({ operation: 'get', request });
        return Promise.resolve({
            result: [{
                code: 'EnterpriseDataIndexer',
                target: {
                    indexName: 'enterprise'
                }
            }]
        });
    };

    const registered = { moduleName: 'profile', tntCode: 'tenantA', indexName: 'enterprise' };
    global.CONFIG = { get: key => key === 'search' ? { defaultDoSaveOperation: 'doSave' } : {} };
    const localOwners = new Set(['profile','routeAlias']);
    SERVICE.DefaultModuleService = { isLocalModuleActive: name => localOwners.has(name) };
    SERVICE.DefaultIndexerService = service;
    global.NODICS = { getSearchModel: (name, tenant, index) =>
        localOwners.has(name) && tenant === 'tenantA' && index === 'enterprise' ? registered : undefined };
    const request = {
        moduleName: 'profile', tenant: 'tenantA',
        indexName: 'enterprise',
        indexerCode: 'EnterpriseDataIndexer',
        authData: { tenant: 'tenantA', userGroups: ['index-reader'] },
    };
    const response = await service.prepareIndexer(request);

    assert.strictEqual(calls[0].operation, 'get');
    assert.strictEqual(calls[0].request.authData, request.authData);
    assert.equal(calls[0].request.options.skipItemCache, true);
    assert.deepStrictEqual(calls[0].request.query, { code: 'EnterpriseDataIndexer' });
    assert.strictEqual(calls[1].pipelineName, 'indexerInitializerPipeline');
    assert.strictEqual(request.indexerConfig.code, 'EnterpriseDataIndexer');
    assert.strictEqual(response.pipelineName, 'indexerInitializerPipeline');
    const alias = { ...request, moduleName: 'routeAlias', searchModel: registered };
    assert.strictEqual(service.targetModel(alias, { indexName: 'enterprise', moduleName: 'profile' }), registered);
    for (const file of ['internal/defaultInternalIndexerInitializerService', 'external/defaultExternalIndexerInitializerService']) {
        const headerOwner = require('../src/service/procs/indexer/' + file);
        const input = { ...alias, authData: { userGroups: ['catalogue'] },
            target: {moduleName: registered.moduleName, indexName: 'enterprise', typeName: 'enterprise'},
            indexerConfig: { target: { indexName: 'enterprise' } } };
        headerOwner.prepareHeader.call({ LOG: { debug() {} } }, input, {}, { nextSuccess() {} });
        assert.equal(input.header.options.moduleName, registered.moduleName);
        assert.equal(input.header.options.operation, 'doSave');
        assert.deepEqual(input.header.options.tenants, [alias.tenant]);
        assert.deepEqual(input.header.options.userGroups, input.authData.userGroups);
    }
    assert.strictEqual(service.targetOperation({}), 'doSave');
    assert.strictEqual(service.targetOperation({operation: 'customWrite'}), 'customWrite');
    for (const delta of [{ moduleName: 'other' }, { moduleName: null }, { indexName: 'absent' }])
        assert.throws(() => service.targetModel(alias, { indexName: 'enterprise', ...delta }), { code: 'ERR_SRCH_00011' });
    assert.throws(() => service.targetModel({ ...alias, tenant: 'other' }, { indexName: 'enterprise' }), { code: 'ERR_SRCH_00011' });
    localOwners.delete('profile');
    assert.throws(() => service.targetModel(alias, { indexName: 'enterprise' }), { code: 'ERR_SRCH_00011' });
    localOwners.add('profile');
    const originalLookup=NODICS.getSearchModel;
    NODICS.getSearchModel=(name,tenant,index)=>name==='routeAlias'?{...registered}:originalLookup(name,tenant,index);
    assert.throws(()=>service.targetModel({...alias,searchModel:undefined},{indexName:'enterprise'}),{code:'ERR_SRCH_00011'});
    NODICS.getSearchModel=originalLookup;
    const lookupsBefore=calls.filter(call=>call.pipelineName).length;
    service.get=async()=>({result:[{target:{indexName:'enterprise',moduleName:'other'}}]});
    await assert.rejects(service.prepareIndexer({...request}), {code:'ERR_SRCH_00011'});
    assert.equal(calls.filter(call=>call.pipelineName).length,lookupsBefore);
    const exact = {code:request.indexerCode, target:{indexName:request.indexName}};
    for (const [receipt, code] of [
        [{code:'ERR_FIND_00000',result:[exact]}, 'ERR_SRCH_00013'],
        [{result:[{...exact,code:'other'}]}, 'ERR_SRCH_00011'],
        [{result:[{...exact,tenant:'other'}]}, 'ERR_SRCH_00011'],
        [{result:[exact],count:2}, 'ERR_SRCH_00012'],
    ]) {
        service.get = async () => receipt;
        await assert.rejects(service.prepareIndexer({...request}), {code});
    }
    const dispatchCount = calls.filter(call => call.pipelineName).length;
    await assert.rejects(service.prepareIndexer({...request, tenant:'other'}), {code:'ERR_SRCH_00013'});
    assert.equal(dispatchCount,lookupsBefore);
    const originalConfig=CONFIG.get;CONFIG.get=()=>({});
    assert.throws(()=>service.targetOperation({}),{code:'ERR_SRCH_00011'});
    CONFIG.get=originalConfig;


    await verifyIdentityLookup(request);

    await assertIndexerFailure({ result: [{ target: { indexName: 'other' } }] }, 'ERR_SRCH_00011');
    await assertIndexerFailure({ result: [{ target: { indexName: 'enterprise' } }, { target: { indexName: 'enterprise' } }] }, 'ERR_SRCH_00012');
    await assertIndexerFailure({ result: [] }, 'ERR_SRCH_00013');

    const initializer = require('../src/service/procs/indexer/defaultIndexerInitializerService');
    const reader = require('../src/service/procs/indexer/internal/defaultInternalIndexerInitializerService');
    global.ENUMS = { ...global.ENUMS, IndexerState: Object.fromEntries(['NEW', 'RUNNING', 'SUCCESS', 'ERROR'].map(key => [key, {key}])) };
    const stored = { code: 'run', _id: 'original', state: 'NEW' };
    const ownerReceipt = n => ({ code: 'SUC_UPD_00000', result: { acknowledged: true, matchedCount: n, modifiedCount: n } });
    SERVICE.DefaultIndexerService.update = async operation => {
        assert.strictEqual(operation.tenant, 'tenant-a');
        assert.strictEqual(operation.options.upsert, false);
        assert.strictEqual(operation.query.code, stored.code);
        assert.strictEqual(operation.query._id, stored._id);
        if (Object.entries(operation.query).some(([key, value]) => stored[key] !== value)) return ownerReceipt(0);
        Object.assign(stored, operation.model.$set);
        return ownerReceipt(1);
    };
    const firstRun = { tenant: 'tenant-a', indexerConfig: { ...stored } };
    const concurrent = { tenant: firstRun.tenant, indexerConfig: { ...stored } };
    const stage = (name, request, response = {}) => initializer[name](request, response, {
        nextSuccess() { return true; }, error(_request, _response, error) { if (error) throw error; return false; }
    });
    await stage('changeIndexerState', firstRun);
    await assert.rejects(stage('changeIndexerState', concurrent));
    assert.strictEqual(concurrent.indexerConfig.state, 'NEW');
    assert.strictEqual(stored.state, 'RUNNING');
    await assert.rejects(stage('successHandler', { ...firstRun, indexerConfig: { ...stored, startTime: new Date(0) } }));
    assert.strictEqual(stored.state, 'RUNNING');
    await stage('successHandler', firstRun);
    assert.strictEqual(stored.lastSuccessTime, stored.startTime);
    const next = { tenant: firstRun.tenant, indexerConfig: { ...stored } };
    await stage('changeIndexerState', next);
    assert.strictEqual(await stage('errorHandler', next, {error: 'fixture'}), false);
    assert.strictEqual(stored.state, 'ERROR');
    assert.strictEqual(stored.lastSuccessTime, firstRun.indexerConfig.lastSuccessTime);
    const graph = require('../src/pipelines/pipelines').indexerInitializerPipeline.nodes;
    assert.strictEqual(graph.buildOptions.error, 'errorHandler');
    assert.strictEqual(graph.triggerIndex.error, 'errorHandler');
    const source = { moduleName: 'product', schemaName: 'product' };
    const actor = { enterprise: 'test-enterprise', userGroups: ['index-reader'] };
    let active = false;
    const reads = [];
    let getPage;
    const input = {
        tenant: 'tenant-a', moduleName: 'search', authData: actor,
        header: { local: { source, schemaService: { get: async args => {
            assert.strictEqual(args.options.skipItemCache, true);
            const page = args.searchOptions.pageNumber;
            const database = require('../../../nDatabase/database/src/service/procs/get/defaultModelsGetInitializerService');
            database.buildOptions.call({ LOG: { debug() {} } }, args, {}, { nextSuccess() {} });
            assert.strictEqual(args.searchOptions.skip, page - 1);
            assert.strictEqual(args.searchOptions.limit, 1);
            reads.push({ tenant: args.tenant, actor: args.authData, page, query: args.query });
            return getPage(args.searchOptions.skip + 1);
        } } } }
    };
    const options = () => ({
        pageNumber: 1, queryOptions: { pageSize: 1 }, query: { enterprise: 'test-enterprise' },
        readBytes: 0, readBufferSize: 1024, finalData: []
    });
    let modelLookups = 0;
    let networkCalls = 0;
    global.NODICS = {
        isModuleActive: module => active && module === source.moduleName,
        getModels: () => { modelLookups++; throw new Error('cold source model lookup'); }
    };
    SERVICE.DefaultModuleService = {
        buildRequest: () => { networkCalls++; throw new Error('unexpected source transport'); }
    };
    global.UTILS = { isBlank: value => !Object.keys(value).length };
    const buildRequest = { tenant: input.tenant, moduleName: 'search', indexerConfig: {
        schema: { name: source.schemaName, moduleName: source.moduleName }
    } };
    let setupError;
    initializer.buildOptions.call({ LOG: { debug() {} } }, buildRequest, {}, {
        error: (_request, _response, error) => { setupError = error; },
        nextSuccess: () => assert.fail('a cold source cannot start the internal indexer')
    });
    assert.match(setupError.message, /active source schema owner/);
    assert.equal(modelLookups, 0);
    await assert.rejects(reader.fatchData(input, options()), { code: 'ERR_SRCH_00016' });
    assert.equal(reads.length, 0);
    active = true;
    const writtenBefore = calls.length;
    getPage = page => ({ code: 'SUC_FIND_00000', count: 2, result: page < 3 ? [{ code: 'row-' + page }] : [] });
    await reader.fatchData(input, options());
    assert.deepStrictEqual(reads.map(read => read.page), [1, 2, 3]);
    for (const read of reads) {
        assert.equal(read.tenant, input.tenant);
        assert.strictEqual(read.actor, actor);
        assert.deepStrictEqual(read.query, options().query);
    }
    assert.equal(calls.length, writtenBefore + 1);
    assert.equal(calls.at(-1).pipelineName, 'indexerDataHandlerPipeline');
    assert.equal(calls.at(-1).request.tenant, input.tenant);
    assert.deepStrictEqual(calls.at(-1).request.models, [{ code: 'row-1' }, { code: 'row-2' }]);

    const completed = calls.length;
    for (const response of [
        { code: 'SUC_FIND_00001', result: [] },
        { code: 'SUC_FIND_00000', result: [], error: 'failure' },
        { code: 'SUC_FIND_00000', result: [], failed: true },
        { code: 'SUC_FIND_00000', result: [], data: [] },
        { code: 'SUC_FIND_00000', result: [], count: 1 },
        { code: 'SUC_FIND_00000', result: null }
    ]) {
        getPage = () => response;
        await assert.rejects(reader.fatchData(input, options()), /complete read/);
    }
    getPage = () => ({ success: true, result: [] });
    await reader.fatchData(input, options());
    getPage = () => { active = false; return { code: 'SUC_FIND_00000', result: [{ code: 'uncommitted' }] }; };
    const beforeDrop = reads.length;
    await assert.rejects(reader.fatchData(input, options()), { code: 'ERR_SRCH_00016' });
    assert.equal(reads.length, beforeDrop + 1);
    assert.equal(calls.length, completed);
    assert.equal(networkCalls, 0);
    const handler = Object.assign({}, require('../src/service/procs/indexer/defaultIndexerDataHandlerService'), {
        LOG: { debug() {} }
    });
    const header = { options: { indexName: 'catalogue', moduleName: 'product' }, local: { indexerConfig: {} } };
    const batch = { tenant: input.tenant, header, models: [{ code: 'first' }, { code: 'second' }] };
    const selections = [];
    SERVICE.DefaultSearchConfigurationService = {
        getSearchInterceptors: index => { selections.push(index); return {}; },
        getSearchValidators: (tenant, index) => { selections.push([tenant, index]); return {}; }
    };
    handler.applyInterceptors(batch, {}, { nextSuccess() {} });
    handler.applyValidators(batch, {}, { nextSuccess() {} });
    assert.deepStrictEqual(selections, ['catalogue', [input.tenant, 'catalogue']]);
    const originals = batch.models.slice();
    const firstWrite = calls.length;
    await handler.processModels(batch, { pendingModels: batch.models });
    assert.deepStrictEqual(batch.models, originals);
    assert.deepStrictEqual(calls.slice(firstWrite).map(call => call.request.dataModel), originals);
    const collectOptions = schema => {
        const input = { header: { local: { indexerConfig: { schema } } } };
        reader.buildQuery(input, {}, { nextSuccess() {} });
        return input.queryOptions;
    };
    assert.deepEqual(collectOptions({ queryOptions: { pageSize: 5 }, options: { pageSize: 9, sort: 'old' } }),
        { pageSize: 5, projection: { _id: 0 } });
    assert.deepEqual(collectOptions({ options: { pageSize: 9 } }), { pageSize: 9, projection: { _id: 0 } });

    const fs = require('node:fs');
    const path = require('node:path');
    const os = require('node:os');
    const fileIndexer = Object.assign({}, require('../src/service/procs/indexer/external/defaultExternalIndexerInitializerService'),
        { LOG: { debug() {}, warn() {} } });
    const step = (name, args) => new Promise((resolve, reject) => fileIndexer[name](args, {}, {
        nextSuccess: () => resolve(), error: (_request, _response, error) => reject(error)
    }));
    const casing = ['toUpperCaseFirstChar', 'toLowerCaseFirstChar', 'toUpperCaseEachWord', 'toLowerCaseEachWord'];
    const original = casing.map(name => Object.getOwnPropertyDescriptor(String.prototype, name));
    const previous = { CONFIG: global.CONFIG, NODICS: global.NODICS, indexer: SERVICE.DefaultIndexerService };
    try {
        require('../../../nConfig/config/prescripts').addStringCamelCaseFunction();
        const scratch = path.join(os.tmpdir(), require('node:crypto').randomUUID());
        const config = { servers: { default: { storage: {} } }, search: { storage: {} } };
        global.CONFIG = { get: key => config[key] };
        global.NODICS = { getServerPath: () => scratch };
        SERVICE.DefaultIndexerService = { targetModel: () => ({ moduleName: 'catalog' }) };
        const plan = (overrides = {}, finalizeData = true) => {
            const job = { indexName: 'products', indexerConfig: { target: overrides, finalizeData } };
            initializer.buildOptions.call({ ...initializer, LOG: { debug() {} } }, job, {}, {
                nextSuccess() {}, error(_job, _response, error) { throw error; }
            });
            return job.target;
        };
        const first = plan();
        assert.equal(path.dirname(first.rootPath), path.join(scratch, 'runtimeData/search'));
        assert.equal(first.dataPath, path.join(first.rootPath, 'products'));
        assert.notEqual(first.rootPath, plan().rootPath);
        config.servers.default.storage.root = 'working';
        assert.equal(path.dirname(plan().rootPath), path.join(scratch, 'working/search'));
        const selected = plan({ tempRootPath: 'index-jobs', successPath: 'accepted', errorPath: path.join(scratch, 'failed') });
        assert.equal(path.dirname(selected.rootPath), path.join(scratch, 'working/index-jobs'));
        assert.equal(selected.successPath, path.join(scratch, 'working/accepted'));
        assert.equal(selected.errorPath, path.join(scratch, 'failed'));
        config.search.storage.directory = path.join(scratch, 'catalogues');
        assert.equal(path.dirname(plan().rootPath), path.join(scratch, 'catalogues'));
        config.search.storage.directory = 'catalogues';
        assert.equal(path.dirname(plan().rootPath), path.join(scratch, 'working/catalogues'));
        config.servers.default.storage.root = '..';
        assert.equal(plan({}, false).rootPath, undefined);
        assert.throws(() => plan());
        assert.throws(() => plan({ tempRootPath: '../outside' }));
        assert.throws(() => plan({ tempRootPath: 'out', indexName: '../other' }));
        assert.equal(fs.existsSync(scratch), false);
    } finally {
        casing.forEach((name, index) => {
            if (original[index]) Object.defineProperty(String.prototype, name, original[index]);
            else delete String.prototype[name];
        });
        global.CONFIG = previous.CONFIG;
        global.NODICS = previous.NODICS;
        SERVICE.DefaultIndexerService = previous.indexer;
    }
    const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-file-indexer-'));
    try {
        const inputRoot = path.join(scratch, 'input');
        const sourceDir = path.join(inputRoot, 'catalog');
        const outputDir = path.join(scratch, 'out', 'catalog');
        const fileRequest = { tenant: 'test-tenant', moduleName: 'search', authData: actor,
            source: { rootPath: inputRoot }, target: { indexName: 'catalog', rootPath: path.dirname(outputDir), dataPath: outputDir },
            indexerConfig: { target: { indexName: 'catalog', operation: 'doSave' } } };
        for (const source of [undefined, {}, { rootPath: '  ' }]) {
            await assert.rejects(step('validateRequest', { ...fileRequest, source }), { code: 'ERR_SRCH_00003' });
        }
        await step('validateRequest', fileRequest);
        await step('prepareHeader', fileRequest);
        await assert.rejects(step('prepareInputPath', fileRequest), { code: 'ERR_SRCH_00003' });
        fs.mkdirSync(sourceDir, { recursive: true });
        const ordinary = path.join(sourceDir, 'catalogue.js');
        fs.writeFileSync(ordinary, 'module.exports = {};');
        fs.writeFileSync(path.join(sourceDir, 'catalogueHeader.js'), 'module.exports = {};');
        await step('prepareInputPath', fileRequest);
        await step('prepareOutputPath', fileRequest);
        const alias = path.join(scratch, 'alias');
        fs.symlinkSync(sourceDir, alias, 'dir');
        for (const overlapping of [sourceDir, inputRoot, path.join(alias, 'future')]) {
            const overlap = { ...fileRequest, outputPath: { dataPath: overlapping } };
            await assert.rejects(step('flushOutputFolder', overlap), { code: 'ERR_SRCH_00003' });
            assert(fs.existsSync(ordinary));
        }
        fs.mkdirSync(outputDir, { recursive: true });
        fs.writeFileSync(path.join(outputDir, 'previous-output.js'), 'old output');
        await step('flushOutputFolder', fileRequest);
        assert(!fs.existsSync(outputDir));
        SERVICE.DefaultImportUtilityService = require('../../../nData/nImport/import/src/service/import/defaultImportUtilityService');
        SERVICE.DefaultFileHandlerService = require('../../../nCommon/src/service/file/defaultFileHandlerService');
        await step('loadDataFileList', fileRequest);
        await step('resolveFileType', fileRequest);
        const selected = fileRequest.header.dataFiles.catalogue_js;
        assert.deepEqual(selected.list, [path.join(sourceDir, 'catalogue_processing.js')]);
        assert.equal(selected.type, 'js');
        assert(fs.existsSync(selected.list[0]));
        assert(fs.existsSync(path.join(sourceDir, 'catalogueHeader.js')));
        assert(!fs.existsSync(ordinary));
        await step('triggerProcess', fileRequest);
        const importCall = calls.at(-1);
        assert.equal(importCall.pipelineName, 'dataImportInitializerPipeline');
        assert.equal(importCall.request.tenant, fileRequest.tenant);
        assert.strictEqual(importCall.request.data.headers.catalogDataHeader, fileRequest.header);
        let finalizationCount = 0;
        SERVICE.DefaultImportService = { processImportData: async ({ tenant, inputPath }) => {
            assert.equal(tenant, fileRequest.tenant);
            assert.equal(inputPath.dataPath, outputDir);
            finalizationCount++;
        } };
        await step('importFinalizeData', fileRequest);
        fileRequest.indexerConfig.finalizeData = false;
        await step('prepareHeader', fileRequest);
        await step('importFinalizeData', fileRequest);
        assert.equal(finalizationCount, 1);
    } finally {
        fs.rmSync(scratch, { recursive: true, force: true });
    }
    console.log('Search indexer service contract validated');
})().catch((error) => {
    console.error(error);
    process.exit(1);
});
