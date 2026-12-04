/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module product/test/productLocalizationPhase5Qualification.test
 * @description Checks localized catalogue publication and category resolution for each ready locale.
 * @layer test
 * @owner product
 * @override Extend the product test fixtures and expectations when this owner contract changes.
 */

const searchIndexReceipt = require('./helpers/searchIndexReceipt');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const test = require('node:test');

const properties = require('../config/properties');
const localization = require('../src/service/defaultProductLocalizationPolicyService');
const builder = require('../src/service/defaultProductLocalizedProjectionBuilderService');
const staging = require('../src/service/defaultProductPublicationPolicyService');
const searchPublication = require('../src/service/defaultProductSearchPublicationService');
const lifecycle = require('../src/service/defaultProductLocalizedPublicationLifecycleService');
const bulk = require('../src/service/defaultProductLocalizationBulkService');
const indexes = require('../src/search/indexes');
const product = require('../data/sample-v001/records/product/sampleProductData').record0;
const localizations = Object.values(require('../data/sample-v001/records/product/sampleProductLocalizationData'));

const savedPublications = [];
const records = [];
const updatedPublications = [];
const savedProjections = [];
const indexedProjections = [];
const removedQueries = [];

global.CONFIG = { get: key => key === 'product' ? properties.product : undefined };
global.SERVICE = {
    DefaultProductLocalizationPolicyService: localization,
    DefaultProductLocalizedProjectionBuilderService: builder,
    DefaultProductPublicationPolicyService: staging,
    DefaultProductSearchPublicationService: searchPublication,
    DefaultProductPublicationGraphService: require('../src/service/defaultProductPublicationGraphService'),
    DefaultProductPublicationService: {
        get: async ({query}) => ({ result: records.filter(row => Object.entries(query).every(([key, value]) => row[key] === value)) }),
        save: async request => { records.push(structuredClone(request.model)); savedPublications.push(request); },
        update: async request => {
            const row = records.find(item => Object.entries(request.query).every(([key, value]) => item[key] === value));
            assert.ok(row, 'publication transition selected a current stored revision');
            Object.assign(row, structuredClone(request.model));
            updatedPublications.push(request);
        }
    },
    DefaultProductSearchProjectionService: {
        get: async request => searchIndexReceipt.read(savedProjections, request),
        save: async request => savedProjections.push(request),
        update: async () => searchIndexReceipt.withdraw()
    },
    DefaultSearchService: {
        doSave: async request => searchIndexReceipt.save(indexedProjections, request),
        doRefresh: async () => searchIndexReceipt.refresh(),
        doRemoveByQuery: async request => { removedQueries.push(request); return searchIndexReceipt.remove(); }
    }
};

const request = { tenant: 'default', correlationId: 'phase5-correlation', authData: {},
    now: '2026-08-10T12:00:00.000Z' };
const input = { product: product, localizations: localizations, storeCode: 'sampleStore',
    categoryCodes: ['sampleFootwear'], variantCodes: ['sampleRunningShoeBlue42'], publicationRevision: 1 };

test.beforeEach(() => {
    searchIndexReceipt.install();
    records.length = 0;
    savedPublications.length = 0;
    updatedPublications.length = 0;
    savedProjections.length = 0;
    indexedProjections.length = 0;
    removedQueries.length = 0;
});

test('catalogue publication resolves categories for each ready locale and honors direct projection overrides', async t => {
    const catalogue = require('../src/service/defaultProductCatalogPublicationOrchestrationService');
    const localized = localizations.map(row => ({
        ...row,
        classificationValues: { categoryCodes: row.locale === 'en' ? ['footwear'] : [] },
    }));
    const categoryHook = t.mock.method(catalogue, 'categoryCodes');
    const result = await catalogue.publishOne(request, product, localized, [], input.storeCode);
    assert.deepEqual(categoryHook.mock.calls.map(call => call.arguments[0].map(row => row.locale)).sort(), [['ar'], ['en']]);
    const categories = Object.fromEntries(result.projections.map(row => [row.locale, row.payload.categoryCodes]));
    assert.deepEqual(categories, { en: ['footwear'], ar: [] });
    const explicit = builder.build(request, { ...input, localizations: localized, locale: 'ar', categoryCodes: ['selected'] });
    assert.deepEqual(explicit.payload.categoryCodes, ['selected']);
});

test('preview, catalogue indexing and immutable graph validation use the request tenant for locales', async t => {
    const graph = require('../src/service/defaultProductPublicationGraphService');
    const canonicalizer = t.mock.method(localization, 'canonicalize');
    const tenant = 'dedicated';
    const context = { ...request, tenant };
    const source = { ...input, product: { ...product, tenant }, localizations: localizations.map(row => ({ ...row, tenant })) };
    const assertTenantCalls = () => {
        const calls = canonicalizer.mock.calls;
        assert.ok(calls.length > 0);
        assert.ok(calls.every(call => call.arguments[1] === tenant));
        canonicalizer.mock.resetCalls();
    };
    lifecycle.preview(context, source);
    assertTenantCalls();
    await searchPublication.publish(context, source);
    assertTenantCalls();
    graph.validateGraph(context, source.product, { productLocalization: source.localizations });
    assertTenantCalls();
});

test('preview and stage preserve one identity while proving bilingual direction and completeness', async () => {
    let preview = lifecycle.preview(request, input);
    assert.deepEqual(preview.previews.map(item => [item.locale, item.direction]).sort(), [['ar', 'rtl'], ['en', 'ltr']]);
    assert.equal(preview.publication.localization.complete, true);
    let staged = await lifecycle.stage(request, input);
    assert.equal(staged.model.status, 'STAGED');
    assert.deepEqual(staged.model.projectionCodes.sort(), ['sampleRunningShoe|sampleStore|ar', 'sampleRunningShoe|sampleStore|en']);
    assert.equal(savedPublications.length, 1);
    assert.equal(indexedProjections.length, 0);
});

test('publish synchronizes staged evidence and both online locale projections', async () => {
    let staged = await lifecycle.stage(request, input);
    let result = await lifecycle.publish(request, Object.assign({}, input, { staged: staged }));
    assert.equal(result.publication.status, 'PUBLISHED');
    assert.equal(indexedProjections.length, 2);
    assert(updatedPublications.some(item => item.model.status === 'PUBLISHED'));
});

test('rollback withdraws current state, restores the target snapshot, and appends evidence', async () => {
    let targetProjections = lifecycle.preview(request, input).projections;
    let target = { code: 'publication-1', tenant: 'default', productCode: product.code,
        catalogVersion: product.catalogVersion, storeCode: 'sampleStore', revision: 1, status: 'SUPERSEDED',
        sourceHash: 'source-1', localizationEvidence: { complete: true } };
    let current = Object.assign({}, target, { code: 'publication-2', revision: 2, status: 'PUBLISHED', sourceHash: 'source-2' });
    target.projectionCodes = targetProjections.map(row => row.code);
    target.localizationEvidence.projectionProof = lifecycle.projectionProof(targetProjections);
    records.push(target, current);
    let result = await lifecycle.rollback(request, { currentPublication: current, targetPublication: target,
        targetProjections: targetProjections });
    assert.equal(result.publication.rollbackOf, 'publication-2');
    assert.equal(result.publication.status, 'PUBLISHED');
    assert.equal(removedQueries.length, 1);
    assert.equal(indexedProjections.length, 2);
    assert(updatedPublications.some(item => item.model.status === 'ROLLED_BACK'));
});

test('bulk preflight rejects duplicates and missing mandatory locales while export stays tenant and locale scoped', () => {
    assert.equal(bulk.preflight(request, { kind: 'product', rows: localizations, requireComplete: true }).rowCount, 2);
    assert.throws(() => bulk.preflight(request, { kind: 'product', rows: [localizations[0], localizations[0]] }));
    assert.throws(() => bulk.preflight(request, { kind: 'product', rows: localizations.slice(0, 1), requireComplete: true }),
        { code: 'ERR_PRODUCT_L10N_0006' });
    let exported = bulk.prepareExport(request, { rows: localizations.concat(Object.assign({}, localizations[0], { tenant: 'other' })),
        locales: ['ar'] });
    assert.deepEqual(exported.map(item => item.locale), ['ar']);
});

test('search cache keys and index partitions isolate tenant Store and locale and mutations enable invalidation', () => {
    global._ = { merge: (...values) => Object.assign({}, ...values) };
    global.UTILS = { generateHash: value => crypto.createHash('sha256').update(value).digest('hex') };
    let cache = require('../../../../../../nodics.foundation/modules/nCache/cache/src/service/config/defaultCacheConfigurationService');
    let base = { searchModel: { indexName: 'productLocalized' }, tenant: 'default', options: {}, searchOptions: {},
        query: { storeCode: 'sampleStore', locale: 'en' } };
    let english = cache.createSearchKey(base);
    let arabic = cache.createSearchKey(Object.assign({}, base, { query: { storeCode: 'sampleStore', locale: 'ar' } }));
    let otherTenant = cache.createSearchKey(Object.assign({}, base, { tenant: 'other' }));
    assert.notEqual(english, arabic);
    assert.notEqual(english, otherTenant);
    assert.deepEqual(indexes.product.productLocalized.partitionProperties, ['tenant', 'storeCode', 'locale']);
    assert.equal(indexes.product.productLocalized.cache.enabled, true);
});

test('partial indexing failure invokes tenant Product and Store compensation', async () => {
    let calls = 0;
    let original = global.SERVICE.DefaultSearchService.doSave;
    global.SERVICE.DefaultSearchService.doSave = async input => {
        calls += 1;
        if (calls === 2) throw new Error('provider unavailable');
        return original(input);
    };
    try {
        await assert.rejects(searchPublication.publish(request, input), /provider unavailable/);
        assert.equal(removedQueries.length, 1);
        assert.deepEqual(removedQueries[0].query, { tenant: 'default', productCode: product.code, storeCode: 'sampleStore', status: 'CURRENT' });
    } finally {
        global.SERVICE.DefaultSearchService.doSave = original;
    }
});


test('unrelated Product translations cannot supply missing readiness, values or extra projected locales', async () => {
    const foreign = localizations.map(row => ({ ...row, productCode: 'other', name: 'Other Product' }));
    const mixed = { ...input, localizations: [...foreign, ...localizations] };
    const preview = lifecycle.preview(request, mixed);
    assert.ok(preview.projections.every(row => row.payload.name !== 'Other Product'));
    assert.throws(() => lifecycle.preview(request, { ...input, localizations: [...foreign, localizations[0]] }),
        { code: 'ERR_PRODUCT_L10N_0006' });
    assert.throws(() => builder.build(request, { ...input, locale: 'en', localizations: foreign }), /Ready Product/);
    assert.throws(() => lifecycle.preview(request, { ...input, localizations: [...localizations, localizations[0]] }), /duplicate/);
    const own = { ...input, product: { ...product, enterpriseCode: 'owner' } };
    const others = localizations.flatMap(row => ['foreign', null, ''].map(enterpriseCode => ({ ...row, enterpriseCode })));
    assert.throws(() => lifecycle.preview(request, { ...own, localizations: others }), { code: 'ERR_PRODUCT_L10N_0006' });
    const scoped = lifecycle.preview(request, { ...own, localizations: [...others, ...localizations] });
    assert.deepEqual(scoped.projections.map(row => row.locale), preview.projections.map(row => row.locale));
    assert.deepEqual((await searchPublication.publish(request, mixed)).projections.map(row => row.locale),
        preview.projections.map(row => row.locale));
});

test('Store replacement preflights every group, including natural keys, before any withdrawal or save', async t => {
    const catalogue = require('../src/service/defaultProductCatalogPublicationOrchestrationService');
    const replacement = t.mock.method(searchPublication, 'replaceStore');
    const rows = lifecycle.preview(request, input).projections;
    const first = { productCode: product.code, projections: rows };
    const other = { productCode: 'another', projections: [{ ...rows[0], productCode: 'another' }] };
    const groups = [[first, { ...other, storeCode: 'other' }], [first, other], [first, first],
        [{ ...first, projections: [] }], [{ ...first, projections: [rows[0], rows[0]] }],
        [{ ...first, projections: [rows[0], { ...rows[1], publicationVersion: 'sealed' }] }]];
    for (const projectionSnapshots of groups) {
        await assert.rejects(catalogue.restoreSearch(request, { storeCode: input.storeCode, replaceStore: true, projectionSnapshots }));
    }
    await assert.rejects(searchPublication.restore(request, { ...first, storeCode: input.storeCode,
        projections: [rows[0], { ...rows[1], payload: { code: 'another' } }] }));
    assert.equal(replacement.mock.callCount(), 0);
    assert.equal(savedProjections.length, 0);
    assert.equal(indexedProjections.length, 0);
    assert.equal(removedQueries.length, 0);
});

test('publication and rollback require the exact retained Product revision and reject changed snapshots before withdrawal', async () => {
    const staged = await lifecycle.stage(request, input);
    await assert.rejects(lifecycle.publish(request, { ...input, staged: { model: { ...staged.model, code: 'unknown' } } }));
    await assert.rejects(lifecycle.publish(request, { ...input, staged, storeCode: 'another' }));
    await assert.rejects(lifecycle.publish(request, { ...input, staged,
        localizations: localizations.map(row => ({ ...row, name: 'Changed after staging' })) }));
    assert.equal(savedProjections.length, 0);
    const first = await lifecycle.publish({ ...request, correlationId: 'later-request' }, { ...input, staged });
    const next = { ...input, previousPublication: first.publication, publicationRevision: 2 };
    const second = await lifecycle.publish(request, next);
    const target = records.find(row => row.code === first.publication.code);
    const before = savedProjections.length;
    for (const targetProjections of [first.projections.slice(0, 1), first.projections.map(row => ({ ...row,
        payload: { ...row.payload, name: 'Different history' } })), [...first.projections, first.projections[0]]]) {
        await assert.rejects(lifecycle.rollback(request, { currentPublication: second.publication, targetPublication: target, targetProjections }));
    }
    await assert.rejects(lifecycle.rollback(request, { currentPublication: second.publication,
        targetPublication: { ...target, catalogVersion: 'other' }, targetProjections: first.projections }));
    assert.equal(removedQueries.length, 0);
    assert.equal(savedProjections.length, before);
    const retained = structuredClone(target.localizationEvidence);
    delete target.localizationEvidence.projectionProof;
    await assert.rejects(lifecycle.rollback(request, { currentPublication: second.publication,
        targetPublication: target, targetProjections: first.projections }), /retained publication evidence/);
    assert.equal(removedQueries.length, 0);
    target.localizationEvidence = retained;
    const restored = await lifecycle.rollback(request, { currentPublication: second.publication,
        targetPublication: target, targetProjections: first.projections });
    assert.deepEqual(restored.publication.localizationEvidence.projectionProof, first.publication.localizationEvidence.projectionProof);
    assert.equal(removedQueries.length, 1);
});
