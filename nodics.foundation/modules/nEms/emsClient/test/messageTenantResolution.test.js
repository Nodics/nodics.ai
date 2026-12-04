/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const assert = require('assert');

/**
 * @module nodics.foundation/modules/nEms/emsClient/test/messageTenantResolution.test
 * @description Validates tenant resolution rules for consumed EMS messages, including header, restricted, fallback, and failure paths.
 * @layer test
 * @owner emsClient
 * @override Project modules may add tenant policy scenarios for custom queues while preserving this default message tenant contract.
 */

global.CONFIG = {
    get: function (key) {
        if (key === 'defaultTenant') return 'default';
        return undefined;
    }
};

global.CLASSES = {
    NodicsError: function NodicsError(code, message) {
        this.code = code;
        this.message = message;
    }
};

const messageProcessService = require('../src/service/proc/defaultMessageProcessService');

function createService() {
    return Object.assign({}, messageProcessService, {
        LOG: {
            debug: function () {},
            error: function () {}
        }
    });
}

function validateData(queueOptions, message) {
    let state = {};
    let request = {
        queue: {
            name: 'testQueue',
            options: Object.assign({
                header: {}
            }, queueOptions)
        },
        message: message || {}
    };

    createService().validateData(request, {}, {
        error: function (_request, _response, error) {
            state.error = error;
        },
        nextSuccess: function () {
            state.success = true;
        }
    });

    return {
        request: request,
        state: state
    };
}

let messageTenant = validateData({}, {
    tenant: 'customerTenant'
});
assert.strictEqual(messageTenant.state.success, true);
assert.strictEqual(messageTenant.request.message.tenant, 'customerTenant');

let headerTenant = validateData({
    header: {
        tenant: 'headerTenant'
    }
}, {});
assert.strictEqual(headerTenant.state.success, true);
assert.strictEqual(headerTenant.request.message.tenant, 'headerTenant');

let restrictedHeaderTenant = validateData({
    tenantRestricted: true,
    header: {
        tenant: 'restrictedTenant'
    }
}, {
    tenant: 'ignoredTenant'
});
assert.strictEqual(restrictedHeaderTenant.state.success, true);
assert.strictEqual(restrictedHeaderTenant.request.message.tenant, 'restrictedTenant');

let missingTenant = validateData({}, {});
assert.strictEqual(missingTenant.state.error.code, 'ERR_EMS_00000');

let systemQueue = validateData({
    systemQueue: true
}, {});
assert.strictEqual(systemQueue.state.success, true);
assert.strictEqual(systemQueue.request.message.tenant, 'default');

(async () => {
    const active = require('../../activemq/src/service/activemq/defaultActivemqClientService');
    const kafka = require('../../kafka/src/service/kafka/defaultKafkaClientService');
    const records = [];
    const configGet = CONFIG.get;
    CONFIG.get = key => key === 'emsClient' ? { logFailedMessages: true } : configGet(key);
    global.SERVICE = {
        DefaultMessageProcessService: createService(),
        DefaultLoggerService: require('../../../nConfig/src/service/DefaultLoggerService'),
        DefaultEmsFailedMessagesService: { async save(request) { records.push(request); } }
    };
    for (const provider of [active, kafka]) {
        const adapter = Object.assign(Object.create(provider), { LOG: { debug() {}, error() {} } });
        const queue = { name: 'guarded', options: { tenantRestricted: true, header: { tenant: 'assigned' } } };
        await adapter.handleConsumerError({ queue, consumer: { name: queue.name }, message: { tenant: 'other' } });
        assert.strictEqual(records.at(-1).tenant, 'assigned');
        assert.strictEqual(records.at(-1).model.tenant, 'assigned');
        const count = records.length;
        await adapter.handleConsumerError({ queue: { options: { tenantRestricted: true } }, consumer: {}, message: { tenant: 'other' } });
        assert.strictEqual(records.length, count);
    }
    const configs = [];
    CONFIG.get = (key, tenant) => {
        if (key === 'emsClient') {
            configs.push(tenant);
            return { logFailedMessages: tenant === 'business' };
        }
        return configGet(key);
    };
    const admitted = { name: 'partitioned', options: { header: { tenant: 'wrongHeader' } } };
    for (const provider of [active, kafka]) {
        const adapter = Object.assign(Object.create(provider), { LOG: { debug() {}, error() {} } });
        const business = { tenant: 'business', receipt: 'r1', password: 'fixture-secret', error: 'fixture-diagnostic' };
        const request = provider === kafka ? { message: { value: 'fixture-wire' }, translated: business } : { message: business };
        await adapter.handleConsumerError({ queue: admitted, ...request });
        assert.strictEqual(records.at(-1).tenant, 'business');
        const evidence = JSON.stringify(records.at(-1));
        assert.ok(evidence.includes('r1'));
        assert.doesNotMatch(evidence, /fixture-(?:secret|wire|diagnostic)/);
        const count = records.length;
        await adapter.handleConsumerError({ queue: admitted, message: 'fixture-wire', translated: 'fixture-wire' });
        assert.strictEqual(records.length, count);
    }
    assert.deepStrictEqual(configs, ['business', 'wrongHeader', 'business', 'wrongHeader']);
    const raw = require('stompit');
    const resolved = require.resolve('stompit');
    let receive;
    let headers;
    let complete;
    const outcomes = [];
    class Channel {
        subscribe(options, cb) { headers = options; receive = cb; }
        ack(msg) { outcomes.push('ack:' + msg.id); }
        nack(msg) { outcomes.push('nack:' + msg.id); }
        close() { outcomes.push('close'); }
    }
    try {
        require.cache[resolved].exports = { ...raw, Channel };
        const queue = { consumerOptions: { acknowledgeType: 'client-individual', encodingType: 'utf8' }, options: {} };
        const adapter = Object.assign(Object.create(active), {
            LOG: { error() {} },
            onConsume(_queue, body) {
                if (body === 'blocked') return new Promise(resolve => { complete = resolve; });
                throw new Error('fixture failure');
            }
        });
        const consumer = await adapter.registerConsumer({ client: {}, consumer: queue, consumerName: 'scoped' });
        assert.deepStrictEqual(headers, { destination: '/queue/scoped', ack: 'client-individual' });
        const message = (id, value) => ({ id, readString(encoding, done) { assert.strictEqual(encoding, 'utf8'); done(null, value); } });
        receive(null, message(1, 'blocked'));
        receive(null, message(2, 'failed'));
        await new Promise(resolve => setImmediate(resolve));
        const drained = adapter.closeConsumer('scoped', { consumer });
        await Promise.resolve();
        assert.deepStrictEqual(outcomes, []);
        complete();
        await drained;
        assert.deepStrictEqual(outcomes, ['ack:1', 'nack:2', 'close']);
        const defaults = require('../../activemq/config/properties').emsClient.clients.activemq;
        assert.strictEqual(defaults.enabled, false);
        for (const endpoint of defaults.connectionOptions) {
            assert.strictEqual(endpoint.connectHeaders.login, undefined);
            assert.strictEqual(endpoint.connectHeaders.passcode, undefined);
        }
    } finally {
        require.cache[resolved].exports = raw;
        CONFIG.get = configGet;
    }
})().catch(error => { console.error(error); process.exitCode = 1; });
