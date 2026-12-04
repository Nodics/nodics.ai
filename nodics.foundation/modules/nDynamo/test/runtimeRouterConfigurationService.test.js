/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module dynamo/test/runtimeRouterConfigurationService.test
 * @description Checks router configuration registration and update events against the effective route definitions.
 * @layer test
 * @owner dynamo
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const assert = require('assert');

global.CONFIG = {
    get: function (name) {
        if (name === 'defaultPageSize') return 10;
        return 'default';
    }
};

global.CLASSES = {
    NodicsError: class NodicsError extends Error {
        constructor(code, message) {
            super(message || code);
            this.code = code;
        }
    }
};

let rawRouters = {
    profile: {
        users: {
            getUser: {
                key: '/users/:id',
                method: 'GET',
                controller: 'DefaultUserController',
                operation: 'getUser'
            }
        }
    }
};
let registeredRouters;

global.SERVICE = {
    DefaultFilesLoaderService: {
        mergeRuntimeRouterFiles: function (frameworkFile, runtimeFile) {
            return Object.assign({}, frameworkFile, runtimeFile);
        }
    },
    DefaultRouterConfigurationService: {
        getRawRouters: function () {
            return rawRouters;
        },
        setRawRouters: function (routers) {
            rawRouters = routers;
        }
    },
    DefaultRouterService: {
        registerRouter: function (routers) {
            registeredRouters = routers;
            return Promise.resolve(true);
        }
    }
};

const service = require('../src/service/router/defaultRouterConfigurationService');
service.LOG = {
    warn: function () {},
    error: function () {}
};
service.get = function () {
    return Promise.resolve({
        code: 'SUC_FIND_00000', count: 2,
        result: [{
            moduleName: 'profile',
            groupName: 'users',
            code: 'runtimeUser',
            key: '/runtime/users/:id',
            method: 'GET',
            controller: 'RuntimeUserController',
            operation: 'getUser'
        }, {
            moduleName: 'catalog',
            code: 'runtimeProduct',
            key: '/runtime/products/:id',
            method: 'GET',
            controller: 'RuntimeProductController',
            operation: 'getProduct'
        }]
    });
};

service.prepareRuntimeRouterRegistry([{
    moduleName: 'profile',
    groupName: 'users',
    code: 'runtimeUser'
}, {
    moduleName: 'catalog',
    code: 'runtimeProduct'
}]);

service.registerRoutersFromDatabase({ tenant: 'default' }).then(success => {
    assert.strictEqual(success.count, 2);
    assert.strictEqual(rawRouters.profile.users.runtimeUser.controller, 'RuntimeUserController');
    assert.strictEqual(rawRouters.catalog.runtime.runtimeProduct.controller, 'RuntimeProductController');
    assert.strictEqual(registeredRouters.profile.users.runtimeUser.key, '/runtime/users/:id');
    assert.strictEqual(registeredRouters.catalog.runtime.runtimeProduct.key, '/runtime/products/:id');
    console.log('Runtime router configuration service validated');
}).then(async () => {
    const rows = ['a', 'b', 'c'].map(code => ({ moduleName: 'catalog', code, key: '/' + code, method: 'GET' }));
    const source = { ...service, async get(page) {
        assert.equal(page.tenant, 'default');
        assert.equal(page.options.skipItemCache, true);
        const found = rows.filter(row => !page.query.code || row.code === page.query.code);
        const offset = (page.searchOptions.pageNumber - 1) * page.searchOptions.pageSize;
        return { code: 'SUC_FIND_00000', count: found.length, result: found.slice(offset, offset + page.searchOptions.pageSize) };
    } };
    CONFIG.get = name => name === 'defaultPageSize' ? 2 : 'default';
    assert.equal((await source.registerRoutersFromDatabase({ tenant: 'default' })).count, 3);
    const event = { tenant: 'default', sourceName: 'dynamo', target: 'dynamo', event: 'routerConfigurationUpdated',
        data: { schemaName: 'routerConfiguration', propertyName: 'code', models: ['b', 'c'] } };
    await source.routerUpdateEventHandler({ event, tenant: 'default' });
    assert.deepEqual(Object.keys(registeredRouters.catalog.runtime), ['b', 'c']);
    const previous = rawRouters;
    await assert.rejects(source.routerUpdateEventHandler({ event, tenant: 'other' }));
    await assert.rejects(source.routerUpdateEventHandler({ event: { ...event, data: { ...event.data, models: [] } } }));
    await assert.rejects(source.registerRoutersFromDatabase({ tenant: 'default', query: { code: 'absent' } }));
    for (const bad of [
        { code: 'ERR_FIND_00001', count: 0, result: [] },
        { code: 'SUC_FIND_00000', count: 2, result: [rows[0]] },
        { code: 'SUC_FIND_00000', count: 1, totalCount: 0, result: [rows[0]] },
        { code: 'SUC_FIND_00000', count: 1, result: [{ ...rows[0], tenant: 'other' }] },
        { code: 'SUC_FIND_00000', count: 2, result: [rows[0], rows[0]] }
    ]) {
        await assert.rejects(source.registerRoutersFromDatabase.call({ ...source, get: async () => bad }, { tenant: 'default' }));
    }
    assert.strictEqual(rawRouters, previous);
    assert.deepEqual(Object.keys(registeredRouters.catalog.runtime), ['b', 'c']);
    SERVICE.DefaultRouterService.registerRouter = async () => { throw new Error('registration failed'); };
    await assert.rejects(source.registerRoutersFromDatabase({ tenant: 'default' }), /registration failed/);
    assert.strictEqual(rawRouters, previous);
}).catch(error => {
    console.error(error);
    process.exit(1);
});
