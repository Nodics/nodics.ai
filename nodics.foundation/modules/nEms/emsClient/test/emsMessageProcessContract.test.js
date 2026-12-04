/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nEms/emsClient/test/emsMessageProcessContract.test
 * @description Validates consumed EMS message translation, tenant validation, and local versus remote event dispatch behavior.
 * @layer test
 * @owner emsClient
 * @override Project modules may add message handler or provider-specific consume tests while preserving this event dispatch contract.
 */

const assert = require('assert');

const pipelineCalls = [];
const handledEvents = [];
const publishedEvents = [];

global.CONFIG = {
    get: function (key) {
        if (key === 'emsClient') {
            return {
                messageHandlers: {
                    jsonMessageHandler: 'jsonMessageHandlerPipeline'
                }
            };
        }
        if (key === 'nodeId') {
            return 'testNode';
        }
        if (key === 'defaultTenant') {
            return 'default';
        }
        return undefined;
    }
};

class NodicsError extends Error {
    constructor(code, message, fallbackCode) {
        if (code instanceof Error) {
            super(message || code.message);
            this.code = fallbackCode || code.code;
        } else {
            super(message || code);
            this.code = code;
        }
    }
}

global.CLASSES = {
    NodicsError
};

global.NODICS = {
    isModuleActive: function (moduleName) {
        return moduleName === 'localTarget';
    }
};

global.SERVICE = {
    DefaultPipelineService: {
        start: function (pipelineName, request, response) {
            pipelineCalls.push({ pipelineName, request, response });
            return Promise.resolve({
                success: true,
                result: Object.assign({ translated: true }, request.message)
            });
        }
    },
    DefaultEventService: {
        handleEvent: function (request) {
            handledEvents.push(request);
            return Promise.resolve(true);
        },
        publish: function (event) {
            publishedEvents.push(event);
            return Promise.resolve({ code: 'SUC_EVNT_00000' });
        }
    }
};

const messageProcessService = require('../src/service/proc/defaultMessageProcessService');
messageProcessService.LOG = {
    debug: function () {},
    error: function () {}
};

function createProcess() {
    return {
        nextCount: 0,
        errorValue: undefined,
        nextSuccess: function () {
            this.nextCount++;
        },
        error: function (request, response, error) {
            this.errorValue = error;
        }
    };
}

async function runAsyncStep(stepName, request, response) {
    const process = createProcess();
    messageProcessService[stepName](request, response, process);
    await new Promise((resolve) => setImmediate(resolve));
    return process;
}

(async function run() {
    let process = createProcess();
    messageProcessService.validateRequest({ message: {} }, {}, process);
    assert.strictEqual(process.errorValue.code, 'ERR_EMS_00000', 'consume validation should require queue detail');

    const request = {
        queue: {
            name: 'orderCreated',
            options: {
                messageHandler: 'jsonMessageHandler',
                target: 'localTarget',
                source: 'ems',
                eventType: 'DOMAIN',
                header: {
                    correlationId: 'corr-1'
                }
            }
        },
        message: {
            tenant: 'default',
            code: 'order-1'
        }
    };

    process = await runAsyncStep('processMessage', request, {});
    assert.strictEqual(process.nextCount, 1, 'consume process should continue after handler translation');
    assert.strictEqual(pipelineCalls[0].pipelineName, 'jsonMessageHandlerPipeline', 'consume process should use configured message handler pipeline');
    assert.strictEqual(request.message.translated, true, 'consume process should replace the message with translated data');

    process = createProcess();
    messageProcessService.validateData(request, {}, process);
    assert.strictEqual(process.nextCount, 1, 'consume data validation should accept message tenant');

    process = await runAsyncStep('publishEvent', request, {});
    assert.strictEqual(process.nextCount, 1, 'local target event dispatch should continue');
    assert.strictEqual(handledEvents[0].tenant, 'default', 'local target dispatch should use message tenant');
    assert.strictEqual(handledEvents[0].event.event, 'orderCreated', 'local target dispatch should use queue name when event name is not overridden');
    assert.strictEqual(handledEvents[0].event.sourceId, 'testNode', 'local target dispatch should include source node');

    const remoteRequest = {
        queue: {
            name: 'invoiceCreated',
            options: {
                target: 'remoteTarget',
                eventName: 'invoice.ready',
                eventType: 'DOMAIN'
            }
        },
        message: {
            tenant: 'default',
            code: 'invoice-1'
        }
    };

    process = await runAsyncStep('publishEvent', remoteRequest, {});
    assert.strictEqual(process.nextCount, 1, 'remote target event publish should continue');
    assert.strictEqual(publishedEvents[0].event, 'invoice.ready', 'remote target publish should honor configured event name');
    assert.strictEqual(publishedEvents[0].target, 'remoteTarget', 'remote target publish should preserve target module');

    const publish = SERVICE.DefaultEventService.publish;
    for (const outcome of [undefined, true, { code: 'SUC_EVNT_00002', result: { skipped: true } },
        { code: 'SUC_EVNT_00001' }, { code: 'SUC_EVNT_00000', result: { skipped: true } }]) {
        SERVICE.DefaultEventService.publish = async () => outcome;
        const refused = await runAsyncStep('publishEvent', remoteRequest, {});
        assert.equal(refused.nextCount, 0);
        assert.equal(refused.errorValue.code, 'ERR_EMS_00001');
    }
    SERVICE.DefaultEventService.publish = publish;

    process = createProcess();
    messageProcessService.validateData({
        queue: {
            name: 'tenantRequired',
            options: {}
        },
        message: {}
    }, {}, process);
    assert.strictEqual(process.errorValue.code, 'ERR_EMS_00000', 'consume data validation should fail when tenant cannot be resolved');

    const log = { debug() {}, error() {}, warn() {} };
    const handlers = { ...require('../config/properties').emsClient.messageHandlers };
    global.CONFIG = { get: key => key === 'emsClient' ? { messageHandlers: handlers } : key === 'nodeId' ? 'testNode' : undefined };
    require('../../../nConfig/config/prescripts').addStringCamelCaseFunction();
    global._ = require('lodash');
    global.UTILS = { generateUniqueCode: () => 'fixture', isObject: value => value !== null && typeof value === 'object' };
    CLASSES.PipelineHead = require('../../../nPipeline/src/lib/pipelineHead');
    CLASSES.PipelineNode = require('../../../nPipeline/src/lib/pipelineNode');
    CLASSES.NodicsError.enrich = error => error;
    global.PIPELINE = { ...require('../../../nPipeline/src/pipelines/pipelines'), ...require('../src/pipelines/pipelines') };
    SERVICE.DefaultPipelineService = { ...require('../../../nPipeline/src/service/pipeline/defaultPipelineService'), LOG: log };
    SERVICE.DefaultJSONMessageHandlerService = { ...require('../src/service/handlers/defaultJSONMessageHandlerService'), LOG: log };
    SERVICE.DefaultXMLMessageHandlerService = { ...require('../src/service/handlers/defaultXMLMessageHandlerService'), LOG: log };
    SERVICE.DefaultMessageProcessService = messageProcessService;
    SERVICE.DefaultLoggerService = { createLogger: () => log, inheritRequestPrivacy() {}, isSensitiveRequest: () => false };
    const raw = JSON.stringify({ tenant: 'dedicated', code: 'original' });
    const dispatch = (message, options = {}) => SERVICE.DefaultPipelineService.start('processConsumedMessagePipeline',
        { queue: { name: 'receipt', options }, message }, {});
    const count = handledEvents.length;
    await dispatch(raw);
    assert.equal(handledEvents[count].event.data.code, 'original');
    assert.equal(handledEvents[count].tenant, 'dedicated');
    await dispatch('<message><tenant>ignored</tenant></message>', { messageHandler: 'xmlMessageHandler',
        tenantRestricted: true, header: { tenant: 'bound' } });
    assert.equal(handledEvents[count + 1].tenant, 'bound');
    await assert.rejects(dispatch(raw, { messageHandler: 'textMessageHandler' }));
    PIPELINE.textMessageHandlerPipeline = PIPELINE.jsonMessageHandlerPipeline;
    await dispatch(raw, { messageHandler: 'textMessageHandler' });
    assert.equal(handledEvents[count + 2].tenant, 'dedicated');
    handlers.partner = 'jsonMessageHandlerPipeline';
    await dispatch(raw, { messageHandler: 'partner' });
    for (const [body, options] of [['invalid JSON', {}], ['[]', {}], [raw, { messageHandler: 'missing' }]]) {
        await assert.rejects(dispatch(body, options));
    }
    assert.equal(handledEvents.length, count + 4);

    const eventOwner = require('../../../nEvent/src/service/event/defaultEventService');
    let receiverReply;
    SERVICE.DefaultEventService.publish = async event => {
        assert.equal(event.target, 'remoteTarget');
        assert.equal(event.tenant, 'dedicated');
        assert.equal(event.data.code, 'original');
        return eventOwner.remotePublicationReceipt(receiverReply);
    };
    for (const body of [{ code: 'SUC_EVNT_00000' }, { result: { acknowledged: true } }]) {
        receiverReply = body;
        await dispatch(raw, { target: 'remoteTarget' });
    }
    for (const body of [{ code: 'SUC_SYS_00000', result: { skipped: true } },
        { code: 'SUC_EVNT_00001' }, { acknowledged: false }, {}]) {
        receiverReply = body;
        await assert.rejects(dispatch(raw, { target: 'remoteTarget' }), error => error.code === 'ERR_EMS_00001');
    }
    assert.equal(handledEvents.length, count + 4);

    console.log('EMS message process contract validated: consume translation, tenant validation, event dispatch');
})().catch((error) => {
    console.error(error);
    process.exit(1);
});
