/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nEms/emsClient/test/emsClientServiceContract.test
 * @description Validates deterministic EMS client publish, register, close, and invalid request behavior without requiring a live broker.
 * @layer test
 * @owner emsClient
 * @override Project modules may add provider-specific EMS integration tests while preserving this broker-neutral client contract.
 */

const assert = require('assert');

const emsClientConfig = {
    consumers: {
        knownConsumer: {
            enabled: true,
            client: 'testClient',
            runOnNode: 'testNode'
        }
    },
    publishers: {
        knownPublisher: {
            enabled: true,
            client: 'testClient',
            runOnNode: 'testNode'
        }
    }
};

const calls = {
    publishes: [],
    registeredConsumers: [],
    registeredPublishers: [],
    closedConsumers: [],
    closedPublishers: []
};

global.UTILS = {
    isBlank: function (value) {
        return value === undefined || value === null || value === '' ||
            (Array.isArray(value) && value.length === 0) ||
            (typeof value === 'object' && Object.keys(value).length === 0);
    }
};

global.CONFIG = {
    get: function (key) {
        if (key === 'emsClient') {
            return emsClientConfig;
        }
        if (key === 'nodeId') {
            return 'testNode';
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

const publisherMap = {
    knownPublisher: {
        client: {
            config: {
                handler: 'DefaultTestEmsHandlerService'
            }
        }
    }
};

global.CLASSES = {
    NodicsError
};

global.SERVICE = {
    DefaultTestEmsHandlerService: {
        publish: function (payload) {
            calls.publishes.push(payload);
            return Promise.resolve({
                code: 'SUC_EMS_00000',
                result: payload.queue
            });
        }
    },
    DefaultNodicsPromiseService: require('../../../nCommon/src/service/promise/defaultNodicsPromiseService'),
    DefaultEmsClientConfigurationService: {
        getPublisher: function (queueName) {
            return publisherMap[queueName];
        },
        registerConsumer: function (consumerList, consumers) {
            calls.registeredConsumers.push({ consumerList: consumerList.slice(), consumers });
            return Promise.resolve(true);
        },
        configurePublisher: function (publisherList, publishers) {
            calls.registeredPublishers.push({ publisherList: publisherList.slice(), publishers });
            return Promise.resolve(true);
        },
        closeConsumers: function (consumers) {
            calls.closedConsumers.push(consumers.slice());
            return Promise.resolve({
                code: 'SUC_SYS_00000',
                result: consumers
            });
        },
        closePublishers: function (publishers) {
            calls.closedPublishers.push(publishers.slice());
            return Promise.resolve({
                code: 'SUC_SYS_00000',
                result: publishers
            });
        }
    }
};

const emsClientService = require('../src/service/ems/defaultEmsClientService');

(async function run() {
    await assert.rejects(
        () => emsClientService.publish({}),
        (error) => error.code === 'ERR_EMS_00002',
        'publish should reject missing payloads'
    );

    let publishResult = await emsClientService.publish({
        payloads: {
            queue: 'knownPublisher',
            message: { tenant: 'default', code: 'single' }
        }
    });
    assert.strictEqual(publishResult.code, 'SUC_EMS_00000', 'single publish should delegate to provider handler');
    assert.strictEqual(calls.publishes[0].queue, 'knownPublisher', 'single publish should pass original payload');

    let batchResult = await emsClientService.publish({
        payloads: [
            { queue: 'knownPublisher', message: { tenant: 'default', code: 'batch-ok' } },
            { queue: 'missingPublisher', message: { tenant: 'default', code: 'batch-fail' } }
        ]
    });
    assert.strictEqual(batchResult.code, 'SUC_EMS_00000', 'batch publish should resolve with EMS success envelope');
    assert.strictEqual(batchResult.result.length, 1, 'batch publish should include successful provider responses');
    assert.strictEqual(batchResult.failed.length, 1, 'batch publish should capture invalid queue failures');

    let finishFirst;
    const published = SERVICE.DefaultTestEmsHandlerService.publish;
    const failedDelivery = new Error('provider refused delivery');
    SERVICE.DefaultTestEmsHandlerService.publish = payload => {
        if (payload.message === 'bad') throw failedDelivery;
        return new Promise(resolve => { finishFirst = resolve; });
    };
    try {
        const batch = emsClientService.publish({ payloads: [
            { queue: 'knownPublisher', message: 'slow' },
            null,
            { queue: 'knownPublisher', message: 'bad' }
        ] });
        await new Promise(resolve => setImmediate(resolve));
        finishFirst('first');
        const result = await batch;
        assert.deepStrictEqual(result.result, ['first']);
        assert.strictEqual(result.failed.length, 2);
        assert.strictEqual(result.failed[0], failedDelivery);
        assert.strictEqual(result.failed[1].code, 'ERR_EMS_00000');
    } finally {
        SERVICE.DefaultTestEmsHandlerService.publish = published;
    }

    let consumerResult = await emsClientService.registerConsumers({
        consumers: ['knownConsumer']
    });
    assert.strictEqual(consumerResult.code, 'SUC_EMS_00000', 'configured consumer registration should return EMS success');
    assert.deepStrictEqual(consumerResult.result, ['knownConsumer'], 'configured consumer registration should report registered names');
    assert.deepStrictEqual(calls.registeredConsumers[0].consumerList, ['knownConsumer'], 'configured consumer registration should delegate by name');

    await assert.rejects(
        () => emsClientService.registerConsumers({ consumers: ['missingConsumer'] }),
        (error) => error.code === 'ERR_EMS_00000',
        'unknown configured consumer should fail closed'
    );

    let dynamicConsumer = {
        dynamicConsumer: {
            enabled: true,
            client: 'testClient',
            runOnNode: 'testNode'
        }
    };
    let dynamicConsumerResult = await emsClientService.registerConsumers({
        consumers: dynamicConsumer
    });
    assert.deepStrictEqual(dynamicConsumerResult.result, ['dynamicConsumer'], 'dynamic consumer registration should report dynamic names');
    assert.deepStrictEqual(emsClientConfig.consumers.dynamicConsumer, dynamicConsumer.dynamicConsumer, 'dynamic consumer config should be retained');

    let dynamicPublisher = {
        dynamicPublisher: {
            enabled: true,
            client: 'testClient',
            runOnNode: 'testNode'
        }
    };
    let dynamicPublisherResult = await emsClientService.registerPublishers({
        publishers: dynamicPublisher
    });
    assert.deepStrictEqual(dynamicPublisherResult.result, ['dynamicPublisher'], 'dynamic publisher registration should report dynamic names');
    assert.deepStrictEqual(emsClientConfig.publishers.dynamicPublisher, dynamicPublisher.dynamicPublisher, 'dynamic publisher config should be retained');

    await assert.rejects(
        () => emsClientService.closeConsumers({ consumers: [] }),
        (error) => error.code === 'ERR_EMS_00005',
        'close consumers should reject an empty list'
    );

    let closeConsumerResult = await emsClientService.closeConsumers({
        consumers: ['knownConsumer']
    });
    assert.strictEqual(closeConsumerResult.code, 'SUC_SYS_00000', 'close consumers should delegate to configuration service');
    assert.deepStrictEqual(calls.closedConsumers[0], ['knownConsumer'], 'close consumers should pass requested names');

    let closePublisherResult = await emsClientService.closePublishers({
        publishers: ['knownPublisher']
    });
    assert.strictEqual(closePublisherResult.code, 'SUC_SYS_00000', 'close publishers should delegate to configuration service');
    assert.deepStrictEqual(calls.closedPublishers[0], ['knownPublisher'], 'close publishers should pass requested names');

    const runtime = Object.assign(Object.create(require('../src/service/config/defaultEmsClientConfigurationService')), {
        emsClients: {}, emsPublishers: {}, emsConsumers: {}, LOG: { debug() {}, warn() {} }
    });
    const configs = { broker: { handler: 'FixtureAdapter', enabled: true } };
    const configGet = CONFIG.get;
    CONFIG.get = name => name === 'emsClient' ? { clients: configs } : configGet(name);
    let releaseProducer;
    let releaseConsumer;
    let closes = 0;
    let drains = 0;
    const failure = new Error('fixture shutdown error');
    SERVICE.FixtureAdapter = {
        async configureClient() { return { connection: {} }; },
        createProducer() { return new Promise(resolve => { releaseProducer = resolve; }); },
        async closeClient() { closes++; },
        closeConsumer() { drains++; return new Promise(resolve => { releaseConsumer = resolve; }); }
    };
    const startup = runtime.configureEMSClient(['broker'], configs);
    await new Promise(resolve => setImmediate(resolve));
    assert.strictEqual(runtime.getMessagingReadiness(), false);
    releaseProducer({});
    await startup;
    assert.strictEqual(runtime.getMessagingReadiness(), true);
    runtime.emsConsumers.orders = { client: runtime.emsClients.broker, consumer: {} };
    const firstDrain = runtime.drainConsumers();
    const shutdown = runtime.closeClients();
    await new Promise(resolve => setImmediate(resolve));
    assert.strictEqual(drains, 1);
    assert.strictEqual(closes, 0);
    releaseConsumer();
    await Promise.all([firstDrain, shutdown]);
    assert.deepStrictEqual(runtime.emsConsumers, {});
    assert.strictEqual(closes, 1);
    assert.strictEqual(runtime.getMessagingReadiness(), false);
    SERVICE.FixtureAdapter.createProducer = async () => { throw failure; };
    await assert.rejects(runtime.configureEMSClient(['broker'], configs));
    const fresh = Object.assign(Object.create(runtime), { closingClients: false, emsClients: {}, openingClients: new Map() });
    await assert.rejects(fresh.configureEMSClient(['broker'], configs), error => error === failure);
    let connects = 0, pending;
    SERVICE.FixtureAdapter.createProducer = () => { connects++; return new Promise(resolve => { pending = resolve; }); };
    const opening = [fresh.configureEMSClient(['broker'], configs), fresh.configureEMSClient(['broker'], configs)];
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(connects, 1);
    const stop = fresh.closeClients();
    const rejected = opening.map(promise => assert.rejects(promise));
    pending({});
    await Promise.all([stop, ...rejected]);
    assert.deepEqual(fresh.emsClients, {});
    assert.strictEqual(closes, 3);
    assert.deepStrictEqual(runtime.emsClients, {});
    const consumerRecord = { client: { config: configs.broker } };
    runtime.emsConsumers.orders = consumerRecord;
    SERVICE.FixtureAdapter.closeConsumer = async () => { throw failure; };
    await assert.rejects(runtime.drainConsumers(), AggregateError);
    assert.strictEqual(runtime.emsConsumers.orders, consumerRecord);
    CONFIG.get = configGet;

    const routeGroups = require('../src/router/routers').common;
    const controller = require('../src/controller/defaultEmsClientController');
    const facade = require('../src/facade/defaultEmsClientFacade');
    global.FACADE = { DefaultEmsClientFacade: facade };
    SERVICE.DefaultEmsClientService = emsClientService;
    const publishForms = routeGroups.publishMessage.postMessage.requestBody.content['application/json'].schema.oneOf;
    assert.deepStrictEqual(publishForms.map(form => form.type), ['object', 'array']);
    assert.deepStrictEqual(publishForms[0].required, ['queue']);
    assert.deepStrictEqual(publishForms[1].items, publishForms[0]);
    for (const [role, name, results] of [
        ['Consumers', 'knownConsumer', calls.closedConsumers],
        ['Publishers', 'knownPublisher', calls.closedPublishers],
    ]) {
        const field = role.toLowerCase();
        const route = routeGroups['close' + role]['postClose' + role];
        const invoke = body => controller[route.operation]({ httpRequest: { params: {}, body } });
        const count = results.length;
        await invoke({ [field]: [name] });
        await invoke([name]);
        assert.deepStrictEqual(results.slice(count), [[name], [name]]);
        for (const input of [{ [field]: [] }, name, [name, ''], { [field]: [null] }, {}]) {
            await assert.rejects(invoke(input), { code: 'ERR_EMS_00005' });
        }
        assert.strictEqual(results.length, count + 2);
        const forms = route.requestBody.content['application/json'].schema.oneOf;
        assert.strictEqual(forms[0].type, 'array');
        assert.deepStrictEqual(forms[1].required, [field]);
        assert.deepStrictEqual(forms[1].properties[field], forms[0]);
        const registration = routeGroups['register' + role]['postRegister' + role].requestBody;
        assert.deepStrictEqual(registration.content['application/json'].schema.oneOf.map(form => form.type), ['array', 'object']);
    }
    console.log('EMS client service, readiness and shutdown contracts validated');
})().catch((error) => {
    console.error(error);
    process.exit(1);
});
