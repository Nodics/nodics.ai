/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nService/test/moduleTransportResilience
 * @description Validates timeout, safe retry, unsafe-write, circuit-breaker,
 * pooling, diagnostics, and lifecycle-cleanup contracts for module HTTP calls.
 * @layer test
 * @owner nService
 * @override Later project modules may override transport policy while preserving bounded and observable failure behavior.
 */
const assert = require('assert');
const http = require('http');

let configuration = {
    timeoutMs: 30,
    retry: {
        maxAttempts: 2,
        baseDelayMs: 1,
        maxDelayMs: 2,
        jitterRatio: 0,
        statuses: [503],
        errorCodes: ['ECONNRESET', 'ECONNREFUSED', 'ETIMEDOUT']
    },
    circuitBreaker: { enabled: true, failureThreshold: 2, recoveryTimeoutMs: 1000 },
    connectionPool: { keepAlive: true, keepAliveMsecs: 10, maxSockets: 4, maxFreeSockets: 2, timeoutMs: 1000 }
};

global.CONFIG = { get: key => key === 'serviceCommunication' ? configuration : 'application/json' };
global.CLASSES = {
    NodicsError: {
        cleanContext: context => context,
        enrich: (error, context) => Object.assign(error, { nodicsContext: context })
    }
};
global.SERVICE = {};

const definition = require('../src/service/module/defaultModuleService');

function createService() {
    return Object.assign({}, definition, {
        LOG: { debug: function () {} },
        _agents: null,
        _circuits: new Map(),
        _diagnostics: null
    });
}

async function run() {
    let attempts = { safe: 0, unsafe: 0, idempotent: 0, slow: 0, large: 0, redirect: 0 };
    let server = http.createServer((request, response) => {
        let name = request.url.substring(1);
        attempts[name]++;
        if (name === 'slow') return setTimeout(() => response.end('{}'), 100);
        if (name === 'large') return response.end(JSON.stringify({ payload: 'x'.repeat(256) }));
        if (name === 'redirect') {
            response.statusCode = 302;
            response.setHeader('location', baseUri + '/safe');
            return response.end();
        }
        if ((name === 'safe' || name === 'idempotent') && attempts[name] === 1) {
            response.statusCode = 503;
            return response.end('{}');
        }
        if (name === 'unsafe') {
            response.statusCode = 503;
            return response.end('{}');
        }
        response.setHeader('content-type', 'application/json');
        response.end('{"status":"ok"}');
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    let baseUri = 'http://127.0.0.1:' + server.address().port;
    let service = createService();

    const safeRequest = { method: 'GET', uri: baseUri + '/safe', headers: {}, json: true };
    for (const invalid of [0, null, -1, 1.2, NaN, Infinity, 'invalid', false]) {
        await assert.rejects(service.fetch({ ...safeRequest, maxAttempts: invalid }), /Invalid module transport maxAttempts/);
        await assert.rejects(service.fetch({ ...safeRequest, timeoutMs: invalid }), /Invalid module transport timeoutMs/);
    }
    await assert.rejects(service.fetch({ ...safeRequest, timeoutMs: 2147483648 }), /Invalid module transport timeoutMs/);
    const baseline = { ...configuration.retry };
    for (const [field, value] of [['baseDelayMs', -1], ['maxDelayMs', Infinity], ['jitterRatio', 1.1], ['errorCodes', null]]) {
        configuration.retry[field] = value;
        await assert.rejects(service.fetch(safeRequest), /Invalid module transport/);
        configuration.retry[field] = baseline[field];
    }
    for (const [key, value] of [['failureThreshold', 0], ['recoveryTimeoutMs', -1], ['enabled', 'false']]) {
        const before = configuration.circuitBreaker[key];
        configuration.circuitBreaker[key] = value;
        await assert.rejects(service.fetch(safeRequest), /Invalid module transport/);
        configuration.circuitBreaker[key] = before;
    }
    for (const [key, value] of [['maxSockets', 0], ['maxFreeSockets', -1], ['keepAliveMsecs', 0], ['timeoutMs', 2147483648], ['keepAlive', 'false']]) {
        const before = configuration.connectionPool[key];
        configuration.connectionPool[key] = value;
        await assert.rejects(service.fetch(safeRequest), /Invalid module transport/);
        configuration.connectionPool[key] = before;
    }
    const idleBound = createService();
    const noIdle = idleBound.getTransportConfiguration();
    noIdle.connectionPool.maxFreeSockets = 0;
    const idleAgents = idleBound.initializeTransport(noIdle);
    assert.strictEqual(idleAgents.http.maxFreeSockets, 0);
    assert.strictEqual(idleAgents.https.maxFreeSockets, 0);
    await idleBound.closeTransport();
    assert.strictEqual(attempts.safe, 0);
    const realTimeout = global.setTimeout;
    const realRandom = Math.random;
    try {
        let observedDelay;
        global.setTimeout = (resolve, delay) => { observedDelay = delay; resolve(); return {}; };
        Math.random = () => 1;
        await service.delayRetry(16, { baseDelayMs: 10, maxDelayMs: 50, jitterRatio: 0.5 });
        assert.strictEqual(observedDelay, 50);
        await service.delayRetry(1025, { baseDelayMs: 0, maxDelayMs: 50, jitterRatio: 0 });
        assert.strictEqual(observedDelay, 0);
    } finally {
        global.setTimeout = realTimeout;
        Math.random = realRandom;
    }
    let safe = await service.fetch({ method: 'GET', uri: baseUri + '/safe', headers: {}, json: true, nodicsContext: { moduleName: 'safe' } });
    assert.strictEqual(safe.status, 'ok');
    assert.strictEqual(attempts.safe, 2, 'safe reads should use bounded retry');

    await assert.rejects(service.fetch({ method: 'POST', uri: baseUri + '/unsafe', headers: {}, body: {}, json: true, nodicsContext: { moduleName: 'unsafe' } }));
    assert.strictEqual(attempts.unsafe, 1, 'unsafe writes must not retry without idempotency');

    let idempotent = await service.fetch({ method: 'POST', uri: baseUri + '/idempotent', headers: { 'Idempotency-Key': 'operation-1' }, body: {}, json: true, nodicsContext: { moduleName: 'idempotent' } });
    assert.strictEqual(idempotent.status, 'ok');
    assert.strictEqual(attempts.idempotent, 2, 'idempotent writes may retry');

    await assert.rejects(service.fetch({ method: 'GET', uri: baseUri + '/slow', headers: {}, json: true, maxAttempts: 1, nodicsContext: { moduleName: 'slow' } }), error => error.code === 'ETIMEDOUT');
    await assert.rejects(service.fetch({ method: 'GET', uri: baseUri + '/large', headers: {}, json: true,
        maxAttempts: 1, maxResponseBytes: 32, nodicsContext: { moduleName: 'large' } }));
    await assert.rejects(service.fetch({ method: 'GET', uri: baseUri + '/redirect', headers: {}, json: true,
        maxAttempts: 1, followRedirects: false, nodicsContext: { moduleName: 'redirect' } }));
    assert.strictEqual(service.getTransportDiagnostics().timeouts, 1);
    assert(service._agents.http.options.keepAlive, 'HTTP connections must use the governed pool');

    configuration.circuitBreaker.failureThreshold = 1;
    await assert.rejects(service.fetch({ method: 'POST', uri: baseUri + '/unsafe', headers: {}, body: {}, json: true, nodicsContext: { moduleName: 'open' } }));
    let beforeRejected = attempts.unsafe;
    await assert.rejects(service.fetch({ method: 'POST', uri: baseUri + '/unsafe', headers: {}, body: {}, json: true, nodicsContext: { moduleName: 'open' } }), error => error.code === 'EOPENBREAKER');
    assert.strictEqual(attempts.unsafe, beforeRejected, 'open circuits must fail without network traffic');

    const opened = Object.assign({}, service._circuits.get('open'));
    const realNow = Date.now;
    try {
        for (const fraction of [0.25, 0.5, 0.75]) {
            Date.now = () => opened.openedAt + configuration.circuitBreaker.recoveryTimeoutMs * fraction;
            await assert.rejects(service.fetch({ method: 'GET', uri: baseUri + '/safe', headers: {}, json: true,
                nodicsContext: { moduleName: 'open' } }), error => error.code === 'EOPENBREAKER');
            assert.deepStrictEqual(service._circuits.get('open'), opened,
                'rejected registration polling must not extend recovery or count as a new remote failure');
        }
        Date.now = () => opened.openedAt + configuration.circuitBreaker.recoveryTimeoutMs;
        let recovered = await service.fetch({ method: 'GET', uri: baseUri + '/safe', headers: {}, json: true,
            nodicsContext: { moduleName: 'open' } });
        assert.strictEqual(recovered.status, 'ok', 'a restored dependency must be reachable at the original recovery deadline');
        assert.deepStrictEqual(service._circuits.get('open'), { state: 'closed', failures: 0, openedAt: null });

        service._circuits.set('open', Object.assign({}, opened));
        await assert.rejects(service.fetch({ method: 'POST', uri: baseUri + '/unsafe', headers: {}, body: {}, json: true,
            nodicsContext: { moduleName: 'open' } }));
        assert.strictEqual(service._circuits.get('open').openedAt, Date.now(),
            'an actual failed half-open probe must start a fresh recovery interval');
    } finally {
        Date.now = realNow;
    }

    await service.closeTransport();
    assert.strictEqual(service._agents, null);
    await new Promise(resolve => server.close(resolve));
    console.log('Module transport resilience validated');
}

run().catch(error => {
    console.error(error);
    process.exit(1);
});
