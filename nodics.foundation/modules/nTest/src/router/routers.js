/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nTest/router/routers
 * @description Contributes secured test execution routes to the system API when nTest is active.
 * @layer router
 * @owner nTest
 * @override Project modules may add later routes for governed test execution.
 */
module.exports = {
    system: {
        testRunner: {
            runAllUTest: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'system.test.unit.run',
                apiExposure: 'testExecution',
                key: '/test/runUTest',
                method: 'POST',
                controller: 'TestExecutionController',
                operation: 'runUTest',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                }
            },
            runAllNTest: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'system.test.nodics.run',
                apiExposure: 'testExecution',
                key: '/test/runNTest',
                method: 'POST',
                controller: 'TestExecutionController',
                operation: 'runNTest',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                }
            }
        },
    }
};
