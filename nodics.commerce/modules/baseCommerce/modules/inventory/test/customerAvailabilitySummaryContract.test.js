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
 * @module inventory/test/customerAvailabilitySummaryContract
 * @description Verifies customer-safe availability summaries retain Inventory authority and hide stock
 *   internals.
 * @layer test
 * @owner inventory
 * @override Extend the inventory test fixtures and expectations when this owner contract changes.
 */

const properties = require('../config/properties');
const summary = require('../src/service/defaultCustomerAvailabilitySummaryService');
const sourcing = require('../src/service/defaultInventorySourcingService');

const balances = [
    { tenant: 'default', enterpriseCode: 'enterprise-a', warehouseCode: 'main', sku: 'SKU-1', available: '3', priority: 1, revision: 7 },
    { tenant: 'default', enterpriseCode: 'enterprise-a', warehouseCode: 'main', sku: 'SKU-2', available: '0', priority: 1, revision: 3 },
    { tenant: 'default', enterpriseCode: 'enterprise-b', warehouseCode: 'other-enterprise', sku: 'SKU-1', available: '99', priority: 1, revision: 1 },
    { tenant: 'other', enterpriseCode: 'enterprise-a', warehouseCode: 'other', sku: 'SKU-1', available: '99', priority: 1, revision: 1 }
];
let balanceRequests;

test.beforeEach(() => {
    global.UTILS = require('../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils');
    balanceRequests = [];
    global.CONFIG = { get: key => key === 'inventory' ? properties.inventory : undefined };
    global.SERVICE = {
        DefaultCustomerAvailabilitySummaryService: summary,
        DefaultInventorySourcingService: sourcing,
        DefaultInventoryBalanceService: { get: async request => { balanceRequests.push(request); return { result: balances }; } }
    };
});

test('the routed tenant may decline its public summary without a generated read', async () => {
    const get = CONFIG.get, scoped = { ...properties.inventory, customerSummary: { ...properties.inventory.customerSummary, enabled: false } };
    CONFIG.get = (key, tenant) => key === 'inventory' && tenant === 'dedicated' ? scoped : get(key);
    const result = await summary.summarize({ tenant: 'dedicated', enterpriseCode: 'enterprise-a', products: [{ productCode: 'sampleProduct', skus: ['SKU-1'] }] });
    assert.deepEqual(result, {});
    assert.equal(balanceRequests.length, 0);
});

test('customer availability summary exposes status only and hides SKU warehouse and quantity by default', async () => {
    let result = await summary.summarize({
        tenant: 'default',
        enterpriseCode: 'enterprise-a',
        products: [{ productCode: 'sampleProduct', skus: ['SKU-1', 'SKU-2'] }],
        authData: { groups: ['customerUserGroup'] }
    });

    assert.deepEqual(result.sampleProduct, { available: true, status: 'IN_STOCK' });
    assert.equal(result.sampleProduct.sku, undefined);
    assert.equal(result.sampleProduct.warehouseCode, undefined);
    assert.equal(result.sampleProduct.availableQuantity, undefined);
    assert.deepEqual(balanceRequests[0].authData.groups, ['serviceAccountUserGroup']);
    assert.equal(balanceRequests[0].authData.enterpriseCode, 'enterprise-a');
    assert.equal(balanceRequests[0].query.enterpriseCode, 'enterprise-a');
    assert.deepEqual(balanceRequests[0].query.sku, { $in: ['SKU-1', 'SKU-2'] });
});

test('customer availability summary returns out of stock when no SKU can be sourced', async () => {
    let result = await summary.summarize({
        tenant: 'default',
        enterpriseCode: 'enterprise-a',
        products: [{ productCode: 'unavailableProduct', skus: ['SKU-2'] }]
    });

    assert.deepEqual(result.unavailableProduct, { available: false, status: 'OUT_OF_STOCK' });
});

test('customer availability summary fails open when generated inventory service is unavailable', async () => {
    global.SERVICE = {
        DefaultCustomerAvailabilitySummaryService: summary,
        DefaultInventorySourcingService: sourcing
    };

    let result = await summary.summarize({ tenant: 'default', products: [{ productCode: 'sampleProduct', skus: ['SKU-1'] }] });

    assert.deepEqual(result, {});
});

test('customer summary honors its owner bound and rejects an invalid active limit', async () => {
    const inputs = [{"productCode": "a", "skus": ["x"]}, {"productCode": "b", "skus": ["y"]}];
    let settings = { ...properties.inventory.customerSummary, maximumProductsPerRequest: 1 };
    global.CONFIG = { get: key => key === 'inventory' ? { customerSummary: settings } : undefined };
    assert.equal(summary.products(inputs).length, 1);
    for (const invalid of [0, -1, undefined, 1.5, 'unbounded']) {
        settings.maximumProductsPerRequest = invalid;
        assert.throws(() => summary.products(inputs), /product limit/);
    }
    settings = { enabled: false };
    assert.deepEqual(await summary.summarize({ tenant: 'default' }), {});
});

test('quantity disclosure sums exact positive balances and omits zero or negative stock', async () => {
    const stock = [{ warehouseCode: 'one', available: '9007199254740993.1' }, { warehouseCode: 'two', available: '0.02' },
        { warehouseCode: 'empty', available: '0.0' }, { warehouseCode: 'negative', available: '-1' }]
        .map(item => ({ ...item, tenant: 'default', enterpriseCode: 'enterprise-a', sku: 'SKU-1', revision: 1 }));
    const request = { tenant: 'default', enterpriseCode: 'enterprise-a', products: [{ productCode: 'coat', skus: ['SKU-1'] }] };
    CONFIG.get = key => key === 'inventory' ? { customerSummary: { ...properties.inventory.customerSummary, includeQuantity: true } } : undefined;
    SERVICE.DefaultInventoryBalanceService.get = async () => ({ result: stock });
    assert.deepEqual((await summary.summarize(request)).coat, { available: true, status: 'IN_STOCK', availableQuantity: '9007199254740993.12' });
    assert.deepEqual(sourcing.source({ ...request, sku: 'SKU-1' }, stock.slice(2)), []);
});

test('customer summary accepts confirmed rows and rejects failures before interpreting their contents', () => {
    const rows = [{ code: 'one' }];
    for (const page of [rows, { result: rows }, { data: rows }, { data: { code: 'SUC_FIND_00000', result: rows } }])
        assert.deepEqual(summary.records(page), rows);
    for (const error of [{ code: 'ERR_FIND_00001' }, { success: false }, { failed: true }, { acknowledged: false }, { errors: ['failure'] }]) {
        assert.throws(() => summary.records({ ...error, data: { result: rows } }), /not confirmed/);
        assert.throws(() => summary.records({ data: { ...error, result: rows } }), /not confirmed/);
    }
    assert.throws(() => summary.records({}), /not confirmed/);
});
