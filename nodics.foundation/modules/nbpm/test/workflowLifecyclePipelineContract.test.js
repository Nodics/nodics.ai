/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nbpm/test/workflowLifecyclePipelineContract.test
 * @description Validates nbpm workflow lifecycle event wiring, interceptor-provided default events, listener dispatch, and move pipeline hook structure.
 * @layer test
 * @owner bpm
 * @override Project modules may extend lifecycle event wiring through layered workflow2Schema configuration while preserving the nbpm pipeline contract.
 */

const assert = require('assert');

if (!String.prototype.toUpperCaseFirstChar) {
    Object.defineProperty(String.prototype, 'toUpperCaseFirstChar', {
        value: function () {
            return this.charAt(0).toUpperCase() + this.slice(1);
        }
    });
}

const defaultWorkflowConfig = require('../config/properties').defaultWorkflowConfig;
const pipelines = require('../src/pipelines/pipelines');
const workflow2SchemaInterceptor = require('../src/service/interceptors/defaultSaveWorkflow2SchemaInterceptorService');
const workflow2Schema = require('../src/schemas/schemas').system.workflow2Schema;

assert.strictEqual(workflow2Schema.definition.carrierDetail.type, 'object');
assert.strictEqual(workflow2Schema.definition.includeProperties.type, 'array');

const pipelineCalls = [];

global.CONFIG = {
    get: function (key) {
        if (key === 'defaultWorkflowConfig') {
            return defaultWorkflowConfig;
        }
        if (key === 'defaultPageSize') return require('../../nDatabase/database/config/properties').defaultPageSize;
        if (key === 'clusterId') {
            return 'testCluster';
        }
        return undefined;
    }
};

global.CLASSES = {
    EventError: class EventError extends Error {
        constructor(error, message, code) {
            super(message);
            this.cause = error;
            this.code = code;
        }
    },
    WorkflowError: class WorkflowError extends Error {
        constructor(code, message) {
            super(message || code);
            this.code = message ? code : undefined;
            this.causes = [];
        }
        add(error) {
            this.causes.push(error);
        }
    }
};

global.SERVICE = {
    DefaultWorkflowEventService: require('../src/service/event/defaultWorkflowEventService'),
    DefaultPipelineService: {
        start: function (pipelineName, request, response) {
            pipelineCalls.push({ pipelineName, request, response });
            return Promise.resolve({ pipelineName });
        }
    }
};

const lifecycleEvents = {
    workflowCarrierReleased: {
        event: 'carrierReleased',
        pipeline: 'defaultWorkflowCarrierReleasedPipeline',
        listenerModule: '../src/service/event/handlers/carrier/defaultWorkflowCarrierReleasedEventListenerService',
        listenerMethod: 'handleWorkflowCarrierReleasedEvent'
    },
    workflowCarrierBlocked: {
        event: 'carrierBlocked',
        pipeline: 'defaultWorkflowCarrierBlockedPipeline',
        listenerModule: '../src/service/event/handlers/carrier/defaultWorkflowCarrierBlockedEventListenerService',
        listenerMethod: 'handleWorkflowCarrierBlockedEvent'
    },
    workflowCarrierPaused: {
        event: 'carrierPaused',
        pipeline: 'defaultWorkflowCarrierPausedPipeline',
        listenerModule: '../src/service/event/handlers/carrier/defaultWorkflowCarrierPausedEventListenerService',
        listenerMethod: 'handleWorkflowCarrierPausedEvent'
    },
    workflowCarrierResumed: {
        event: 'carrierResumed',
        pipeline: 'defaultWorkflowCarrierResumedPipeline',
        listenerModule: '../src/service/event/handlers/carrier/defaultWorkflowCarrierResumedEventListenerService',
        listenerMethod: 'handleWorkflowCarrierResumedEvent'
    }
};

function invokeListener(listener, method, event) {
    return new Promise((resolve, reject) => {
        listener[method]({ event }, (error, result) => {
            if (error) {
                reject(error);
                return;
            }
            resolve(result);
        });
    });
}

(async function run() {
    const prepare = require('../src/service/procs/prepare/defaultWorkflowprocessPreparePipelineService');
    const preparationNodes = pipelines.defaultWorkflowProcessPreparePipeline.nodes;
    for (const [nodeName, node] of Object.entries(preparationNodes)) {
        assert.strictEqual(node.handler, 'DefaultWorkflowprocessPreparePipelineService.' + nodeName);
        assert.strictEqual(typeof prepare[nodeName], 'function');
    }
    const prepareService = Object.assign({}, prepare, { LOG: { debug() {} } });
    const selectedCarrierItems = [{code:'first'}, {originalCode:'second'}, {code:'third'}];
    const actor = {tenant:'tenantA'};
    const pages = [];
    const prior = global.CONFIG.get;
    global.CONFIG.get = key => key === 'defaultPageSize' ? 2 : prior(key);
    const load = async (receipt) => {
        const request = {tenant:'tenantA', authData:actor, data:{carrier:{items: selectedCarrierItems}}, schemaService:{get: async query => {
            assert.equal(query.tenant, 'tenantA');
            assert.strictEqual(query.authData, actor);
            assert.equal(query.options.skipItemCache, true);
            pages.push(query.query.code.$in);
            return receipt(query.query.code.$in);
        }}};
        await prepareService.loadSchemaModel(request, {}, {nextSuccess() {}, error(_q, _r, error) { throw error; }});
        return request.schemaModels;
    };
    try {
        assert.deepEqual((await load(codes => ({code:'SUC_FIND_00000',count:codes.length,result:codes.map(code=>({code}))}))).map(row=>row.code),
            ['first','second','third']);
        assert.deepEqual(pages,[['first','second'],['third']]);
        await assert.rejects(load(codes => ({code:'SUC_FIND_00000',failed:true,result:codes.map(code=>({code}))})));
        await assert.rejects(load(codes => ({code:'SUC_FIND_00000',result:codes.map(code=>({code,tenant:'other'}))})));
    } finally { global.CONFIG.get = prior; }
    const checkModels = (items, schemaModels) => new Promise((resolve, reject) => prepareService.validateresponse({
        tenant: 'tenantA', data: { carrier: { items } }, schemaModels
    }, {}, { nextSuccess: resolve, error: (input, output, error) => reject(error) }));
    const items = [{ originalCode: 'first', code: 'item1' }, { code: 'second' }];
    await checkModels(items, [{ code: 'second' }, { code: 'first' }]);
    await checkModels([], undefined);
    for (const rows of [undefined, [{ code: 'first' }], [{ code: 'first' }, { code: 'other' }],
        [{ code: 'second' }, { code: 'second' }]]) {
        await assert.rejects(checkModels(items, rows), error => error instanceof CLASSES.WorkflowError);
    }
    await assert.rejects(checkModels([{ code: 'first' }, { code: 'first' }], [{ code: 'first' }, { code: 'first' }]),
        error => error instanceof CLASSES.WorkflowError);

    const request = {
        tenant: 'tenantA',
        model: {
            schemaName: 'order',
            workflowCode: 'approval'
        }
    };

    const catalog = { orders: { rawSchema: { order: { definition: { code: {} } } } },
        supplied: { rawSchema: { order: { definition: { code: {} } } } }, inactive: { rawSchema: {} } };
    global.NODICS = { getModules: () => catalog, getModule: name => catalog[name], isModuleActive: name => name !== 'inactive' };
    await assert.rejects(workflow2SchemaInterceptor.handlePreSaveModuleAssignment(request));
    for (const moduleName of ['inactive', 'missing']) {
        await assert.rejects(workflow2SchemaInterceptor.handlePreSaveModuleAssignment({ model: { schemaName: 'order', moduleName } }));
    }
    request.model.moduleName = 'supplied';
    await workflow2SchemaInterceptor.handlePreSaveModuleAssignment(request);
    assert.strictEqual(request.model.moduleName, 'supplied');
    delete catalog.supplied;
    delete request.model.moduleName;
    await workflow2SchemaInterceptor.handlePreSaveModuleAssignment(request);
    assert.strictEqual(request.model.moduleName, 'orders');
    const beforeSaveConfig = CONFIG.get;
    CONFIG.get = (key, tenant) => {
        if (key === 'defaultWorkflowConfig') assert.strictEqual(tenant, 'tenantA');
        return beforeSaveConfig(key, tenant);
    };
    await workflow2SchemaInterceptor.handlePreSaveAssignedDefaultEvents(request, {});
    CONFIG.get = beforeSaveConfig;

    Object.keys(lifecycleEvents).forEach((eventKey) => {
        const expected = lifecycleEvents[eventKey];
        const configuredEvent = request.model.events[eventKey];

        assert(configuredEvent.active, `${eventKey} should be active by default`);
        assert.strictEqual(
            configuredEvent.event,
            SERVICE.DefaultWorkflowEventService.createEventName('order', 'approval', expected.event),
            `${eventKey} should be materialized into a schema/workflow-specific event name`
        );
        assert.strictEqual(
            configuredEvent.listener,
            defaultWorkflowConfig.events[eventKey].listener,
            `${eventKey} should keep its configured listener`
        );

        const pipeline = pipelines[expected.pipeline];
        assert(pipeline, `${expected.pipeline} should be registered`);
        assert.strictEqual(pipeline.startNode, 'validateRequest', `${expected.pipeline} should validate first`);
        assert.strictEqual(pipeline.nodes.prepareProcess.type, 'process', `${expected.pipeline} should use the shared workflow prepare process`);
        assert.strictEqual(pipeline.nodes.prepareProcess.handler, 'defaultWorkflowProcessPreparePipeline', `${expected.pipeline} should prepare schema/search context before mutation`);
        assert.strictEqual(pipeline.nodes.prepareModels.success.schemaOperation, 'updateSchemaItems', `${expected.pipeline} should expose the schema update hook`);
        assert.strictEqual(pipeline.nodes.prepareModels.success.searchOperation, 'updateSearchItems', `${expected.pipeline} should expose the search update hook`);
    });

    for (const eventKey of Object.keys(lifecycleEvents)) {
        const expected = lifecycleEvents[eventKey];
        const listener = require(expected.listenerModule);
        const event = {
            tenant: 'default',
            data: {
                carrier: {
                    code: `carrier-${eventKey}`,
                    sourceDetail: {
                        schemaName: 'order'
                    }
                }
            }
        };

        const result = await invokeListener(listener, expected.listenerMethod, event);
        const call = pipelineCalls[pipelineCalls.length - 1];

        assert.strictEqual(result.code, 'SUC_EVNT_00000', `${eventKey} listener should return event success`);
        assert.strictEqual(call.pipelineName, expected.pipeline, `${eventKey} listener should dispatch the lifecycle pipeline`);
        assert.strictEqual(call.request.tenant, 'default', `${eventKey} listener should pass tenant to pipeline`);
        assert.strictEqual(call.request.event, event, `${eventKey} listener should pass original event to pipeline`);
        assert.strictEqual(call.request.data, event.data, `${eventKey} listener should pass event data to pipeline`);
    }

    const workflowPolicy = require('../config/properties').workflow;
    const effectiveDefaults = structuredClone(defaultWorkflowConfig);
    effectiveDefaults.sourceBuilder.codeStrategy.params.delimiter = ':';
    const ownerConfig = CONFIG.get;
    CONFIG.get = (key, tenant) => {
        if (key === 'workflow' || key === 'defaultWorkflowConfig') {
            assert.strictEqual(tenant, 'tenantA');
            return key === 'workflow' ? workflowPolicy : effectiveDefaults;
        }
        return ownerConfig(key, tenant);
    };
    const model = { code: 'sourceItem', workflow: { refId: 'sourceRef' } };
    const schema = { schemaName: 'source', moduleName: 'owner', tenant: 'tenantA' };
    const stored = [
        { workflowCode: 'implicit' },
        { workflowCode: 'same', sourceBuilder: { carrierBuilder: 'DefaultSourceCarrierDataBuilderService', itemBuilder: 'DefaultSourceItemDataBuilderService' } },
        { workflowCode: 'group', sourceBuilder: { codeStrategy: { name: 'GROUPINTIME' } }, carrierDetail: { prefix: 'review', code: 'order', postFix: 'batch' } },
        { workflowCode: 'hours', sourceBuilder: { codeStrategy: { name: 'GROUPINTIME', params: { pattern: 'YYYY_MM_DD_HH_0_0', delimiter: '-' } } } }
    ].map(binding => ({ ...binding, active: true, moduleName: 'owner', schemaName: 'source', events: {} }));
    const storedBefore = structuredClone(stored);
    let published;
    Object.assign(SERVICE, {
        DefaultWorkflow2SchemaService: { get: async ({ tenant }) => {
            assert.strictEqual(tenant, 'tenantA');
            return { code: 'SUC_FIND_00000', count: stored.length, result: stored };
        } },
        DefaultSourceCarrierDataBuilderService: require('../src/service/handler/defaultSourceCarrierDataBuilderService'),
        DefaultSourceItemDataBuilderService: require('../src/service/handler/defaultSourceItemDataBuilderService'),
        DefaultCarrierCodeGeneratorService: require('../src/service/stategies/defaultCarrierCodeGeneratorService'),
        DefaultDurationalCarrierCodeGeneratorService: require('../src/service/stategies/defaultDurationalCarrierCodeGeneratorService'),
        DefaultEventService: { registerModuleEvents() {}, publish: async event => { published = event; return event; } }
    });
    global.NODICS = { getActiveTenants: () => ['tenantA'], isModuleActive: name => name === 'owner', getModule: () => ({ models: { tenantA: {} } }), getModels: (name, tenant) => {
        assert.strictEqual(name, 'owner'); assert.strictEqual(tenant, 'tenantA');
        return { SourceModel: schema };
    } };
    global.UTILS = { ...require('../../nDatabase/database/src/utils/utils'), createModelName: () => 'SourceModel' };
    await require('../src/service/workflow/schema/DefaultWorkflow2SchemaService').buildWorkflow2SchemaAssociations();
    SERVICE.DefaultWorkflowEventService.LOG = { debug() {} };
    const RealDate = Date;
    const boundary = new RealDate(2025, 11, 31, 23, 59, 59).getTime();
    let samples = 0;
    try {
        global.Date = class extends RealDate { constructor() { super(boundary + samples++ * 1000); } };
        await SERVICE.DefaultWorkflowEventService.publishWorkflowEvent({ tenant: 'tenantA' }, schema, [model]);
    } finally { global.Date = RealDate; }
    assert.strictEqual(samples, 2);
    assert.deepStrictEqual(published.data.map(row => row.carrier.code), [
        'sourceItem', 'sourceItem', 'review_Order_Batch_2025:11:31:23:59:59', 'sourceItem_2026-0-1-0-0-0'
    ]);
    assert.strictEqual(published.tenant, 'tenantA');
    assert(published.data.every(row => row.items[0].refId === 'sourceRef' && row.releaseCarrier === true));
    assert.deepStrictEqual(stored, storedBefore);
    const owner = SERVICE.DefaultSourceItemDataBuilderService;
    const item = { ...model, refId:'unrelated-record-field', extra:{ readable:'selected' } };
    assert.deepEqual(owner.buildItems(schema, [item], {includeProperties:['extra.readable', 'optional.absent', 'refId']}),
        [{code:model.code, active:true, refId:model.workflow.refId, extra:{readable:'selected'}}]);
    assert.throws(() => owner.buildItems(schema,[item],{includeProperties:[null]}),/Invalid workflow source property/);
    const previous = published;
    schema.workflows = { invalid: { workflowCode: 'invalid', sourceBuilder: { codeStrategy: { name: 'unsupported' } } } };
    await assert.rejects(() => SERVICE.DefaultWorkflowEventService.publishWorkflowEvent({ tenant: 'other' }, schema, [model]));
    await assert.rejects(() => SERVICE.DefaultWorkflowEventService.publishWorkflowEvent({ tenant: 'tenantA' }, schema, [model]), /Invalid source builder/);
    assert.strictEqual(published, previous);

    const fixtureFailure = new Error('pipeline failed');
    const event = { tenant: 'tenantA', data: { carrier: 'original' } };
    const diagnostics = [
        ['actionPerformed', require('../src/service/event/handlers/carrier/defaultWorkflowActionPerformedEventListenerService'), 'action performed', require('../src/service/procs/performed/defaultWorkflowActionPerformedPipelineService')],
        ['carrierAssigned', require('../src/service/event/handlers/carrier/defaultWorkflowCarrierAssignedEventListenerService'), 'carrier assigned', require('../src/service/procs/assigned/defaultWorkflowCarrierAssignedPipelineService')],
        ['carrierBlocked', require('../src/service/event/handlers/carrier/defaultWorkflowCarrierBlockedEventListenerService'), 'carrier blocked', require('../src/service/procs/move/defaultWorkflowCarrierBlockedPipelineService')],
        ['carrierPaused', require('../src/service/event/handlers/carrier/defaultWorkflowCarrierPausedEventListenerService'), 'carrier paused', require('../src/service/procs/move/defaultWorkflowCarrierPausedPipelineService')],
        ['carrierReleased', require('../src/service/event/handlers/carrier/defaultWorkflowCarrierReleasedEventListenerService'), 'carrier release', require('../src/service/procs/move/defaultWorkflowCarrierReleasedPipelineService')],
        ['carrierResumed', require('../src/service/event/handlers/carrier/defaultWorkflowCarrierResumedEventListenerService'), 'carrier resumed', require('../src/service/procs/move/defaultWorkflowCarrierResumedPipelineService')],
        ['carrierUpdated', require('../src/service/event/handlers/carrier/defaultWorkflowCarrierUpdatedEventListenerService'), 'carrier updated', require('../src/service/procs/updated/defaultWorkflowCarrierUpdatedPipelineService')],
        ['channelsEvaluated', require('../src/service/event/handlers/carrier/defaultWorkflowChannelsEvaluatedEventListenerService'), 'channels evaluated', null],
        ['errorOccurred', require('../src/service/event/handlers/error/defaultWorkflowErrorOccuredEventListenerService'), 'error occurred', require('../src/service/procs/error/defaultWorkflowErrorOccurredPipelineService')],
        ['carrierFilled', require('../src/service/event/handlers/filled/defaultWorkflowCarrierFilledEventListenerService'), 'carrier filled', require('../src/service/procs/updated/defaultWorkflowCarrierFilledPipelineService')],
        ['carrierProcessed', require('../src/service/event/handlers/processed/defaultWorkflowCarrierProcessedEventListenerService'), 'carrier processed', require('../src/service/procs/success/defaultWorkflowCarrierProcessedPipelineService')],
    ];
    for (const [eventCode, listener, label, searchStage] of diagnostics) {
        const descriptor = Object.values(defaultWorkflowConfig.events).find(entry => entry.event === eventCode);
        const method = descriptor.listener.split('.')[1];
        const pipeline = 'defaultWorkflow' + eventCode.toUpperCaseFirstChar() + 'Pipeline';
        assert(pipelines[pipeline]);
        for (const synchronous of [true, false]) {
            SERVICE.DefaultPipelineService.start = (name, request) => {
                assert.strictEqual(name, pipeline);
                assert.strictEqual(request.tenant, event.tenant);
                assert.strictEqual(request.event, event);
                if (synchronous) throw fixtureFailure;
                return Promise.reject(fixtureFailure);
            };
            await assert.rejects(invokeListener(listener, method, event), error =>
                error instanceof CLASSES.EventError && error.cause === fixtureFailure &&
                error.code === 'ERR_EVNT_00000' && error.message === 'Unable to handle ' + label + ' event');
        }
        if (searchStage) {
            assert(pipelines[pipeline].nodes.updateSearchItems);
            let failure;
            searchStage.updateSearchItems({}, {}, { error: (_request, _response, error) => { failure = error; } });
            assert(failure instanceof CLASSES.WorkflowError);
            assert.strictEqual(failure.message, 'Search updates are unavailable for the ' + eventCode + ' workflow event');
        }
    }

    const channels = require('../src/service/procs/channels/defaultWorkflowChannelsEvaluatedPipelineService');
    Object.assign(UTILS, require('../src/utils/utils'), { isBlank: value => !value || !Object.keys(value).length });
    for (const [eventCode, , , owner] of diagnostics) {
        const stage = owner || channels;

        const item = { code: 'original', workflow: { refId: 'keep', heads: [{ code: 'old', obsolete: true }, 'stale'], actions: ['withdrawn'] } };
        const carrier = { code: 'carrier', heads: [{ code: 'current' }], actions: [], sourceDetail: { schemaName: 'order' } };
        const request = { tenant: 'tenantA', data: { carrier, splitData: { one: [{ originalCode: 'original', code: 'split' }] } }, schemaModels: [item] };
        const response = {};
        stage.prepareModels.call({ LOG: { debug() {} } }, request, response, { nextSuccess() {} });
        assert.strictEqual(response.targetNode, 'schemaOperation', eventCode);
        for (const model of request.models || request.schemaModels) {
            assert.deepStrictEqual(model.workflow.heads, carrier.heads, eventCode);
            assert.deepStrictEqual(model.workflow.actions, [], eventCode);
            assert.strictEqual(model.workflow.refId, 'keep');
            assert.notStrictEqual(model.workflow.heads[0], carrier.heads[0]);
        }
        const update = stage.updateSchemaItems || stage.updateSchemaItem;
        const saveOutcome = result => new Promise((resolve, reject) => {
            request.schemaService = { saveAll: async input => {
                assert.strictEqual(input.tenant, request.tenant);
                assert.strictEqual(input.ignoreWorkflowEvent, true);
                assert.strictEqual(input.models, request.models || request.schemaModels);
                return result;
            } };
            update.call({ LOG: { debug() {} } }, request, {}, {
                stop: (req, res, saved) => resolve(saved), error: (req, res, error) => reject(error)
            });
        });
        const bulk = require('../../nDatabase/database/src/service/procs/save/defaultModelsSaveInitializerService');
        const saved = bulkResult => new Promise(resolve => bulk.handleSucessEnd({}, bulkResult, { resolve }));
        const full = await saved({ success: ['one'] });
        assert.strictEqual(await saveOutcome(full), full);
        for (const succeeded of [[], ['one']]) {
            const partial = await saved({ success: succeeded, failed: [{ code: 'ERR_SAVE_00000', message: 'owner refusal' }] });
            await assert.rejects(saveOutcome(partial), error => error instanceof CLASSES.WorkflowError &&
                error.causes.some(cause => cause.code === 'ERR_SAVE_00000'));
        }
        await assert.rejects(saveOutcome({ result: [] }), CLASSES.WorkflowError);
        if (stage === channels) assert.deepStrictEqual(request.models.map(model => model.code), ['split', 'original']);
        delete carrier.heads;
        delete carrier.actions;
        stage.prepareModels.call({ LOG: { debug() {} } }, request, {}, { nextSuccess() {} });
        assert.deepStrictEqual(item.workflow.heads, [{ code: 'current' }], eventCode);
    }

    console.log('NBPM workflow lifecycle pipeline contract validated: events, interceptors, listeners, move pipelines');
})().catch((error) => {
    console.error(error);
    process.exit(1);
});
