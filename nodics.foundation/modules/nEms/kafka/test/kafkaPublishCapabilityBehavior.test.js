/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module kafka/test/kafkaPublishCapabilityBehavior.test
 * @description Tests Kafka publication, consumption, retry policy, connection options and client lifecycle.
 * @layer test
 * @owner kafka
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const assert = require('assert');

// @nodics-capability-behavior @nodics-area ems
let publishCalls = [];

global.SERVICE = {
    DefaultEmsClientConfigurationService: {
        getPublisher: function () {
            return {
                publisher: {
                    send: function (payload) {
                        publishCalls.push(payload);
                        return Promise.resolve(true);
                    }
                }
            };
        }
    }
};

global.CONFIG = {
    get: function () {
        return undefined;
    }
};

global.CLASSES = {
    NodicsError: class NodicsError extends Error {
        constructor(error, message) {
            super(message || (error && error.message) || error);
            this.code = error && error.code;
        }
    }
};

const kafkaClientService = require('../src/service/kafka/defaultKafkaClientService');

(async function () {
    await kafkaClientService.publish({
        queue: 'profileUpdates',
        messages: [{
            tenant: 'electronics',
            event: 'CUSTOMER_UPDATED'
        }, {
            key: 'customer-1',
            value: {
                code: 'customer-1'
            }
        }, 'plain-message']
    });

    assert.strictEqual(publishCalls.length, 1);
    assert.strictEqual(publishCalls[0].topic, 'profileUpdates');
    assert.deepStrictEqual(publishCalls[0].messages, [{
        value: JSON.stringify({
            tenant: 'electronics',
            event: 'CUSTOMER_UPDATED'
        })
    }, {
        key: 'customer-1',
        value: JSON.stringify({
            code: 'customer-1'
        })
    }, {
        value: 'plain-message'
    }]);

    const publisher = SERVICE.DefaultEmsClientConfigurationService.getPublisher();
    publisher.config = { publisherOptions: { requireAcks: -1, ackTimeoutMs: 6400 } };
    SERVICE.DefaultEmsClientConfigurationService.getPublisher = () => publisher;
    assert.strictEqual(publishCalls[0].acks, undefined);
    assert.strictEqual(publishCalls[0].timeout, undefined);
    await kafkaClientService.publish({ queue: 'orders', message: {}, acks: 0 });
    assert.strictEqual(publishCalls.at(-1).acks, 0);
    assert.strictEqual(publishCalls.at(-1).timeout, 6400);
    await kafkaClientService.publish({ queue: 'orders', message: {} });
    assert.strictEqual(publishCalls.at(-1).acks, -1);
    const sent = publishCalls.length;
    for (const input of [{}, { messages: [] }, { messages: Array(1) }, { message: { value: undefined } }]) {
        await assert.rejects(kafkaClientService.publish({ queue: 'orders', ...input }));
    }
    assert.strictEqual(publishCalls.length, sent);
    for (const value of [false, 0, '', null]) {
        await kafkaClientService.publish({ queue: 'orders', messages: value, message: 'ignored' });
        assert.deepStrictEqual(publishCalls.at(-1).messages, [{ value: String(value) }]);
    }
    await assert.rejects(kafkaClientService.publish());
    assert.deepStrictEqual(kafkaClientService.toRetryOptions({}), {});
    assert.deepStrictEqual(kafkaClientService.toRetryOptions({ retry: { initialRetryTime: 0, minTimeout: 60 } }),
        { initialRetryTime: 0 });
    const clientService = Object.assign(Object.create(kafkaClientService), { LOG: { debug() {}, warn() {} } });
    const sdkPath = require.resolve('kafkajs');
    const sdk = require('kafkajs');
    const previous = require.cache[sdkPath].exports;
    const ssl = { rejectUnauthorized: true };
    const sasl = { mechanism: 'plain', username: 'fixture', password: 'fixture' };
    const admin = { async connect() {}, async listTopics() { return ['orders']; }, async disconnect() { this.closed = true; } };
    let configuration;
    let runOptions;
    let closed = 0;
    let consumerSettings;
    const consumer = {
        async connect() {}, async subscribe() {}, async run(options) { runOptions = options; },
        async disconnect() { ++closed; }
    };
    try {
        require.cache[sdkPath].exports = {
            ...sdk, Kafka: class {
                constructor(options) { configuration = options; }
                admin() { return admin; }
                consumer(settings) { consumerSettings = settings; return consumer; }
            }
        };
        const client = await clientService.configureClient({ connectionOptions: { brokers: ['fixture:9092'], ssl, sasl } });
        assert.strictEqual(configuration.ssl, ssl);
        assert.strictEqual(configuration.sasl, sasl);
        let creates = 0;
        admin.createTopics = async () => { ++creates; return false; };
        await clientService.checkQueue({ client, consumerName: 'toString' });
        await clientService.checkQueue({ client, consumerName: 'toString' });
        assert.strictEqual(creates, 1);
        assert.deepStrictEqual(client.queues.toString, { existing: true });
        admin.createTopics = async () => { throw { type: 'TOPIC_ALREADY_EXISTS' }; };
        await clientService.checkQueue({ client, consumerName: 'recent' });
        assert.deepStrictEqual(client.queues.recent, { existing: true });
        admin.createTopics = async () => Promise.reject();
        await assert.rejects(clientService.checkQueue({ client, consumerName: 'unavailable' }));
        assert.strictEqual(Object.hasOwn(client.queues, 'unavailable'), false);
        for (const unconfirmed of [undefined, null, 1]) {
            admin.createTopics = async () => unconfirmed;
            await assert.rejects(clientService.checkQueue({ client, consumerName: 'unconfirmed' }));
            assert.strictEqual(Object.hasOwn(client.queues, 'unconfirmed'), false);
        }
        admin.createTopics = async () => true;
        await clientService.checkQueue({ client, consumerName: 'new' });
        assert.deepStrictEqual(client.queues.new, { created: true });
        const assignment = {
            client, consumerName: 'orders',
            consumer: { consumerOptions: { keyEncoding: 'hex', autoCommit: false, fetchMaxWaitMs: 123, fetchMaxBytes: 4000 } }
        };
        assert.strictEqual(await clientService.registerConsumer(assignment), consumer);
        assert.strictEqual(runOptions.autoCommit, false);
        assert.deepStrictEqual(consumerSettings, { groupId: 'orders-group', maxWaitTimeInMs: 123, maxBytes: 4000 });
        let acknowledge;
        SERVICE.DefaultPipelineService = { start: () => new Promise(resolve => { acknowledge = resolve; }) };
        let done = false;
        const message = { message: { key: Buffer.from([255]), value: Buffer.from('{}') } };
        const handling = runOptions.eachMessage(message).then(() => { done = true; });
        await new Promise(resolve => setImmediate(resolve));
        assert.strictEqual(done, false);
        acknowledge(true);
        await handling;
        const failure = new Error('private fixture');
        SERVICE.DefaultPipelineService.start = async (_id, request) => { request.message = { tenant: 'assigned' }; throw failure; };
        let captured;
        clientService.handleConsumerError = async options => { captured = options; };
        await assert.rejects(runOptions.eachMessage(message), error => error === failure);
        assert.deepStrictEqual(captured.translated, { tenant: 'assigned' });
        assert.strictEqual(captured.message.error, undefined);
        assert.strictEqual(captured.queue, assignment.consumer);
        assert.strictEqual(captured.message.key, 'ff');
        assert.strictEqual(captured.message.errorType, 'FAILED_CONSUMED');
        consumer.subscribe = async () => { throw failure; };
        await assert.rejects(clientService.registerConsumer(assignment));
        assert.strictEqual(closed, 1);
        client.producer = { async disconnect() { ++closed; } };
        await clientService.closeClient(client);
        await clientService.closeClient(client);
        assert.strictEqual(closed, 2);
        assert.strictEqual(admin.closed, true);
        admin.closed = false;
        admin.listTopics = async () => { throw failure; };
        await assert.rejects(clientService.configureClient({ connectionOptions: { brokers: ['fixture:9092'] } }));
        assert.strictEqual(admin.closed, true);
    } finally {
        require.cache[sdkPath].exports = previous;
    }
    console.log('Kafka publish, consume, transport and lifecycle contracts validated');
})().catch((error) => {
    console.error(error);
    process.exit(1);
});
