/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const assert = require('assert');

/**
 * @module config/test/runtimeLifecycleService
 * @description Validates deterministic state, contributor ordering, idempotency,
 * timeout isolation, and signal ownership for the Nodics runtime lifecycle.
 * @layer test
 * @owner config
 * @override Exercise project-specific behavior in the contributing module’s tests and retain the config owner checks.
 */

let state = 'starting';
global.CONFIG = {
    get: function (name) {
        if (name === 'runtimeLifecycle') return {
            installSignalHandlers: false,
            exitOnSignal: false,
            contributorTimeoutMs: 20,
            shutdownTimeoutMs: 200
        };
        return undefined;
    }
};
global.NODICS = {
    getServerState: function () { return state; },
    setServerState: function (nextState) { state = nextState; }
};

const service = require('../src/service/DefaultRuntimeLifecycleService');

(async function () {
    service.reset();
    let loggedErrors = [];
    service.LOG = { error: function (error) { loggedErrors.push(error); } };
    assert.strictEqual(service.transition('started'), 'started');
    assert.throws(() => service.transition('starting'), /Invalid runtime lifecycle transition/);

    for (const invalid of [0, -1, 'invalid', true, 2147483648, Infinity]) {
        assert.strictEqual(service.resolveTimeout('contributorTimeoutMs', invalid), 20);
    }
    assert.strictEqual(service.resolveTimeout('contributorTimeoutMs', '12'), 12);
    assert.strictEqual(service.resolveTimeout('httpDrainTimeoutMs'), require('../config/properties').runtimeLifecycle.httpDrainTimeoutMs);
    let calls = [];
    service.registerContributor('later', {
        order: 20,
        drain: function () { calls.push('later:drain'); },
        shutdown: function () { calls.push('later:shutdown'); }
    });
    service.registerContributor('earlier', {
        order: 10,
        drain: function () { calls.push('earlier:drain'); },
        shutdown: function () { calls.push('earlier:shutdown'); }
    });
    service.registerContributor('timeout', {
        order: 15,
        timeoutMs: 5,
        drain: function () { return new Promise(() => {}); }
    });
    assert.throws(() => service.registerContributor('earlier', {}), /already registered/);

    let first = service.requestShutdown({ reason: 'test' });
    assert.strictEqual(first, service.requestShutdown({ reason: 'duplicate' }), 'shutdown must be idempotent');
    let result = await first;
    assert.strictEqual(state, 'stopped');
    assert.deepStrictEqual(calls, ['earlier:drain', 'later:drain', 'earlier:shutdown', 'later:shutdown']);
    assert(result.drainResults.some(item => item.name === 'timeout' && item.completed === false));
    assert(loggedErrors.some(error => /timed out/.test(error.message)), 'contributor timeout must be observable');

    for (const phase of ['drain', 'shutdown']) {
        service.reset();
        state = 'started';
        let finish, entered;
        const started = new Promise(resolve => { entered = resolve; });
        const pending = new Promise(resolve => { finish = resolve; });
        let closed = false;
        service.registerContributor('slow', {
            timeoutMs: 1000,
            [phase]: () => { entered(); return pending; },
        });
        service.registerContributor('last', { order: 2000, shutdown: () => { closed = true; } });
        const shutdown = service.requestShutdown({ timeoutMs: 10 });
        await started;
        await assert.rejects(shutdown, /shutdown deadline exceeded/);
        assert.equal(state, 'failed');
        finish();
        await new Promise(resolve => setImmediate(resolve));
        assert(closed, 'later cleanup still runs after the overall deadline');
        assert.equal(state, 'failed', 'late cleanup cannot replace the terminal deadline failure');
        assert.strictEqual(service.requestShutdown({}), shutdown);
    }

    service.reset();
    assert.strictEqual(service.installProcessHandlers(), true);
    assert.strictEqual(service.installProcessHandlers(), false, 'signal handlers must have one owner');
    assert(process.listeners('SIGTERM').includes(service._installedHandlers.SIGTERM));
    service.reset();

    console.log('Runtime lifecycle service contract validated');
})().catch(error => {
    service.reset();
    console.error(error);
    process.exit(1);
});
