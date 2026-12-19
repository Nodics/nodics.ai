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

/**
 * @module order/test/orderCustomerApiContract
 * @description Verifies customer Order read APIs stay Order-owned and customer-scoped.
 * @layer test
 * @owner order
 * @override Extend the order test fixtures and expectations when this owner contract changes.
 */

const routers = require('../src/router/routers');
const controller = require('../src/controller/defaultOrderCustomerController');
const facade = require('../src/facade/defaultOrderCustomerFacade');
const service = require('../src/service/defaultOrderOperationService');

let calls;

function installGlobals() {
    calls = [];
    delete global.CLASSES;
    global.FACADE = { DefaultOrderCustomerFacade: facade,
        DefaultCartCustomerFacade: require('../../cart/src/facade/defaultCartCustomerFacade') };
    global.CONFIG = { get: key => key === 'cart' ? require('../../cart/config/properties').cart : undefined };
    global.SERVICE = {
        DefaultSecuredRequestPipelineService: { getGrantedPermissions: () => ['commerce.order.own.read'],
            isPermissionGranted: (permission, granted) => granted.includes(permission) },
        DefaultModuleService: { invokeModule: async () => ({ contractVersion: 1, tenant: 'default', enterpriseCode: 'market',
            customer: { code: 'customer-1', loginId: 'customer-1' } }) },
        DefaultOrderOperationService: service,
        DefaultCommerceOrderService: {
            get: async request => {
                calls.push({ service: 'order', request });
                return { result: [
                    { code: 'order-1', tenant: request.tenant, ownerId: 'customer-1', cartCode: 'cart-1', status: 'PLACED', revision: 0, currency: 'USD', totalAmount: '141.00', correlationId: 'corr-1' },
                    { code: 'order-2', tenant: request.tenant, ownerId: 'customer-2', cartCode: 'cart-2', status: 'PLACED', revision: 0, currency: 'USD', totalAmount: '50.00', correlationId: 'corr-2' }
                ].filter(item => item.ownerId === request.query.ownerId && (!request.query.code || item.code === request.query.code)) };
            }
        },
        DefaultCommerceOrderEntryService: {
            get: async request => {
                calls.push({ service: 'entry', request });
                return { result: [{ code: 'order-1:entry-1', tenant: request.tenant, ownerId: request.query.ownerId, orderCode: request.query.orderCode, productCode: 'agoraLinenWrapDress', quantity: '1', status: 'PLACED' }] };
            }
        },
        DefaultOrderLifecycleRequestService: {
            get: async request => {
                calls.push({ service: 'lifecycle', request });
                return { result: [{ code: 'order-1:CANCELLATION', tenant: request.tenant, ownerId: request.query.ownerId, orderCode: request.query.orderCode, requestType: 'CANCELLATION', status: 'SUBMITTED' }] };
            }
        }
    };
}

test.beforeEach(installGlobals);

test('registered Order lifecycle and dispute routes retain distinct dispatch identities', t => {
    const names = ['_', 'NODICS', 'CONFIG', 'SERVICE'];
    const previous = Object.fromEntries(names.map(key => [key, global[key]]));
    t.after(() => { for (const key of names) {
        if (previous[key] === undefined) delete global[key]; else global[key] = previous[key];
    } });
    global._ = require('lodash');
    const registry = new Map(), bindings = [];
    global.CONFIG = { get: () => ({ options: { contextRoot: 'nodics' } }) };
    global.NODICS = { addRouter: (name, definition) => registry.set(name, definition), getRouter: name => registry.get(name) };
    const operation = require('../../../../../../nodics.foundation/modules/nRouter/src/service/router/defaultRouterOperationService');
    const builder = require('../../../../../../nodics.foundation/modules/nRouter/src/service/router/defaultRouterService');
    let dispatched;
    global.SERVICE = {
        DefaultRouterOperationService: Object.fromEntries(['get', 'post'].map(method => [method, (_router, definition) => bindings.push(definition)])),
        DefaultLoggerService: { isSensitiveRequest: () => false },
        DefaultRequestHandlerService: { startRequestHandler: (_request, _response, definition) => { dispatched = definition; } },
    };
    for (const group of Object.values(routers.order)) for (const [routerName, routerDef] of Object.entries(group)) {
        builder.prepareRouter({ routerName, routerDef, urlPrefix: 'order', moduleName: 'order', moduleRouter: {} });
    }
    assert.equal(registry.size, bindings.length, 'Every Order route needs a unique flattened registration identity');
    for (const [key, controllerName, method] of [
        ['/orders/:orderCode/lifecycle', 'DefaultOrderLifecycleController', 'post'],
        ['/orders/:orderCode/lifecycle', 'DefaultOrderLifecycleController', 'get'],
        ['/orders/:code/disputes', 'DefaultOrderDisputeController', 'post'],
        ['/orders/:code/disputes', 'DefaultOrderDisputeController', 'get'],
    ]) {
        const bound = bindings.find(row => row.key === key && row.method === method);
        operation.bindOperation({}, {}, bound);
        assert.equal(dispatched.controller, controllerName);
        assert.equal(dispatched.key, key);
        assert.equal(dispatched.secured, true);
        assert.equal(dispatched.authTokenTypes[0], 'access');
    }
});

test('Order customer routes expose customer-owned order read without catalog lifecycle leakage', () => {
    assert.equal(routers.order.customer.read.key, '/orders/:orderCode');
    assert.equal(routers.order.customer.read.controller, 'DefaultOrderCustomerController');
    assert.equal(routers.order.customer.read.permission, 'commerce.order.own.read');
    assert.equal(routers.order.customer.listOwnOrders.key, '/orders');
    assert(!routers.order.customer.read.key.includes('/catalog'));
});

function signed() { return { authorization: 'Bearer customer', authData: { tenant: 'default', enterpriseCode: 'market',
    principalId: 'customer-1', loginId: 'customer-1', principalType: 'customer', tokenType: 'access' } }; }

test('Order customer API returns order detail with entries and lifecycle for authenticated owner', async () => {
    const response = await controller.read({ ...signed(), httpRequest: { params: { orderCode: 'order-1' } } });
    assert.equal(response.data.order.code, 'order-1');
    assert.equal(response.data.entries[0].productCode, 'agoraLinenWrapDress');
    assert.equal(response.data.lifecycle[0].requestType, 'CANCELLATION');
    assert(calls.every(call => call.request.query.ownerId === 'customer-1'));
    assert(calls.every(call => call.request.authData.groups.includes('serviceAccountUserGroup')));
    assert(calls.every(call => call.request.authData.userGroups.includes('serviceAccountUserGroup')));
});

test('Order customer API rejects missing authenticated owner and non-owned orders', async () => {
    await assert.rejects(() => controller.read({ httpRequest: { params: { orderCode: 'order-1' } } }), /participant authority/);
    await assert.rejects(() => controller.read({ ...signed(), httpRequest: { params: { orderCode: 'order-2' } } }), /Customer Order not found/);
});

test('Order customer API maps non-owned order reads to access denied when Nodics errors are available', async () => {
    global.CLASSES = {
        NodicsError: class NodicsError extends Error {
            constructor(code, message) {
                super(message);
                this.code = code;
            }
        }
    };

    await assert.rejects(
        () => controller.read({ ...signed(), httpRequest: { params: { orderCode: 'order-2' } } }),
        error => error.code === 'ERR_AUTH_00003'
    );
});


test('generated Order reads use exact detail, requested list size, and complete child pages in the retained merchant scope', async () => {
    const customer = { tenant: 'dedicated', ownerId: 'buyer', enterpriseCode: 'buyer-enterprise',
        authData: { tenant: 'dedicated', principalId: 'actor', enterpriseCode: 'buyer-enterprise' } };
    const order = { tenant: customer.tenant, ownerId: customer.ownerId, enterpriseCode: 'merchant', code: 'selected' };
    const requests = [];
    function reader(rows, exact) {
        return { get: async input => {
            requests.push(input);
            const { pageSize, pageNumber } = input.searchOptions;
            assert.equal(input.tenant, customer.tenant);
            assert.equal(input.query.ownerId, customer.ownerId);
            assert.equal(Object.hasOwn(input, 'pageSize'), false);
            if (exact) assert.deepEqual(input.searchOptions.sort, { code: 1 });
            return { result: rows.slice((pageNumber - 1) * pageSize, pageNumber * pageSize), count: rows.length };
        } };
    }
    const child = n => ({ code: 'entry-' + n, tenant: customer.tenant, ownerId: customer.ownerId,
        orderCode: order.code, enterpriseCode: order.enterpriseCode });
    SERVICE.DefaultCommerceOrderService = reader([order], false);
    SERVICE.DefaultCommerceOrderEntryService = reader(Array.from({ length: 501 }, (_, i) => child(i)), true);
    SERVICE.DefaultOrderLifecycleRequestService = reader(Array.from({ length: 101 }, (_, i) => child(i)), true);
    const result = await service.read({ ...customer, orderCode: order.code });
    assert.deepEqual(requests.map(i => [i.searchOptions.pageSize, i.searchOptions.pageNumber]), [[2,1],[500,1],[500,2],[100,1],[100,2]]);
    assert.equal(result.entries.length, 501); assert.equal(result.lifecycle.length, 101);
    assert.ok(requests.slice(1).every(input => input.query.enterpriseCode === order.enterpriseCode));
    assert.equal(customer.authData.enterpriseCode, 'buyer-enterprise');
    requests.length = 0;
    await service.orders({ ...customer, query: { limit: 31 } });
    assert.equal(requests[0].searchOptions.pageSize, 31);
    for (const limit of ['invalid', NaN, {}, Infinity, 1.5]) await assert.rejects(service.orders({ ...customer, query:{ limit } }));
    for (const response of [{ result: [{ ...order, code:'wrong' }] }, { result:[order, order], count:2 },
        { result:[order], count:2 }, { result:[order], success:false }]) {
        SERVICE.DefaultCommerceOrderService = { get: async () => response };
        await assert.rejects(service.read({ ...customer, orderCode: order.code }), /not found/);
    }
    SERVICE.DefaultCommerceOrderEntryService = { get: async () => ({ result: Array.from({ length: 500 }, (_, i) => child(i)) }) };
    await assert.rejects(service.entries({ ...customer, enterpriseCode: order.enterpriseCode }, order.code), /not found/);
    SERVICE.DefaultCommerceOrderEntryService = { get: async () => ({ result: [child(1)], count: 2 }) };
    await assert.rejects(service.entries({ ...customer, enterpriseCode: order.enterpriseCode }, order.code), /not found/);
});

test('restricted Order history exposes only the original shopper and physical Store', async t => {
    const previous = SERVICE.DefaultCommerceOrderService;
    t.after(() => { SERVICE.DefaultCommerceOrderService = previous; });
    const ownerRef = { module: 'profile', schema: 'customer', code: 'buyer' };
    const scope = require('node:crypto').createHash('sha256')
        .update(JSON.stringify(['dedicated', 'buyer-enterprise', 'shop'])).digest('hex').slice(0, 32);
    const request = { tenant: 'dedicated', participantEnterpriseCode: 'buyer-enterprise', ownerRef,
        ownerId: 'buyer', authData: { principalType: 'customer', accessRestriction: { purpose: 'PHYSICAL_PURCHASE', scope } } };
    const order = (code, storeCode) => ({ code, tenant: 'dedicated', ownerId: 'buyer', enterpriseCode: 'merchant',
        shippingMethod: 'pickup', deliveryReference: 'pickup-ref',
        evidence: { ownerRef, participantEnterpriseCode: 'buyer-enterprise', storeCode,
            merchantScope: { storeCode, enterpriseCode: 'merchant' } } });
    const rows = [order('own', 'shop'), order('foreign', 'another'), { ...order('digital', 'shop'), shippingMethod: undefined }];
    SERVICE.DefaultCommerceOrderService = { get: async ({ query }) => ({
        result: rows.filter(row => !query.code || row.code === query.code) }) };
    assert.deepEqual((await service.orders(request)).map(row => row.code), ['own']);
    await assert.rejects(service.read({ ...request, orderCode: 'foreign' }));
    assert.equal((await service.orders({ ...request, authData: {} })).length, 3);
});
