/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module search/test/runtimeSchemaDeactivation
 * @description Exercises deactivation through the real Search registries, Elastic schema adapter and nDynamo receiver.
 * @layer test
 * @owner search
 * @override Extend with additional registered provider cases while preserving logical owner boundaries.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const _ = require('lodash');
const schemaOwner = require('../src/service/schema/defaultSearchSchemaHandlerService');
const modelOwner = require('../src/service/model/defaultSearchModelHandlerService');
const configuration = require('../src/service/config/defaultSearchConfigurationService');
const adapter = require('../../elastic/src/service/schema/defaultElasticSearchSchemaHandlerService');
const stage = require('../../../nDynamo/src/service/pipeline/defaultSchemaDeActivatedPipelineService');
const graph = require('../../../nDynamo/src/pipelines/pipelines').schemaDeActivatedPipeline;

const names = [{ moduleName: 'catalogue', schemaName: 'product' }, { moduleName: 'catalogue', schemaName: 'retiredItem' }];
const logger = { debug() {}, warn() {}, error() {} };
/** Compose exact tenant/owner registries and a provider which cannot perform network or physical effects. */
function fixture(t) {
    const saved = Object.fromEntries(['NODICS','SERVICE','UTILS','CONFIG','CLASSES'].map(k => [k, global[k]]));
    const upper = String.prototype.toUpperCaseFirstChar;
    String.prototype.toUpperCaseFirstChar = function () { return this[0].toUpperCase() + this.slice(1); };
    t.after(() => { Object.assign(global, saved); if (upper) String.prototype.toUpperCaseFirstChar = upper; else delete String.prototype.toUpperCaseFirstChar; });
    const tenants = ['one','two'];
    const catalogue = { rawSchema: {}, models: {}, searchModels: {} };
    const store = { rawSchema: {}, models: {}, searchModels: {} };
    const modules = { catalogue, store };
    const state = { persisted: {}, authored: {}, effects: 0, reads: [] };
    const engine = {
        getOptions: () => ({ enabled: true, schemaHandler: 'Elastic', engine: 'elastic' }),
        isActiveIndex() { state.effects++; throw Error('physical effect'); },
        addIndex() { state.effects++; throw Error('physical effect'); }
    };
    const config = { ...configuration, searchSchema: {}, searchEngines: {}, getIndexNameNamespace: () => '',
        rawSearchModel: { elastic: { default: { defineDefaultOperations(model) { model.inspect = () => model.typeName; } } } } };
    const schemas = { ...schemaOwner, LOG: logger };
    global.NODICS = { isModuleActive: name => name === 'search' || !!modules[name], getModule: name => modules[name],
        getActiveTenants: () => tenants, getModels: (name, tenant) => modules[name].models[tenant]?.master };
    global.CLASSES = { SearchError: class extends Error { constructor(code, message) { super(message); this.code = code; } } };
    global.UTILS = { isBlank: _.isEmpty };
    global.CONFIG = { get: () => ({ dataTypeMap: { default: 'text' }, defaultPropertyWeight: 1, defaultPropertySequence: 1 }) };
    global.SERVICE = { DefaultLoggerService: { createLogger: () => logger }, DefaultSearchConfigurationService: config,
        DefaultSearchSchemaHandlerService: schemas, DefaultSearchModelHandlerService: modelOwner, Elastic: { ...adapter, LOG: logger },
        DefaultFilesLoaderService: { loadFiles(path, target) { assert.equal(path, '/src/search/indexes.js'); Object.assign(target, state.authored); } },
        DefaultIndexService: { async get({ tenant, searchOptions }) { assert.equal(searchOptions.pageNumber, 1);
            state.reads.push(tenant); const result = state.persisted[tenant] || []; return { success: true, result, count: result.length }; } } };
    for (const [owner, module] of Object.entries(modules)) for (const tenant of tenants) {
        module.models[tenant] = { master: { ProductModel: {}, RetiredItemModel: {} } };
        module.searchModels[tenant] = {};
        config.addTenantSearchEngine(owner, tenant, engine);
    }
    const seed = (owner, tenant, type, schemaName, extra = {}) => {
        const def = { typeName: type, indexName: 'shared-physical', schemaName, moduleName: owner, properties: {}, ...extra };
        config.addTenantRawSearchSchema(owner, tenant, def);
        const model = modelOwner.buildRegisteredModel({ moduleName: owner, tntCode: tenant, rawSearchModelDef: config.rawSearchModel.elastic, searchEngine: engine }, type, def);
        modules[owner].searchModels[tenant][type.toUpperCaseFirstChar() + 'SearchModel'] = model;
        return model;
    };
    const run = (affectedSchemas = names) => new Promise((resolve,reject) => stage.removeSearchModels({ affectedSchemas }, {}, {
        nextSuccess: resolve, error: (request, response, error) => reject(error)
    }));
    return { catalogue, config, seed, state, run, store };
}

/** A schema-derived logical name can share a physical destination with independent models. */
function searchable(type) {
    return { tenants: ['one'], search: { enabled: true, typeName: type, indexName: 'shared-physical' },
        definition: { code: { type: 'string', searchOptions: { enabled: true } } } };
}

test('deactivation restores the exact file and tenant-record overlays and withdraws only old logical models', async t => {
    const { catalogue, config, seed, state, run, store } = fixture(t);
    assert.equal(graph.nodes.removeModels.success, 'removeSearchModels');
    for (const tenant of ['one','two']) {
        seed('catalogue', tenant, 'overlayType', 'product');
        seed('catalogue', tenant, 'oldOnly', 'retiredItem');
        catalogue.models[tenant].master.ProductModel.searchModelName = 'OverlayTypeSearchModel';
    }
    const history = seed('catalogue', 'one', 'historic', 'product', { retirement: null });
    const standalone = seed('catalogue', 'one', 'independent', undefined);
    const foreign = seed('store', 'one', 'overlayType', 'product');
    state.authored = { catalogue: { overlayType: { typeName: 'overlayType', indexName: 'authored-physical', properties: { label: { enabled: true } } },
        original: { typeName: 'original', properties: { label: { enabled: true } } } } };
    seed('catalogue', 'one', 'original', undefined);
    state.persisted.one = [{ moduleName: 'catalogue', typeName: 'original', properties: { tenantField: { enabled: true } } }];
    catalogue.rawSchema.product = searchable('original');
    await run();
    const one = catalogue.searchModels.one, two = catalogue.searchModels.two;
    assert.equal(one.IndependentSearchModel, standalone);
    assert.equal(store.searchModels.one.OverlayTypeSearchModel, foreign);
    assert.equal(one.HistoricSearchModel, history);
    assert.equal(config.getTenantRawSearchSchema('catalogue','one','historic'), history.indexDef);
    assert.equal(one.OverlayTypeSearchModel.indexName, 'authored-physical');
    assert.equal(one.OverlayTypeSearchModel.indexDef.schemaName, undefined);
    assert.deepEqual(Object.keys(one.OriginalSearchModel.indexDef.properties).sort(), ['code','label','tenantField']);
    assert.equal(one.OriginalSearchModel.inspect(), 'original');
    assert.equal(catalogue.models.one.master.ProductModel.searchModelName, 'OriginalSearchModel');
    assert.equal(two.OriginalSearchModel, undefined);
    assert.equal(catalogue.models.two.master.ProductModel.searchModelName, undefined);
    assert.equal(one.OldOnlySearchModel, undefined);
    assert.equal(two.OldOnlySearchModel, undefined);
    assert.equal(config.getTenantRawSearchSchema('catalogue','one','oldOnly'), undefined);
    assert.equal(state.effects, 0);
});

test('failed owner read closes stale handles and a retry recovers an independent authored binding', async t => {
    const { catalogue, seed, state, run } = fixture(t);
    seed('catalogue', 'one', 'renamed', 'retiredItem');
    state.authored = { catalogue: { renamed: { properties: { evidence: { enabled: true } } } } };
    const good = SERVICE.DefaultIndexService.get;
    SERVICE.DefaultIndexService.get = async () => { throw Error('owner read interrupted'); };
    await assert.rejects(run(), /owner read interrupted/);
    assert.equal(catalogue.searchModels.one.RenamedSearchModel, undefined);
    SERVICE.DefaultIndexService.get = good;
    await run();
    assert.deepEqual(Object.keys(catalogue.searchModels.one.RenamedSearchModel.indexDef.properties), ['evidence']);
    assert.equal(catalogue.searchModels.one.RenamedSearchModel.indexDef.schemaName, undefined);
    assert.equal(state.effects, 0);
});

test('foreign schema or historical logical collisions cannot become the latest binding', async t => {
    const { catalogue, seed, state, run } = fixture(t);
    const owner = seed('catalogue', 'one', 'claimed', 'another');
    catalogue.rawSchema.product = searchable('claimed');
    await assert.rejects(run(), /independent search binding/);
    assert.equal(catalogue.searchModels.one.ClaimedSearchModel, owner);
    const history = seed('catalogue', 'one', 'savedHistory', 'product', { retirement: { recorded: true } });
    catalogue.rawSchema.product = searchable('savedHistory');
    await assert.rejects(run(), /independent search binding/);
    assert.equal(catalogue.searchModels.one.SavedHistorySearchModel, history);
    assert.equal(state.effects, 0);
});

test('an older read cannot republish a superseded database or search generation', async t => {
    const { catalogue, seed, run, state } = fixture(t);
    catalogue.rawSchema.product = searchable('first');
    seed('catalogue', 'one', 'stale', 'product');
    let finishRead;
    let entered;
    const pending = new Promise(resolve => { entered = resolve; });
    const good = SERVICE.DefaultIndexService.get;
    SERVICE.DefaultIndexService.get = () => { entered(); return new Promise(resolve => { finishRead = resolve; }); };
    const first = run();
    await pending;
    assert.equal(catalogue.searchModels.one.StaleSearchModel, undefined);
    catalogue.rawSchema.product = searchable('latest');
    SERVICE.DefaultIndexService.get = good;
    await run();
    finishRead({ success: true, result: [], count: 0 });
    await assert.rejects(first, /changed during search model restoration/);
    assert.equal(catalogue.searchModels.one.FirstSearchModel, undefined);
    assert.equal(catalogue.searchModels.one.LatestSearchModel.inspect(), 'latest');
    assert.equal(state.effects, 0);
});

test('a tenant record cannot reassign an affected logical binding to another database schema', async t => {
    const { catalogue, state, run } = fixture(t);
    catalogue.rawSchema.product = searchable('owned');
    state.persisted.one = [{moduleName: 'catalogue', typeName: 'owned', schemaName: 'someOtherModel'}];
    await assert.rejects(run(), /owner mismatch/);
    assert.equal(catalogue.searchModels.one.OwnedSearchModel, undefined);
});

test('disabled tenants and inactive Search create no models and request no provider or persisted inventory', async t => {
    const { catalogue, config, state, seed, run } = fixture(t);
    seed('catalogue', 'one', 'stale', 'product');
    const historical = seed('catalogue', 'one', 'historical', 'product', { retirement: null });
    catalogue.rawSchema.product = searchable('unavailable');
    config.searchEngines.catalogue.one = { getOptions: () => ({enabled: false}) };
    await run();
    assert.equal(catalogue.searchModels.one.StaleSearchModel, undefined);
    assert.equal(catalogue.searchModels.one.UnavailableSearchModel, undefined);
    assert.equal(catalogue.searchModels.one.HistoricalSearchModel, historical);
    assert.deepEqual(state.reads, []);
    const called = NODICS.isModuleActive;
    NODICS.isModuleActive = name => name !== 'search' && called(name);
    SERVICE.DefaultSearchModelHandlerService = undefined;
    await run();
    assert.equal(state.effects, 0);
});

test('explicit logical unregister preserves public extension semantics, retirement and shared physical names', t => {
    const { catalogue, seed, config, state } = fixture(t);
    seed('catalogue', 'one', 'current', 'product');
    const retired = seed('catalogue', 'two', 'current', 'product', { retirement: null });
    const sibling = seed('catalogue', 'one', 'second', 'another');
    modelOwner.removeSearchModelFromModule('catalogue', 'shared-physical');
    assert.ok(catalogue.searchModels.one.CurrentSearchModel);
    modelOwner.removeSearchModelFromModule('catalogue', 'current');
    assert.equal(catalogue.searchModels.one.CurrentSearchModel, undefined);
    assert.equal(catalogue.searchModels.two.CurrentSearchModel, retired);
    assert.equal(catalogue.searchModels.one.SecondSearchModel, sibling);
    assert.ok(config.getTenantRawSearchSchema('catalogue','one','current'));
    assert.equal(state.effects, 0);
});

test('the Database owner can update a retained schema object while the tenant index read is pending', async t => {
    const { catalogue, state, run } = fixture(t);
    const retained = catalogue.rawSchema.product = searchable('before');
    const original = SERVICE.DefaultIndexService.get;
    let entered, finish;
    const pending = new Promise(resolve => { entered = resolve; });
    SERVICE.DefaultIndexService.get = () => { entered(); return new Promise(resolve => { finish = resolve; }); };
    const attempt = run();
    await pending;
    Object.assign(retained, searchable('after'));
    finish({ success: true, result: [], count: 0 });
    await assert.rejects(attempt, /Database schema changed/);
    assert.equal(catalogue.searchModels.one.BeforeSearchModel, undefined);
    SERVICE.DefaultIndexService.get = original;
    await run();
    assert.equal(catalogue.searchModels.one.AfterSearchModel.inspect(), 'after');
    assert.equal(state.effects, 0);
});
