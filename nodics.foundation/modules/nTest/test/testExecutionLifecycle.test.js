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
const { isEmpty } = require('lodash');
const execution = require('../src/service/testExecutionService');

/** @module nTest/test/testExecutionLifecycle @description Verifies real Mocha results, repeat execution and serialized runtime state. @owner nTest @layer test
 * @override Add project-specific cases in the contributing module’s test suite.
 */

test('Mocha failures reach callers and restore the previous channel and integration flag', async () => {
    let channel = 'custom';
    let integration = false;
    const seen = [];
    const config = { enabled: true, uTest: { enabled: true }, nTest: { enabled: true } };
    const service = Object.assign(Object.create(execution), { LOG: { debug() {}, error() {}, info() {} } });
    global.CONFIG = { get: () => config };
    global.CLASSES = { NodicsError: class extends Error {
        constructor(code, description) { super(description); this.code = code; }
    } };
    global.UTILS = { isBlank: isEmpty };
    global.NODICS = {
        getActiveChannel: () => channel, setActiveChannel: selected => { channel = selected; },
        isNTestRunning: () => integration, setNTestRunning: selected => { integration = selected; }
    };
    const pool = (description, operation) => ({ suites: { lifecycle: {
        options: { description }, state: { options: { description: 'state' },
            check: { description, test: operation } }
    } } });
    const originalListeners = process.listenerCount('exit');
    try {
        let releaseUnit;
        let startUnit;
        const running = new Promise(resolve => { startUnit = resolve; });
        const held = new Promise(resolve => { releaseUnit = resolve; });
        global.TEST = {
            uTestPool: pool('unit', async () => {
                seen.push([channel, integration]);
                startUnit();
                await held;
                assert.fail('deliberate failing case');
            }),
            nTestPool: pool('integration', () => { seen.push([channel, integration]); })
        };
        const unit = service.runUTest({});
        await Promise.race([running, unit.then(() => assert.fail('Mocha completed before starting the unit test'))]);
        const next = service.runNTest({});
        releaseUnit();
        await assert.rejects(unit, { code: 'ERR_SYS_00000' });
        assert.equal(await next, true);
        assert.deepEqual(seen, [['test', false], ['custom', true]]);
        assert.equal(channel, 'custom');
        assert.equal(integration, false);

        integration = true;
        TEST.nTestPool = pool('callback failure', () => assert.fail('deliberate integration failure'));
        const callbackResult = await new Promise(resolve => service.runNTest({}, resolve));
        assert.equal(callbackResult.code, 'ERR_SYS_00000');
        assert.equal(integration, true);
        TEST.uTestPool = pool('recovery', () => assert.equal(channel, 'test'));
        assert.equal(await service.runUTest({}), true);
        TEST.uTestPool = { suites: {} };
        await assert.rejects(service.runUTest({}), { code: 'ERR_SYS_00000' });
        config.nTest.enabled = 'false';
        await assert.rejects(service.runNTest({}), { code: 'ERR_SYS_00000' });
        config.nTest.enabled = true;
        config.enabled = 'false';
        await assert.rejects(service.runNTest({}), { code: 'ERR_SYS_00000' });
        config.enabled = false;
        await assert.rejects(service.runNTest({}), { code: 'ERR_SYS_00000' });
        assert.equal(channel, 'custom');
        assert.equal(process.listenerCount('exit'), originalListeners);
    } finally {
        for (const key of ['CONFIG', 'CLASSES', 'UTILS', 'NODICS', 'TEST']) delete global[key];
    }
});
