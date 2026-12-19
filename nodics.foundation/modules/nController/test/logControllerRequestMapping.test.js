/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nController/test/logControllerRequestMapping.test
 * @description Verifies that log level, entity identity and caller scope reach the logging owner through its controller.
 * @layer test
 * @owner nController
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const assert = require('assert');

// @nodics-capability-behavior @nodics-area system
const calls = [];
global.FACADE = {
    DefaultLogFacade: {
        changeLogLevel: function (request) {
            calls.push(request);
            return Promise.resolve({
                code: 'SUC_SYS_00000'
            });
        }
    }
};

const controller = require('../src/controller/log/defaultLogController');

(async function () {
    let request = {
        httpRequest: {
            body: {
                entityName: 'DefaultImportService',
                logLevel: 'debug', durationMs: 30000, requestReason: 'INC-1234'
            }
        }
    };

    let response = await controller.changeLogLevel(request);
    assert.strictEqual(response.code, 'SUC_SYS_00000');
    assert.strictEqual(request.entityName, 'DefaultImportService');
    assert.strictEqual(request.logLevel, 'debug');
    assert.strictEqual(request.durationMs, 30000);
    assert.strictEqual(request.requestReason, 'INC-1234');
    assert.strictEqual(calls.length, 1);
    assert.strictEqual(calls[0], request);

    const callbackFailure = new Error('downstream callback failed');
    let deliveries = 0;
    await assert.rejects(controller.changeLogLevel(request, (error, value) => {
        deliveries++;
        assert.ifError(error);
        assert.strictEqual(value.code, 'SUC_SYS_00000');
        throw callbackFailure;
    }), error => error === callbackFailure);
    assert.strictEqual(deliveries, 1);

    const ownerFailure = new Error('log owner refused');
    FACADE.DefaultLogFacade.changeLogLevel = async () => { throw ownerFailure; };
    await assert.rejects(controller.changeLogLevel(request), error => error === ownerFailure);
    await controller.changeLogLevel(request, (error, value) => {
        deliveries++;
        assert.strictEqual(error, ownerFailure);
        assert.strictEqual(value, undefined);
    });
    assert.strictEqual(deliveries, 2);

    console.log('System log controller request mapping validated');
})().catch((error) => {
    console.error(error);
    process.exit(1);
});
