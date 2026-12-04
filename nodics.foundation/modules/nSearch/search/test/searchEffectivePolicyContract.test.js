/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";

/** @module search/test/searchEffectivePolicyContract
 * @description Verifies owner readiness follows effective module/provider overrides, not role presets.
 * @owner search @layer test
 * @override Exercise project-specific behavior in the contributing module’s tests and retain the search owner checks.
 */
const assert = require("node:assert/strict");
const service = require("../src/service/config/defaultSearchConfigurationService");
const search = {
    default: { options: { engine: "elastic", enabled: false, fallback: false }, elastic: { options: {} } },
    catalogue: { options: { enabled: true } },
    disabled: { options: { enabled: true }, elastic: { options: { enabled: false } } },
    remote: { options: { enabled: true } },
    runtimeRoleProfiles: { ARBITRARY: { misleading: { options: { enabled: true } } } },
};
global.CONFIG = { get: key => key === "search" ? search : key === "defaultTenant" ? "default" :
    key === "runtimeRole" ? { code: "ARBITRARY" } : undefined };
global.NODICS = { getModules: () => ({ catalogue: {}, disabled: {} }) };
global.NODICS.isModuleActive = name => Object.hasOwn(NODICS.getModules(), name);
global.NODICS.getActiveTenants = () => ['default'];

let result = service.readSourcePolicy();
assert.deepEqual(result.enabledModuleCodes, ["catalogue"]);
assert.equal(result.readSourcePolicy, "SEARCH_ENGINE");
assert.equal(result.runtimeProfileCount, undefined);
search.catalogue.options.enabled = false;
result = service.readSourcePolicy();
assert.equal(result.enabledModuleCount, 0);
assert.equal(result.readSourcePolicy, "DATABASE_OR_OWNER_DEFAULT");
search.default.options.fallback = true;
assert.equal(service.readSourcePolicy().readSourcePolicy, "DATABASE_OR_OWNER_DEFAULT");
assert.equal(service.readSourcePolicy().defaultFallbackEnabled, true);
assert.equal(service.readSourcePolicy().fallbackExecution, "OWNER_DEFINED");

// Actual module contributions carry participation to an arbitrarily named runtime.
const path = require("node:path");
const merge = require("lodash/merge");
const root = path.resolve(__dirname, "../../../../..");
const base = require("../config/properties").search;
assert.equal(base.runtimeRoleProfiles, undefined);
const owners = {
    discoveryProjection: "nodics.discovery/modules/discoveryProjection",
    wcmsExperience: "nodics.wcms/modules/wcmsExperience",
    product: "nodics.commerce/modules/baseCommerce/modules/product",
    commerceSearchCore: "nodics.commerce/modules/baseCommerce/modules/commerceSearch/modules/commerceSearchCore",
};
for (const [name, location] of Object.entries(owners)) {
    assert.equal(base[name], undefined, "generic Search must not select domain participants");
    const contribution = require(path.join(root, location, "config/properties")).search;
    let effective = merge({}, base, { default: { elastic: { options: {} } } }, contribution);
    global.CONFIG.get = key => key === "search" ? effective : key === "defaultTenant" ? "default" :
        key === "runtimeRole" ? { code: "CUSTOM_DEPLOYMENT" } : undefined;
    global.NODICS.getModules = () => ({ [name]: {} });
    assert.deepEqual(service.readSourcePolicy().enabledModuleCodes, [name]);
    effective = merge({}, effective, { [name]: { options: { enabled: false } } });
    assert.deepEqual(service.readSourcePolicy().enabledModuleCodes, []);
}
console.log("Effective search policy follows module/provider overrides without role recomposition");

// Tenant-only participants must enter startup separately from process-level defaults.
const tenantConfig = code => ({ default: { options: { engine: 'elastic', enabled: false }, elastic: {} },
    [code]: { options: { enabled: true } }, defaultDoSaveOperation: code === 'first' ? 'doSave' : 'doUpdate',
    eventOnRefresh: code === 'first' });
global.CONFIG = { get: (key, tenant) => key === 'search' ? tenantConfig(tenant) : undefined };
global.NODICS = { getModules: () => ({ first: {}, second: {} }), isModuleActive: code => ['first', 'second'].includes(code),
    getActiveTenants: () => ['first', 'second'] };
global.CLASSES = { SearchError: class extends Error {} };
assert.deepEqual(service.getSearchActiveModules('first'), ['first']);
assert.deepEqual(service.getSearchActiveModules('second'), ['second']);
assert.equal(service.getSearchConfiguration('first', 'first').options.enabled, true);
for (const [moduleName, tenant] of [['outside', 'first'], ['first', 'outside']]) {
    assert.throws(() => service.getSearchConfiguration(moduleName, tenant), /ERR_SRCH_00003|Invalid (module|tenant) name/);
    assert.throws(() => service.addTenantSearchEngine(moduleName, tenant, {}), /ERR_SRCH_00003|Invalid (module|tenant) name/);
    assert.throws(() => service.getTenantSearchEngine(moduleName, tenant), /ERR_SRCH_00003|Invalid (module|tenant) name/);
    assert.throws(() => service.addTenantRawSearchSchema(moduleName, tenant, {}), /ERR_SRCH_00003|Invalid (module|tenant) name/);
    assert.throws(() => service.getRawSearchSchema(moduleName, tenant), /ERR_SRCH_00003|Invalid (module|tenant) name/);
    assert.throws(() => service.getTenantRawSearchSchema(moduleName, tenant, 'item'), /ERR_SRCH_00003|Invalid (module|tenant) name/);
}
const indexer = require('../src/service/indexer/defaultIndexerService');
assert.equal(indexer.targetOperation({}, 'first'), 'doSave');
assert.equal(indexer.targetOperation({}, 'second'), 'doUpdate');
assert.equal(indexer.targetOperation({ operation: 'doReplace' }, 'second'), 'doReplace');
const refresh = require('../src/service/procs/doRefresh/defaultDoRefreshInitializerService');
const events = [];
global.ENUMS = { TargetType: { MODULE_NODES: { key: 'MODULE_NODES' } } };
global.SERVICE = { DefaultEventService: { publish: async event => events.push(event) } };
const log = { debug() {}, error(error) { throw error; } };
let completed = 0;
const elastic = require('../../elastic/src/schemas/elasticSearchModel').default;
const successfulRefresh = { _shards: { total: 1, successful: 1, failed: 0 } };
const refreshCases = [
    ['first', 'first', 'first', successfulRefresh], ['second', 'second', 'second', successfulRefresh],
    ['first', 'second', 'first', successfulRefresh], ['first', 'first', 'other', successfulRefresh],
    [undefined, 'first', 'first', successfulRefresh], ['first', 'first', 'first', {}],
    ['first', 'first', 'first', { ...successfulRefresh, failed: true }],
    ['first', 'first', 'first', { _shards: { total: 2, successful: 1, failed: 1 } }],
];
for (const [tenant, modelTenant, actorTenant, receipt] of refreshCases) {
    const searchModel = { moduleName: 'first', tntCode: modelTenant, indexOperationConfirmed: elastic.indexOperationConfirmed };
    refresh.triggerModelChangeEvent.call({ LOG: log }, { tenant, searchModel, authData: { tenant: actorTenant } },
        { success: { code: 'SUC_SRCH_00000', result: receipt } }, { nextSuccess() { completed++; } });
}
assert.equal(completed, refreshCases.length);
assert.deepEqual(events.map(event => event.tenant), ['first']);

// Search post-validation precedes post-interception. Index removal events require
// the same provider acknowledgement and tenant checks as cache invalidation.
const pipelineDefinitions = require('../src/pipelines/pipelines');
assert.equal(pipelineDefinitions.doUpdateSchemaModelInitializerPipeline.nodes.executeQuery.success, 'applyPostValidators');
assert.equal(pipelineDefinitions.doRemoveIndexInitializerPipeline.nodes.applyPostInterceptors.success, 'triggerModelChangeEvent');
const removal = Object.assign({}, require('../src/service/procs/doRemoveIndex/defaultDoRemoveIndexInitializerService'), { LOG: log });
const removalResults = [];
for (const [result, enabled, modelTenant, actorTenant] of [
    [{ acknowledged: true }, true, 'first', 'first'],
    [{ body: { acknowledged: true } }, true, 'first', 'first'],
    [{ acknowledged: false }, true, 'first', 'first'],
    [{}, true, 'first', 'first'],
    [{ failed: true, body: { acknowledged: true } }, true, 'first', 'first'],
    [{ statusCode: 503, body: { acknowledged: true } }, true, 'first', 'first'],
    [{ statusCode: 301, body: { acknowledged: true } }, true, 'first', 'first'],
    [{ statusCode: 'not-a-status', body: { acknowledged: true } }, true, 'first', 'first'],
    [{ statusCode: '200', body: { acknowledged: true } }, true, 'first', 'first'],
    [{ body: { acknowledged: true, errors: ['failed'] } }, true, 'first', 'first'],
    [{ acknowledged: true }, false, 'first', 'first'],
    [{ acknowledged: true }, true, 'second', 'first'],
    [{ acknowledged: true }, true, 'first', 'second']
]) {
    const before = events.length;
    removal.triggerModelChangeEvent({ tenant: 'first', authData: { tenant: actorTenant },
        searchModel: { tntCode: modelTenant, indexName: 'testIndex', moduleName: 'first', indexDef: { event: { enabled } } } },
    { success: { code: 'SUC_SRCH_00000', result } }, { nextSuccess() {} });
    removalResults.push(events.length - before);
}
assert.deepEqual(removalResults, [1, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0]);
assert(events.slice(1).every(event => event.event === 'indexRemoved' && event.tenant === 'first' && event.data.indexName === 'testIndex'));
const mapping = Object.assign({}, require('../src/service/procs/doMapping/defaultDoUpdateSchemaInitializerService'), { LOG: log });
const routedValidators = [];
const storedRule = { script: 'inert fixture' };
const registeredRule = { handler: 'DefaultFixtureService.validate' };
SERVICE.DefaultSearchConfigurationService = { getSearchValidators(tenant, index) {
    assert.equal(tenant, 'first');
    assert.equal(index, 'testIndex');
    return { postDoUpdateSchema: [storedRule, registeredRule] };
} };
SERVICE.DefaultValidatorService = { executeValidators(rules) { routedValidators.push(...rules); return Promise.resolve(); } };
mapping.applyPostValidators({ tenant: 'first', searchModel: { indexName: 'testIndex' } }, {}, { nextSuccess() {} });
assert.deepEqual(routedValidators, [registeredRule]);

require('node:test')('only acknowledged document changes reach scoped cache and event consumers in pipeline order', async t => {
    const previous = global.SERVICE;
    t.after(() => { global.SERVICE = previous; });
    const auth = { tenant: 'first' };
    const model = { tntCode: 'first', moduleName: 'catalogue', indexName: 'articles',
        indexDef: { cache: { enabled: true }, event: { enabled: true, targetType: 'MODULE_NODES' } } };
    const input = { tenant: 'first', authData: auth, schemaModel: { schemaName: 'article' }, searchModel: model };
    let received = [];
    global.SERVICE = {
        DefaultCacheService: { async invalidateResource(request) {
            await new Promise(resolve => setImmediate(resolve));
            assert.equal(request.authData, auth);
            received.push([request.cacheType, request.tenant, request.moduleName, request.resourceName]);
        } },
        DefaultEventService: { async publish(event) {
            await new Promise(resolve => setImmediate(resolve));
            received.push([event.event, event.tenant, event.target, event.data.indexName]);
        } },
    };
    const save = require('../src/service/procs/dosave/defaultDoSaveModelInitializerService');
    const remove = require('../src/service/procs/doremove/defaultDoRemoveModelsInitializerService');
    const query = require('../src/service/procs/doremove/defaultDoRemoveModelsByQueryInitializerService');
    for (const [operation, service, providerMethod, execute, event] of [
        ['save', save, 'doSave', 'doSaveModel', 'save'],
        ['remove', remove, 'doRemove', 'executeQuery', 'searchItemRemoved'],
        ['removeByQuery', query, 'doRemoveByQuery', 'executeQuery', 'searchItemRemoved'],
    ]) {
        const stage = { ...service, LOG: { debug() {}, error() {} } };
        const receipt = { fixture: operation };
        model[providerMethod] = async () => receipt;
        const response = {};
        await new Promise((resolve, reject) => stage[execute](input, response, {
            nextSuccess: resolve, error: (_request, _response, error) => reject(error),
        }));
        assert.equal(response.success.result, receipt);
        for (const [changed, complete, tenant, enabled] of [
            [true, true, 'first', true], [true, false, 'first', true], [false, false, 'first', true],
            [true, true, 'other', true], [true, true, 'first', false],
        ]) {
            model.documentChangeConfirmed = (op, result, requireComplete) => {
                assert.equal(op, operation);
                assert.equal(result, receipt);
                return changed && (!requireComplete || complete);
            };
            const scoped = { ...input, tenant };
            model.indexDef.cache.enabled = model.indexDef.event.enabled = enabled;
            received = [];
            const route = { nextSuccess: () => received.push('continue') };
            await stage.invalidateRouterCache(scoped, response, route);
            await stage.invalidateSearchCache(scoped, response, route);
            await stage.triggerModelChangeEvent(scoped, response, route);
            const expected = [];
            if (changed && tenant === 'first') expected.push(['router', 'first', 'catalogue', 'article']);
            expected.push('continue');
            if (changed && tenant === 'first' && enabled) expected.push(['search', 'first', 'catalogue', 'articles']);
            expected.push('continue');
            if (changed && complete && tenant === 'first' && enabled) expected.push([event, 'first', 'catalogue', 'articles']);
            expected.push('continue');
            assert.deepEqual(received, expected);
        }
    }
});

require('node:test')('exact document identity requires selected adapter proof and affirmative envelopes', () => {
    const policy = require('../src/utils/utils');
    const request = {tenant:'first', authData:{tenant:'first'}, searchModel:{tntCode:'first'}};
    const response = {success:{success:true,result:{acknowledged:true}}};
    assert.equal(policy.searchDocumentChangeConfirmed(request,response,'save',true,'selected'),false);
    assert.equal(policy.searchDocumentChangeConfirmed(request,response,'save'),true);
    const wrappers = { code: 'SUC_SRCH_00000', data: [{}], result: [{ body: { acknowledged: true } }] };
    assert.equal(policy.searchSingleSaveReceipt(wrappers), undefined);
    const provider = { ...request.searchModel, indexOperationConfirmed: () => true };
    assert.equal(policy.searchIndexOperationConfirmed({ ...request, searchModel: provider }, wrappers, 'refresh'), false);
    assert.equal(policy.searchDocumentChangeConfirmed({ ...request, searchModel: { ...provider, documentChangeConfirmed: () => true } },
        { success: { code: 'SUC_FIND_00000', result: { acknowledged: true } } }, 'save'), false);
    assert.equal(elastic.documentChangeConfirmed('save', { statusCode: 307, body: { result: 'created' } }), false);
    assert.equal(elastic.indexOperationConfirmed('refresh', { statusCode: 102, body: { _shards: { total: 1, successful: 1, failed: 0 } } }), false);
    request.searchModel.documentChangeConfirmed = (_operation,_receipt,_complete,id) => id === 'selected';
    assert.equal(policy.searchDocumentChangeConfirmed(request,response,'save',true,'selected'),true);
    for (const refusal of [{failed:true}, {error:true}, {errors:[{}]}, {acknowledged:false}]) {
        assert.equal(policy.searchDocumentChangeConfirmed(request,{success:{...response.success,...refusal}},'save',true,'selected'),false);
        assert.equal(policy.searchDocumentChangeConfirmed(request,{success:{result:{acknowledged:true,body:refusal}}},'save',true,'selected'),false);
    }
});
