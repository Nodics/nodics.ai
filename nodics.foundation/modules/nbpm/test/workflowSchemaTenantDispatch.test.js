/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const bindingOwner = require('../src/service/workflow/schema/DefaultWorkflow2SchemaService');
const eventOwner = require('../../nEvent/src/service/event/defaultEventService');
const EventService = require('../../nEvent/src/lib/eventService');

class OwnerError extends Error {
    constructor(code, message) { super(message || code); this.code = code; }
    static enrich(error) { return error; }
}

/**
 * @module bpm/test/workflowSchemaTenantDispatch
 * @description Exercises two tenant-owned workflow bindings on the shared nEvent emitter and their revocation.
 * @layer test
 * @owner bpm
 * @override Run this offline owner fixture with the normal Node test runner.
 */
test('one module emitter resolves workflow handlers by the original tenant and preserves independent listeners', async t => {
    const globals = ['CONFIG', 'NODICS', 'SERVICE', 'CLASSES', '_', 'UTILS', 'FACADE', 'CONTROLLER', 'ENUMS'];
    const previous = Object.fromEntries(globals.map(k => [k, global[k]]));
    t.after(() => { for (const k of globals) if (previous[k] === undefined) delete global[k]; else global[k] = previous[k]; });
    const tenants = ['alpha', 'beta', 'no-storage'];
    const modules = { catalog: { models: {
        alpha: { master: { ItemModel: { tenant: 'alpha' } } },
        beta: { master: { ItemModel: { tenant: 'beta' } } }
    } } };
    const rows = new Map();
    const eventName = 'itemApprovalReleased';
    const settings = { defaultPageSize: 1, nodeId: 'primary', systemModuleName: 'system', event: { processAsSyncHandler: true, ignoreIfNoLister: false } };
    const log = { debug() {}, error() {}, warn() {} };
    const calls = [];
    global.CONFIG = { get: key => settings[key] };
    global.CLASSES = { EventService, NodicsError: OwnerError, WorkflowError: OwnerError, EventError: OwnerError };
    global._ = require('lodash');
    global.UTILS = { ...require('../../nDatabase/database/src/utils/utils'), createModelName: name => name === 'item' ? 'ItemModel' : assert.fail(name) };
    global.NODICS = { getModule: n => modules[n], getModules: () => modules,
        getActiveTenants: () => tenants, isModuleActive: n => !!modules[n],
        getModels: (n, tenant) => modules[n].models[tenant].master };
    const dispatch = { ...eventOwner, LOG: log };
    let holdStartup;
    const find = (result, count = result.length) => ({ code: 'SUC_FIND_00000', result, count });
    const pages = [];
    const state = { ...bindingOwner, LOG: log, get: async request => {
        const { pageNumber, pageSize, sort } = request.searchOptions;
        pages.push([request.tenant, pageNumber]);
        assert.equal(pageSize, 1);
        assert.deepEqual(sort, { workflowCode: 1, _id: 1 });
        assert.equal(request.options.skipItemCache, true);
        if (request.query) {
            if (request.query._id) assert.equal(request.query._id.$in[0].toHexString(), '000000000000000000000001');
            else assert.deepEqual(request.query, { code: { $in: ['approval'] } });
            assert.equal(request.authData.tenant, request.tenant);
        }
        const value = rows.get(request.tenant);
        const saved = pageNumber === 1 && value ? structuredClone(value) : undefined;
        if (!request.query && holdStartup && request.tenant === 'alpha' && pageNumber === 1) await holdStartup();
        return find(saved ? [saved] : [], value ? 1 : 0);
    } };
    const receive = name => function(request, done) { calls.push({ name, request }); done(null, name); };
    global.SERVICE = { DefaultEventService: dispatch, DefaultWorkflow2SchemaService: state,
        Alpha: { decide: receive('alpha-authority') }, Beta: { decide: receive('beta-authority') },
        Independent: { notify: receive('independent') } };
    function row(tenant, service) {
        return { tenant, code: 'approval', _id: '000000000000000000000001', workflowCode: 'approval', moduleName: 'catalog', schemaName: 'item', active: true, events: {
            approved: { event: eventName, listener: service + '.decide', active: true },
            otherNode: { event: 'otherNode', listener: service + '.decide', active: true, nodeId: 'other' },
            independent: { event: 'preExisting', listener: service + '.decide', active: true }
        } };
    }
    const envelope = (tenant, overrides={}) => ({ tenant, moduleName: 'catalog', authData: { tenant, opaqueGrant: 'original' },
        event: { tenant, target: 'catalog', event: eventName }, ...overrides });
    const refresh = tenant => state.workflow2SchemaUpdateEventHandler({ tenant, moduleName: 'system', authData: { tenant },
        event: { tenant, sourceName: 'system', target: 'system', data: { schemaName: 'workflow2Schema', models: ['approval'], propertyName: 'code' } } });
    rows.set('alpha', row('alpha','Alpha'));
    rows.set('beta', row('beta','Beta'));
    rows.set('no-storage', row('no-storage','Beta'));
    dispatch.registerModuleEvents('catalog', { independent: { event: 'preExisting', listener: 'Independent.notify' } });
    const sourceCallback = modules.catalog.eventService.getListenerHandler('preExisting');
    await state.buildWorkflow2SchemaAssociations();
    assert.ok(pages.some(([tenant,page]) => tenant === 'alpha' && page === 1));
    assert.equal(modules.catalog.eventService.listenerCount(eventName), 1);
    assert.equal(modules.catalog.eventService.listenerCount('otherNode'), 0);
    for (const tenant of tenants.slice(0,2)) {
        const original = envelope(tenant);
        assert.equal(await dispatch.handleEvent(original), tenant + '-authority');
        assert.strictEqual(calls.at(-1).request, original);
    }
    await assert.rejects(dispatch.handleEvent(envelope('beta', { authData: { tenant: 'alpha' } })), /tenant is inconsistent/);
    await assert.rejects(dispatch.handleEvent(envelope('alpha', { event: { event: eventName, tenant: 'beta', target: 'catalog' } })), /tenant is inconsistent/);
    tenants.splice(tenants.indexOf('alpha'), 1);
    await assert.rejects(dispatch.handleEvent(envelope('alpha')), /tenant is inconsistent/);
    tenants.push('alpha');
    assert.equal(calls.length, 2);
    rows.get('alpha').active = false;
    await refresh('alpha');
    await assert.rejects(dispatch.handleEvent(envelope('alpha')), /no unique active tenant binding/);
    assert.equal(await dispatch.handleEvent(envelope('beta')), 'beta-authority');
    settings.event.ignoreIfNoLister = true;
    assert.equal((await dispatch.handleEvent(envelope('alpha'))).code, 'SUC_EVNT_00000');
    assert.equal(calls.length, 3);
    rows.get('beta').events.approved.active = false;
    await refresh('beta');
    assert.equal(modules.catalog.eventService.listenerCount(eventName), 0);
    assert.strictEqual(modules.catalog.eventService.getListenerHandler('preExisting'), sourceCallback);
    assert.equal(await dispatch.handleEvent(envelope('beta', { event: { tenant: 'beta', event: 'preExisting', target: 'catalog' } })), 'independent');
    rows.get('alpha').active = true;
    await refresh('alpha');
    assert.equal(await dispatch.handleEvent(envelope('alpha')), 'alpha-authority');
    delete rows.get('alpha').events.approved;
    await refresh('alpha');
    assert.equal(modules.catalog.eventService.listenerCount(eventName), 0);
    assert.equal(modules.catalog.models.alpha.master.ItemModel.workflows.approval.events.approved, undefined);
    for (const retired of [false, 'false', undefined]) {
        rows.set('alpha', { ...row('alpha', 'Alpha'), active: retired });
        await refresh('alpha');
        assert.equal(modules.catalog.eventService.listenerCount(eventName), 0);
    }
    rows.set('alpha', row('alpha', 'Alpha'));
    rows.get('alpha').events.approved.active = 'false';
    await refresh('alpha');
    assert.equal(modules.catalog.eventService.listenerCount(eventName), 0);
    rows.get('alpha').events.approved.active = true;
    let captured, release;
    const started = new Promise(resolve => { captured = resolve; });
    const wait = new Promise(resolve => { release = resolve; });
    holdStartup = async () => { captured(); await wait; };
    const startup = state.buildWorkflow2SchemaAssociations();
    await started;
    rows.get('alpha').active = false;
    const revocation = refresh('alpha');
    release();
    await Promise.all([startup, revocation]);
    assert.equal(modules.catalog.eventService.listenerCount(eventName), 0);
    assert.equal(modules.catalog.models.alpha.master.ItemModel.workflows.approval, undefined);

    // Verify a live row beyond the first Database page is installed, then reject a repeated page.
    const previousRead = state.get;
    rows.set('alpha', row('alpha', 'Alpha'));
    state.get = async request => {
        if (request.tenant !== 'alpha' || request.query) return previousRead(request);
        const { pageNumber } = request.searchOptions;
        if (pageNumber === 1) return find([{ ...row('alpha', 'Alpha'), code: 'archived', workflowCode: 'archived', active: false }], 2);
        if (pageNumber === 2) return find([row('alpha', 'Alpha')], 2);
        return find([], 2);
    };
    holdStartup = undefined;
    await state.buildWorkflow2SchemaAssociations();
    assert.equal(await dispatch.handleEvent(envelope('alpha')), 'alpha-authority');
    for (const bad of [ { code: 'ERR_READ', result: [], count: 0 }, { code: 'SUC_SAVE_00000', result: [], count: 0 },
        { ...find([]), data: [] }, { ...find([]), totalCount: 1 }, find([], 1) ]) {
        state.get = async () => bad;
        await assert.rejects(state.readSchemaAssociations('alpha'), /Incomplete workflow association/);
    }
    state.get = async ({ searchOptions }) => find([row('alpha', 'Alpha')], searchOptions.pageNumber === 1 ? 2 : 3);
    await assert.rejects(state.readSchemaAssociations('alpha'), /Incomplete workflow association/);
    state.get = async () => find([row('alpha', 'Alpha')], 2);
    await assert.rejects(state.readSchemaAssociations('alpha'), /owner or identity is invalid/);
    state.get = previousRead;

    // The database can return a successful, short result for a multi-row query. Do not apply a
    // partial revoke or a record that was never selected by that notification.
    const changed = codes => ({ tenant: 'alpha', moduleName: 'system', authData: { tenant: 'alpha' },
        event: { tenant: 'alpha', sourceName: 'system', target: 'system',
            data: { schemaName: 'workflow2Schema', propertyName: 'code', models: codes } } });
    state.get = async ({searchOptions}) => find(searchOptions.pageNumber === 1
        ? [{ ...row('alpha', 'Alpha'), active: false }] : [], 1);
    await assert.rejects(state.workflow2SchemaUpdateEventHandler(changed(['approval','missing'])), /were not returned/);
    await assert.rejects(state.workflow2SchemaUpdateEventHandler(changed(['different'])), /do not match/);
    assert.equal(await dispatch.handleEvent(envelope('alpha')), 'alpha-authority');
    state.get = async ({searchOptions}) => find(searchOptions.pageNumber === 1
        ? [{ ...row('alpha', 'Alpha'), active: false }] : searchOptions.pageNumber === 2
            ? [{ ...row('alpha', 'Alpha'), code: 'second', workflowCode: 'second', active: false }] : [], 2);
    await state.workflow2SchemaUpdateEventHandler(changed(['approval','second']));
    assert.equal(modules.catalog.eventService.listenerCount(eventName), 0);
    state.get = previousRead;

    // Exercise the real save/update producers and the secured nEvent controller/facade. The fixture
    // replaces only the network hop with the destination's received body and signed request context.
    modules.system = {};
    global.ENUMS = { TargetType: { MODULE_NODES: { key: 'MODULE_NODES' } } };
    global.FACADE = { DefaultEventFacade: require('../../nEvent/src/facade/defaultEventFacade') };
    global.CONTROLLER = { DefaultEventController: require('../../nEvent/src/controller/defaultEventController') };
    global.UTILS.isBlank = value => !value || !Object.keys(value).length;
    NODICS.getServerState = () => 'started';
    NODICS.getActiveChannel = () => 'master';
    NODICS.isNTestRunning = () => false;
    SERVICE.DefaultWorkflow2SchemaChangeListenerService = require('../src/service/event/schema2Workflow/defaultWorkflow2SchemaChangeListenerService');
    dispatch.registerCommonEvents('system', require('../src/event/listeners').common);
    settings.nemsModuleName = 'eventTransport';
    const emitted = [];
    SERVICE.DefaultModuleService = {
        isModuleEndpointAvailable: scope => scope.moduleName === settings.nemsModuleName,
        buildInternalAuthorizationHeader: scope => { assert.equal(scope.tenant, 'alpha'); return { authorization: 'fixture' }; },
        buildRequest: value => value,
        fetch: async wire => {
            assert.equal(wire.followRedirects, false);
            assert.deepEqual(wire.secureTransport, { required: true });
            assert.equal(wire.requestBody.sourceName, 'system');
            assert.equal(wire.requestBody.target, 'system');
            assert.equal(wire.requestBody.data.schemaName, 'workflow2Schema');
            assert.equal(wire.requestBody.tenant, 'alpha');
            emitted.push(wire.requestBody);
            return { result: await CONTROLLER.DefaultEventController.handleEvent({ moduleName: 'system',
                tenant: 'alpha', authData: { tenant: 'alpha' }, httpRequest: { body: wire.requestBody } }) };
        }
    };
    const gate = require('../../nEvent/src/router/routers').common.moduleEventRouters.eventTriggered;
    assert.equal(gate.secured, true);
    assert.equal(gate.method, 'POST');
    assert.deepEqual(gate.authTokenTypes, ['service']);
    assert.deepEqual(gate.accessGroups, ['serviceAccountUserGroup']);
    assert.equal(gate.permissionConfig, 'authSecurity.internalToken.routePermission');
    const schemaModel = { schemaName: 'workflow2Schema', modelName: 'Workflow2SchemaModel', moduleName: 'system',
        rawSchema: require('../src/schemas/schemas').system.workflow2Schema };
    schemaModel.dataBase = { getOptions: () => ({ modelHandler: 'DefaultMongodbDatabaseModelHandlerService' }) };
    modules.system.models = { alpha: { master: { Workflow2SchemaModel: schemaModel } } };
    SERVICE.DefaultDatabaseConfigurationService = require('../../nDatabase/database/src/service/config/defaultDatabaseConfigurationService');
    SERVICE.DefaultMongodbDatabaseModelHandlerService = require('../../nDatabase/mongodb/src/service/model/defaultMongodbDatabaseModelHandlerService');
    const databaseUtils = require('../../nDatabase/database/src/utils/utils');
    Object.assign(UTILS, { isObject: databaseUtils.isObject, isObjectId: databaseUtils.isObjectId });
    let dispatched;
    dispatch.publish = function (source) { dispatched = eventOwner.publish.call(this, source); return dispatched; };
    const produce = (owner, result) => owner.triggerModelChangeEvent.call({ ...owner, LOG: log }, { tenant: 'alpha', schemaModel },
        { success: { result } }, { nextSuccess() {} });
    const save = require('../../nDatabase/database/src/service/procs/save/defaultModelSaveInitializerService');
    const update = require('../../nDatabase/database/src/service/procs/update/defaultModelsUpdateInitializerService');
    produce(save, { _id: '000000000000000000000001' });
    assert.equal((await dispatched).result.reason, 'remote_event_publish_disabled');
    assert.equal(emitted.length, 0);
    Object.assign(settings.event, { remotePublishEnabled: true, publishAllActive: true });
    produce(save, { _id: '000000000000000000000001' });
    await dispatched;
    rows.get('alpha').active = false;
    produce(update, { modifiedCount: 1, models: [{ _id: '000000000000000000000001' }] });
    await dispatched;
    assert.deepEqual(emitted.map(event => event.event), ['workflow2SchemaSave','workflow2SchemaUpdated']);
    assert.equal(modules.catalog.models.alpha.master.ItemModel.workflows.approval, undefined);
    const denied = { ...emitted[1], sourceName: 'different' };
    await assert.rejects(state.workflow2SchemaUpdateEventHandler({ tenant: 'alpha', moduleName: 'system', authData: { tenant: 'alpha' }, event: denied }));


});
