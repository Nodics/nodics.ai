/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module product/test/productConfigurationAuthority.test
 * @description Checks effective Product page limits on both query builders and their final owner reads.
 * @layer test
 * @owner product
 * @override Extend the product test fixtures and expectations when this owner contract changes.
 */

'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const discovery = require('../src/service/defaultProductDiscoveryService');
const publication = require('../src/service/defaultProductSearchPublicationService');
const localization = require('../src/service/defaultProductLocalizationPolicyService');
const bulk = require('../src/service/defaultProductLocalizationBulkService');
const catalog = require('../src/service/defaultProductCatalogPublicationOrchestrationService');
const enrich = require('../src/service/defaultProductSearchEnrichmentService');
const query = require('../../../../../../nodics.discovery/modules/discoveryQuery/src/service/defaultDiscoveryQueryBuilderService');
const owner = require('../config/properties').product;

function fixture(t) {
    for (const key of ['CONFIG', 'SERVICE', 'NODICS', 'UTILS']) {
        const previous = Object.getOwnPropertyDescriptor(global, key);
        t.after(() => { if (previous) Object.defineProperty(global, key, previous); else delete global[key]; });
    }
    const product = structuredClone(owner);
    global.CONFIG = { get: key => key === 'product' ? product : key === 'discovery' ? { query: { defaultPageSize: 9, maximumPageSize: 20 } } : undefined };
    global.SERVICE = { DefaultProductLocalizationPolicyService: localization };
    return product;
}

test('effective Product page bounds hold on both query-builder paths and the projection fallback', t => {
    const product = fixture(t);
    Object.assign(product.discovery, { defaultPageSize: 12, maximumPageSize: 4 });
    for (const builder of [undefined, query]) {
        SERVICE.DefaultDiscoveryQueryBuilderService = builder;
        for (const requested of [undefined, 'invalid', -4, 19]) {
            assert.equal(discovery.searchOptions({ query: { pageSize: requested } }).pageSize, 4);
        }
        assert.equal(discovery.searchOptions({ query: { pageSize: 2 } }).pageSize, 2);
        assert.equal(discovery.paginateRecords([1, 2, 3, 4, 5], {}).length, 4);
        assert.equal(discovery.textSearchFallbackOptions({}).limit, 4);
        assert.equal(discovery.textSearchFallbackOptions({}).page, 1);
    }
    product.discovery.textSearchFallbackCandidateLimit = 13;
    assert.equal(discovery.textSearchFallbackOptions({}).limit, 13);
    for (const invalid of [0, -1, null, undefined, 'x', Infinity, 0.5]) {
        product.discovery.maximumPageSize = invalid;
        assert.throws(() => discovery.searchOptions({ query: {} }), /Invalid Product limit/);
    }
});

test('publication and localization batches validate separate owner bounds before reading or writing', async t => {
    const product = fixture(t);
    global.UTILS = { ...global.UTILS, ...require('../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils') };
    product.publication.maximumBatchSize = 2;
    product.localization.maximumBatchSize = 1;
    const request = { tenant: 'receiver' };
    const queries = [];
    SERVICE.DefaultProductService = { get: async input => { queries.push(input); return { result: ['a','b'].map(code => ({ code, tenant: input.tenant, status: 'ACTIVE' })) }; } };
    assert.equal((await catalog.loadProducts(request, {})).length, 2);
    assert.equal(queries[0].query.tenant, request.tenant);
    assert.equal(queries[0].searchOptions.pageSize, 3);
    assert.throws(() => bulk.preflight(request, { rows: [{}, {}] }), /configured bound/);
    product.publication.maximumBatchSize = undefined;
    await assert.rejects(catalog.loadProducts(request, {}), /publication.maximumBatchSize/);
    assert.equal(queries.length, 1);
    product.localization.maximumBatchSize = 0;
    assert.throws(() => bulk.preflight(request, { rows: [{}] }), /localization.maximumBatchSize/);
});

test('catalogue publication retains the tenant, active status and exact requested roots before reading dependencies', async t => {
    fixture(t);
    global.UTILS = require('../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils');
    const request = { tenant: 'owner' }, a = { code: 'chosen', tenant: 'owner', status: 'ACTIVE', catalogVersion: 'source' };
    const selection = { catalogVersion: 'source', productCodes: ['chosen'] };
    for (const receipt of [{ result: [{ ...a, tenant: 'other' }] }, { result: [{ ...a, status: 'DRAFT' }] },
        { result: [{ ...a, catalogVersion: 'other' }] }, { result: [{ ...a, code: 'extra' }] },
        { result: [a, a] }, { result: [a], count: 2 }, { result: [a], failed: true }]) {
        SERVICE.DefaultProductService = { get: async () => receipt };
        await assert.rejects(catalog.loadProducts(request, selection));
    }
    SERVICE.DefaultProductService = { get: async ({query}) => {
        assert.deepEqual(query.code.$in, []); return { result: [] };
    } };
    assert.deepEqual(await catalog.loadProducts(request, { productCodes: [] }), []);
    await assert.rejects(catalog.loadProducts(request, { productCodes: 'chosen' }), /explicit Product codes/);
});

test('selected index, native module owner and explicit module override retain the exact tenant', async t => {
    const product = fixture(t);
    const lookups = [];
    const model = { doSearch: async () => [], doSave: async () => {} };
    global.NODICS = { getSearchModel: (...args) => { lookups.push(args); return model; },
        getModels: (name, tenant) => { lookups.push([name, tenant]); return { ProductSearchProjectionModel: model }; } };
    product.discovery.searchIndexName = 'storefront-index';
    product.localization.searchIndexName = 'publisher-index';
    for (const moduleName of [undefined, 'customProduct']) {
        const request = { tenant: 'specific-tenant', moduleName };
        assert.equal(discovery.projectionStoreModel(request), model);
        await discovery.searchIndexRecords(request);
        assert.equal(publication.searchModel({ ...request }, 'doSave'), model);
    }
    assert.deepEqual(lookups, ['product', 'customProduct'].flatMap(name => [
        [name, 'specific-tenant'], [name, 'specific-tenant', 'storefront-index'], [name, 'specific-tenant', 'publisher-index']
    ]));
    product.localization.searchIndexName = undefined;
    await assert.rejects(publication.replaceStore({ tenant: 'specific-tenant' }, { storeCode: 'one' }), /localization.searchIndexName/);
    product.discovery.mediaDeliveryBaseUrl = '/custom/content/';
    assert.equal(discovery.mediaDeliveryUrl('part space'), '/custom/content/part%20space');
});

test('an omitted optional enrichment does not select an ambient provider and a qualified owner still fails closed', async t => {
    const product = fixture(t);
    const request = { tenant: 'scope', enterpriseCode: 'one' }, input = { product: { code: 'item' }, storeCode: 'store', variants: [{ sku: 'one' }] };
    const calls = [];
    SERVICE.DefaultCustomerPriceSummaryService = { summarize: async args => { calls.push(args); return { item: 1 }; } };
    product.publication.searchEnrichment.pricing.defaultQuantity = '2';
    assert.equal(await enrich.price(request, input), 1);
    assert.equal(calls[0].quantity, '2');
    product.publication.searchEnrichment.pricing.serviceName = undefined;
    assert.equal(await enrich.price(request, input), undefined);
    assert.equal(calls.length, 1);
    SERVICE.DefaultPricingPublicationService = { deliveryEnabled: async scoped => scoped.storeCode === 'store' };
    await assert.rejects(enrich.price(request, input), /summary provider is unavailable/);
    product.publication.searchEnrichment.pricing.serviceName = 'DefaultCustomerPriceSummaryService';
    product.publication.searchEnrichment.pricing.enabled = false;
    await assert.rejects(enrich.price(request, input), /summary provider is unavailable/);
});

test('localization follows the exact owner lists, including empty fallbacks, required fields and an explicit zero field limit', t => {
    const product = fixture(t);
    const source = { tenant: 't', productCode: 'p', locale: 'en', status: 'READY', name: 'Stored' };
    assert.deepEqual(localization.policy().supportedLocales, ['en', 'ar']);
    assert.equal(localization.resolve({ tenant: 't' }, [source], 'ar').resolvedLocale, 'en');
    assert.throws(() => localization.completeness({ tenant: 't' }, [source]), { code: 'ERR_PRODUCT_L10N_0006' });
    product.localization.fallbackLocales = [];
    assert.equal(localization.resolve({ tenant: 't' }, [source], 'ar').missing, true);
    product.localization.requiredLocales = ['en'];
    assert.equal(localization.completeness({ tenant: 't' }, [source]).complete, true);
    product.localization.maximumLocalizedFields = 0;
    assert.throws(() => localization.validate({ tenant: 't' }, { ...source }), { code: 'ERR_PRODUCT_L10N_0004' });
    for (const value of [undefined, 'invalid', -1, Infinity]) {
        product.localization.maximumLocalizedFields = value;
        assert.throws(() => localization.policy(), { code: 'ERR_PRODUCT_L10N_0008' });
    }
    delete product.localization;
    assert.throws(() => localization.resolve({ tenant: 't' }, [source], 'en'), { code: 'ERR_PRODUCT_L10N_0008' });
});

test('discovery inherits the publishing index and locale and preserves independent storefront choices', t => {
    const product = fixture(t);
    const facade = require('../src/facade/defaultProductDiscoveryFacade');
    product.localization.defaultLocale = 'ar';
    product.localization.searchIndexName = 'catalogue-ar';
    assert.equal(discovery.policy().searchIndexName, 'catalogue-ar');
    assert.equal(facade.applyContext({ tenant: 'specific-tenant' }).locale, 'ar');
    product.discovery.defaultLocale = 'en';
    product.discovery.searchIndexName = 'storefront-preview';
    assert.equal(discovery.policy().searchIndexName, 'storefront-preview');
    assert.equal(facade.applyContext({ tenant: 'specific-tenant' }).locale, 'en');
    assert.throws(() => facade.applyContext({ query: { tenant: 'unselected' } }), /Tenant, Store, and locale are required/);
    assert.equal(facade.applyContext({ authData: { tenant: 'signed' }, query: { tenant: 'unselected' } }).tenant, 'signed');
});

test('catalogue validates each owner limit before narrowing the batch and rejects an explicit zero page', async t => {
    const product = fixture(t);
    const catalogue = require('../src/service/defaultProductCatalogueQueryService');
    const request = { query: {} };
    const policy = product.discovery.catalogue;
    let reads = 0;
    const reader = { policy: () => product.discovery, query: () => ({}), search: async () => { reads++; return []; } };
    SERVICE.DefaultProductDiscoveryService = reader;
    for (const value of [true, Infinity, 1.5, 0]) {
        await assert.rejects(catalogue.candidates(request, reader, { ...policy, readPageSize: value }), /Invalid Product limit/);
        await assert.rejects(catalogue.candidates(request, reader, { ...policy, maximumCandidates: value }), /Invalid Product limit/);
    }
    for (const query of [{ page: 0 }, { pageSize: 0 }, { limit: 0 }]) {
        await assert.rejects(catalogue.list({ query }), /Product page is invalid/);
    }
    assert.equal(reads, 0);
    await catalogue.candidates(request, reader, { ...policy, maximumCandidates: '8', readPageSize: '2' });
    assert.equal(reads, 1);
});
