/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nEvent/test/eventListenerLifecycle
 * @description Verifies governed listener selection, reconciliation and failure retention.
 * @layer test
 * @owner event
 * @override Exercise project-specific behavior in the contributing module’s tests and retain the event owner checks.
 */
const assert = require('node:assert/strict');
const test = require('node:test');
const definitions = require('../src/event/listeners');
const owner = require('../src/service/event/defaultEventService');
const receiver = require('../src/service/event/defaultListenerChangeListenerService');
const EventService = require('../src/lib/eventService');
const moduleLifecycle = require('..');
const clone = value => structuredClone(value);

class OwnerError extends Error {
    constructor(code, message) { super(typeof code === 'object' ? code.message : message || code); this.code = code; }
    static enrich(error) { return error; }
}

function fixture(t) {
    const previous = { CONFIG: global.CONFIG, CLASSES: global.CLASSES, NODICS: global.NODICS, SERVICE: global.SERVICE };
    t.after(() => Object.assign(global, previous));
    const source = { ...clone(definitions), actors: { selected: { event: 'changed', listener: 'Handlers.source' } } };
    const settings = { systemModuleName: 'system', defaultTenant: 'owned-tenant', nodeId: 'node-a', defaultPageSize: 2,
        event: { processAsSyncHandler: true } };
    const log = { debug() {}, warn() {}, error() {} };
    const service = { ...owner, listeners: {}, LOG: log };
    const modules = { system: {}, actors: {}, other: {} };
    const calls = [];
    const state = { rows: [], available: true, reads: [], sourceReads: 0 };
    global.CONFIG = { get: name => settings[name] };
    global.CLASSES = { EventService, NodicsError: OwnerError, EventError: OwnerError };
    global.NODICS = { getModules: () => modules, getModule: name => modules[name], getModels: (name, tenant) => {
        assert.equal(name, 'system'); assert.equal(tenant, 'owned-tenant');
        return state.available ? { EventListenerModel: {} } : {};
    } };
    global.SERVICE = {
        DefaultEventService: service,
        DefaultListenerChangeListenerService: receiver,
        DefaultFilesLoaderService: { loadFiles: () => { state.sourceReads++; return source; } },
        DefaultEventListenerService: { get: async ({ tenant, authData, options, searchOptions }) => {
            assert.equal(tenant, 'owned-tenant'); assert.equal(options.skipItemCache, true);
            const { pageSize, pageNumber, sort } = searchOptions;
            assert.equal(pageSize, 2); assert.deepEqual(sort, { moduleName: 1, code: 1, _id: 1 });
            state.reads.push(pageNumber);
            state.lastAuthData = authData;
            if (state.page) return typeof state.page === 'function' ? state.page(pageNumber) : state.page;
            return { code: 'SUC_FIND_00000', count: state.rows.length, result: state.rows.slice((pageNumber - 1) * pageSize, pageNumber * pageSize) };
        } },
        Handlers: Object.fromEntries(['source', 'original', 'replacement'].map(name =>
            [name, (request, callback) => { calls.push(name); callback(null, name); }]))
    };
    function envelope(event = 'eventListenerUpdated') {
        return { tenant: 'owned-tenant', authData: { tenant: 'owned-tenant' }, moduleName: 'system',
            event: { tenant: 'owned-tenant', sourceName: 'system', target: 'system', event, data: { schemaName: 'eventListener', models: [] } } };
    }
    return { service, state, source, modules, calls, envelope,
        row: (code, event, listener, fields = {}) => ({ moduleName: 'actors', code, event, listener, ...fields }),
        start: async () => { await service.postInit(); await moduleLifecycle.postInit(); },
        emit: (name, target = 'actors') => service.handleEvent({ moduleName: target, event: { event: name, target } }) };
}

test('normal startup, governed save/update/removal and source restoration use the complete owner selection', async t => {
    const f = fixture(t);
    const selected = f.row('selected', 'changed', 'Handlers.original');
    const extra = f.row('extra', 'added', 'Handlers.original');
    const otherNode = f.row('elsewhere', 'remoteOnly', 'Handlers.original', { nodeId: 'node-b' });
    f.state.rows = [selected, extra, otherNode];
    await f.start();
    assert.deepEqual(f.state.reads, [1, 2]); assert.equal(f.state.sourceReads, 1);
    assert.equal(await f.emit('changed'), 'original'); assert.equal(await f.emit('added'), 'original');
    assert.equal(f.modules.actors.eventService.listenerCount('remoteOnly'), 0);
    assert.equal(f.modules.other.eventService.listenerCount('added'), 0);
    const foreign = () => {};
    f.modules.actors.eventService.on('external', foreign);
    f.state.rows = [{ ...selected, listener: 'Handlers.replacement' }, extra];
    const update = f.envelope('eventListenerUpdated');
    await f.service.handleEvent(update);
    assert.equal(f.state.lastAuthData, update.authData);
    assert.equal(await f.emit('changed'), 'replacement');
    assert.equal(f.modules.actors.eventService.listenerCount('changed'), 1);
    f.state.rows = [];
    const notification = f.envelope('eventListenerRemoved');
    notification.event.data.models = ['stale-code'];
    await f.service.handleEvent(notification);
    assert.equal(await f.emit('changed'), 'source');
    assert.equal(f.modules.actors.eventService.listenerCount('added'), 0);
    assert.deepEqual(f.modules.actors.eventService.listeners('external'), [foreign]);
    await f.service.handleEvent(f.envelope('eventListenerSave'));
    assert.equal(f.modules.actors.eventService.listenerCount('changed'), 1);
    assert.equal(f.modules.other.eventService.listenerCount('eventListenerSave'), 0);
    assert.equal(f.source.actors.selected.active, undefined);
    assert.equal(f.state.sourceReads, 1);
});

test('wrong receiver or scope, missing owner and incomplete/ambiguous reads preserve current listeners', async t => {
    const f = fixture(t);
    f.state.rows = [f.row('selected', 'changed', 'Handlers.original')];
    await f.start();
    for (const change of [
        x => { x.authData.tenant = 'other-tenant'; }, x => { x.tenant = 'other-tenant'; },
        x => { x.event.tenant = 'other-tenant'; }, x => { x.moduleName = 'actors'; },
        x => { x.event.sourceName = 'actors'; }, x => { x.event.target = 'actors'; },
        x => { x.event.data.schemaName = 'otherModel'; }
    ]) {
        const request = f.envelope(); change(request);
        await assert.rejects(f.service.handleListenerUpdateEvent(request), /owner is unavailable/);
    }
    assert.deepEqual(f.state.reads, [1]);
    f.state.available = false;
    await assert.rejects(f.service.handleListenerRemovedEvent(f.envelope()), /owner is unavailable/);
    f.state.available = true;
    for (const page of [{ code: 'SUC_SAVE_00000', result: [] }, { code: 'SUC_FIND_00000', failed: true, result: [] },
        { code: 'SUC_FIND_00000', count: 1, result: [] }, { code: 'SUC_FIND_00000', count: 0, totalCount: 1, result: [] },
        pageNumber => pageNumber === 1 ? { code: 'SUC_FIND_00000', count: 3, result: [
            f.row('x', 'x', 'Handlers.original'), f.row('y', 'y', 'Handlers.original')] } :
            { code: 'SUC_FIND_00000', count: 2, result: [] },
        { code: 'SUC_FIND_00000', success: false, result: [] }, {}, { code: 'SUC_FIND_00000', result: [f.state.rows[0], f.state.rows[0]] },
        { code: 'SUC_FIND_00000', result: [f.row('a', 'a', 'Handlers.original', { tenant: 'different' })] }, { code: 'SUC_FIND_00000', result: [null] },
        { code: 'SUC_FIND_00000', result: [f.row('selected', 'changed', 'invalid')] }]) {
        f.state.page = page;
        await assert.rejects(f.service.handleListenerUpdateEvent(f.envelope()));
        assert.equal(await f.emit('changed'), 'original');
    }
    f.state.page = undefined;
    const stale = f.envelope();
    stale.event.data.models = [f.row('unused', 'unused', 'Handlers.replacement')];
    await f.service.handleListenerUpdateEvent(stale);
    assert.equal(f.modules.actors.eventService.listenerCount('unused'), 0);
    assert.equal(await f.emit('changed'), 'original');
});

test('missing optional startup model uses source definitions and disabling a receiver leaves other callbacks intact', async t => {
    const f = fixture(t);
    f.state.available = false;
    await f.start();
    assert.deepEqual(f.state.reads, []);
    assert.equal(await f.emit('changed'), 'source');
    const client = () => {};
    f.modules.actors.eventService.on('changed', client);
    f.service.registerModuleEvents('actors', { selected: { event: 'changed', active: false } });
    assert.deepEqual(f.modules.actors.eventService.listeners('changed'), [client]);
    f.service.registerCommonEvents('actors', { selected: { event: 'changed', active: false } });
    assert.deepEqual(f.modules.actors.eventService.listeners('changed'), [client]);
});

test('failed installation restores the previous registry and preserves its refusal', async t => {
    const f = fixture(t);
    await f.start();
    f.state.rows = [f.row('selected', 'changed', 'Handlers.replacement')];
    const emitter = f.modules.actors.eventService;
    const register = emitter.registerListener;
    emitter.registerListener = function (definition) {
        if (definition.listener === 'Handlers.replacement') throw new Error('installation refused');
        return register.call(this, definition);
    };
    await assert.rejects(f.service.handleListenerUpdateEvent(f.envelope()), /installation refused/);
    assert.equal(await f.emit('changed'), 'source');
    assert.equal(f.service.getListeners().actors.selected.listener, 'Handlers.source');
});

test('remote publication needs an explicit named receiver, original tenant token and verified transport', async t => {
    const saved = Object.getOwnPropertyDescriptors(global);
    t.after(() => {
        for (const key of ['CONFIG', 'SERVICE', 'NODICS', 'CLASSES']) {
            if (saved[key]) Object.defineProperty(global, key, saved[key]); else delete global[key];
        }
    });
    const event = { tenant: 'tenant-a', event: 'changed' }, calls = [];
    let enabled, present = false, issued = 0;
    global.CLASSES = { NodicsError: OwnerError };
    global.CONFIG = { get: key => ({ event: { remotePublishEnabled: enabled, publishAllActive: true }, nemsModuleName: 'events' })[key] };
    global.NODICS = { getServerState: () => 'started', getActiveChannel: () => 'operational', isNTestRunning: () => false,
        getInternalAuthToken: tenant => { assert.equal(tenant, event.tenant); issued++; return 'test-proof'; } };
    global.SERVICE = { DefaultModuleService: { ...require('../../nService/src/service/module/defaultModuleService'),
        isModuleEndpointAvailable: ({ moduleName }) => present && moduleName === 'events', buildRequest: value => value,
        fetch: async value => { calls.push(value); return { code: 'SUC_EVNT_00000' }; } } };
    const publisher = { ...owner, LOG: { debug() {} } };
    assert.equal((await publisher.publish(event)).result.skipped, true);
    enabled = true;
    await assert.rejects(publisher.publish(event));
    assert.equal(issued, 0); assert.equal(calls.length, 0);
    present = true;
    await publisher.publish(event);
    assert.equal(calls.length, 1); assert.equal(issued, 1);
    const command = calls[0];
    assert.equal(command.moduleName, 'events'); assert.equal(command.apiName, '/event');
    assert.equal(command.methodName.toUpperCase(), 'PUT'); assert.equal(command.requestBody, event);
    assert.deepEqual(command.secureTransport, { required:true }); assert.equal(command.followRedirects, false);
    assert.equal(command.header.Authorization, 'Bearer test-proof');
    for (const [body, expected] of [
        [{ code: 'SUC_EVNT_00001', result: { count: 1 } }, 'SUC_EVNT_00001'],
        [{ code: 'SUC_SYS_00000', result: { code: 'SUC_EVNT_00002', skipped: true } }, 'SUC_EVNT_00002'],
        [{ code: 'SUC_EVNT_00000', result: { code: 'event-document-code' } }, 'SUC_EVNT_00000'],
        [{ result: { acknowledged: true } }, 'SUC_EVNT_00000'],
    ]) {
        global.SERVICE.DefaultModuleService.fetch = async () => body;
        assert.deepEqual(await publisher.publish(event), { code: expected, result: body.result });
    }
    for (const body of [{}, 'ok', { result: {} }, { code: 'ERR_EVNT_00000' },
        { code: 'SUC_SYS_00000', result: { acknowledged: false } }, { code: 'SUC_EVNT_00000', errors: ['failure'] }]) {
        global.SERVICE.DefaultModuleService.fetch = async () => body;
        await assert.rejects(publisher.publish(event), /not confirmed/);
    }
});

test('local event dispatch uses the request tenant for missing listeners and completion', async t => {
    const f = fixture(t);
    await f.start();
    const base = CONFIG.get;
    CONFIG.get = (key, tenant) => key === 'event' && tenant === 'selected'
        ? { processAsSyncHandler: false, ignoreIfNoLister: true } : base(key);
    const input = name => ({ tenant: 'selected', authData: { tenant: 'selected' },
        moduleName: 'actors', event: { tenant: 'selected', target: 'actors', event: name } });
    assert.equal((await f.service.handleEvent(input('absent'))).code, 'SUC_EVNT_00000');
    assert.equal((await f.service.handleEvent(input('changed'))).code, 'SUC_EVNT_00000');
    const mismatch = input('changed');
    mismatch.event.tenant = 'unrelated';
    await assert.rejects(f.service.handleEvent(mismatch), /tenant is inconsistent/);
});

test('optional API key synchronization requires a project implementation and preserves the event tenant', async t => {
    const f = fixture(t);
    await f.start();
    const requests = [];
    const keyService = require('../../nService/src/service/apikey/defaultAPIKeyService');
    SERVICE.DefaultAPIKeyService = { ...keyService };
    for (const [name, method] of [['apiKeyUpdate', 'handleApiKeyUpdate'], ['apiKeyRemove', 'handleApiKeyRemove']]) {
        const request = { tenant: 'owner', authData: { tenant: 'owner' }, moduleName: 'actors',
            event: { event: name, tenant: 'owner', target: 'actors' } };
        await assert.rejects(f.service.handleEvent(request), OwnerError);
        SERVICE.DefaultAPIKeyService[method] = (received, done) => {
            requests.push(received);
            done(null, 'handled');
        };
        assert.equal(await f.service.handleEvent(request), 'handled');
        assert.strictEqual(requests.at(-1), request);
        await assert.rejects(f.service.handleEvent({ ...request, authData: { tenant: 'different' } }), /tenant is inconsistent/);
    }
    assert.equal(requests.length, 2);
});

test('inactive PipelineModel suppresses source at startup and stays unavailable on repeated notifications', async t => {
    const f = fixture(t);
    const before = Object.getOwnPropertyDescriptor(global, 'PIPELINE');
    t.after(() => { if (before) Object.defineProperty(global, 'PIPELINE', before); else delete global.PIPELINE; });
    const listeners = require('../../nPipeline/src/event/listeners');
    Object.assign(f.source.common, clone(listeners.common));
    const previousUtils = Object.getOwnPropertyDescriptor(global, 'UTILS');
    t.after(() => { if (previousUtils) Object.defineProperty(global, 'UTILS', previousUtils); else delete global.UTILS; });
    global.UTILS = require('../../nDatabase/database/src/utils/utils');
    const source = { defaultPipeline: {}, sourceGraph: { source: true }, distinctGraph: { source: true },
        disabledInSource: { active: false } };
    let rows = [{ code: 'sourceGraph', active: false }, { code: 'storedOnly', active: false },
        { code: 'activeExtension', active: true, startNode: 'existingStart' }];
    const reads = [];
    const pipeline = { ...require('../../nPipeline/src/service/pipeline/defaultPipelineService'), LOG: { debug() {}, warn() {} },
        get: async request => {
            reads.push(request);
            const { pageNumber, pageSize } = request.searchOptions;
            return { code: 'SUC_FIND_00000', count: rows.length,
                result: clone(rows.slice((pageNumber - 1) * pageSize, pageNumber * pageSize)) };
        } };
    SERVICE.DefaultPipelineService = pipeline;
    SERVICE.DefaultPipelineChangeListenerService = require('../../nPipeline/src/service/event/defaultPipelineChangeListenerService');
    SERVICE.DefaultLoggerService = { inheritRequestPrivacy() {} };
    const originalLoad = SERVICE.DefaultFilesLoaderService.loadFiles;
    SERVICE.DefaultFilesLoaderService.loadFiles = filename => filename === '/src/pipelines/pipelines.js' ? clone(source) : originalLoad(filename);
    const originalGet = CONFIG.get;
    CONFIG.get = name => name === 'dynamoModuleName' ? 'owner' : originalGet(name);
    const originalModels = NODICS.getModels;
    NODICS.getModels = (owner, tenant) => owner === 'owner' && tenant === 'owned-tenant' ? { PipelineModel: {} } : originalModels(owner, tenant);
    await f.start();
    await pipeline.loadPipelines();
    assert.equal(PIPELINE.sourceGraph, undefined);
    assert.equal(PIPELINE.storedOnly, undefined);
    assert.deepEqual(PIPELINE.distinctGraph, { source: true });
    assert.equal(PIPELINE.activeExtension.startNode, 'existingStart');
    await assert.rejects(pipeline.start('disabledInSource', {}, {}), OwnerError);
    f.modules.owner = {};
    await f.service.registerEventListeners();
    const request = { tenant: 'owned-tenant', authData: { tenant: 'owned-tenant' }, moduleName: 'owner',
        event: { event: 'pipelineUpdated', tenant: 'owned-tenant', sourceName: 'owner', target: 'owner',
            data: { schemaName: 'pipeline', propertyName: 'code', models: ['sourceGraph', 'storedOnly'] } } };
    rows = rows.slice(0, 2);
    for (let attempt = 0; attempt < 2; attempt++) {
        await f.service.handleEvent(request);
        assert.equal(PIPELINE.sourceGraph, undefined);
        assert.equal(PIPELINE.storedOnly, undefined);
        assert.equal(reads.at(-1).authData, request.authData);
    }
    await assert.rejects(f.service.handleEvent({ ...request, tenant: 'other' }), /tenant is inconsistent/);
    await assert.rejects(f.service.handleEvent({ ...request, event: { ...request.event, sourceName: 'other' } }), OwnerError);
    assert.equal(reads.length, 4);
    assert.deepEqual(reads.at(-1).searchOptions, { pageNumber: 1, pageSize: 2, projection: { _id: 0 } });
    rows = [{ code: 'sourceGraph', active: true }, { code: 'unrelated', active: true }];
    await assert.rejects(f.service.handleEvent(request), OwnerError);
    assert.equal(PIPELINE.sourceGraph, undefined);
    assert.equal(PIPELINE.unrelated, undefined);
    rows = [{ code: 'sourceGraph', active: true }, { code: 'storedOnly', active: false }];
    await f.service.handleEvent(request);
    assert.deepEqual(PIPELINE.sourceGraph, { source: true, code: 'sourceGraph', active: true });
    assert.equal(PIPELINE.storedOnly, undefined);
    rows = [{ code: 'sourceGraph' }, { code: 'storedOnly', active: false }];
    await pipeline.loadPipelines();
    const startupGraph = clone(PIPELINE.sourceGraph);
    assert.deepEqual(startupGraph, { source: true, code: 'sourceGraph' });
    await f.service.handleEvent(request);
    assert.deepEqual(PIPELINE.sourceGraph, startupGraph);
    assert.equal(PIPELINE.storedOnly, undefined);
    rows = [{ code: 'sourceGraph', active: true, nodes: { prior: {} } }, { code: 'storedOnly', active: false }];
    await f.service.handleEvent(request);
    assert.deepEqual(PIPELINE.sourceGraph.nodes, { prior: {} });
    rows[0] = { code: 'sourceGraph', active: true };
    await f.service.handleEvent(request);
    assert.equal(PIPELINE.sourceGraph.nodes, undefined);

    let release, open;
    const blockedRead = new Promise(resolve => { open = resolve; });
    const originalPipelineGet = pipeline.get;
    let started = 0;
    pipeline.get = async operation => {
        if (++started === 1) {
            const earlier = clone(rows);
            open();
            await new Promise(resolve => { release = resolve; });
            return { code: 'SUC_FIND_00000', count: earlier.length, result: earlier };
        }
        return originalPipelineGet(operation);
    };
    const earlier = f.service.handleEvent(request);
    await blockedRead;
    rows[0].active = false;
    const revocation = f.service.handleEvent(request);
    await Promise.resolve();
    assert.equal(started, 1);
    release();
    await Promise.all([earlier, revocation]);
    assert.equal(PIPELINE.sourceGraph, undefined);
    assert.equal(pipeline.pendingPipelineChange, undefined);
    const lastKnown = PIPELINE;
    for (const records of [
        [{ code: 'valid' }, { code: 'valid' }],
        [{ code: 'otherTenant', tenant: 'wrong' }],
        [{ code: 'invalidFlag', active: 'false' }],
        [{ code: '' }]
    ]) {
        rows = records;
        await assert.rejects(pipeline.loadPipelines(), OwnerError);
        assert.strictEqual(PIPELINE, lastKnown);
    }

    const originalEnums = global.ENUMS;
    t.after(() => { global.ENUMS = originalEnums; });
    const Enum = require('../../nConfig/bin/enum');
    global.ENUMS = { ClassType: new Enum(require('../../nDynamo/src/utils/enums').ClassType.definition),
        TargetType: new Enum(require('../../nCommon/src/utils/enums').TargetType.definition) };
    const database = '../../nDatabase/database/src/';
    const base = require(database + 'schemas/schemas').default.base;
    const definition = require('../../nDynamo/src/schemas/schemas').dynamo.pipeline;
    const schemaModel = { moduleName: 'owner', schemaName: 'pipeline', modelName: 'PipelineModel',
        rawSchema: { ...definition, definition: { ...base.definition, ...definition.definition } } };
    const produced = [];
    const deliveries = [];
    SERVICE.DefaultEventService.publish = event => {
        produced.push(event);
        const delivery = f.service.handleEvent({ tenant: 'owned-tenant', authData: request.authData, moduleName: 'owner', event });
        deliveries.push(delivery);
        return delivery;
    };
    const save = require(database + 'service/procs/save/defaultModelSaveInitializerService');
    const update = require(database + 'service/procs/update/defaultModelsUpdateInitializerService');
    const process = { nextSuccess() {} };
    const log = { debug() {}, error(message, error) { throw error; } };
    rows = [{ code: 'sourceGraph', active: true }];
    save.triggerModelChangeEvent.call({ ...save, LOG: log }, { tenant: 'owned-tenant', schemaModel },
        { success: { result: { code: 'sourceGraph' } } }, process);
    await Promise.all(deliveries);
    assert.deepEqual(PIPELINE.sourceGraph, { source: true, code: 'sourceGraph', active: true });
    rows = [{ code: 'sourceGraph', active: false }, { code: 'storedOnly', active: false }];
    update.triggerModelChangeEvent.call({ ...update, LOG: log }, { tenant: 'owned-tenant', schemaModel },
        { success: { result: { modifiedCount: 2, models: [{ code: 'sourceGraph' }, { code: 'storedOnly' }] } } }, process);
    await Promise.all(deliveries);
    assert.deepEqual(produced.map(event => [event.event, event.sourceName, event.data.propertyName]),
        [['pipelineSave', 'owner', 'code'], ['pipelineUpdated', 'owner', 'code']]);
    assert.equal(PIPELINE.sourceGraph, undefined);
    assert.equal(PIPELINE.storedOnly, undefined);
    assert.equal(reads.at(-1).authData, request.authData);

    const remove = require(database + 'service/procs/remove/defaultModelsRemoveInitializerService');
    rows = [{ code: 'storedOnly', active: true }];
    remove.triggerModelChangeEvent.call({ ...remove, LOG: log }, { tenant: 'owned-tenant', schemaModel },
        { success: { result: { models: [{ code: 'sourceGraph' }, { code: 'storedOnly' }] } } }, process);
    await Promise.all(deliveries);
    assert.equal(produced.at(-1).event, 'pipelineRemoved');
    assert.deepEqual(PIPELINE.sourceGraph, source.sourceGraph);
    assert.deepEqual(PIPELINE.storedOnly, rows[0]);
    assert.equal(reads.at(-1).authData, request.authData);
    const removal = { ...request, event: produced.at(-1) };
    const lastRegistry = clone(PIPELINE);
    const read = pipeline.get;
    for (const unverified of [
        { code: 'SUC_FIND_00000', count: 1, result: [] },
        { code: 'SUC_FIND_00000', failed: true, count: 0, result: [] },
        { code: 'SUC_SAVE_00000', count: 0, result: [] },
        { code: 'SUC_FIND_00000', result: [] }
    ]) {
        pipeline.get = async () => unverified;
        await assert.rejects(f.service.handleEvent(removal), OwnerError);
        assert.deepEqual(PIPELINE, lastRegistry);
    }
    pipeline.get = read;
    await assert.rejects(pipeline.handlePipelineRemovedEvent(request), OwnerError);
    await assert.rejects(f.service.handleEvent({ ...removal, event: { ...removal.event, sourceName: 'peer' } }), OwnerError);
    rows = [];
    await f.service.handleEvent(removal);
    assert.equal(PIPELINE.storedOnly, undefined);
    assert.deepEqual(PIPELINE.sourceGraph, source.sourceGraph);
});

function installValidatorOwner(f) {
    const validator = require('../../nValidator/src/service/validator/defaultValidatorService');
    f.modules.validator = {};
    const previous = NODICS.getModels;
    NODICS.getActiveTenants = () => ['owned-tenant'];
    NODICS.getModels = (name, tenant) => name === 'validator' && tenant === 'owned-tenant'
        ? { ValidatorModel: { moduleName: 'validator' } } : previous(name, tenant);
    SERVICE.DefaultValidatorService = validator;
}

test('data import and export listeners rebuild the requested entity caches and isolate validator tenants', async t => {
    const f = fixture(t);
    installValidatorOwner(f);
    const data = require('../../nData/dataCore/src/service/config/defaultDataConfigurationService');
    const listeners = require('../../nData/dataCore/src/event/listeners');
    const priorUtils = global.UTILS, priorEnums = global.ENUMS;
    global.UTILS = { ...priorUtils, isBlank: value => !value || Object.keys(value).length === 0 };
    global.ENUMS = { ...priorEnums, InterceptorType: { import: {key: 'import'}, export: {key: 'export'} } };
    t.after(() => { global.UTILS = priorUtils; global.ENUMS = priorEnums; });
    const loaded = { ...data, importInterceptors: {}, exportInterceptors: {}, importValidators: {} };
    if (Object.hasOwn(data, 'exportValidators')) loaded.exportValidators = {};
    SERVICE.DefaultDataConfigurationService = loaded;
    f.source.common = { ...f.source.common, ...listeners.common };
    let revision = 1;
    SERVICE.DefaultInterceptorConfigurationService = {
        prepareItemInterceptors(entity, type) { return { entity, type, revision }; }
    };
    SERVICE.DefaultValidatorConfigurationService = {
        prepareItemValidators(tenant, entity, type) { return { tenant, entity, type, revision }; }
    };
    await f.start();
    const dispatch = (kind, list) => {
        const owner = kind.endsWith('ValidatorUpdated') ? 'validator' : 'system';
        return f.service.handleEvent({ tenant: 'owned-tenant', moduleName: owner,
            event: { tenant: 'owned-tenant', event: kind, sourceName: owner, target: owner, data: list } });
    };
    for (const type of ['Import', 'Export']) {
        const get = entity => loaded['get' + type + 'Interceptors'](entity);
        const name = type.toLowerCase() + 'InterceptorUpdated';
        revision = 1;
        get('first'); get('second');
        revision++;
        await dispatch(name, ['first']);
        assert.equal(get('first').revision, 2);
        assert.equal(get('second').revision, 1);
        revision++;
        await dispatch(name, ['default']);
        for (const entity of ['first','second']) assert.deepEqual(get(entity), {entity, type:type.toLowerCase(), revision});
        const check = (tenant, entity) => loaded['get' + type + 'Validators'](tenant, entity);
        check('owned-tenant', 'first'); check('other', 'first');
        revision++;
        await dispatch(type.toLowerCase() + 'ValidatorUpdated', ['default']);
        assert.equal(check('owned-tenant','first').revision, revision);
        assert.equal(check('other','first').revision, revision - 1);
    }
});

test('dispatcher delivers one outcome when callback and promise owners fail', async t => {
    const f = fixture(t);
    const emitter = new EventService();
    emitter.registerListener({ event: 'completion', listener: 'Handlers.finish' });
    const invoke = emitter.getListenerHandler('completion');
    const journal = [];
    SERVICE.Handlers.finish = (_, callback) => {
        callback(null, 'fulfilled');
        callback(null, 'second');
    };
    invoke({}, (error, value) => journal.push([error, value]));
    assert.deepEqual(journal, [[null,'fulfilled']]);
    assert.throws(() => invoke({}, () => { throw Error('consumer failed'); }), /consumer failed/);
    SERVICE.Handlers.finish = async () => { throw Error('owner unavailable'); };
    await invoke({}, error => journal.push(error.message));
    assert.match(journal[1], /owner unavailable/);
    const late = Error('late rejection');
    const observed = [];
    f.service.LOG.error = (message, error) => observed.push(error);
    SERVICE.Handlers.finish = async (_, callback) => { callback(null, 'accepted'); throw late; };
    await invoke({}, (error, value) => journal.push([error, value]));
    assert.deepEqual(observed, [late]);
    assert.equal(journal.length, 3);
    assert.deepEqual(journal[2], [null,'accepted']);
});

test('registered configuration listeners complete once on refresh and on consumer failure', t => {
    const f = fixture(t);
    installValidatorOwner(f);
    const previousUtils = Object.getOwnPropertyDescriptor(global, 'UTILS');
    t.after(() => { if (previousUtils) Object.defineProperty(global, 'UTILS', previousUtils); else delete global.UTILS; });
    global.UTILS = require('../../nConfig/src/utils/utils');
    const owners = [
        [require('../../nData/dataCore/src/event/listeners'), require('../../nData/dataCore/src/service/config/defaultDataConfigurationService')],
        [require('../../nDatabase/database/src/event/listeners'), require('../../nDatabase/database/src/service/config/defaultDatabaseConfigurationService')],
        [require('../../nSearch/search/src/event/listeners'), require('../../nSearch/search/src/service/config/defaultSearchConfigurationService')],
    ];
    for (const [catalogue, service] of owners) {
        for (const { event, listener } of Object.values(catalogue.common)) {
            const method = listener.split('.')[1];
            const request = f.envelope(event);
            if (event.endsWith('ValidatorUpdated')) {
                request.moduleName = request.event.target = request.event.sourceName = 'validator';
            }
            request.event.data = ['member'];
            const observerError = new Error('observer failed');
            let calls = 0;
            assert.throws(() => service[method].call({...service}, request, (error, result) => {
                calls++;
                assert.equal(error, null);
                assert.equal(result.code, 'SUC_EVNT_00000');
                throw observerError;
            }), error => error === observerError);
            assert.equal(calls, 1, listener);
            let failureCalls = 0;
            service[method].call({...service}, {}, error => {
                failureCalls++;
                assert(error instanceof OwnerError);
            });
            assert.equal(failureCalls, 1, listener);
        }
    }
});
