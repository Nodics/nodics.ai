/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module cronjob/test/retryConfigurationOwnership
 * @description Verifies owner retry timing and overrides using captured callbacks without running jobs or
 *   consumers.
 * @layer test
 * @owner cronjob
 * @override Extend the cronjob test fixtures and expectations when this owner contract changes.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const service = require('../src/service/cronjob/defaultCronJobService');
const defaults = require('../config/properties').cronjob;
test('startup waiting reads only its consumer-owned retry delay', (t) => {
    const previous = {
        CONFIG: global.CONFIG,
        NODICS: global.NODICS,
        setTimeout: global.setTimeout,
    };
    t.after(() => Object.assign(global, previous));
    const captured = [];
    global.NODICS = { getServerState: () => 'starting' };
    global.setTimeout = (callback, delay) => captured.push({ callback, delay });
    for (const delay of [defaults.processRetrySleepTime, 4321]) {
        const instance = { ...service, LOG: { info() {}, debug() {} } };
        global.CONFIG = {
            get: (key) => {
                assert.equal(key, 'cronjob');
                return {
                    ...defaults,
                    runOnStartup: true,
                    processRetrySleepTime: delay,
                };
            },
        };
        instance.startOnStartup();
        assert.equal(captured.at(-1).delay, delay);
        assert.equal(typeof captured.at(-1).callback, 'function');
    }
    assert.equal(captured.length, 2);
});

test('Native lifecycle ready starts once without keeping startup or drain open', async (t) => {
    const previous = { CONFIG: global.CONFIG, NODICS: global.NODICS, SERVICE: global.SERVICE };
    t.after(() => Object.assign(global, previous));
    let state = 'starting';
    let hooks;
    let completeLookup;
    let creates = 0;
    let starts = 0;
    let stops = 0;
    global.NODICS = { getServerState: () => state };
    global.CONFIG = { get: () => ({ runOnStartup: true }) };
    global.SERVICE = { DefaultRuntimeLifecycleService: { registerContributor(_name, value) { hooks = value; } } };
    const instance = {
        ...service,
        LOG: { error() {}, info() {} },
        createAllJobs() { ++creates; return new Promise(resolve => { completeLookup = resolve; }); },
        getCronJobRuntimeService() {
            return { async startAllJobs() { ++starts; }, async stopAllJobs() { ++stops; } };
        }
    };
    global.SERVICE.DefaultCronJobService = instance;
    await instance.init();
    assert.equal(require('../config/postscripts').startJobsOnStartup(), undefined);
    assert.equal(instance.startupRetry, undefined);
    state = 'started';
    assert.equal(hooks.ready(), undefined);
    const pending = instance.startOnStartup();
    await Promise.resolve();
    assert.equal(creates, 1);
    await hooks.drain();
    completeLookup();
    await pending;
    assert.equal(starts, 0);
    assert.equal(stops, 1);
});

test('fallback poll stops on failed startup and cancels on drain; healthy ready performs creation then start', async (t) => {
    const previous = { CONFIG: global.CONFIG, NODICS: global.NODICS, setTimeout: global.setTimeout, clearTimeout: global.clearTimeout };
    t.after(() => Object.assign(global, previous));
    let state = 'starting';
    const timers = [];
    global.CONFIG = { get: () => ({ runOnStartup: true, processRetrySleepTime: 400 }) };
    global.NODICS = { getServerState: () => state };
    global.setTimeout = (cb, delay) => { const timer = { cb, delay, unref() {} }; timers.push(timer); return timer; };
    global.clearTimeout = timer => { if (timer) timer.cleared = true; };
    const work = [];
    const instance = { ...service, createAllJobs: async () => work.push('create'), getCronJobRuntimeService: () => ({
        async stopAllJobs() { work.push('stop'); }, async startAllJobs() { work.push('start'); }
    }) };
    instance.startOnStartup();
    instance.startOnStartup();
    assert.equal(timers.length, 1);
    state = 'failed';
    timers[0].cb();
    assert.equal(timers.length, 1);
    assert.deepEqual(work, []);
    state = 'starting';
    instance.startOnStartup();
    state = 'started';
    timers[1].cb();
    await instance.startupActivation;
    assert.deepEqual(work, ['create','start']);
    state = 'starting';
    instance.startOnStartup();
    await instance.drainWorkload();
    assert.equal(timers[2].cleared, true);
    timers[2].cb();
    assert.equal(timers.length, 3);
});

test('startup requires Boolean approval and a valid owner timer delay', (t) => {
    const previous = { CONFIG: global.CONFIG, NODICS: global.NODICS, setTimeout: global.setTimeout };
    t.after(() => Object.assign(global, previous));
    const observed = [];
    global.NODICS = { getServerState: () => 'starting' };
    global.setTimeout = (_callback, delay) => { observed.push(delay); return { unref() {} }; };
    for (const runOnStartup of [undefined, false, 'false', 1, 'true']) {
        global.CONFIG = { get: () => ({ runOnStartup }) };
        ({ ...service }).startOnStartup();
    }
    assert.deepEqual(observed, []);
    for (const delay of [false, 0, null, '', 'invalid', 2.5, 2147483648]) {
        global.CONFIG = { get: () => ({ runOnStartup: true, processRetrySleepTime: delay }) };
        assert.throws(() => ({ ...service }).startOnStartup(), /cronjob.processRetrySleepTime/);
    }
    for (const delay of [undefined, '407']) {
        global.CONFIG = { get: () => ({ runOnStartup: true, processRetrySleepTime: delay }) };
        ({ ...service }).startOnStartup();
    }
    assert.deepEqual(observed, [defaults.processRetrySleepTime, 407]);
});
