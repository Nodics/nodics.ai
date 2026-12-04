/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const assert = require('node:assert/strict');
const test = require('node:test');

/**
 * @module product/test/productLocalizedSearchPublicationContract
 * @description Proves the sample import-to-publication-to-projection-to-nSearch boundary for every required
 *   locale.
 * @layer test
 * @owner product
 * @override Extend the product test fixtures and expectations when this owner contract changes.
 */

const publication = require('../src/service/defaultProductSearchPublicationService');
const indexes = require('../src/search/indexes');
const sampleProducts = require('../data/sample-v001/records/product/sampleProductData');
const sampleLocalizations = require('../data/sample-v001/records/product/sampleProductLocalizationData');
const searchIndexReceipt = require('./helpers/searchIndexReceipt');
const publicationFixture = require('./helpers/searchPublication');
let persisted, indexed, updated, removed;

// Neutral owner records exercise actual Pricing and Inventory summaries together.
const summaryRecords = {
    priceBooks: [{ code: 'sampleRetail', tenant: 'default', enterpriseCode: 'sampleEnterprise', currency: 'USD', status: 'ACTIVE' }],
    priceRows: [{ code: 'samplePriceRow', tenant: 'default', enterpriseCode: 'sampleEnterprise', priceBookCode: 'sampleRetail',
        productCode: 'sampleRunningShoe', currency: 'USD', unitAmount: '89.00', minQuantity: '1' }],
    inventoryBalances: [{ tenant: 'default', enterpriseCode: 'sampleEnterprise', warehouseCode: 'sampleWarehouse', sku: 'SAMPLE-RUN-BLUE-42',
        available: '3', priority: 1, revision: 1 }]
};

const request = { tenant: 'default', enterpriseCode: 'sampleEnterprise', correlationId: 'corr-search-1', authData: { groups: ['adminGroup'] },
    now: '2026-08-10T00:00:00.000Z' };
const product = { ...sampleProducts.record0, sku: 'PRIVATE-PRODUCT-SKU', inventory: { available: '99' } };
const localizations = Object.values(sampleLocalizations);

test.beforeEach(() => {
    ({ persisted, indexed, updated, removed } = publicationFixture(summaryRecords));
});

test('sample release publishes one isolated nSearch document for English and Arabic', async () => {
    let result = await publication.publish(request, { product: product, localizations: localizations,
        storeCode: 'sampleStore', categoryCodes: ['sampleFootwear'], variantCodes: ['sampleRunningShoeBlue42'],
        variants: [{ code: 'sampleRunningShoeBlue42', sku: 'SAMPLE-RUN-BLUE-42' }] });

    assert.equal(result.publication.localization.complete, true);
    assert.deepEqual(result.projections.map(item => item.locale).sort(), ['ar', 'en']);
    assert(result.projections.every(item => item.projectedAt instanceof Date));
    assert(result.projections.every(item => Object.isExtensible(item)));
    assert.equal(persisted.length, 2);
    assert(persisted.every(item => item.model.active === true && item.model.created instanceof Date && item.model.updated instanceof Date));
    assert.equal(indexed.length, 2);
    assert(indexed.every(item => item.moduleName === 'product' && item.indexName === 'productLocalized' && item.authData === request.authData));
    assert.deepEqual(Object.fromEntries(indexed.map(item => [item.model.locale, item.searchOptions.analyzer])), {
        en: 'standard', ar: 'arabic'
    });
    assert(indexed.every(item => item.model.tenant === 'default' && item.model.enterpriseCode === 'sampleEnterprise' && item.model.storeCode === 'sampleStore'));
    assert(indexed.every(item => item.model.payload.sku === undefined && item.model.payload.inventory === undefined));
    assert(indexed.every(item => item.model.payload.variantSkuMap.sampleRunningShoeBlue42 === 'SAMPLE-RUN-BLUE-42'));
    assert(indexed.every(item => item.model.payload.price.currency === 'USD' && item.model.payload.price.unitAmount === '89'));
    assert(indexed.every(item => item.model.payload.availability.status === 'IN_STOCK'));
    assert(indexed.every(item => item.model.payload.price.priceRowCode === undefined));
    assert(indexed.every(item => item.model.payload.availability.warehouseCode === undefined));
    assert(indexed.every(item => item.model.payload.availability.sku === undefined));
    assert(indexed.every(item => item.model.payload.availability.availableQuantity === undefined));
    assert.equal(updated.length, 0);
    assert.equal(removed.length, 0);
});

test('localized media is carried into customer search projection payloads', async () => {
    let mediaLocalizations = localizations.map(item => item.locale === 'en' ? Object.assign({}, item, {
        media: { primaryImage: { mediaCode: 'sample-product-primary', altText: 'Sample product primary' } }
    }) : item);

    await publication.publish(request, { product: product, localizations: mediaLocalizations,
        storeCode: 'sampleStore', categoryCodes: ['sampleFootwear'], variantCodes: ['sampleRunningShoeBlue42'],
        variants: [{ code: 'sampleRunningShoeBlue42', sku: 'SAMPLE-RUN-BLUE-42' }] });

    let englishProjection = indexed.find(item => item.model.locale === 'en').model;
    assert.equal(englishProjection.payload.media.primaryImage.mediaCode, 'sample-product-primary');
    assert.equal(englishProjection.payload.media.primaryImage.altText, 'Sample product primary');
});

test('publication fails closed before persistence when tenant or required locale readiness is invalid', async () => {
    await assert.rejects(publication.publish({ tenant: 'other' }, { product: product, localizations: localizations,
        storeCode: 'sampleStore' }));
    await assert.rejects(publication.publish(request, { product: product, localizations: localizations.slice(0, 1),
        storeCode: 'sampleStore' }), { code: 'ERR_PRODUCT_L10N_0006' });
    assert.equal(persisted.length, 0);
    assert.equal(indexed.length, 0);
});

test('publication fails closed when nSearch reports document indexing failures', async () => {
    let original = global.SERVICE.DefaultSearchService.doSave;
    global.SERVICE.DefaultSearchService.doSave = async () => ({
        code: 'SUC_SRCH_00000',
        result: [],
        errors: [{ code: 'ERR_SRCH_00003', message: 'Invalid data model to save' }]
    });
    try {
        await assert.rejects(publication.publish(request, { product: product, localizations: localizations,
            storeCode: 'sampleStore', categoryCodes: ['sampleFootwear'], variantCodes: ['sampleRunningShoeBlue42'],
            variants: [{ code: 'sampleRunningShoeBlue42', sku: 'SAMPLE-RUN-BLUE-42' }] }), {
            code: 'ERR_PRODUCT_SEARCH_INDEX_0001'
        });
        assert.equal(removed.length, 1);
        assert.deepEqual(removed[0].query, { tenant: 'default', productCode: product.code, storeCode: 'sampleStore', status: 'CURRENT' });
    } finally {
        global.SERVICE.DefaultSearchService.doSave = original;
    }
});

test('withdrawal updates and removes only the tenant Product and Store partition', async () => {
    let result = await publication.withdraw(request, { productCode: product.code, storeCode: 'sampleStore' });
    let query = { tenant: 'default', productCode: product.code, storeCode: 'sampleStore', status: 'CURRENT' };

    assert.equal(result.status, 'WITHDRAWN');
    assert.deepEqual(updated[0].query, query);
    assert.deepEqual(updated[0].model, { status: 'WITHDRAWN' });
    assert.deepEqual(removed[0].query, query);
    assert.equal(removed[0].indexName, 'productLocalized');
});

test('publication uses active nSearch model registry when generated search service is not exposed', async () => {
    let originalSearchService = global.SERVICE.DefaultSearchService;
    let originalPipelineService = global.SERVICE.DefaultPipelineService;
    let originalNodics = global.NODICS;
    let pipelines = [];
    delete global.SERVICE.DefaultSearchService;
    global.SERVICE.DefaultPipelineService = {
        start: async (pipelineName, request) => {
            pipelines.push({ pipelineName, request });
            return { code: 'SUC_SRCH_00000', errors: [] };
        }
    };
    global.NODICS = {
        getSearchModel: (moduleName, tenant, indexName) => {
            assert.equal(moduleName, 'product');
            assert.equal(tenant, 'default');
            assert.equal(indexName, 'productLocalized');
            return { doSave: async () => true, doRemoveByQuery: async () => true, doRefresh: async () => true };
        }
    };
    try {
        let searchService = publication.searchService();
        await searchService.doSave({ tenant: 'default', moduleName: 'product', indexName: 'productLocalized' });
        await searchService.doRefresh({ tenant: 'default', moduleName: 'product', indexName: 'productLocalized' });
        await searchService.doRemoveByQuery({ tenant: 'default', moduleName: 'product', indexName: 'productLocalized' });
        assert.deepEqual(pipelines.map(item => item.pipelineName), [
            'doSaveModelsInitializerPipeline',
            'doRefreshIndexInitializerPipeline',
            'doRemoveModelsByQueryInitializerPipeline'
        ]);
    } finally {
        global.SERVICE.DefaultSearchService = originalSearchService;
        global.SERVICE.DefaultPipelineService = originalPipelineService;
        global.NODICS = originalNodics;
    }
});

test('store replacement withdraws the full current tenant Store partition before restore', async () => {
    let result = await publication.replaceStore(request, { storeCode: 'sampleStore' });
    let query = { tenant: 'default', storeCode: 'sampleStore', status: 'CURRENT' };

    assert.equal(result.status, 'WITHDRAWN');
    assert.deepEqual(updated[0].query, query);
    assert.deepEqual(updated[0].model, { status: 'WITHDRAWN' });
    assert.deepEqual(removed[0].query, query);
    assert.equal(removed[0].indexName, 'productLocalized');
});

test('Product contributes a provider-neutral tenant Store and locale partitioned index', () => {
    let definition = indexes.product.productLocalized;
    assert.equal(definition.schemaName, 'productSearchProjection');
    assert.equal(definition.tenantPropertyName, 'tenant');
    assert.deepEqual(definition.partitionProperties, ['tenant', 'storeCode', 'locale']);
    assert.equal(definition.properties.payload.type, 'object');
    assert.equal(definition.properties.payload.dynamic, false);
    assert.equal(definition.properties.payload.properties.categoryCodes.type, 'keyword');
});


test('publication refreshes index visibility before invalidating cached search reads', async () => {
    const calls = [], search = global.SERVICE.DefaultSearchService, cache = global.SERVICE.DefaultCacheService;
    const priorRefresh = search.doRefresh;
    search.doRefresh = async request => { calls.push('refresh:' + request.indexName); return searchIndexReceipt.refresh(); };
    global.SERVICE.DefaultCacheService = { invalidateResource: async request => { calls.push('invalidate:' + request.resourceName); } };
    try { await publication.refreshPublishedIndex({tenant:'default'}); assert.deepEqual(calls,['refresh:productLocalized','invalidate:productLocalized']); }
    finally { if(priorRefresh)search.doRefresh=priorRefresh;else delete search.doRefresh;global.SERVICE.DefaultCacheService=cache; }
});

test('missing or partial refresh cannot invalidate reads or qualify pointer activation', async t => {
    const search = SERVICE.DefaultSearchService; let invalidations = 0;
    SERVICE.DefaultCacheService = { invalidateResource: async () => { invalidations++; } };
    for (const value of [undefined, {}, { ...searchIndexReceipt.refresh(), failed: true },
        { code:'SUC_SRCH_00000', result:{ _shards:{total:2, successful:1, failed:1} } }]) {
        search.doRefresh = async () => value;
        await assert.rejects(publication.refreshPublishedIndex(request), /refresh was unconfirmed/);
    }
    delete search.doRefresh;
    await assert.rejects(publication.refreshPublishedIndex(request), /refresh was unconfirmed/);
    assert.equal(invalidations, 0);
});

test('withdrawal requires both owner receipts, allowing confirmed empty retries', async () => {
    const search = SERVICE.DefaultSearchService, store = SERVICE.DefaultProductSearchProjectionService;
    const input = { storeCode:'s', productCode:'product' };
    let indexed = 0;
    search.doRemoveByQuery = async () => { indexed++; return searchIndexReceipt.remove(); };
    for (const result of [undefined, {...searchIndexReceipt.withdraw(),failed:true},
        {code:'SUC_UPD_00000',result:{acknowledged:true,matchedCount:1,modifiedCount:0}}]) {
        store.update = async () => result;
        await assert.rejects(publication.withdraw(request, input), /projection withdrawal was unconfirmed/);
    }
    assert.equal(indexed, 0);
    store.update = async value => { assert.equal(value.options.upsert,false); return searchIndexReceipt.withdraw(); };
    assert.equal((await publication.withdraw(request,input)).status,'WITHDRAWN');
    search.doRemoveByQuery = async () => ({code:'SUC_SRCH_00000',result:{...searchIndexReceipt.remove(1).result,timed_out:true}});
    await assert.rejects(publication.withdraw(request,input), /search withdrawal was unconfirmed/);
});

test('generated projection search ports preserve combined safe summaries and exact locale write counts', async () => {
    ({ persisted, indexed, updated, removed } = publicationFixture({ ...summaryRecords, generatedSearch: true }));
    const result = await publication.publish(request, { product, localizations, storeCode: 'sampleStore',
        variants: [{ code: 'sampleRunningShoeBlue42', sku: 'SAMPLE-RUN-BLUE-42' }] });
    assert.deepEqual(result.projections.map(item => item.locale).sort(), ['ar', 'en']);
    assert.equal(persisted.length, localizations.length);
    assert.equal(indexed.length, localizations.length);
    assert.equal(updated.length, 0);
    assert.equal(removed.length, 0);
    for (const { model } of indexed) {
        assert.equal(model.tenant, request.tenant);
        assert.equal(model.storeCode, 'sampleStore');
        assert.equal(model.payload.inventory, undefined);
        assert.equal(model.payload.sku, undefined);
        assert.deepEqual(model.payload.price, { currency: 'USD', unitAmount: '89' });
        assert.equal(model.payload.price.priceRowCode, undefined);
        assert.deepEqual(model.payload.availability, { available: true, status: 'IN_STOCK' });
        assert.equal(model.payload.availability.warehouseCode, undefined);
        assert.equal(model.payload.availability.sku, undefined);
        assert.equal(model.payload.availability.availableQuantity, undefined);
    }
});

test('each public summary uses the selected Enterprise; failed reads omit only the affected summary', async () => {
    const input = { product, localizations, storeCode: 'sampleStore', variants: [{ sku: 'SAMPLE-RUN-BLUE-42' }] };
    const enrichment = SERVICE.DefaultProductSearchEnrichmentService;
    const observed = [];
    for (const name of ['DefaultPriceBookService', 'DefaultPriceRowService', 'DefaultInventoryBalanceService']) {
        const owner = SERVICE[name], get = owner.get;
        owner.get = async r => { observed.push(r); return get(r); };
    }
    const both = await enrichment.enrich(request, input);
    assert.equal(both.price.unitAmount, '89');
    assert.equal(both.availability.available, true);
    assert.equal(observed.length, 3);
    assert(observed.every(r => r.query.enterpriseCode === request.enterpriseCode && r.authData.enterpriseCode === request.enterpriseCode));
    const conflicting = { ...request, authData: { tenant: request.tenant, enterpriseCode: 'other' } };
    assert.deepEqual(await enrichment.enrich(conflicting, input), {});
    assert.equal(observed.length, 3);
    SERVICE.DefaultPriceRowService.get = async () => ({ data: { failed: true, result: summaryRecords.priceRows } });
    assert.deepEqual(await enrichment.enrich(request, input), { availability: both.availability });
    SERVICE.DefaultInventoryBalanceService.get = async () => ({ success: false, result: summaryRecords.inventoryBalances });
    assert.deepEqual(await enrichment.enrich(request, input), {});
});

test('Product accepts only one affirmative save from its selected index and exact document', () => {
    const model = { code: 'p|store|en', tenant: 'default' };
    const good = { _id: model.code, result: 'created', _shards: { failed: 0 } };
    assert.doesNotThrow(() => publication.assertSearchSaveSucceeded({ code: 'SUC_SRCH_00000', result: [good] }, model));
    for (const response of [undefined, {}, { result: [] }, { result: [good, good] },
        { failed: true, result: [good] }, { result: [{ ...good, failed: true }] }, { result: [{ ...good, _id: 'other' }] },
        { result: [{ ...good, _shards: { failed: 1 } }] }, { result: [{ error: 'private provider message' }] }]) {
        assert.throws(() => publication.assertSearchSaveSucceeded(response, model), error =>
            error.code === 'ERR_PRODUCT_SEARCH_INDEX_0001' && !error.message.includes('private provider message'));
    }
});

test('publishing a fresh Product cannot index a failed generated projection read', async () => {
    SERVICE.DefaultProductSearchProjectionService.get = async () => ({code:'SUC_FIND_00000',failed:true,result:[]});
    await assert.rejects(publication.publish(request, {product,localizations,storeCode:'sampleStore'}), /needs reconciliation/);
    assert.equal(indexed.length,0);
});

test('restoration indexes only the exact projection confirmed by the owning database', async () => {
    const row = { tenant: 'default', storeCode: 's', productCode: 'p', code: 'p|s|en', locale: 'en', status: 'CURRENT',
        sourceHash: 'original', enterpriseCode: 'merchant', payload: { code: 'p' } };
    const request = { tenant: row.tenant };
    const group = { storeCode: row.storeCode, productCode: row.productCode, projections: [row] };
    const owner = SERVICE.DefaultProductSearchProjectionService;
    for (const response of [{ code: 'SUC_FIND_00000', result: [row], failed: true },
        { code: 'SUC_FIND_00000', count: 2, result: [row] },
        { code: 'SUC_FIND_00000', result: [{ ...row, payload: { code: 'elsewhere' } }] },
        ...['tenant', 'storeCode', 'productCode', 'code', 'locale', 'status', 'sourceHash', 'enterpriseCode']
            .map(key => ({ code: 'SUC_FIND_00000', result: [{ ...row, [key]: 'different' }] }))]) {
        owner.get = async () => response;
        await assert.rejects(publication.restore(request, group), /needs reconciliation/);
    }
    assert.equal(indexed.length, 0);
    delete owner.get;
    await assert.rejects(publication.restore(request, group), /readback is required/);
    await assert.rejects(publication.replaceStore(request, group), /readback is required/);
    assert.equal(removed.length, 0);
});
