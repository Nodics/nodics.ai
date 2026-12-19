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
 * @module pricing/test/customerPriceSummaryContract
 * @description Verifies customer-safe price summaries retain Pricing authority and hide price-row internals
 *   by default.
 * @layer test
 * @owner pricing
 * @override Extend the pricing test fixtures and expectations when this owner contract changes.
 */

const properties = require('../config/properties');
const summary = require('../src/service/defaultCustomerPriceSummaryService');
const selection = require('../src/service/defaultPriceSelectionService');
const exact = require('../src/service/defaultExactAmountService');

const books = [
    { code: 'retailUsd', tenant: 'default', enterpriseCode: 'enterprise-a', currency: 'USD', status: 'ACTIVE' },
    { code: 'otherEnterpriseUsd', tenant: 'default', enterpriseCode: 'enterprise-b', currency: 'USD', status: 'ACTIVE' },
    { code: 'otherUsd', tenant: 'other', enterpriseCode: 'enterprise-a', currency: 'USD', status: 'ACTIVE' }
];
const rows = [
    { code: 'dressBase', tenant: 'default', enterpriseCode: 'enterprise-a', priceBookCode: 'retailUsd', productCode: 'sampleProduct', unitAmount: '129.00', currency: 'USD', minQuantity: '1' },
    { code: 'dressBulk', tenant: 'default', enterpriseCode: 'enterprise-a', priceBookCode: 'retailUsd', productCode: 'sampleProduct', unitAmount: '119.00', currency: 'USD', minQuantity: '5' },
    { code: 'otherEnterpriseDress', tenant: 'default', enterpriseCode: 'enterprise-b', priceBookCode: 'otherEnterpriseUsd', productCode: 'sampleProduct', unitAmount: '1.00', currency: 'USD', minQuantity: '1' },
    { code: 'otherTenantDress', tenant: 'other', enterpriseCode: 'enterprise-a', priceBookCode: 'otherUsd', productCode: 'sampleProduct', unitAmount: '1.00', currency: 'USD', minQuantity: '1' }
];
let bookRequests;
let rowRequests;

test.beforeEach(() => {
    global.UTILS = require('../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils');
    bookRequests = [];
    rowRequests = [];
    global.CONFIG = { get: key => key === 'pricing' ? properties.pricing : undefined };
    global.SERVICE = {
        DefaultCustomerPriceSummaryService: summary,
        DefaultPriceSelectionService: selection,
        DefaultExactAmountService: exact,
        DefaultPriceBookService: { get: async request => { bookRequests.push(request); return { result: books }; } },
        DefaultPriceRowService: { get: async request => { rowRequests.push(request); return { result: rows }; } }
    };
});

test('the routed tenant may decline its public summary without a generated read', async () => {
    const get = CONFIG.get, scoped = { ...properties.pricing, customerSummary: { ...properties.pricing.customerSummary, enabled: false } };
    CONFIG.get = (key, tenant) => key === 'pricing' && tenant === 'dedicated' ? scoped : get(key);
    const result = await summary.summarize({ tenant: 'dedicated', enterpriseCode: 'enterprise-a', productCodes: ['sampleProduct'] });
    assert.deepEqual(result, {});
    assert.equal(rowRequests.length, 0);
});

test('customer price summary selects effective tenant price and hides price-row evidence by default', async () => {
    let result = await summary.summarize({
        tenant: 'default',
        enterpriseCode: 'enterprise-a',
        productCodes: ['sampleProduct'],
        currency: 'USD',
        quantity: '1',
        authData: { groups: ['customerUserGroup'] }
    });

    assert.deepEqual(result.sampleProduct, { currency: 'USD', unitAmount: '129' });
    assert.equal(result.sampleProduct.priceRowCode, undefined);
    assert.deepEqual(bookRequests[0].authData.groups, ['serviceAccountUserGroup']);
    assert.equal(bookRequests[0].authData.enterpriseCode, 'enterprise-a');
    assert.equal(bookRequests[0].query.enterpriseCode, 'enterprise-a');
    assert.equal(rowRequests[0].query.enterpriseCode, 'enterprise-a');
    assert.deepEqual(rowRequests[0].query.productCode, { $in: ['sampleProduct'] });
});

test('customer price summary applies quantity tier without leaking other tenants', async () => {
    let result = await summary.summarize({
        tenant: 'default',
        enterpriseCode: 'enterprise-a',
        productCodes: ['sampleProduct'],
        currency: 'USD',
        quantity: '5'
    });

    assert.deepEqual(result.sampleProduct, { currency: 'USD', unitAmount: '119' });
});

test('customer price summary fails open when generated price services are unavailable', async () => {
    global.SERVICE = {
        DefaultCustomerPriceSummaryService: summary,
        DefaultPriceSelectionService: selection,
        DefaultExactAmountService: exact
    };

    let result = await summary.summarize({ tenant: 'default', productCodes: ['sampleProduct'], currency: 'USD' });

    assert.deepEqual(result, {});
});

test('customer summary honors its owner bound and rejects an invalid active limit', async () => {
    const inputs = ["a", "b"];
    let settings = { ...properties.pricing.customerSummary, maximumProductsPerRequest: 1 };
    global.CONFIG = { get: key => key === 'pricing' ? { customerSummary: settings } : undefined };
    assert.equal(summary.productCodes(inputs).length, 1);
    for (const invalid of [0, -1, undefined, 1.5, 'unbounded']) {
        settings.maximumProductsPerRequest = invalid;
        assert.throws(() => summary.productCodes(inputs), /product limit/);
    }
    settings = { enabled: false };
    assert.deepEqual(await summary.summarize({ tenant: 'default' }), {});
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

test('competing eligible rows suppress the summary even when an older selector also names a winner', async () => {
    const request = { tenant: 'default', enterpriseCode: 'enterprise-a', productCodes:['sampleProduct'], currency:'USD', quantity:'1' };
    SERVICE.DefaultPriceRowService.get = async () => ({ result: [rows[0], {...rows[0],code:'other',unitAmount:'120'}] });
    assert.deepEqual(await summary.summarize(request), {});
    SERVICE.DefaultPriceSelectionService = {select:()=>({selected:rows[0],conflicts:['other']})};
    assert.deepEqual(await summary.summarize(request), {});
});

test('an incomplete book or tier page cannot decide the displayed customer price', async () => {
    const input = { tenant: 'default', enterpriseCode: 'enterprise-a', productCodes: ['sampleProduct'], currency: 'USD' };
    for (const [name, row] of [['DefaultPriceBookService', books[0]], ['DefaultPriceRowService', rows[0]]]) {
        const original = SERVICE[name].get;
        for (const page of [{ count: 2, result: [row] }, { total: 2, data: [row] },
            { data: { totalCount: 2, result: [row] } }, { result: [row], hasMore: true },
            { result: [row, row] }]) {
            SERVICE[name].get = async () => page;
            assert.deepEqual(await summary.summarize(input), {});
        }
        SERVICE[name].get = original;
    }
    assert.deepEqual(summary.candidates({ result: rows }, rows.length - 1), []);
    assert.deepEqual(summary.candidates({ count: rows.length, result: rows }, rows.length), rows);
    assert.deepEqual((await summary.summarize(input)).sampleProduct, { currency: 'USD', unitAmount: '129' });
});
