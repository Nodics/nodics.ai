/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nValidator/test/definitionStartupLifecycle
 * @description Exercises bounded owner reads and exact receiver admission for runtime hooks.
 * @owner validator
 * @layer test
 * @override Exercise project-specific behavior in the contributing module’s tests and retain the validator owner checks.
 */
const assert = require('node:assert/strict');
const test = require('node:test');
const validator = require('../src/service/validator/defaultValidatorService');
const common = require('../../nCommon/src/service/interceptor/defaultInterceptorService');
const lifecycle = require('..');
const authored = require('../data/sample-v001/records/validator/defaultSampleValidatorData');
const handlers = require('../src/service/validator/defaultSampleValidatorService');

function environment(t) {
    const original = { CONFIG: global.CONFIG, SERVICE: global.SERVICE, NODICS: global.NODICS, CLASSES: global.CLASSES };
    t.after(() => Object.assign(global, original));
    const tenant = 'operator-tenant', received = [], secondary = 'second-tenant';
    const records = [authored.record0, { ...authored.record1, code: 'also-valid' }, { ...authored.record1, code: 'last' }];
    const legacyScript = { code: 'historical', script: 'request.model.active === true' };
    const read = async request => {
        received.push(request);
        if (!request.query) return { result: request.tenant === tenant ? [records[0], legacyScript] : [] };
        assert.deepEqual(request.query, { handler: { $type: 'string', $ne: '' } });
        const opts = request.searchOptions;
        assert.deepEqual(opts.sort, { code: 1, _id: 1 }); assert.equal(opts.pageSize, 2);
        const all = request.tenant === tenant ? records : [];
        return { code: 'SUC_FIND_00000', result: all.slice((opts.pageNumber - 1) * opts.pageSize, opts.pageNumber * opts.pageSize) };
    };
    const service = { ...validator, LOG: { warn() {} }, get: read };
    global.CONFIG = { get: key => ({ defaultPageSize: 2, defaultTenant: tenant, systemModuleName: 'system' })[key] };
    global.NODICS = { getActiveTenants: () => [tenant, secondary], getModels: (owner, scope) => {
        assert.equal(owner, 'system'); assert.equal(scope, tenant); return { InterceptorModel: { modelName: 'InterceptorModel' } };
    } };
    global.CLASSES = { NodicsError: class extends Error { constructor(code, message) { super(message); this.code = code; } } };
    global.SERVICE = { DefaultSampleValidatorService: handlers, DefaultValidatorService: service };
    return { tenant, secondary, received, records, service, read, legacyScript, lifecycle: { ...lifecycle, LOG: { debug() {}, warn() {} } } };
}

test('all registered handlers load within their own tenant and original first-page script selection stays exact', async t => {
    const f = environment(t);
    const selected = await f.service.loadTenantValidators([f.tenant, f.secondary]);
    assert.deepEqual(selected[f.tenant], [f.legacyScript, ...f.records]);
    assert.deepEqual(selected[f.secondary], []);
    assert.deepEqual(f.received.map(r => [r.tenant, r.searchOptions?.pageNumber]), [
        [f.tenant, undefined], [f.tenant, 1], [f.tenant, 2], [f.secondary, undefined], [f.secondary, 1]
    ]);
});

test('registered handler sets keep their sequence and refuse incomplete reported inventory', async t => {
    const f = environment(t);
    const calls = [];
    SERVICE.owner = { first: async () => { calls.push('first'); }, last: async () => { calls.push('last'); } };
    const validators = Object.freeze([{ handler: 'owner.first' }, { handler: 'owner.last' }]);
    await f.service.executeValidators(validators, {}, {});
    await f.service.executeValidators(validators, {}, {});
    assert.deepEqual(calls, ['first', 'last', 'first', 'last']);
    for (const counts of [{ count: 4 }, { count: 1, total: 3 }]) {
        await assert.rejects(f.service.readStartupDefinitions({ get: async () => ({
            code: 'SUC_FIND_00000', ...counts, result: [f.records[0]]
        }) }, f.tenant), /inventory counts/);
    }
});

test('generated interceptor rows load before persisted validators and invalidate the existing cache', async t => {
    const f = environment(t);
    const calls = [];
    SERVICE.DefaultInterceptorService = { get: f.read, loadRawInterceptors: rows => calls.push(['interceptors', Object.keys(rows)]) };
    SERVICE.DefaultDatabaseConfigurationService = { setSchemaInterceptors: value => calls.push(['cache', value]) };
    f.service.loadRawValidators = values => calls.push(['validators', Object.keys(values)]);
    assert.equal(await f.lifecycle.postInit(), true);
    assert.deepEqual(calls, [['interceptors', f.records.map(r => r.code)], ['cache', {}], ['validators', [f.tenant, f.secondary]]]);
    assert.equal(f.received[0].tenant, f.tenant);
    delete SERVICE.DefaultInterceptorService;
    calls.length = 0; await f.lifecycle.postInit();
    assert.deepEqual(calls, [['validators', [f.tenant, f.secondary]]]);
});

test('absent optional validator, unavailable owner, incomplete page, wrong tenant or unavailable handler cannot partially install rules', async t => {
    const f = environment(t);
    const original = new Error('owner refused its read');
    for (const read of [
        async () => { throw original; },
        async () => ({ success: false, result: [] }),
        async () => ({ code: 'SUC_SAVE_00000', result: f.records.slice(0, 1) }),
        async () => ({ code: 'SUC_FIND_00000', failed: true, result: [] }),
        async () => ({ code: 'SUC_FIND_00000', data: [], result: [] }),
        async () => ({ result: [{ ...f.records[0], tenant: 'different' }] }),
        async () => ({ result: [{ ...f.records[0], handler: 'MissingService.operation' }] }),
        async () => ({ result: [f.records[0], f.records[0]] })
    ]) {
        f.service.get = async request => request.query ? read(request) : { result: [] };
        f.service.loadRawValidators = () => assert.fail('partial registry applied');
        await assert.rejects(f.service.loadValidators());
    }
    f.service.get = async () => { throw original; };
    await assert.rejects(f.service.loadValidators(), error => error === original);
    delete f.service.get;
    assert.equal(await f.service.loadValidators(), true);
});

test('System interceptor changes forward only the original tenant, authorized receiver, fixed model and query key', async t => {
    const f = environment(t), calls = [];
    const request = { tenant: f.tenant, authData: { tenant: f.tenant }, moduleName: 'system',
        event: { sourceName: 'system', target: 'system', tenant: f.tenant, event: 'interceptorUpdated',
            data: { schemaName: 'interceptor', modelName: 'InterceptorModel', propertyName: 'code', models: ['row'] } } };
    SERVICE.DefaultPipelineService = { start: async (name, input) => calls.push([name, input]) };
    assert.equal(await common.handleInterceptorChangeEvent(request), 'Interceptor updated successfully');
    assert.equal(calls[0][0], 'interceptorUpdatedPipeline');
    assert.equal(calls[0][1].authData, request.authData);
    for (const edit of [r=>{r.tenant='other';},r=>{r.authData.tenant='other';}, r=>{r.event.target='other';},
        r=>{r.event.data.propertyName='other';},r=>{r.event.data.modelName='Unknown';},r=>{r.event.event='unknown';}]) {
        const changed = structuredClone(request); edit(changed);
        await assert.rejects(common.handleInterceptorChangeEvent(changed));
    }
    assert.equal(calls.length, 1);
});

for (const [name, graph] of [
    ['interceptorUpdatedPipeline', require('../../nCommon/src/pipelines/pipelines').interceptorUpdatedPipeline],
    ['validatorUpdatedPipeline', require('../src/pipelines/pipelines').validatorUpdatedPipeline]
]) {
    test(name + ' routes through its owner and inherits Pipeline completion and refusal', t => {
        environment(t);
        CLASSES.NodicsError.enrich = error => error;
        const base = require('../../nPipeline/src/pipelines/pipelines').defaultPipeline;
        const effective = require('lodash/merge')({}, base, graph);
        const terminals = require('../../nPipeline/src/service/pipeline/defaultPipelineService');
        const context = { LOG: { debug() {}, error() {} } };
        const response = { success: 'completed', error: new Error('read refused') };
        for (const [node, outcome, expected] of [
            ['successEnd', 'resolve', response.success], ['handleError', 'reject', response.error]
        ]) {
            assert.equal(effective.nodes[node].handler, base.nodes[node].handler);
            const operation = effective.nodes[node].handler.split('.')[1];
            let received;
            const head = {
                getPipelineName: () => name, getPipelineId: () => 'test',
                [outcome]: value => { received = value; }
            };
            terminals[operation].call(context, {}, response, head);
            assert.equal(received, expected);
        }
        for (const [code, definition] of Object.entries(effective.nodes)) {
            if (definition.success) assert.ok(Object.hasOwn(effective.nodes, definition.success), code);
        }
    });
}

test('generated notifications require the matching owner, tenant, source identities and complete owner records', async t => {
    const f = environment(t);
    const reader = require('../../nDatabase/database/src/service/config/defaultDatabaseConfigurationService');
    const model = { moduleName: 'validator', modelName: 'ValidatorModel', schemaName: 'validator',
        rawSchema: { event: { enabled: true }, definition: { code: {} } } };
    const event = { sourceName: 'validator', target: 'validator', tenant: f.tenant, event: 'validatorUpdated',
        data: { schemaName: 'validator', modelName: 'ValidatorModel', propertyName: 'code', models: ['alpha', 'beta'] } };
    const actor = { tenant: f.tenant };
    const request = { tenant: f.tenant, authData: actor, event };
    const rows = [{ code: 'alpha', _id: 'first' }, { code: 'beta', _id: 'second' }];
    let queries = 0;
    const service = { get: async query => {
        queries++; assert.equal(query.authData, actor); assert.equal(query.tenant, f.tenant);
        assert.deepEqual(query.query, { code: { $in: ['alpha', 'beta'] } });
        assert.equal(query.options.skipItemCache, true); assert.deepEqual(query.searchOptions, {pageSize:2,pageNumber:1});
        return { code: 'SUC_FIND_00000', count: rows.length, result: rows };
    } };
    assert.deepEqual(await reader.readModelChangeRows(request, model, service), [{ code: 'alpha' }, { code: 'beta' }]);
    for (const alter of [r=>{r.tenant='other';}, r=>{r.authData.tenant='other';}, r=>{r.event.target='other';},
        r=>{r.event.data.modelName='OtherModel';}, r=>{r.event.data.propertyName='different';},
        r=>{r.event.event='validatorRemoved';}, r=>{r.event.data.models=['alpha','alpha'];}]) {
        const input = structuredClone(request); alter(input);
        await assert.rejects(reader.readModelChangeRows(input, model, service));
    }
    assert.equal(queries, 1);
    for (const reply of [{code:'SUC_SAVE_00000',result:rows}, {code:'SUC_FIND_00000',result:rows,totalCount:3},
        {code:'SUC_FIND_00000',result:rows,data:rows}, { success: false, result: rows }, { error: 'read failed', result: rows }, { code: 'ERR_DBS_00000', result: rows }, { result: rows.slice(1) },
        { result: [rows[0], rows[0]] }, { result: [rows[0], { ...rows[1], tenant:'other' }] }]) {
        await assert.rejects(reader.readModelChangeRows(request, model, { get: async () => reply }));
    }
});

test('validator listener forwards the original request and returns the owner result', async t => {
    const f = environment(t);
    const request = { tenant: f.tenant, authData: { tenant: f.tenant }, event: { event: 'validatorUpdated' } };
    const listener = require('../src/service/event/defaultValidatorChangeListenerService');
    SERVICE.DefaultValidatorService = { handleValidatorChangeEvent: async received => {
        assert.equal(received, request);
        return 'accepted';
    } };
    const result = await new Promise((resolve, reject) => {
        listener.handleValidatorChangeEvent(request, (error, value) => error ? reject(error) : resolve(value));
    });
    assert.deepEqual(result, { code: 'SUC_EVNT_00000', message: 'accepted' });
});

test('validator and interceptor cleanup use the owner lists without a global utility', async t => {
    const f = environment(t);
    const previousEnums = global.ENUMS;
    t.after(() => { if (previousEnums === undefined) delete global.ENUMS; else global.ENUMS = previousEnums; });
    global.ENUMS = { TargetType: { MODULE: { key: 'MODULE' } } };
    const events = [];
    SERVICE.DefaultEventService = { handleEvent: async request => { events.push(request); return true; } };
    for (const [owner, field, eventName] of [
        [require('../src/service/pipeline/defaultValidatorUpdatedPipelineService'), 'validatorList', 'schemaValidatorUpdated'],
        [require('../../nCommon/src/service/pipeline/defaultInterceptorUpdatedPipelineService'), 'interceptorList', 'schemaInterceptorUpdated']
    ]) {
        const request = { tenant: f.tenant, moduleName: 'owner', [field]: [
            { type: 'schema', item: 'first' }, { type: 'schema', item: 'second' }
        ] };
        await new Promise((resolve, reject) => owner.publishCleanup.call({ LOG: { debug() {} } }, request, {}, {
            nextSuccess: resolve, error: (_request, _response, failure) => reject(failure)
        }));
        const emitted = events.at(-1);
        assert.equal(emitted.tenant, f.tenant);
        assert.equal(emitted.event.event, eventName);
        assert.deepEqual(emitted.event.data, ['first', 'second']);
    }
});

test('cleanup listeners use the original System interceptor or routed Validator owner before touching a cached item', async t => {
    const f = environment(t);
    const consumers = {
        schema: require('../../nDatabase/database/src/service/config/defaultDatabaseConfigurationService'),
        import: require('../../nData/dataCore/src/service/config/defaultDataConfigurationService'),
        export: require('../../nData/dataCore/src/service/config/defaultDataConfigurationService'),
        search: require('../../nSearch/search/src/service/config/defaultSearchConfigurationService')
    };
    SERVICE.DefaultValidatorService.validatorChangeModel = req => req.tenant === f.secondary ? {moduleName:'fixtureValidator'} : undefined;
    for (const [area, implementation] of Object.entries(consumers)) {
        const title = area[0].toUpperCase() + area.slice(1);
        for (const kind of ['Interceptor', 'Validator']) {
            const event = area + kind + 'Updated';
            const tenant = kind === 'Validator' ? f.secondary : f.tenant;
            const owner = kind === 'Validator' ? 'fixtureValidator' : 'system';
            const touched = [];
            const target = {...implementation, ['refresh' + title + kind + 's']: (...args) => touched.push(args)};
            const invoke = request => new Promise((resolve, reject) => target['handle' + title + kind + 'Updated'](
                request, (err, result) => err ? reject(err) : resolve(result)));
            const request = {tenant, authData:{tenant}, event:{event, tenant, sourceName:owner, target:owner, data:['original']}};
            await invoke(request);
            assert.deepEqual(touched, [kind === 'Validator' ? [tenant, ['original']] : [['original']]]);
            for (const field of ['event','tenant','sourceName','target']) {
                await assert.rejects(invoke({...request, event:{...request.event,[field]:'different'}}));
            }
            assert.equal(touched.length, 1);
        }
    }
});

test('effective named rules and interceptors omit explicitly deactivated records before dispatch', () => {
    const config = [
        require('../src/service/config/defaultValidatorConfigurationService'),
        require('../../nCommon/src/service/config/defaultInterceptorConfigurationService')
    ];
    const prior = global.UTILS;
    global.UTILS = { isBlank: value => Object.keys(value).length === 0 };
    try {
        for (const owner of config) {
            const active = { handler: 'ExistingOwner.validate', trigger: 'preSave' };
            const revoked = { ...active, active: false };
            assert.deepEqual(owner.arrangeByTigger({ activeRule: active, revokedRule: revoked }).preSave, [active]);
        }
    } finally {
        if (prior === undefined) delete global.UTILS;
        else global.UTILS = prior;
    }
});
