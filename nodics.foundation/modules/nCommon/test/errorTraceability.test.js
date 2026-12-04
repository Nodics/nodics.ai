/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nCommon/test/errorTraceability
 * @description Verifies structured Nodics error wrapping, nested causes, validation errors, safe serialization, and propagation of pipeline/import execution context.
 * @layer test
 * @owner nCommon
 * @override Capability modules may add layer-specific context scenarios while preserving the common error serialization contract.
 */
const assert = require('assert');
require('../../nConfig/config/prescripts').addStringCamelCaseFunction();
const loggerOwner = require('../../nConfig/src/service/DefaultLoggerService');

global.CONFIG = {
    get: function (key) {
        if (key === 'defaultErrorCodes') {
            return {
                NodicsError: 'ERR_SYS_00000'
            };
        }
        if (key === 'returnErrorStack') {
            return false;
        }
        return undefined;
    }
};

global.SERVICE = {
    DefaultStatusService: {
        get: function (code) {
            return {
                code: 500,
                message: 'Status message for ' + code
            };
        }
    },
    DefaultLoggerService: {
        ...loggerOwner,
        createLogger: function () {
            return {
                debug: function () {},
                error: function () {}
            };
        }
    },
    DefaultFailingService: {
        fail: function (request, response, process) {
            process.error(request, response, new global.CLASSES.NodicsError('ERR_TEST_00000', 'Synthetic failure'));
        }
    },
    DefaultPipelineService: {
        handleErrorEnd: function (request, response, process) {
            process.resolve(response.error);
        }
    }
};

global.UTILS = {
    isObject: function (value) {
        return value !== null && typeof value === 'object' && !Array.isArray(value);
    },
    isBlank: function (value) {
        return value === undefined || value === null || value === '' ||
            (Array.isArray(value) && value.length === 0) ||
            (this.isObject(value) && Object.keys(value).length === 0);
    },
    extractFromError: require('../src/utils/utils').extractFromError,
    extractFromMessage: function (message, defaultCode) {
        return {
            code: defaultCode,
            responseCode: global.SERVICE.DefaultStatusService.get(defaultCode).code,
            message: message
        };
    }
};

global.CLASSES = {
    NodicsError: require('../src/lib/nodicsError'),
    PipelineNode: require('../../nPipeline/src/lib/pipelineNode')
};

global.CLASSES.PipelineHead = require('../../nPipeline/src/lib/pipelineHead');

(async function () {
    const nestedCause = new Error('private upstream detail');
    for (const [nativeMessage, context, expected] of [
        ['read failed', 'read failed', 'read failed'],
        ['read failed', 'catalogue index', 'read failed : catalogue index'],
        ['read failed', '', 'read failed'],
        ['', '', 'Status message for ERR_TEST_00000'],
        ['', 'catalogue index', 'Status message for ERR_TEST_00000 : catalogue index'],
        ['', 'Status message for ERR_TEST_00000', 'Status message for ERR_TEST_00000']
    ]) {
        const source = new TypeError(nativeMessage, { cause: nestedCause });
        const wrapped = new global.CLASSES.NodicsError(source, context, 'ERR_TEST_00000');
        assert.strictEqual(wrapped.message, expected);
        assert.strictEqual(wrapped.code, 'ERR_TEST_00000');
        assert.strictEqual(wrapped.responseCode, 500);
        assert.strictEqual(wrapped.stack, source.stack);
        assert.strictEqual(wrapped.cause, nestedCause);
        assert.strictEqual(Object.hasOwn(wrapped.toJson(false), 'cause'), false);
        assert.strictEqual(JSON.stringify(wrapped.toJson(false)).includes(nestedCause.message), false);
    }
    let baseError = new global.CLASSES.NodicsError('ERR_TEST_00000', 'Base message');
    baseError.metadata = { original: nestedCause, recorded: { stack: 'fixture stack' }, largeNumber: 2n };
    assert.equal(baseError.toJson(false).metadata.original.stack, undefined);
    assert.equal(baseError.toJson(false).metadata.recorded.stack, undefined);
    assert.equal(baseError.toJson(false).metadata.largeNumber, '2');
    assert.equal(baseError.toJson(true).metadata.recorded.stack, 'fixture stack');
    assert.equal(baseError.toJson('false').stack, undefined);
    baseError.addContext({
        layer: 'unit',
        step: 'base'
    });
    baseError.addCause(new Error('Low-level cause'));
    baseError.add(new global.CLASSES.NodicsError('ERR_CHILD_00000', 'Child message'));

    let wrappedError = new global.CLASSES.NodicsError(baseError);
    let json = wrappedError.toJson(false);

    assert.strictEqual(json.code, 'ERR_TEST_00000');
    assert.strictEqual(json.name, 'NodicsError');
    assert.strictEqual(json.contexts.length, 1);
    assert.strictEqual(json.contexts[0].layer, 'unit');
    assert.strictEqual(json.causes.length, 1);
    assert.strictEqual(json.errors.length, 1);
    assert.strictEqual(json.errors[0].code, 'ERR_CHILD_00000');

    let enrichedError = global.CLASSES.NodicsError.enrich(new Error('Helper failure'), {
        layer: 'helper',
        emptyValue: '',
        missingValue: undefined
    }, 'ERR_HELPER_00000');
    let enrichedJson = enrichedError.toJson(false);
    assert.strictEqual(enrichedJson.code, 'ERR_HELPER_00000');
    assert.strictEqual(enrichedJson.contexts[0].layer, 'helper');
    assert.strictEqual(enrichedJson.contexts[0].emptyValue, undefined);
    assert.strictEqual(enrichedJson.contexts[0].missingValue, undefined);

    let networkError = new Error('Connection refused');
    networkError.code = 'ECONNREFUSED';
    let normalizedNetworkError = global.CLASSES.NodicsError.enrich(networkError, {
        layer: 'remote-module'
    }, 'ERR_SYS_00000');
    assert.strictEqual(normalizedNetworkError.code, 'ERR_SYS_00000');
    assert.strictEqual(normalizedNetworkError.contexts[0].layer, 'remote-module');

    let pipeline = new global.CLASSES.PipelineHead('tracePipeline', {
        startNode: 'failNode',
        nodes: {
            failNode: {
                handler: 'DefaultFailingService.fail',
                error: 'handleError'
            },
            handleError: {
                handler: 'DefaultPipelineService.handleErrorEnd'
            }
        }
    });
    pipeline.LOG = {
        error: function () {},
        debug: function () {}
    };
    pipeline.buildPipeline();

    let pipelineError = await new Promise((resolve, reject) => {
        pipeline.start('tracePipeline_1', {
            tenant: 'test',
            moduleName: 'catalog',
            importRun: {
                runId: 'import_1'
            },
            header: {
                options: {
                    owningModule: 'catalogOwner',
                    moduleName: 'catalogTarget',
                    schemaName: 'Catalog',
                    operation: 'saveAll'
                }
            }
        }, {}, resolve, reject);
    });

    const broken = new CLASSES.PipelineHead('missing', { startNode: 'unavailable', nodes: {} });
    broken.LOG = pipeline.LOG;
    broken.buildPipeline();
    await assert.rejects(new Promise((resolve, reject) => broken.start('missing_1', { tenant: 'test' }, {}, resolve, reject)),
        error => error.code === 'ERR_PIPE_00000' && error.contexts.some(context => context.pipelineId === 'missing_1'));
    SERVICE.DefaultFailingService.advance = (request, response, head) => head.nextSuccess(request, response);
    SERVICE.DefaultFailingService.complete = (request, response, head) => head.resolve('complete');
    SERVICE.DefaultFailingService.refuse = (request, response, head) => head.reject(response.error);
    async function runBranches(nodes, response = {}) {
        const head = new CLASSES.PipelineHead('branches', { startNode: 'source', nodes });
        head.LOG = pipeline.LOG;
        head.buildPipeline();
        let timeout;
        try {
            return await Promise.race([
                new Promise((resolve, reject) => head.start('branches_1', { tenant: 'test' }, response, resolve, reject)),
                new Promise((_, reject) => { timeout = setTimeout(() => reject(new Error('Unsettled pipeline')), 250); })
            ]);
        } finally {
            clearTimeout(timeout);
        }
    }
    for (const target of ['default', 'missing', 'toString']) {
        await assert.rejects(runBranches({
            source: { handler: 'DefaultFailingService.advance', success: { default: 'absent' } },
            handleError: { handler: 'DefaultFailingService.refuse' }
        }, { targetNode: target }), error => error.contexts.some(context => context.nodeName === 'source'));
    }
    await assert.rejects(runBranches({ source: { handler: 'DefaultFailingService.advance', error: 'source' } }),
        error => error.contexts.some(context => context.pipelineId === 'branches_1'));
    assert.strictEqual(await runBranches({
        source: { handler: 'DefaultFailingService.advance', success: { chosen: 'second' } },
        second: { handler: 'DefaultFailingService.advance', success: { default: 'end' } },
        end: { handler: 'DefaultFailingService.complete' }
    }, { targetNode: 'chosen' }), 'complete');
    const invalid = new CLASSES.PipelineHead('invalid', { startNode: 'empty', nodes: { empty: {} } });
    invalid.LOG = pipeline.LOG;
    assert.throws(() => invalid.buildPipeline(), /Handler property/);
    SERVICE.DefaultFailingService.fail = async () => { throw new Error('asynchronous owner failure'); };
    const asyncError = await new Promise((resolve, reject) => {
        pipeline.start('asynchronous_1', { tenant: 'test' }, {}, resolve, reject);
    });
    assert.match(asyncError.message, /asynchronous owner failure/);
    let pipelineContext = pipelineError.contexts.find(context => context.pipelineName === 'tracePipeline');
    assert.ok(pipelineContext);
    assert.strictEqual(pipelineContext.nodeName, 'failNode');
    assert.strictEqual(pipelineContext.handler, 'DefaultFailingService.fail');
    assert.strictEqual(pipelineContext.tenant, 'test');
    assert.strictEqual(pipelineContext.importRunId, 'import_1');
    assert.strictEqual(pipelineContext.schemaName, 'Catalog');
})();
