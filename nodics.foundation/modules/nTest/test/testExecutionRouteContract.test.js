/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nTest/test/testExecutionRouteContract
 * @description Checks selected-owner registration on the system API and independent exposure and permission requirements.
 * @layer test
 * @owner nTest
 * @override Exercise project-specific test routes against the selected loader and receiver exposure policy.
 */
const assert = require('node:assert/strict');
const path = require('node:path');
const test = require('node:test');
const loader = require('../../nConfig/src/service/defaultFilesLoaderService');
const pipeline = require('../../nRouter/src/service/request/defaultRequestHandlerPipelineService');
const { assertRouteContracts } = require('../../nRouter/test/routerContractTestUtils');
const ownerDefaults = require('../config/properties').apiExposure;
const controller = require('../src/controller/testExecutionController');

test('test routes require the active nTest owner and preserve exact system permissions and receiver admission', (t) => {
    const home = path.resolve(__dirname, '../..');
    const active = new Map();
    const previousNodics = global.NODICS;
    const previousConfig = global.CONFIG;
    t.after(() => {
        global.NODICS = previousNodics;
        global.CONFIG = previousConfig;
    });
    global.NODICS = { getIndexedModules: () => active, getNodicsHome: () => home };
    let exposure = { categories: { testExecution: { enabled: true } } };
    global.CONFIG = { get: key => key === 'apiExposure' ? exposure : undefined };
    const files = Object.assign(Object.create(loader), { LOG: { debug() {} } });
    active.set('nSystem', { name: 'nSystem', path: path.join(home, 'nSystem') });
    assert.equal(files.loadRouterFiles('/src/router/routers.js').system.testRunner, undefined);

    active.set('nTest', { name: 'nTest', path: path.join(home, 'nTest') });
    const group = files.loadRouterFiles('/src/router/routers.js').system.testRunner;
    const expected = [
        { key: '/test/runUTest', operation: 'runUTest', permission: 'system.test.unit.run' },
        { key: '/test/runNTest', operation: 'runNTest', permission: 'system.test.nodics.run' }
    ];
    const routes = assertRouteContracts(group, expected.map(route => ({
        ...route, method: 'POST', controller: 'TestExecutionController', secured: true
    })));
    assert.equal(routes.length, 2);
    for (const route of routes) {
        assert.deepEqual(route.accessGroups, ['userGroup']);
        assert.equal(typeof controller[route.operation], 'function');
        assert.equal(route.apiExposure, 'testExecution');
        assert.equal(Object.hasOwn(route.help, 'url'), false);
        for (const [configuration, allowed] of [
            [ownerDefaults, false],
            [{ categories: { testExecution: { enabled: true } } }, true],
            [{ default: { enabled: true }, categories: { testExecution: { enabled: false } } }, false]
        ]) {
            exposure = configuration;
            assert.equal(pipeline.isApiExposureEnabled(pipeline.getApiExposureCategory(route)), allowed);
        }
    }
});
