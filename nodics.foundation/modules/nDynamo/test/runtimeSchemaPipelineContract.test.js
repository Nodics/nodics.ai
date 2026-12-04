/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nDynamo/test/runtimeSchemaPipelineContract
 * @description Verifies runtime schema activation is pipeline-driven, tenant-aware, policy-checked, and audited for both successful and failed activation attempts.
 * @layer test
 * @owner dynamo
 * @override Projects may replace schema activation behavior through governed runtime services, but must preserve policy evaluation, pipeline dispatch, tenant context, and audit traceability.
 */

const assert = require('assert');

global.CONFIG = {
    get: function (key) {
        return key === 'defaultTenant' ? 'default' : undefined;
    }
};

global.CLASSES = {
    NodicsError: class NodicsError extends Error {
        constructor(code, message) {
            super(message || code);
            this.code = code;
        }
    }
};

global.NODICS = {
    getModule: function (moduleName) {
        return {
            rawSchema: {
                tenant: {
                    code: 'tenant',
                    moduleName,
                    definition: {
                        code: { type: 'string' }
                    }
                },
                address: {
                    code: 'address',
                    moduleName,
                    definition: {
                        code: { type: 'string' }
                    }
                }
            }
        };
    }
};

const runtimeSchemas = {
    tenant: {
        code: 'tenant',
        moduleName: 'profile',
        active: true,
        definition: {
            code: { type: 'string' }
        }
    },
    address: {
        code: 'address',
        moduleName: 'profile',
        active: true,
        definition: {
            code: { type: 'string' }
        }
    },
    inactiveTenant: {
        code: 'inactiveTenant',
        moduleName: 'profile',
        active: false,
        definition: {
            code: { type: 'string' }
        }
    }
};

let policyDescriptors = [];
let pipelineCalls = [];
let auditEntries = [];

global.SERVICE = {
    DefaultRuntimeConfigurationActivationPolicyService: {
        evaluateActivation: function (request, descriptor) {
            policyDescriptors.push({ request, descriptor });
            return Promise.resolve({
                approvalStatus: request.activationRequestCode ? 'APPROVED' : 'NOT_REQUIRED',
                approvedBy: request.activationRequestCode ? 'approver' : undefined,
                approvalReason: request.activationRequestCode ? 'Approved change' : undefined,
                riskLevel: request.activationRequestCode ? 'HIGH' : 'LOW',
                activationRequestCode: request.activationRequestCode,
                preview: {
                    warnings: request.activationRequestCode ? ['schema activation approved'] : []
                }
            });
        }
    },
    DefaultPipelineService: {
        start: function (pipelineName, request, response) {
            pipelineCalls.push({ pipelineName, request, response });
            if (request.schemaCode === 'address' && request.failAddress === true) {
                return Promise.reject(new Error('address activation failed'));
            }
            return Promise.resolve({ pipelineName, schemaCode: request.schemaCode });
        }
    },
    DefaultRuntimeConfigurationAuditService: {
        recordActivation: function (entry) {
            auditEntries.push(entry);
            return Promise.resolve(true);
        },
        resolveRequestedBy: function (request) {
            return request.authData && request.authData.code;
        },
        resolveCorrelationId: function (request) {
            return request.correlationId;
        }
    }
};

const service = require('../src/service/schema/defaultSchemaConfigurationService');
service.get = function (request) {
    return Promise.resolve({
        code: 'SUC_FIND_00000', count: runtimeSchemas[request.query.code] ? 1 : 0,
        result: runtimeSchemas[request.query.code] ? [runtimeSchemas[request.query.code]] : []
    });
};

async function checkRuntimeSearchActivation() {
    const activation = require('../src/service/pipeline/defaultSchemaActivatedPipelineService');
    const schemaHandler = require('../../nSearch/search/src/service/schema/defaultSearchSchemaHandlerService');
    const configuration = require('../../nSearch/search/src/service/config/defaultSearchConfigurationService');
    require('../../nConfig/config/prescripts').addStringCamelCaseFunction();
    const original = { NODICS: global.NODICS, SERVICE: global.SERVICE, UTILS: global.UTILS, CLASSES: global.CLASSES };
    const schema = { tenants: ['north', 'off', 'south'], search: { enabled: true }, definition: { code: { type: 'string' } } };
    const moduleObject = { rawSchema: { article: schema } };
    const models = { north: { ArticleModel: {} }, off: {}, south: { ArticleModel: {} }, outside: {} };
    let active = Object.keys(models);
    const engine = enabled => ({ getOptions: () => ({ enabled, engine: 'test', schemaHandler: 'MappedSchema' }) });
    const request = { runtimeSchema: { moduleName: 'content', code: 'article', indexName: 'unrelatedPhysicalIndex' } };
    const response = {};
    const log = { debug() {}, error() {} };
    const steps = { ...activation, LOG: log };
    const prepared = [], updated = [], mapped = [];
    let advances = 0;
    const errors = [];
    const next = {
        nextSuccess(input, result) { assert.strictEqual(input, request); assert.strictEqual(result, response); advances++; },
        error(input, result, error) { assert.strictEqual(input, request); assert.strictEqual(result, response); errors.push(error); }
    };
    try {
        global.CLASSES = { ...global.CLASSES, SearchError: global.CLASSES.NodicsError };
        global.NODICS = { getModule: () => moduleObject, isModuleActive: name => ['content', 'search'].includes(name),
            getActiveTenants: () => active, getModels: (name, tenant) => models[tenant] };
        global.UTILS = { isBlank: value => !Object.keys(value).length };
        global.SERVICE = {
            DefaultSearchSchemaHandlerService: { ...schemaHandler, LOG: log },
            DefaultSearchConfigurationService: { ...configuration, searchSchema: {}, getIndexNameNamespace: () => '',
                getTenantSearchEngine: (name, tenant) => engine(tenant !== 'off'), getRawSearchModelDefinition: () => ({}) },
            MappedSchema: { prepareFromSchema(name, code, nested, visited, tenant) {
                mapped.push(tenant);
                return { typeName: 'currentArticle', indexName: 'physical-' + tenant };
            } },
            DefaultSearchModelHandlerService: {
                async prepareTypeSearchModels(options) {
                    await Promise.resolve();
                    assert.deepStrictEqual(options.indexNames, ['currentArticle']);
                    assert.strictEqual(options.moduleTenantSearchRawSchema.currentArticle.indexName, 'physical-' + options.tntCode);
                    prepared.push(options.tntCode);
                },
                async updateIndexTypeSchema(options) {
                    await Promise.resolve();
                    assert.deepStrictEqual(options.searchModelsName, ['CurrentArticleSearchModel']);
                    updated.push(options.tntCode);
                }
            }
        };
        await steps.buildSearchSchema(request, response, next);
        await steps.buildSearchModels(request, response, next);
        await steps.updateSearchIndexes(request, response, next);
        for (const observed of [mapped, prepared, updated]) assert.deepStrictEqual(observed, ['north', 'south']);
        assert.strictEqual(advances, 3);
        assert.deepStrictEqual(errors, []);

        const rejection = new Error('selected owner refused');
        const handlers = SERVICE.DefaultSearchModelHandlerService;
        for (const [step, target, operation] of [
            ['buildSearchSchema', SERVICE.MappedSchema, 'prepareFromSchema'],
            ['buildSearchModels', handlers, 'prepareTypeSearchModels'],
            ['updateSearchIndexes', handlers, 'updateIndexTypeSchema']
        ]) {
            const previous = target[operation];
            target[operation] = () => { throw rejection; };
            try { await steps[step](request, response, next); } finally { target[operation] = previous; }
            assert.strictEqual(errors.pop(), rejection);
            assert.strictEqual(advances, 3);
        }
        const north = SERVICE.DefaultSearchConfigurationService.getRawSearchSchema('content', 'north').currentArticle;
        north.schemaName = 'otherSchema';
        await steps.updateSearchIndexes(request, response, next);
        assert.match(errors.pop().message, /owner mismatch/);
        north.schemaName = 'article';
        const originalMapper = SERVICE.MappedSchema.prepareFromSchema;
        SERVICE.MappedSchema.prepareFromSchema = () => ({ typeName: 'foreign', moduleName: 'otherModule' });
        await steps.buildSearchSchema(request, response, next);
        assert.match(errors.pop().message, /owner mismatch/);
        assert.strictEqual(SERVICE.DefaultSearchConfigurationService.getRawSearchSchema('content', 'north').foreign, undefined);
        SERVICE.MappedSchema.prepareFromSchema = originalMapper;
        handlers.updateIndexTypeSchema = async () => { throw rejection; };
        await steps.updateSearchIndexes(request, response, next);
        assert.strictEqual(errors.pop(), rejection);
        assert.strictEqual(advances, 3);
        active = [];
        await steps.buildSearchModels(request, response, next);
        await steps.updateSearchIndexes(request, response, next);
        assert.strictEqual(advances, 5);
        assert.deepStrictEqual(errors, []);
    } finally {
        Object.assign(global, original);
    }
}

function checkRestoredSchemaRoutes() {
    const pipeline = require('../src/pipelines/pipelines').schemaDeActivatedPipeline;
    const handlers = require('../src/service/pipeline/defaultSchemaDeActivatedPipelineService');
    const previousRegistry = global.NODICS;
    const previousRouter = SERVICE.DefaultRouterService;
    const request = { affectedSchemas: [
        { moduleName: 'content', schemaName: 'article' },
        { moduleName: 'content', schemaName: 'story' }
    ] };
    const result = {};
    const calls = [];
    let advances = 0;
    let error;
    const next = {
        nextSuccess(input, output) {
            assert.strictEqual(input, request);
            assert.strictEqual(output, result);
            advances++;
        },
        error(input, output, cause) { error = cause; }
    };
    try {
        assert.equal(pipeline.nodes.removeModels.success, 'removeSearchModels');
        assert.equal(pipeline.nodes.removeSearchModels.success, 'restoreRouters');
        assert.equal(pipeline.nodes.restoreRouters.success, 'successEnd');
        global.NODICS = { isModuleActive: name => name === 'router' };
        SERVICE.DefaultRouterService = { registerRuntimeSchemaRoutes: (...args) => calls.push(args) };
        handlers.restoreRouters(request, result, next);
        assert.deepEqual(calls, [['content', 'article'], ['content', 'story']]);
        const refusal = new Error('receiver registration refused');
        SERVICE.DefaultRouterService.registerRuntimeSchemaRoutes = () => { throw refusal; };
        handlers.restoreRouters(request, result, next);
        assert.strictEqual(error, refusal);
        global.NODICS.isModuleActive = () => false;
        delete SERVICE.DefaultRouterService;
        handlers.restoreRouters(request, result, next);
        assert.equal(advances, 2);
    } finally {
        global.NODICS = previousRegistry;
        if (previousRouter === undefined) delete SERVICE.DefaultRouterService;
        else SERVICE.DefaultRouterService = previousRouter;
    }
}

async function checkUnselectedRuntimeOwners() {
    const activation = { ...require('../src/service/pipeline/defaultSchemaActivatedPipelineService'), LOG: { debug() {}, error() {} } };
    const previous = global.NODICS;
    const names = ['buildSearchSchema', 'buildSearchModels', 'updateSearchIndexes'];
    const called = [];
    const response = {};
    const request = { runtimeSchema: { moduleName: 'profile', code: 'address' } };
    const process = { nextSuccess(input, result) {
        assert.strictEqual(input, request);
        assert.strictEqual(result, response);
        called.push(input.runtimeSchema.moduleName);
    }, error(input, result, failure) { throw failure; } };
    try {
        global.NODICS = { isModuleActive: name => name === 'profile', getActiveTenants: () => ['default'] };
        for (const name of names) await activation[name](request, response, process);
        request.runtimeSchema.moduleName = 'default';
        global.NODICS = { isModuleActive: () => true, getModule() { throw Error('Shared schema has no module resources'); } };
        for (const name of [...names, 'buildServices', 'buildFacades', 'buildController', 'activateRouters']) {
            await activation[name](request, response, process);
        }
        assert.deepStrictEqual(called, [...Array(3).fill('profile'), ...Array(7).fill('default')]);
    } finally { global.NODICS = previous; }
}

(async function run() {
    await checkRuntimeSearchActivation();
    await checkUnselectedRuntimeOwners();
    checkRestoredSchemaRoutes();
    const request = {
        tenant: 'default',
        authData: { code: 'admin' },
        correlationId: 'schema-activation',
        activationRequestCode: 'approved-schema-request',
        event: {
            data: {
                models: ['tenant', 'address']
            }
        }
    };

    const schemaPipeline = require('../src/service/pipeline/defaultSchemaUpdatedPipelineService');
    const logs = [];
    const schemaLookup = Object.assign({}, schemaPipeline, { LOG: {
        debug: () => {}, error: message => logs.push(message)
    } });
    SERVICE.DefaultSchemaConfigurationService = service;
    for (const [state, expected] of [
        [{}, 'schemaActivated'],
        [{ active: true }, 'schemaActivated'],
        [{ active: false }, 'schemaDeActivated']
    ]) {
        const input = { runtimeSchema: { code: 'article', ...state } };
        const output = {};
        let advances = 0;
        schemaLookup.redirectRequest(input, output, { nextSuccess(request, response) {
            assert.strictEqual(request, input);
            assert.strictEqual(response, output);
            advances++;
        } });
        assert.strictEqual(advances, 1);
        assert.strictEqual(output.targetNode, expected);
    }
    const missing = await new Promise((resolve, reject) => schemaLookup.retrieveSchema(
        { schemaCode: 'missingSchema' }, {}, {
            nextSuccess: () => reject(new Error('Missing schema advanced the pipeline')),
            error: (input, output, error) => resolve(error)
        }
    ));
    assert.strictEqual(missing.code, 'ERR_SYS_00000');
    assert.match(missing.message, /missingSchema/);
    assert(logs.some(message => message.includes('missingSchema')));

    const result = await service.handleSchemaUpdate(request, ['tenant', 'address']);

    assert.strictEqual(result, 'Updated all schemas');
    assert.deepStrictEqual(policyDescriptors.map(item => item.descriptor.configurationCode), ['tenant', 'address']);
    assert.deepStrictEqual(pipelineCalls.map(item => item.pipelineName), ['schemaUpdatedPipeline', 'schemaUpdatedPipeline']);
    assert.deepStrictEqual(pipelineCalls.map(item => item.request.schemaCode), ['tenant', 'address']);
    assert(pipelineCalls.every(item => item.request.tenant === 'default'));
    assert(pipelineCalls.every(item => item.request.authData === request.authData));
    assert.strictEqual(request.runtimeActivationPolicyDecisions.tenant.approvalStatus, 'APPROVED');
    assert.strictEqual(request.runtimeActivationPolicyDecisions.address.activationRequestCode, 'approved-schema-request');
    assert.strictEqual(auditEntries.length, 2);
    assert.deepStrictEqual(auditEntries.map(item => item.status), ['SUCCESS', 'SUCCESS']);
    assert(auditEntries.every(item => item.tenant === 'default'));
    assert(auditEntries.every(item => item.requestedBy === 'admin'));
    assert.strictEqual(auditEntries[0].activationRequestCode, 'approved-schema-request');
    assert.strictEqual(auditEntries[0].previousSnapshot.definition.code.type, 'string');
    assert.strictEqual(auditEntries[0].nextSnapshot.code, 'tenant');

    policyDescriptors = [];
    pipelineCalls = [];
    auditEntries = [];
    SERVICE.DefaultPipelineService.start = function (pipelineName, request, response) {
        pipelineCalls.push({ pipelineName, request, response });
        return Promise.reject(new Error('schema activation failed'));
    };

    await assert.rejects(() => service.handleSchemaUpdate({
        tenant: 'default',
        authData: { code: 'admin' },
        correlationId: 'schema-failure',
        event: { data: { models: ['tenant'] } }
    }, ['tenant']), /schema activation failed/);
    assert.strictEqual(auditEntries.length, 1);
    assert.strictEqual(auditEntries[0].status, 'FAILED');
    assert.strictEqual(auditEntries[0].configurationType, 'schemaConfiguration');
    assert.strictEqual(auditEntries[0].configurationCode, 'tenant');
    assert(auditEntries[0].error);

    const sharedCodes = Object.freeze(['tenant', 'address', 'inactiveTenant']);
    const sharedEvent = { data: { models: sharedCodes } };
    const seen = [];
    SERVICE.DefaultPipelineService.start = async function (name, input) {
        assert.strictEqual(input.event, sharedEvent);
        seen.push(input.schemaCode);
        if (input.schemaCode === 'address') throw new Error('address refused');
        return true;
    };
    auditEntries = [];
    await assert.rejects(() => service.schemaUpdateEventHandler({ tenant: 'default', event: sharedEvent }), /address refused/);
    assert.deepStrictEqual(seen, ['tenant', 'address']);
    assert.deepStrictEqual(auditEntries.map(entry => entry.status), ['SUCCESS', 'FAILED']);
    assert.deepStrictEqual(sharedEvent.data.models, ['tenant', 'address', 'inactiveTenant']);
    await assert.rejects(() => service.handleSchemaUpdate({}, 'tenant'), { code: 'ERR_SYS_00001' });

    console.log('Runtime schema pipeline contract validated');
})().catch(error => {
    console.error(error);
    process.exit(1);
});
