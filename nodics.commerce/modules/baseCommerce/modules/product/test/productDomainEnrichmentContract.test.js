/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module product/test/productDomainEnrichmentContract.test
 * @description Exercises registered domain contributors during Product enrichment without coupling Product
 *   to an accelerator.
 * @layer test
 * @owner product
 * @override Extend the product test fixtures and expectations when this owner contract changes.
 */

'use strict';
const assert = require('node:assert/strict'); const test = require('node:test');
const localization = require('../src/service/defaultProductLocalizationPolicyService');
const productDefaults = require('../config/properties').product;
const enrichment = require('../src/service/defaultProductSearchEnrichmentService'); const builder = require('../src/service/defaultProductLocalizedProjectionBuilderService');
test('Product invokes configured domain contributors without depending on accelerator names', async () => {
  global.CONFIG = { get: key => key === 'product' ? { ...productDefaults, publication: { searchEnrichment: { pricing: { enabled: false }, inventory: { enabled: false }, domains: { enabled: true, contributors: { selectedDomain: { serviceName: 'SelectedDomainContributor', required: true } } } } } } : undefined };
  global.SERVICE = { SelectedDomainContributor: { enrich: async () => ({ selectedDomain: { option: 'value' } }) }, DefaultProductLocalizationPolicyService: localization };
  const summaries = await enrichment.enrich({ tenant: 'default' }, { product: { code: 'product' }, variants: [] }); assert.deepEqual(summaries, { selectedDomain: { option: 'value' } });
  const projection = builder.build({ tenant: 'default', now: '2026-01-01T00:00:00.000Z' }, { product: { code: 'product', tenant: 'default', revision: 1 }, storeCode: 'store', locale: 'en', localizations: [{ tenant: 'default', productCode: 'product', status: 'READY', name: 'Product', locale: 'en', revision: 1 }], customerSummaries: summaries }); assert.deepEqual(projection.payload.selectedDomain, { option: 'value' });
});

test('accelerator evidence follows exact tenant, active record, count and unique bindings across pages', async (t) => {
    const old = { CONFIG: global.CONFIG, SERVICE: global.SERVICE, NODICS: global.NODICS };
    t.after(() => Object.assign(global, old));
    const request = { tenant: 'dedicated', authData: { loginId: 'original' } };
    const query = { tenant: 'dedicated', productCode: 'coat', status: 'ACTIVE' };
    const options = { moduleName: 'agoraCatalog', schemaName: 'apparelVariantProfile', serviceName: 'DefaultApparelVariantProfileService', query: { productCode: 'coat', status: 'ACTIVE' } };
    const rows = ['a', 'b', 'c'].map(code => ({ ...query, code }));
    global.CONFIG = { get: (key, tenant) => { assert.equal(key, 'defaultPageSize'); assert.equal(tenant, request.tenant); return 2; } };
    const pages = [];
    const get = async input => {
        assert.equal(input.tenant, request.tenant); assert.equal(input.authData, request.authData);
        assert.deepEqual(input.query, query);
        const { pageNumber, pageSize, sort } = input.searchOptions;
        assert.deepEqual(sort, { code: 1 }); assert.equal(pageSize, 2);
        pages.push(pageNumber);
        return { code: 'SUC_FIND_00000', count: 3, result: rows.slice((pageNumber - 1) * pageSize, pageNumber * pageSize) };
    };
    global.SERVICE = { [options.serviceName]: { get } };
    assert.deepEqual(await enrichment.readDomainRecords(request, options), rows);
    assert.deepEqual(pages, [1, 2]);
    await assert.rejects(enrichment.readDomainRecords(request, { ...options, unique: true }), /not confirmed/);
    await assert.rejects(enrichment.readDomainRecords({
        ...request, authData: { ...request.authData, tenant: 'other' }
    }, options), /Product enrichment/);
    assert.deepEqual(pages, [1, 2, 1], 'a conflicting actor cannot reach the database reader');
    for (const result of [
        { failed: true, result: [], count: 0 }, { code: 'SUC_SAVE_00000', count: 0, result: [] },
        { code: 'SUC_FIND_00000', count: 0, result: [], data: [] },
        { code: 'SUC_FIND_00000', count: 0, totalCount: 2, result: [] },
        { failed: true, data: { result: [], count: 0 } },
        { data: { failed: true, result: [], count: 0 } },
        { code: 'ERR_FIND_00001', result: [] }, { success: false, data: { result: [], count: 0 } },
        { result: [rows[0]], count: 2 }, { result: [{ ...rows[0], tenant: 'other' }], count: 1 },
        { result: [{ ...rows[0], status: 'DRAFT' }], count: 1 }, { result: [{ ...rows[0], productCode: 'other' }], count: 1 },
        { result: [rows[0], rows[0]], count: 2 },
    ]) {
        global.SERVICE[options.serviceName].get = async () => result;
        await assert.rejects(enrichment.readDomainRecords(request, options), /Product enrichment/);
    }
    global.SERVICE[options.serviceName].get = async () => ({ data: { code: 'SUC_FIND_00000', result: [rows[0]], count: 1 } });
    assert.deepEqual(await enrichment.readDomainRecords(request, options), [rows[0]]);
    global.SERVICE = {};
    const offsets = [];
    global.NODICS = { getModels: (moduleName, tenant) => {
        assert.equal(moduleName, options.moduleName); assert.equal(tenant, request.tenant);
        return { ApparelVariantProfileModel: { getItems: async ({searchOptions, query: scope, authData}) => {
            assert.deepEqual(scope, query); assert.equal(authData, request.authData);
            offsets.push(searchOptions.skip);
            return { count: rows.length, result: rows.slice(searchOptions.skip, searchOptions.skip + searchOptions.limit) };
        } } };
    } };
    assert.deepEqual(await enrichment.readDomainRecords(request, options), rows);
    assert.deepEqual(offsets, [0, 2]);
});
