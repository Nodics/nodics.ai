/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nDynamo/test/classConfigurationServiceContract.test
 * @description Validates persisted and runtime class configuration behavior for dynamic Nodics service classes.
 * @layer test
 * @owner dynamo
 * @override Projects may add focused dynamic-class fixtures beside this test while preserving class configuration contracts.
 */
const assert = require('assert');
const service = require('../src/service/class/defaultClassConfigurationService');

if (!String.prototype.toUpperCaseFirstChar) {
    Object.defineProperty(String.prototype, 'toUpperCaseFirstChar', {
        /**
         * Executes value behavior.
         *
         * @returns {*} Method result.
         */
        value: function () {
            return this.charAt(0).toUpperCase() + this.slice(1);
        }
    });
}

class NodicsError extends Error {
    constructor(code, message) {
        super(message || String(code));
        this.code = code;
    }
}

function resetGlobals() {
    global.CONFIG = {
        /**
         * Retrieves  information.
         *
         * @param {*} key Method input.
         * @returns {*} Method result.
         */
        get: function (key) {
            return { defaultTenant: 'default', defaultPageSize: 1 }[key];
        }
    };
    global.CLASSES = {
        NodicsError: NodicsError
    };
    global.SERVICE = {
        DefaultClassConfigurationService: service
    };
    service.LOG = {
        /**
         * Records debug output for the test fixture.
         *
         * @returns {*} Method result.
         */
        debug: function () { },
        /**
         * Records warn output for the test fixture.
         *
         * @returns {*} Method result.
         */
        warn: function () { },
        /**
         * Records error output for the test fixture.
         *
         * @returns {*} Method result.
         */
        error: function () { }
    };
}

function setPersistedBody(body) {
    service.get = function () {
        if (!body) {
            return Promise.resolve({ code: 'SUC_FIND_00000', result: [], count: 0 });
        }
        return Promise.resolve({
            code: 'SUC_FIND_00000', count: 1,
            result: [{
                code: 'defaultDynamicClassService',
                type: 'SERVICE',
                body: Buffer.from(body, 'utf8')
            }]
        });
    };
}

async function run() {
    resetGlobals();
    setPersistedBody('module.exports = { ping: function () { return "pong"; } };');
    const classBody = await service.getClass({ className: 'defaultDynamicClassService' });
    assert.equal(classBody, 'module.exports = { ping: function () { return "pong"; } };');

    resetGlobals();
    setPersistedBody(null);
    const missingBody = await service.getClass({ className: 'defaultDynamicClassService' });
    assert.strictEqual(missingBody, 'No data found for class: defaultDynamicClassService');

    resetGlobals();
    global.SERVICE.DefaultDynamicClassService = {
        status: 'ready',
        /**
         * Executes ping behavior.
         *
         * @returns {*} Method result.
         */
        ping: function () {
            return 'pong';
        }
    };
    const snapshot = await service.getSnapshot({
        type: 'SERVICE',
        className: 'defaultDynamicClassService'
    });
    assert(snapshot.includes('Nodics - Enterprice Micro-Services Management Framework'));
    assert(snapshot.includes('module.exports = '));
    assert(snapshot.includes('ping: function'));
    assert(snapshot.includes("status: 'ready'"));

    resetGlobals();
    setPersistedBody(null);
    let writes = 0;
    service.save = async () => { writes++; };
    const denied = error => error.code === 'ERR_AUTH_00003';
    await assert.rejects(service.finalizeClass('sampleClass', '{}'), denied);
    await assert.rejects(service.updateClass({ className: 'sampleClass', type: 'SERVICE', body: '{}' }), denied);
    assert.equal(writes, 0);
    const guards = require('../src/interceptors/interceptors');
    const owner = require('../src/service/interceptors/defaultClassConfigurationSaveInterceptorService');
    for (const operation of ['Save', 'Update', 'Remove']) {
        const guard = guards['protectClass' + operation];
        assert.equal(guard.item, 'classConfiguration');
        assert.equal(guard.trigger, 'pre' + operation);
        assert.equal(guard.active, true);
        await assert.rejects(owner[guard.handler.split('.')[1]]({}), denied);
    }

    resetGlobals();
    let dispatches = 0;
    global.SERVICE.DefaultDynamicClassService = { ping() { dispatches++; } };
    await assert.rejects(service.executeClass({ body: {
        type: 'SERVICE', className: 'defaultDynamicClassService', operationName: 'ping'
    } }), error => error.code === 'ERR_AUTH_00003');
    assert.equal(dispatches, 0);
    let reads = 0;
    service.get = async () => { reads++; return { result: [] }; };
    await assert.rejects(service.updateClass({ type: 'UNKNOWN', className: 'sampleClass' }),
        error => error.code === 'ERR_SYS_00001');
    await assert.rejects(service.getSnapshot({ type: 'UNKNOWN', className: 'sampleClass' }),
        error => error.code === 'ERR_SYS_00001');
    for (const event of [{}, { data: { models: [] } }, { data: { models: [''] } }]) {
        await assert.rejects(service.classUpdateEventHandler({ event }),
            error => error.code === 'ERR_SYS_00001');
    }
    assert.equal(reads, 0);
    service.get = async () => ({ result: [{ code: 'sampleClass', type: 'UNKNOWN', active: true }] });
    await assert.rejects(service.loadPersistedClasses(), error => error.code === 'ERR_SYS_00001');
    const deactivated = { code: 'sampleClass', type: 'SERVICE', active: false };
    let read;
    service.get = async query => { read = query; return { code: 'SUC_FIND_00000', count: 1, result: [deactivated] }; };
    await assert.rejects(service.loadPersistedClasses(), error => error.code === 'ERR_SYS_00001');
    assert.deepEqual(read, { tenant: 'default', query: { active: true }, options: { skipItemCache: true },
        searchOptions: { pageNumber: 1, pageSize: 1, sort: { code: 1 } } });
    await assert.rejects(service.classUpdateEventHandler({ event: { data: { models: ['sampleClass'] } } }),
        error => error.code === 'ERR_SYS_00001');
    assert.deepEqual(read, { tenant: 'default', query: { active: true, code: { $in: ['sampleClass'] } },
        options: { skipItemCache: true }, searchOptions: { pageNumber: 1, pageSize: 1 } });
    const failed = new Error('original read failure');
    service.get = async () => { throw failed; };
    await assert.rejects(service.loadPersistedClasses(), error => error === failed);
    for (const response of [
        { code: 'ERR_DBS_00000', result: [] },
        { code: 'SUC_RES_00001', result: [] },
        { code: 'SUC_FIND_00000', acknowledged: false, result: [] },
        { code: 'SUC_FIND_00000', failed: true, result: [] },
        { error: 'read failed', result: [] },
        { success: false, result: [] },
        { result: {} },
        { result: [{ code: 'sampleClass', tenant: 'anotherTenant' }] },
        { result: [{ code: 'sampleClass' }, { code: 'sampleClass' }] }
    ]) {
        service.get = async () => response;
        await assert.rejects(service.loadPersistedClasses(), error => error.code === 'ERR_SYS_00001');
    }
    service.get = async () => ({ result: [{ code: 'wrongClass' }] });
    await assert.rejects(service.getClass({ className: 'sampleClass' }), error => error.code === 'ERR_SYS_00001');
    const pages = [];
    const first = { code: 'sampleClass', type: 'SERVICE', active: true, body: Buffer.from('module.exports = {};') };
    service.get = async input => {
        pages.push(input.searchOptions.pageNumber);
        return input.searchOptions.pageNumber === 1 ? { code: 'SUC_FIND_00000', count: 2, result: [first] } :
            { code: 'SUC_SAVE_00000', result: [] };
    };
    await assert.rejects(service.loadPersistedClasses(), error => error.code === 'ERR_SYS_00001');
    assert.deepEqual(pages, [1, 2]);
    assert.equal(Object.hasOwn(SERVICE, 'SampleClass'), false);
    // No persisted bytes are decoded during restoration or delayed event handling.
    const trusted = Object.freeze({ revision: 'module' });
    SERVICE.SampleClass = trusted;
    service.get = async () => ({ code: 'SUC_FIND_00000', count: 1,
        result: [{ ...first, body: { toString() { throw new Error('Unexpected source read'); } } }] });
    assert.equal(await service.loadPersistedClasses(), true);
    await assert.rejects(service.classUpdateEventHandler({ event: { data: { models: ['sampleClass'] } } }), denied);
    assert.equal(SERVICE.SampleClass, trusted);
    delete SERVICE.SampleClass;
    assert.equal(await service.loadPersistedClasses(), true);
    assert.equal(Object.hasOwn(SERVICE, 'SampleClass'), false);
    service.get = async () => ({ code: 'SUC_FIND_00000', count: 0, result: [] });
    assert.equal(await service.loadPersistedClasses(), true);
    delete service.get;
    assert.equal(await service.loadPersistedClasses(), true);

}

run().then(() => {
    console.log('Dynamo class configuration service contract validated');
}).catch(error => {
    console.error(error);
    process.exit(1);
});
