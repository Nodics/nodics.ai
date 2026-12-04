/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/** @module emsClient/test/retryConfigurationOwnership @description Verifies owner retry timing and overrides using captured callbacks without running jobs or consumers. @owner emsClient @layer test
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const service = require('../src/service/config/defaultEmsClientConfigurationService');
const defaults = require('../config/properties').emsClient;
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
                assert.equal(key, 'emsClient');
                return { ...defaults, processRetrySleepTime: delay };
            },
        };
        instance.registerConsumers();
        assert.equal(captured.at(-1).delay, delay);
        assert.equal(typeof captured.at(-1).callback, 'function');
    }
    assert.equal(captured.length, 2);
});

test('Native ready does not repoll denied assignments and drain owns late provider handles', async t => {
    const previous = { CONFIG: global.CONFIG, NODICS: global.NODICS, SERVICE: global.SERVICE, CLASSES: global.CLASSES };
    t.after(() => Object.assign(global, previous));
    let state = 'starting';
    let canPublish = false;
    let hooks, connected;
    const assigned = { orders: { client: 'kafka', runOnNode: 'node0', enabled: true } };
    global.CONFIG = { get: key => ({ event: { publishAllActive: canPublish }, emsClient: { consumers: assigned }, nodeId: 'node0' })[key] };
    global.NODICS = { getServerState: () => state, getActiveChannel: () => 'active', isNTestRunning: () => false };
    global.CLASSES = { NodicsError: Error };
    const client = { config: { handler: 'Fixture' } };
    let opened = 0, closed = 0;
    global.SERVICE = {
        DefaultRuntimeLifecycleService: { registerContributor(_name, contributor) { hooks = contributor; } },
        Fixture: {
            registerConsumer() { ++opened; return new Promise(resolve => { connected = resolve; }); },
            async closeConsumer() { ++closed; }
        }
    };
    const instance = { ...service, emsClients: { kafka: client }, emsConsumers: {}, LOG: { info() {}, error() {} } };
    await instance.init();
    instance.registerConsumers();
    assert.equal(instance.registrationRetry, undefined);
    state = 'started';
    assert.equal(hooks.ready(), undefined);
    assert.equal(opened, 0);
    assert.equal(instance.registrationRetry, undefined);
    canPublish = true;
    const ready = hooks.ready();
    const repeat = instance.registerConsumer(['orders'], assigned);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(opened, 1);
    const drained = hooks.drain();
    assert.equal(closed, 0);
    connected({});
    await Promise.all([assert.rejects(ready), assert.rejects(repeat)]);
    await drained;
    assert.deepEqual(instance.emsConsumers, {});
    assert.equal(closed, 1);
    await hooks.drain();
    assert.equal(closed, 1);
    assert.equal(instance.registerConsumers(), undefined);
});

require('node:test')('node recovery retains partial queue ownership and only releases confirmed temporary registrations', async () => {
    const assert = require('node:assert/strict');
    const down = require('../src/service/node/defaultEmsNodeDownHandlerService');
    const up = require('../src/service/node/defaultEmsNodeUpHandlerService');
    const process = { nextSuccess() { return true; }, error(_request, _response, error) { throw error; } };
    const node = {};
    const queues = { first: { enabled: true, runOnNode: 'peer' }, second: { enabled: true, runOnNode: 'peer' },
        local: { enabled: true, runOnNode: 'here' }, disabled: { enabled: false, runOnNode: 'peer' } };
    const saved = new Map(['NODICS', 'CONFIG', 'SERVICE', 'CLASSES'].map(name => [name, Object.getOwnPropertyDescriptor(global, name)]));
    const failed = new Error('queue unavailable');
    let refuseOpen = true, refuseClose = true, opened = 0;
    const owner = {
        emsPublishers: { local: { config: queues.local } }, emsConsumers: {},
        async configurePublisher([name], policies) {
            if (name === 'second' && refuseOpen) throw failed;
            opened++; this.emsPublishers[name] = { config: policies[name] };
        },
        async closeConsumers() { return { success: true, code: 'SUC_SYS_00000' }; },
        async closePublishers(names) {
            assert.deepEqual(names, ['first']);
            if (refuseClose) return { success: false, code: 'ERR_EMS_00000', failed: [failed] };
            for (const name of names) delete this.emsPublishers[name];
            return { success: true, code: 'SUC_SYS_00000', failed: [] };
        }
    };
    try {
        global.NODICS = { getModule: () => ({ nms: { nodes: { peer: node } } }) };
        global.CONFIG = { get: key => key === 'nodeId' ? 'here' : { publishers: queues } };
        global.SERVICE = { DefaultEmsClientConfigurationService: owner };
        global.CLASSES = { NodicsError: Error };
        const event = { moduleName: 'messaging', remoteNode: 'peer' };
        await assert.rejects(down.handleResponsibilities(event, {}, process), error => error === failed);
        assert.deepEqual(node.remoteData.publishers, ['first']);
        refuseOpen = false;
        await down.handleResponsibilities(event, {}, process);
        assert.equal(opened, 2);
        assert.deepEqual(node.remoteData.publishers, ['first', 'second']);
        owner.emsPublishers.second = { config: queues.local };
        event.remoteData = node.remoteData;
        await assert.rejects(up.shutdownResponsibilities(event, {}, process));
        assert.deepEqual(node.remoteData.publishers, ['first', 'second']);
        refuseClose = false;
        await up.shutdownResponsibilities(event, {}, process);
        assert.deepEqual(Object.keys(owner.emsPublishers).sort(), ['local', 'second']);
    } finally {
        for (const [name, descriptor] of saved) {
            if (descriptor) Object.defineProperty(global, name, descriptor);
            else delete global[name];
        }
    }
});
