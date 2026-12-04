/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nSearch/elastic/test/elasticSearchModelOperationContract
 * @description Verifies the Elastic search model implementation maps Nodics search operations to the expected engine client APIs and normalized query payloads.
 * @layer test
 * @owner elastic
 * @override Project search providers may replace Elastic, but must preserve the nSearch model operation contract for health, indexing, refresh, lookup, search, delete, schema, and index lifecycle behavior.
 */

const assert = require('assert');
const test = require('node:test');

const elasticDefinitions = require('../src/schemas/elasticSearchModel').default;
const schemaHandler = require('../src/service/schema/defaultElasticSearchSchemaHandlerService');

test('schema preparation keeps shared definitions intact and preserves explicit zero per tenant', t => {
    const prior = { CONFIG: global.CONFIG, UTILS: global.UTILS };
    t.after(() => Object.assign(global, prior));
    global.CONFIG = { get: (_key, tenant) => ({
        defaultPropertyWeight: tenant === 'first' ? 4 : 9,
        defaultPropertySequence: 2
    }) };
    global.UTILS = { isBlank: value => Object.keys(value).length === 0 };
    const source = { properties: { assigned: { weight: 0, sequence: 0 }, inherited: {} } };
    const first = schemaHandler.prepareFromDefinitions('example', 'first', source, {}, 'items');
    const second = schemaHandler.prepareFromDefinitions('example', 'second', source, {}, 'items');
    assert.equal(first.properties.inherited.weight, 4);
    assert.equal(second.properties.inherited.weight, 9);
    assert.equal(second.properties.assigned.weight, 0);
    assert.equal(second.properties.assigned.sequence, 0);
    assert.deepStrictEqual(source, { properties: { assigned: { weight: 0, sequence: 0 }, inherited: {} } });
});

test('actual registration preserves layered transport and query helpers on each selected index', async () => {
    const registrar = require('../../search/src/service/model/defaultSearchModelHandlerService');
    const physical = { search: () => assert.fail('The layered client hook owns dispatch') };
    const model = {
        LOG: { debug() {} }, indexDef: { indexName: 'First' },
        searchEngine: { getOptions: () => ({}), getConnection: () => physical }
    };
    const registered = {
        ...elasticDefinitions,
        normalizeQuery: query => ({ term: { chosen: query.key } }),
        searchOptionsQuery: options => ({ size: options.requested }),
        invokeClient: async function (receiver, operation, request) {
            assert.equal(this, model);
            assert.equal(receiver, physical);
            assert.equal(operation, 'search');
            return request;
        }
    };
    registrar.registerSearchModels(registered, model);
    const result = await model.doSearch({ query: { key: 'one' }, searchOptions: { requested: 3 } });
    assert.equal(result.index, 'first');
    assert.equal(result.size, 3);
    assert.deepEqual(result.body.query, { term: { chosen: 'one' } });
    const other = {};
    registrar.registerSearchModels(elasticDefinitions, other);
    assert.equal(other.invokeClient, elasticDefinitions.invokeClient);
    assert.equal(other.normalizeQuery, elasticDefinitions.normalizeQuery);
    assert.equal(other.searchOptionsQuery, elasticDefinitions.searchOptionsQuery);
});

function createSearchModel(responseByOperation = {}) {
    const calls = [];
    const connection = {};
    const operationNames = [
        'exists',
        'get',
        'search',
        'index',
        'bulk',
        'update',
        'delete',
        'deleteByQuery'
    ];

    operationNames.forEach(operation => {
        connection[operation] = function (query, callback) {
            calls.push({ operation, query });
            callback(null, responseByOperation[operation] || { operation, acknowledged: true });
        };
    });

    connection.cluster = {
        health: function (query, callback) {
            calls.push({ operation: 'cluster.health', query });
            callback(null, responseByOperation.health || { status: 'green' });
        }
    };
    connection.indices = {
        create: function (query, callback) {
            calls.push({ operation: 'indices.create', query });
            callback(null, responseByOperation.create || { acknowledged: true });
        },
        refresh: function (query, callback) {
            calls.push({ operation: 'indices.refresh', query });
            callback(null, responseByOperation.refresh || { refreshed: true });
        },
        getMapping: function (query, callback) {
            calls.push({ operation: 'indices.getMapping', query });
            callback(null, responseByOperation.getMapping || { mapping: true });
        },
        putMapping: function (query, callback) {
            calls.push({ operation: 'indices.putMapping', query });
            callback(null, responseByOperation.putMapping || { acknowledged: true });
        },
        delete: function (query, callback) {
            calls.push({ operation: 'indices.delete', query });
            callback(null, responseByOperation.deleteIndex || { acknowledged: true });
        }
    };

    const searchModel = {
        LOG: {
            debug: function () {}
        },
        indexDef: {
            indexName: 'EnterpriseIndex',
            typeName: 'EnterpriseType',
            idPropertyName: 'code'
        },
        searchEngine: {
            getOptions: function () {
                return {
                    refreshOptions: { refreshBase: true },
                    healthOptions: { level: 'indices' },
                    existsOptions: { realtime: true },
                    getOptions: { stored_fields: ['code'] },
                    searchOptions: { size: 10 },
                    saveOptions: { refresh: 'wait_for' },
                    bulkOptions: { refresh: false },
                    updateOptions: { retry_on_conflict: 1 },
                    removeOptions: { refresh: true },
                    schemaGetOptions: { include_type_name: true },
                    schemaPutOptions: { timeout: '30s' },
                    removeIndexOptions: { ignore_unavailable: true },
                    createIndexOptions: { wait_for_active_shards: 1 }
                };
            },
            getConnection: function () {
                return connection;
            }
        }
    };

    Object.keys(elasticDefinitions)
        .filter(key => key.indexOf('defineDefault') === 0)
        .forEach(key => elasticDefinitions[key](searchModel));

    return { searchModel, calls };
}

async function assertOperation(operation, input, expectedClientOperation, expectedQuery, expectedResult) {
    const context = createSearchModel(operation === 'doExists' ? { exists: true } : {});
    const result = await context.searchModel[operation](input);
    assert.strictEqual(context.calls.length, 1, `${operation} should make one engine call`);
    assert.strictEqual(context.calls[0].operation, expectedClientOperation);
    assert.deepStrictEqual(context.calls[0].query, expectedQuery);
    if (expectedResult) {
        assert.deepStrictEqual(result, expectedResult);
    }
}

test('the registered Elastic provider maps all model operations and confirms lifecycle acknowledgements', async () => {
    for (const [operation, field] of [['doCreateIndex', 'create'], ['doUpdateSchema', 'putMapping']]) {
        for (const receipt of [{ acknowledged: false }, { acknowledged: true, index: 'different' },
            { statusCode: 409, body: { acknowledged: true } }, { body: {} }]) {
            const { searchModel } = createSearchModel({ [field]: receipt });
            await assert.rejects(searchModel[operation]({ searchSchema: {} }), /did not confirm/);
        }
    }
    await assertOperation('doCreateIndex', {
        options: { master_timeout: '30s' }
    }, 'indices.create', {
        wait_for_active_shards: 1,
        master_timeout: '30s',
        index: 'enterpriseindex'
    });

    await assertOperation('doRefresh', {
        options: { refreshExtra: true }
    }, 'indices.refresh', {
        refreshBase: true,
        refreshExtra: true,
        index: 'enterpriseindex'
    });

    await assertOperation('doCheckHealth', {
        options: { wait_for_status: 'yellow' }
    }, 'cluster.health', {
        level: 'indices',
        wait_for_status: 'yellow',
        index: 'enterpriseindex'
    }, { status: 'green' });

    await assertOperation('doExists', {
        query: { id: 'ENT-1' },
        options: { preference: '_local' }
    }, 'exists', {
        realtime: true,
        preference: '_local',
        index: 'enterpriseindex',
        id: 'ENT-1'
    }, { available: true });

    await assertOperation('doGet', {
        query: { id: 'ENT-1' },
        options: { routing: 'tenant-a' }
    }, 'get', {
        stored_fields: ['code'],
        routing: 'tenant-a',
        index: 'enterpriseindex',
        id: 'ENT-1'
    });

    await assertOperation('doSearch', {
        q: 'code:ENT-1',
        options: { from: 2 }
    }, 'search', {
        size: 10,
        from: 2,
        index: 'enterpriseindex',
        q: 'code:ENT-1'
    });

    await assertOperation('doSearch', {
        q: 'code:ENT-1',
        searchOptions: { pageSize: 24, pageNumber: 3 }
    }, 'search', {
        size: 24,
        from: 48,
        index: 'enterpriseindex',
        q: 'code:ENT-1'
    });

    await assertOperation('doSearch', {
        query: { tenant: 'default', productCode: 'ENT-1' }
    }, 'search', {
        size: 10,
        index: 'enterpriseindex',
        body: {
            query: {
                bool: {
                    filter: [
                        { term: { tenant: 'default' } },
                        { term: { productCode: 'ENT-1' } }
                    ]
                }
            }
        }
    });

    await assertOperation('doSearch', {
        query: { match: { code: 'ENT-1' } }
    }, 'search', {
        size: 10,
        index: 'enterpriseindex',
        body: {
            query: { match: { code: 'ENT-1' } }
        }
    });

    await assertOperation('doSave', {
        model: { code: 'ENT-1', name: 'Enterprise One' }
    }, 'index', {
        refresh: 'wait_for',
        index: 'enterpriseindex',
        document: { code: 'ENT-1', name: 'Enterprise One' },
        id: 'ENT-1'
    });

    await assertOperation('doBulk', {
        models: [{ index: { _id: 'ENT-1' } }, { code: 'ENT-1' }],
        options: { refresh: true }
    }, 'bulk', {
        refresh: true,
        index: 'enterpriseindex',
        body: [{ index: { _id: 'ENT-1' } }, { code: 'ENT-1' }]
    });

    await assertOperation('doUpdate', {
        data: { doc: { name: 'Updated' } },
        options: { id: 'ENT-1' }
    }, 'update', {
        retry_on_conflict: 1,
        index: 'enterpriseindex',
        id: 'ENT-1',
        body: { doc: { name: 'Updated' } }
    });

    await assertOperation('doRemove', {
        query: { id: 'ENT-1' }
    }, 'delete', {
        refresh: true,
        index: 'enterpriseindex',
        id: 'ENT-1'
    });

    await assertOperation('doRemoveByQuery', {
        query: { active: false }
    }, 'deleteByQuery', {
        refresh: true,
        conflicts: 'proceed',
        index: 'enterpriseindex',
        body: {
            query: { bool: { filter: [{ term: { active: false } }] } }
        }
    });

    await assertOperation('doGetSchema', {}, 'indices.getMapping', {
        include_type_name: true,
        index: 'enterpriseindex'
    });

    await assertOperation('doUpdateSchema', {
        searchSchema: { properties: { code: { type: 'keyword' } } }
    }, 'indices.putMapping', {
        timeout: '30s',
        index: 'enterpriseindex',
        properties: { code: { type: 'keyword' } }
    });

    await assertOperation('doRemoveIndex', {}, 'indices.delete', {
        ignore_unavailable: true,
        index: 'enterpriseindex'
    });

    const sdk = require('@elastic/elasticsearch');
    const originalDefaults = { bulkOptions: { refresh: false }, updateOptions: { retry_on_conflict: 2 } };
    const checked = createSearchModel().searchModel;
    const requests = [];
    class CaptureTransport extends sdk.Transport {
        async request(params) { requests.push(params); return params.method === 'HEAD' ? true : { ok: true }; }
    }
    const installed = new sdk.Client({ node: 'http://localhost:9200', Transport: CaptureTransport });
    checked.searchEngine.getConnection = () => installed;
    checked.searchEngine.getOptions = () => originalDefaults;
    try {
        assert.deepStrictEqual(await checked.doExists({query:{id:'ONE'}}), {available:true});
        await checked.doGet({query:{id:'ONE'}});
        const options = { refresh: true }; const actions = [{create:{_id:'ONE'}}, {code:'ONE'}];
        await checked.doBulk({options,models:actions});
        await checked.doUpdate({options:{id:'ONE'},data:{doc:{enabled:true}}});
        await checked.doRemove({query:{id:'ONE'}});
        assert.deepStrictEqual(requests.map(x => [x.method,x.path]), [
            ['HEAD','/enterpriseindex/_doc/ONE'],['GET','/enterpriseindex/_doc/ONE'],
            ['POST','/enterpriseindex/_bulk'],['POST','/enterpriseindex/_update/ONE'],['DELETE','/enterpriseindex/_doc/ONE']
        ]);
        for(const req of requests) assert.equal(Object.hasOwn(req.querystring, 'type'), false);
        assert.equal(Object.hasOwn(requests[2].querystring, 'op_type'), false);
        assert.deepStrictEqual(requests[2].bulkBody, actions);
        assert.deepStrictEqual(options, {refresh:true});
        assert.deepStrictEqual(originalDefaults, {bulkOptions:{refresh:false},updateOptions:{retry_on_conflict:2}});
        await assert.rejects(checked.doBulk({models:[{delete:{_index:'other-index',_id:'ONE'}}]}), /selected index/);
        await assert.rejects(checked.doBulk({models:[{create:{_id:'ONE'}}]}), /document is required/);
        assert.equal(requests.length,5);
    } finally { await installed.close(); }

    const modern = createSearchModel();
    const client = modern.searchModel.searchEngine.getConnection();
    client.indices.delete = async function (query, options) {
        assert.equal(options, undefined, 'Modern clients must not receive a callback as transport options');
        modern.calls.push({ operation: 'indices.delete', query });
        return { acknowledged: true };
    };
    assert.deepStrictEqual(await modern.searchModel.doRemoveIndex({ options: { timeout: '5s' } }), { acknowledged: true });
    assert.deepStrictEqual(modern.calls, [{ operation: 'indices.delete', query: {
        ignore_unavailable: true, timeout: '5s', index: 'enterpriseindex'
    } }]);
    const failure = new Error('Provider deletion failed');
    client.indices.delete = async function () { throw failure; };
    await assert.rejects(modern.searchModel.doRemoveIndex({}), error => error === failure);

});

test('selected Elastic models qualify document changes from direct and wrapped provider receipts', () => {
    const model = {};
    elasticDefinitions.defineDefaultClientHelpers(model);
    for (const [operation, body, changed, complete] of [
        ['save', { result: 'created' }, true, true], ['save', { result: 'updated' }, true, true],
        ['save', { result: 'noop' }, false, false], ['remove', { result: 'deleted' }, true, true],
        ['save', { result: 'updated', _shards: { failed: 1 } }, true, false],
        ['remove', { result: 'deleted', _shards: { failed: 1 } }, true, false],
        ['remove', { result: 'not_found' }, false, false], ['remove', { acknowledged: false, result: 'deleted' }, false, false],
        ['removeByQuery', { deleted: 0 }, false, false], ['removeByQuery', { deleted: 2, failures: [] }, true, true],
        ['removeByQuery', { deleted: 1, timed_out: true }, true, false],
        ['removeByQuery', { deleted: 1, version_conflicts: 1 }, true, false],
        ['removeByQuery', { deleted: 1, failures: [{}] }, true, false],
        ['removeByQuery', { deleted: 1, _shards: { failed: 1 } }, true, false],
        ['removeByQuery', { deleted: '1' }, false, false], ['removeByQuery', { error: true, deleted: 1 }, false, false],
    ]) {
        for (const receipt of [body, { body, statusCode: 200 }]) {
            assert.equal(model.documentChangeConfirmed(operation, receipt, false), changed);
            assert.equal(model.documentChangeConfirmed(operation, receipt, true), complete);
        }
        assert.equal(model.documentChangeConfirmed(operation, { body, statusCode: 503 }, false), false);
    }
});

test('retirement revalidates physical identity after the owner decision and accepts only native evidence', async () => {
    const adapter = require('../src/service/defaultElasticIndexRetirementService');
    const name = 'retired.index', uuid = 'original_index_123';
    let current = uuid, blocked = false, writes = 0;
    const response = () => ({[name]:{aliases:{},settings:{'index.uuid':current,'index.blocks.write':blocked}}});
    const indices = {
        get: async () => response(),
        addBlock: async () => {
            writes++; blocked=true;
            return {acknowledged:true,shards_acknowledged:true,indices:[{name,blocked:true}]};
        },
    };
    const original = {indices};
    let selected = original;
    const model = {indexDef:{indexName:name,retirement:{dedicated:true,immutablePhysicalName:true}},
        searchEngine:{getConnection:()=>selected}};
    const command = assertCurrent => ({expectedUUID:uuid, assertCurrent});
    await assert.rejects(adapter.retire(model, command(async()=>{current='replacement_index_123';})), /UNCONFIRMED/);
    current=uuid;
    await assert.rejects(adapter.retire(model, command(async()=>{selected={indices};})), /UNCONFIRMED/);
    assert.equal(writes,0);
    selected=original;
    const read=indices.get;
    for (const value of [
        {statusCode:503,body:response()}, {[name]:{...response()[name],aliases:[]}},
        {[name]:{...response()[name],data_stream:false}}, {body:null},
    ]) {
        indices.get=async()=>value;
        await assert.rejects(adapter.inspect(model), /UNCONFIRMED/);
    }
    indices.get=async()=>{throw Object.assign(new Error('private'),{meta:{statusCode:404,body:{
        status:503,error:{type:'index_not_found_exception',index:name}}}});};
    await assert.rejects(adapter.inspect(model,true), {message:'SEARCH_INDEX_RETIREMENT_UNCONFIRMED'});
    indices.get=read;
    assert.deepEqual(await adapter.retire(model,command(async()=>{})),
        {index:name,uuid,blocked:true,acknowledged:true,quiescent:true,retained:true});
    assert.equal(writes,1);
});

test('partial index amendments inherit the established mapping before applying defaults', async t => {
    const saved = {CONFIG:global.CONFIG,UTILS:global.UTILS};
    t.after(()=>Object.assign(global,saved));
    global.CONFIG={get:()=>({defaultPropertyWeight:2,defaultPropertySequence:3})};
    global.UTILS={isBlank:require('lodash').isEmpty};
    const inherited={indexName:'qualified-physical',typeName:'selected',idPropertyName:'sku',properties:{
        field:{type:'keyword',enabled:true,index:false,weight:7,sequence:8}}};
    const delta={properties:{field:{sequence:0}}};
    for(const method of ['prepareFromDefinitions','loadSearchSchemaFromDatabase']) {
        const merged=schemaHandler[method]('product','tenant',delta,inherited,'selected');
        assert.equal(merged.indexName,'qualified-physical');
        assert.equal(merged.idPropertyName,'sku');
        assert.deepEqual(merged.properties.field,{type:'keyword',enabled:true,index:false,weight:7,sequence:0,name:'field'});
        assert.deepEqual((await schemaHandler.prepareTypeSchema({indexDef:merged})).properties.field,{type:'keyword',index:false});
    }
    assert.deepEqual(delta,{properties:{field:{sequence:0}}});
    assert.equal(inherited.properties.field.sequence,8);
});

test('schema reference expansion is tenant-bound and cycle detection applies to each branch', t => {
    const saved = {CONFIG:global.CONFIG,UTILS:global.UTILS,NODICS:global.NODICS};
    t.after(()=>Object.assign(global,saved));
    const configuration={dataTypeMap:{string:'text',default:'text'},defaultPropertyWeight:1,defaultPropertySequence:1};
    global.CONFIG={get:()=>configuration};global.UTILS={isBlank:require('lodash').isEmpty};
    const attr=()=>({type:'string',searchOptions:{enabled:true}});
    const relation=(schemaName,moduleName)=>({enabled:true,searchEnabled:true,schemaName,moduleName});
    const rawSchema={
        parent:{search:{enabled:true},definition:{first:attr(),second:attr(),foreign:attr(),restricted:attr()},
            refSchema:{first:relation('child'),second:relation('child'),foreign:relation('child','foreign'),restricted:relation('exclusive')}},
        child:{definition:{title:attr(),parent:attr()},refSchema:{parent:relation('parent')}},
        exclusive:{tenants:['other'],definition:{privateLabel:attr()}}
    };
    global.NODICS={getModule:key=>{assert.equal(key,'owner');return {rawSchema};}};
    const owner={...schemaHandler,LOG:{debug(){},warn(){}}};
    const seen=[];
    const result=owner.prepareFromSchema('owner','parent',false,seen,'tenant');
    assert.deepEqual(seen,[]);
    assert.deepEqual(result.properties.first.properties, result.properties.second.properties);
    for(const key of ['first','second']) {
        assert.equal(result.properties[key].type,'nested');
        assert.equal(result.properties[key].properties.title.type,'text');
        assert.equal(result.properties[key].properties.parent.properties,undefined);
    }
    for(const key of ['foreign','restricted']) {
        assert.equal(result.properties[key].type,'text');
        assert.equal(result.properties[key].properties,undefined);
    }
    assert.equal(owner.prepareFromSchema('owner','parent',false,[],'other').properties.restricted.properties.privateLabel.type,'text');
});
