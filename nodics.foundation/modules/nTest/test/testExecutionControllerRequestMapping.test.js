/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nTest/test/testExecutionControllerRequestMapping.test
 * @description Checks request mapping, scoped facade dispatch and error propagation through the test runner.
 * @layer test
 * @owner nTest
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const assert = require('assert');

// @nodics-capability-behavior @nodics-area system
const calls = [];
global.FACADE = {
    TestExecutionFacade: {
        runUTest: function (input, callback) {
            calls.push({ operation: 'runUTest', input });
            callback(null, { code: 'SUC_TEST_UTEST' });
        },
        runNTest: function (input, callback) {
            calls.push({ operation: 'runNTest', input });
            callback(null, { code: 'SUC_TEST_NTEST' });
        }
    }
};

const controller = require('../src/controller/testExecutionController');

function invoke(operation, requestContext) {
    return new Promise((resolve, reject) => {
        controller[operation](requestContext, (error, success) => {
            if (error) {
                reject(error);
            } else {
                resolve(success);
            }
        });
    });
}

(async function () {
    let requestContext = {
        tenant: 'testTenant',
        entCode: 'testEnterprise',
        ignored: 'shouldNotLeak'
    };

    let uTestResponse = await invoke('runUTest', requestContext);
    let nTestResponse = await invoke('runNTest', requestContext);

    assert.strictEqual(uTestResponse.code, 'SUC_TEST_UTEST');
    assert.strictEqual(nTestResponse.code, 'SUC_TEST_NTEST');
    assert.deepStrictEqual(calls, [{
        operation: 'runUTest',
        input: {
            tenant: 'testTenant',
            entCode: 'testEnterprise'
        }
    }, {
        operation: 'runNTest',
        input: {
            tenant: 'testTenant',
            entCode: 'testEnterprise'
        }
    }]);

    const execution = require('../src/service/testExecutionService');
    const facade = require('../src/facade/testExecutionFacade');
    global.FACADE.TestExecutionFacade = facade;
    const failure = new Error('pool unavailable');
    const observerFailure = new Error('observer failed');
    const owner = { ...execution, LOG: { info() {}, error() {} } };
    global.SERVICE = { TestExecutionService: owner };
    for (const [operation, pool] of [['runUTest', 'executeUTest'], ['runNTest', 'executeNTest']]) {
        owner[pool] = async () => 'finished';
        assert.equal(await controller[operation](requestContext), 'finished');
        let observed = 0;
        await assert.rejects(controller[operation](requestContext, (error, value) => {
            observed++;
            assert.equal(error, null);
            assert.match(value, /Executed successfully/);
            throw observerFailure;
        }), error => error === observerFailure);
        assert.equal(observed, 1);
        owner[pool] = async () => { throw failure; };
        await assert.rejects(controller[operation](requestContext), error => error === failure);
    }
    console.log('System test runner controller request mapping validated');
})().catch((error) => {
    console.error(error);
    process.exit(1);
});
