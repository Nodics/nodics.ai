/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module product/test/productDigitalAvailabilityContract
 * @description Regresses live discovery/PDP coupon availability through retained Product and Promotion
 *   owners without runtime or stock writes.
 * @layer test
 * @owner product
 * @override Extend the product test fixtures and expectations when this owner contract changes.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const enrichment = require('../src/service/defaultProductSearchEnrichmentService');
const discovery = require('../src/service/defaultProductDiscoveryService');
const promotion = require('../../promotion/src/service/defaultPromotionOperationService');
const digital = require('../../../../digitalCommerce/modules/digitalCore/src/service/defaultDigitalCommerceCheckoutService');
const ownership = require('../../../../digitalCommerce/modules/digitalCore/src/service/defaultDigitalCommerceOwnershipService');
const couponOffer = require('../../promotion/src/service/defaultCouponOfferService');
const allocation = require('../../promotion/src/service/defaultCouponOfferAllocationService');
const unknown = { available: false, status: 'OUT_OF_STOCK', expiry: null, acquisitionRequirements: null };
const known = { available: true, status: 'IN_STOCK', expiry: { mode: 'NONE' }, acquisitionRequirements: { type: 'REWARDS' } };

/** Installs actual read-only owner orchestration with bounded in-memory persistence doubles. */
function fixture() {
    const request = { tenant: 't', storeCode: 's', locale: 'en', query: {} };
    const row = { code: 'offer-projection', tenant: 't', enterpriseCode: 'e', storeCode: 's', locale: 'en',
        productCode: 'offer', publicationVersion: 'a'.repeat(64), sourceHash: 'hash', status: 'STALE',
        payload: { name: 'Capsule coupon', variantCodes: ['variant'], variantSkuMap: { variant: 'SKU' },
            localizedAttributes: { productType: 'DIGITAL', digitalDeliveryType: 'COUPON_CODE', inventoryStrategy: 'COUPON_CODE_POOL' },
            availability: { available: false, status: 'OUT_OF_STOCK' } } };
    const rows = [row], coupons = [{ code: 'unit', tenant: 't', enterpriseCode: 'e', batchCode: 'batch', promotionCode: 'rule', status: 'ACTIVE' }];
    const calls = { retained: [], inventory: [], pool: [], batches: [], prices: [] };
    const product = structuredClone(require('../config/properties').product);
    product.discovery.activationService = 'ActiveReader';
    const config = { product,
        digitalCore: { maximumCouponUnitsPerCheckout: 20 }, promotion: structuredClone(require('../../promotion/config/properties').promotion) };
    global.CONFIG = { get: key => config[key] };
    global.CLASSES = { NodicsError: class extends Error { constructor(code) { super(code); this.code = code; } } };
    const reader = { ...discovery, publicationSelections: new WeakMap(), searchSelected: async (input, query) => {
        assert.equal(query.status, 'STALE');
        assert.deepEqual(query.publicationVersion, ['a'.repeat(64)]);
        return rows.filter(item => !input.productCode || item.productCode === input.productCode).map(item => {
            const { enterpriseCode, payload, ...indexed } = item;
            return { ...indexed, payload: { availability: { available: false, status: 'OUT_OF_STOCK' } } };
        });
    } };
    global.SERVICE = {
        ActiveReader: { activeVersions: async () => ['a'.repeat(64)] },
        DefaultProductDiscoveryService: reader,
        DefaultProductSearchEnrichmentService: enrichment,
        DefaultProductSearchProjectionService: { get: async input => {
            calls.retained.push(input);
            const result = [...new Map(rows.map(item => [item.code, item])).values()]
                .filter(item => input.query.code.$in.includes(item.code));
            return { code: 'SUC_FIND_00000', count: result.length, result };
        } },
        DefaultDigitalCommerceCheckoutService: digital,
        DefaultCouponOfferService: couponOffer,
        DefaultCouponOfferAllocationService: allocation,
        DefaultCouponAcquisitionPersistenceService: { read: async () => undefined },
        DefaultStoreService: { get: async () => ({ code: 'SUC_FIND_00000', count: 1, result: [{ tenant: 't', code: 's', enterpriseRef: { code: 'e' }, status: 'ACTIVE', defaultCurrency: 'AED' }] }) },
        DefaultCustomerPriceSummaryService: { summarize: async input => { calls.prices.push(input); return {}; } },
        DefaultCustomerAvailabilitySummaryService: { summarize: async input => {
            calls.inventory.push(input);
            return Object.fromEntries(input.products.map(item => [item.productCode, { available: false, status: 'OUT_OF_STOCK' }]));
        } },
        DefaultPromotionOperationService: { ...promotion, promotions: async input => {
            assert.equal(input.storeCode, 's'); assert.equal(input.enterpriseCode, 'e');
            return [{ code: 'rule', status: 'ACTIVE', conditions: { sourceProductCode: 'offer' }, couponOffer: {
                version: 1, supply: { mode: 'LIMITED', quantity: 4 }, expiry: { mode: 'NONE' }, terms: [],
                requirements: { type: 'REWARDS', priceRef: 'price' } } }];
        } },
        DefaultCouponBatchService: { get: async input => {
            calls.batches.push(input);
            assert.deepEqual(input.query, { tenant: 't', enterpriseCode: 'e', promotionCode: 'rule', status: 'GENERATED' });
            return { code: 'SUC_FIND_00000', count: 1, result: [{ tenant: 't', enterpriseCode: 'e', code: 'batch', promotionCode: 'rule', status: 'GENERATED' }] };
        } },
        DefaultCouponService: { get: async input => { calls.pool.push(input); return { code: 'SUC_FIND_00000', count: coupons.length, result: coupons }; } },
        DefaultInventoryBalanceService: { get: async () => assert.fail('Coupon summaries must not read warehouse stock') },
        DefaultCouponSecureRevealService: { reveal: async () => assert.fail('Availability must not reveal secrets') }
    };
    return { request, row, rows, coupons, calls, config, reader };
}

test('consumer prices receive the actual retained Product version, ignoring caller pins', async () => {
    const f = fixture();
    f.request.productReferences = [{ productCode: 'offer', storeCode: 's', targetVersion: 'f'.repeat(64) }];
    await enrichment.consumerSummaries(f.request, f.rows);
    assert.deepEqual(f.calls.prices[0].productReferences,
        [{ productCode: 'offer', storeCode: 's', targetVersion: 'a'.repeat(64) }]);
    assert.deepEqual(f.calls.prices[0].productCodes, ['offer']);
    f.rows.push({ ...structuredClone(f.row), code: 'conflicting', publicationVersion: 'b'.repeat(64) });
    await assert.rejects(enrichment.consumerSummaries(f.request, f.rows), /Conflicting retained Product version/);
    assert.equal(f.calls.prices.length, 1);
});

test('unselected canonical offers remain unknown on search cards and PDP instead of exposing mutable policy', async () => {
    const f = fixture(), before = structuredClone(f.rows);
    const rows = await f.reader.search(f.request, f.reader.query(f.request), {});
    assert.deepEqual(f.reader.card(rows[0]).availability, unknown);
    const detail = await f.reader.detail({ ...f.request, productCode: 'offer' });
    assert.deepEqual(detail.product.availability, unknown);
    assert.equal(f.calls.inventory.length, 0);
    assert.equal(f.calls.retained.length, 2, 'One retained batch per request; no recursive enrichment or pinned lookup');
    assert.equal(f.calls.pool.length, 2);
    assert.deepEqual(f.rows, before);
    assert.equal(f.coupons[0].status, 'ACTIVE');
});

test('mixed results retain one physical Inventory batch and one pool read per distinct coupon Product', async () => {
    const f = fixture();
    f.rows.push(f.row, { ...structuredClone(f.row), code: 'physical-projection', productCode: 'physical',
        payload: { variantSkuMap: { a: 'PHYSICAL', b: 'PHYSICAL' } } });
    await f.reader.search(f.request, f.reader.query(f.request), {});
    assert.equal(f.calls.retained.length, 1);
    assert.equal(f.calls.inventory.length, 1);
    assert.deepEqual(f.calls.inventory[0].products, [{ productCode: 'physical', skus: ['PHYSICAL'] }]);
    assert.equal(f.calls.pool.length, 1);
    assert.equal(f.calls.batches.length, 0);
    assert.equal(f.calls.prices.length, 1);
    assert.deepEqual(f.calls.prices[0].productCodes, ['offer', 'physical']);
});

test('selected public coupons use one exact original-authority Promotion batch and retain one physical Inventory batch', async () => {
    const f = fixture(), calls = [];
    f.request.authData = { principalType: 'anonymous', tenant: 't' };
    f.rows.push({ ...structuredClone(f.row), code: 'other-projection', productCode: 'other' }, f.row,
        { ...structuredClone(f.row), code: 'physical-projection', productCode: 'physical', payload: { variantSkuMap: { a: 'PHYSICAL' } } });
    SERVICE.DefaultPromotionDistributionAdmissionService = { selected: async () => true, publicAvailability: () => assert.fail('No per-item public call'),
        publicAvailabilityBatch: async (request, codes) => {
            calls.push({ request: structuredClone(request), codes: [...codes] });
            assert.equal(request.projection, undefined);
            assert.equal(request.quantity, '1');
            assert.deepEqual(request.authData, f.request.authData);
            return new Map(codes.map(code => [code, structuredClone(known)]));
        } };
    const before = structuredClone(f.request), result = await enrichment.consumerSummaries(f.request, f.rows);
    assert.equal(calls.length, 1); assert.deepEqual(calls[0].codes, ['offer', 'other']);
    assert.equal(f.calls.inventory.length, 1); assert.equal(f.calls.pool.length, 0);
    assert.equal(result.availability.offer.available, true); assert.equal(result.availability.other.available, true);
    assert.deepEqual(f.request, before);
});

test('asynchronously unselected coupons skip public delivery and remain unavailable', async () => {
    const f = fixture();
    f.request.authData = { principalType: 'anonymous', tenant: 't' };
    const before = structuredClone(f.request);
    SERVICE.DefaultPromotionDistributionAdmissionService = {
        selected: async request => {
            assert.equal(request.tenant, f.request.tenant);
            assert.equal(request.storeCode, f.request.storeCode);
            assert.deepEqual(request.authData, before.authData);
            return false;
        },
        publicAvailabilityBatch: () => assert.fail('Unselected Store must not enter public delivery')
    };
    const result = await enrichment.consumerSummaries(f.request, f.rows);
    assert.deepEqual(result.availability.offer, unknown);
    assert.deepEqual(f.request, before);
});

test('selected public batch absence, incomplete output and owner failure reject without per-item or Digital fallback', async () => {
    for (const implementation of [undefined, async () => new Map(), async () => ({ offer: { available: true } }),
        async () => { throw new Error('isolated batch failure'); }]) {
        const f = fixture();
        SERVICE.DefaultPromotionDistributionAdmissionService = { selected: () => true, publicAvailabilityBatch: implementation };
        await assert.rejects(enrichment.consumerSummaries(f.request, f.rows));
        assert.equal(f.calls.pool.length, 0);
    }
});

test('selected batch values must be exact safe summaries and never fall through to Digital, even if selection becomes inert', async () => {
    const values = [undefined, null, {}, [], true, { available: true }, { status: 'IN_STOCK' },
        { available: 'true', status: 'IN_STOCK' }, { available: true, status: 'OUT_OF_STOCK' },
        { available: false, status: 'IN_STOCK' }, { available: true, status: 'UNKNOWN' },
        { available: true, status: 'IN_STOCK', batchCode: 'private' },
        { available: true, status: 'IN_STOCK', error: 'failed' },
        { available: true, status: 'IN_STOCK', success: false },
        Object.assign(Object.create({ inherited: true }), { available: true, status: 'IN_STOCK' }),
        { get available() { return true; }, status: 'IN_STOCK' },
        { available: true, get status() { return 'IN_STOCK'; } },
        { available: true, status: 'IN_STOCK', [Symbol('private')]: 'private' }];
    values.push({ available: true, status: 'IN_STOCK', expiry: null, acquisitionRequirements: null });
    for (const value of values) {
        const f = fixture();
        let digitalCalls = 0, selected = true;
        SERVICE.DefaultDigitalCommerceCheckoutService = { availabilityFromProjection: async () => {
            digitalCalls++; return { available: true };
        } };
        SERVICE.DefaultPromotionDistributionAdmissionService = { selected: () => selected,
            publicAvailabilityBatch: async () => { selected = false; return new Map([['offer', value]]); } };
        await assert.rejects(enrichment.consumerSummaries(f.request, f.rows), /batch summary is invalid/);
        assert.equal(digitalCalls, 0);
    }
});

test('selected requirements reject malformed public DTOs without falling back to copied Product policy', async () => {
    for (const value of [{}, { type: 'UNKNOWN' }, { type: 'REWARDS', priceRef: 'private' },
        { type: 'CERTIFICATES' }, { type: 'BOTH', certificates: { quantity: 0, categoryCode: 'x', milestoneCode: 'y' } },
        { get type() { throw new Error('Accessor must never run'); } }]) {
        const f = fixture();
        f.row.payload.localizedAttributes.acquisitionRequirements = { type: 'REWARDS' };
        SERVICE.DefaultPromotionDistributionAdmissionService = { selected: () => true,
            publicAvailabilityBatch: async () => new Map([['offer', { ...known, acquisitionRequirements: value }]]) };
        await assert.rejects(enrichment.consumerSummaries(f.request, f.rows));
        assert.equal(f.calls.pool.length, 0);
    }
});

test('signed coupon enrichment refuses publication-selection withdrawal during owner read', async () => {
    const f = fixture(); let selected = true;
    f.request.authData = { tenant: 't', enterpriseCode: 'e', principalType: 'customer', tokenType: 'access' };
    SERVICE.DefaultPromotionDistributionAdmissionService = { selected: async () => selected };
    SERVICE.DefaultDigitalCommerceCheckoutService = { availabilityFromProjection: async () => {
        selected = false; return { available: true, purchaseRequirements: { type: 'REWARDS', priceRef: 'private' } };
    } };
    await assert.rejects(enrichment.consumerSummaries(f.request, f.rows), /publication selection changed/);
});

test('public coupon enrichment refuses asynchronous publication withdrawal after an exact batch', async () => {
    const f = fixture();
    let selected = true;
    SERVICE.DefaultPromotionDistributionAdmissionService = {
        selected: async () => selected,
        publicAvailabilityBatch: async () => {
            selected = false;
            return new Map([['offer', structuredClone(known)]]);
        }
    };
    await assert.rejects(enrichment.consumerSummaries(f.request, f.rows), /publication selection changed/);
    assert.equal(f.calls.pool.length, 0);
});

test('selected out-of-stock batch summaries stay unavailable without Digital fallback', async () => {
    const f = fixture();
    let digitalCalls = 0;
    SERVICE.DefaultDigitalCommerceCheckoutService = { availabilityFromProjection: async () => {
        digitalCalls++; return { available: true };
    } };
    SERVICE.DefaultPromotionDistributionAdmissionService = { selected: () => true,
        publicAvailabilityBatch: async () => new Map([['offer', { ...known, available: false, status: 'OUT_OF_STOCK' }]]) };
    assert.deepEqual((await enrichment.consumerSummaries(f.request, f.rows)).availability.offer,
        { ...known, available: false, status: 'OUT_OF_STOCK' });
    assert.equal(digitalCalls, 0);
});

test('sold or reserved pools replace stale available snapshots with unavailable summaries', async () => {
    for (const field of ['soldTo', 'reservedFor']) {
        const f = fixture(); f.coupons[0][field] = 'buyer';
        f.row.payload.availability = { available: true, status: 'IN_STOCK' };
        const result = await enrichment.consumerSummaries(f.request, f.rows);
        assert.deepEqual(result.availability.offer, unknown);
        assert.equal(f.calls.inventory.length, 0);
    }
});

test('digital owner faults reject delivery without indexed or physical-stock fallback', async () => {
    for (const fault of ['digital', 'promotion', 'pool', 'binding', 'malformed', 'receipt', 'failed']) {
        const f = fixture(); f.row.payload.availability = { available: true, status: 'IN_STOCK' };
        if (fault === 'digital') delete SERVICE.DefaultDigitalCommerceCheckoutService;
        if (fault === 'promotion') delete SERVICE.DefaultPromotionOperationService;
        if (fault === 'pool') SERVICE.DefaultCouponService.get = async () => ({ code: 'ERR_READ', result: f.coupons });
        if (fault === 'binding') SERVICE.DefaultPromotionOperationService.promotions = async () => [];
        if (fault === 'receipt') SERVICE.DefaultPromotionOperationService.couponPoolAvailability = async () => ({ code: 'SUC_SAVE_00000', available: true });
        if (fault === 'failed') SERVICE.DefaultPromotionOperationService.couponPoolAvailability = async () => ({ failed: true, available: true });
        if (fault === 'malformed') SERVICE.DefaultPromotionOperationService.couponPoolAvailability = async () => ({ code: 'ERR_READ', available: true });
        await assert.rejects(f.reader.search(f.request, f.reader.query(f.request), {}));
        assert.equal(f.calls.inventory.length, 0);
    }
});

test('retained classification and scope are required before any live coupon summary', async () => {
    for (const fault of ['failed', 'wrongOperation', 'ambiguous', 'count', 'missing', 'changed', 'enterprise', 'locale', 'CURRENT', 'sku']) {
        const f = fixture();
        let indexed = structuredClone(f.row);
        if (fault === 'failed') SERVICE.DefaultProductSearchProjectionService.get = async () => ({ code: 'ERR_GET', result: f.rows });
        if (fault === 'wrongOperation') SERVICE.DefaultProductSearchProjectionService.get = async () => ({ code: 'SUC_SAVE_00000', count: 1, result: f.rows });
        if (fault === 'ambiguous') SERVICE.DefaultProductSearchProjectionService.get = async () => ({ code: 'SUC_FIND_00000', count: 1, result: f.rows, data: f.rows });
        if (fault === 'count') SERVICE.DefaultProductSearchProjectionService.get = async () => ({ code: 'SUC_FIND_00000', count: 4, result: f.rows });
        if (fault === 'missing') SERVICE.DefaultProductSearchProjectionService.get = async () => ({ result: [] });
        if (fault === 'changed') indexed.sourceHash = 'forged';
        if (fault === 'enterprise') f.request.authData = { enterpriseCode: 'foreign' };
        if (fault === 'locale') f.request.locale = 'ar';
        if (fault === 'CURRENT') { f.row.status = 'CURRENT'; indexed.status = 'CURRENT'; }
        if (fault === 'sku') f.row.payload.variantSkuMap = {};
        await assert.rejects(enrichment.consumerSummaries(f.request, [indexed]));
        assert.equal(f.calls.pool.length, 0);
    }
});

test('unsupported per-item metadata is unavailable without hiding valid coupons or weakening direct Cart classification', async () => {
    const f = fixture();
    const asset = { ...structuredClone(f.row), code: 'asset-projection', productCode: 'asset', payload: {
        name: 'Malformed ownership offer', variantCodes: ['asset-variant'], variantSkuMap: { 'asset-variant': 'ASSET-SKU' },
        localizedAttributes: { productType: 'DIGITAL', fulfillmentStrategy: 'DIGITAL_COMMERCE', saleMode: 'DIGITAL_OWNERSHIP', kind: 'ASSET' },
        availability: { available: true, status: 'IN_STOCK', protectedTokenCiphertext: 'must-not-escape' }
    } };
    f.rows.unshift(asset);
    const original = structuredClone(f.rows);
    SERVICE.DefaultDigitalCommerceOwnershipService = { availability: async () => assert.fail('saleMode must not dispatch ownership') };
    const rows = await f.reader.search(f.request, f.reader.query(f.request), {});
    assert.equal(rows.length, 2);
    assert.deepEqual(f.reader.card(rows.find(r => r.productCode === 'asset')).availability, { available: false, status: 'OUT_OF_STOCK' });
    assert.deepEqual(f.reader.card(rows.find(r => r.productCode === 'offer')).availability, unknown);
    const detail = await f.reader.detail({ ...f.request, productCode: 'asset' });
    assert.deepEqual(detail.product.availability, { available: false, status: 'OUT_OF_STOCK' });
    assert.equal(f.calls.pool.length, 1);
    assert.equal(f.calls.inventory.length, 0);
    assert.deepEqual(f.rows, original);
    await assert.rejects(digital.availabilityFromProjection({ tenant: 't', enterpriseCode: 'e', storeCode: 's',
        locale: 'en', productCode: 'asset', variantCode: 'asset-variant', sku: 'ASSET-SKU', quantity: '1' }, asset),
        { code: 'ERR_DIGITAL_AVAILABILITY_METADATA' });
});

test('unknown or inconsistent Digital metadata produces only a false listing summary, never allocation evidence', async () => {
    for (const attributes of [
        { productType: 'DIGITAL', digitalDeliveryType: 'DOWNLOAD', inventoryStrategy: 'COUPON_CODE_POOL' },
        { productType: 'DIGITAL', digitalDeliveryType: 'DIGITAL_OWNERSHIP', inventoryStrategy: 'COUPON_CODE_POOL' },
        { productType: 'DIGITAL', digitalDeliveryType: 'COUPON_CODE' },
    ]) {
        const f = fixture(); f.row.payload.localizedAttributes = attributes;
        const result = await enrichment.consumerSummaries(f.request, f.rows);
        assert.deepEqual(result.availability.offer, { available: false, status: 'OUT_OF_STOCK',
            ...(attributes.digitalDeliveryType === 'COUPON_CODE' ? { expiry: null, acquisitionRequirements: null } : {}) });
        assert.equal(f.calls.pool.length, 0);
        assert.equal(f.calls.inventory.length, 0);
    }
});

test('missing ownership, unqualified ownership and same-message owner failures are not swallowed as metadata', async () => {
    for (const fault of ['missing-owner', 'unqualified', 'same-message', 'scope']) {
        const f = fixture();
        f.row.payload.localizedAttributes = { productType: 'DIGITAL', digitalDeliveryType: 'DIGITAL_OWNERSHIP', inventoryStrategy: 'DIGITAL_COMMERCE' };
        if (fault !== 'missing-owner') SERVICE.DefaultDigitalCommerceOwnershipService = { availability: async () => {
            throw new Error(fault === 'unqualified' ? 'Digital ownership owner is not qualified' :
                fault === 'same-message' ? 'Unsupported digital availability' : 'OWNER_SCOPE_DENIED');
        } };
        await assert.rejects(enrichment.consumerSummaries(f.request, f.rows));
        assert.equal(f.calls.pool.length, 0);
        assert.equal(f.calls.inventory.length, 0);
    }
});

test('unselected ownership leaves mixed discovery and PDP available without binding reads or changes to buyer auth', async () => {
    const Enum = require('../../../../../../nodics.foundation/modules/nConfig/bin/enum');
    const previous = global.ENUMS;
    const reasons = require('../../../../digitalCommerce/modules/digitalCore/src/utils/enums').DigitalOwnershipAvailabilityReason;
    global.ENUMS = { DigitalOwnershipAvailabilityReason: new Enum(reasons.definition) };
    try {
        for (const policy of [undefined, { enabled: false, qualified: true }, { enabled: true, qualified: false }]) {
            const f = fixture(); f.config.digitalCore.digitalOwnership = policy;
            f.request.authData = { tenant: 't', enterpriseCode: 'e', tokenType: 'access', principalType: 'customer', principalId: 'buyer' };
            const asset = { ...structuredClone(f.row), code: 'asset-projection', productCode: 'asset', payload: {
                variantCodes: ['asset-variant'], variantSkuMap: { 'asset-variant': 'ASSET-SKU' }, localizedAttributes: {
                    productType: 'DIGITAL', digitalDeliveryType: 'DIGITAL_OWNERSHIP', inventoryStrategy: 'DIGITAL_COMMERCE' } } };
            f.rows.unshift(asset);
            f.rows.push({ ...structuredClone(f.row), code: 'physical-projection', productCode: 'physical',
                payload: { variantSkuMap: { a: 'PHYSICAL' } } });
            const original = structuredClone({ request: f.request, rows: f.rows, coupons: f.coupons, config: f.config });
            SERVICE.DefaultDigitalCommerceOwnershipService = ownership;
            SERVICE.DefaultDigitalCommerceEntitlementService = { readRecords: () => assert.fail('Unselected ownership must not read bindings') };
            SERVICE.DefaultModuleService = { invokeModule: () => assert.fail('Unselected ownership must not call owner transport') };
            const rows = await f.reader.search(f.request, f.reader.query(f.request), {});
            assert.equal(rows.length, 3);
            assert.deepEqual(f.reader.card(rows.find(row => row.productCode === 'asset')).availability, { available: false, status: 'OUT_OF_STOCK' });
            assert.deepEqual(f.reader.card(rows.find(row => row.productCode === 'offer')).availability, unknown);
            assert.deepEqual(f.reader.card(rows.find(row => row.productCode === 'physical')).availability, { available: false, status: 'OUT_OF_STOCK' });
            assert.equal(f.calls.pool.length, 1); assert.equal(f.calls.inventory.length, 1);
            const detail = await f.reader.detail({ ...f.request, productCode: 'asset' });
            assert.deepEqual(detail.product.availability, { available: false, status: 'OUT_OF_STOCK' });
            assert.deepEqual({ request: f.request, rows: f.rows, coupons: f.coupons, config: f.config }, original);
        }
    } finally { global.ENUMS = previous; }
});

test('Product fixes quantity at one, ignores caller selectors, and redacts all owner evidence', async () => {
    const f = fixture();
    Object.assign(f.request, { enterpriseCode: 'forged', quantity: '99', batchCode: 'forged', couponBatchCode: 'forged', promotionCode: 'forged',
        payload: { batchCode: 'forged' }, query: { quantity: '99', promotionCode: 'forged' } });
    const before = structuredClone(f.request);
    const owner = SERVICE.DefaultPromotionOperationService.couponPoolAvailability;
    SERVICE.DefaultPromotionOperationService.couponPoolAvailability = async function (input) {
        assert.equal(input.quantity, '1'); assert.equal(input.enterpriseCode, 'e');
        for (const key of ['batchCode', 'couponBatchCode', 'promotionCode', 'payload', 'query']) assert.equal(input[key], undefined);
        return { ...await owner.call(this, input), protectedTokenCiphertext: 'must-not-escape' };
    };
    const result = await enrichment.consumerSummaries(f.request, f.rows);
    assert.deepEqual(result.availability.offer, unknown);
    assert.deepEqual(f.request, before);
});

test('later DigitalCore member overrides serve both customer summaries and Cart identity reads', async () => {
    const f = fixture(); let calls = 0;
    const base = digital.availabilityFromProjection;
    SERVICE.DefaultDigitalCommerceCheckoutService = { ...digital, availabilityFromProjection: async function (request, projection) {
        calls++; return base.call(this, request, projection);
    } };
    await enrichment.consumerSummaries(f.request, f.rows);
    const result = await SERVICE.DefaultDigitalCommerceCheckoutService.availability({ ...f.request, enterpriseCode: 'e',
        productCode: 'offer', variantCode: 'variant', sku: 'SKU', quantity: '1' });
    assert.equal(result.available, true);
    assert.equal(calls, 2);
});

test('Cart still requires an exact SKU even though Product summaries do not select a variant', async () => {
    const f = fixture();
    await assert.rejects(digital.availability({ ...f.request, enterpriseCode: 'e', productCode: 'offer', quantity: '1' }));
    assert.equal(f.calls.pool.length, 0);
});

test('coupon-only delivery requires no physical owner; physical activation failures remain errors', async () => {
    const f = fixture();
    SERVICE.DefaultModuleService = { isLocalModuleActive: name => name === 'inventory' };
    delete SERVICE.DefaultCustomerAvailabilitySummaryService;
    assert.equal((await enrichment.consumerSummaries(f.request, f.rows)).availability.offer.available, false);
    f.row.payload.localizedAttributes = { productType: 'PHYSICAL' };
    await assert.rejects(enrichment.consumerSummaries(f.request, f.rows), /owner is unavailable/);
    SERVICE.DefaultInventoryPublicationService = { deliveryEnabled: async () => true };
    await assert.rejects(enrichment.consumerSummaries(f.request, f.rows), /summary provider is unavailable/);
});

test('conflicting physical/digital projections cannot downgrade an offer to Inventory', async () => {
    const f = fixture();
    f.rows.push({ ...structuredClone(f.row), code: 'other-projection', payload: { localizedAttributes: { productType: 'PHYSICAL' } } });
    await assert.rejects(enrichment.consumerSummaries(f.request, f.rows), /classification/);
    assert.equal(f.calls.inventory.length, 0);
    assert.equal(f.calls.pool.length, 0);
});

test('later Product enrichment member overrides are called through the effective service', async () => {
    const f = fixture(); let calls = 0;
    const layered = { ...enrichment, consumerAvailability: async function (request, rows) {
        calls++; return enrichment.consumerAvailability.call(this, request, rows);
    } };
    assert.equal((await layered.consumerSummaries(f.request, f.rows)).availability.offer.available, false);
    assert.equal(calls, 1);
});

test('digital handoff preserves original signed scope without service impersonation or catalogue-derived authority', async () => {
    for (const authData of [
        { tenant: 't', enterpriseCode: 'e', tokenType: 'access', principalType: 'customer', principalId: 'buyer' },
        { tenant: 't', entCode: 'e', tokenType: 'access', principalType: 'human', principalId: 'operator' },
        { tenant: 't', tokenType: 'access', principalType: 'customer', principalId: 'unscoped' },
        { tenant: 't', enterpriseCode: 'e', tokenType: 'service', principalType: 'service', principalId: 'original-service' },
        undefined,
    ]) {
        const f = fixture(); f.request.authData = authData;
        const original = structuredClone(f.request), handoffs = [];
        const availability = digital.availabilityFromProjection;
        SERVICE.DefaultDigitalCommerceCheckoutService = { ...digital, availabilityFromProjection: async function (input, projection) {
            handoffs.push(input);
            assert.deepEqual(input.authData, authData || {});
            assert.equal(input.enterpriseCode, 'e');
            return availability.call(this, input, projection);
        } };
        await enrichment.consumerSummaries(f.request, f.rows);
        assert.equal(handoffs.length, 1);
        assert.deepEqual(f.request, original);
    }
});

test('physical-only and empty results work without DigitalCore; legacy CURRENT reads remain snapshots', async () => {
    const f = fixture(); f.row.payload.localizedAttributes = { productType: 'PHYSICAL' };
    delete SERVICE.DefaultDigitalCommerceCheckoutService;
    assert.equal((await enrichment.consumerSummaries(f.request, f.rows)).availability.offer.available, false);
    assert.deepEqual(await enrichment.consumerSummaries(f.request, []), { prices: {}, availability: {} });
    const legacy = { ...f.reader, activeSelection: async () => undefined, searchSelected: async () => [{ ...f.row, status: 'CURRENT' }] };
    assert.equal((await legacy.search(f.request, {}, {}))[0].status, 'CURRENT');
    assert.equal(f.calls.inventory.length, 1);
});

test('fixed owner expiry reaches search and PDP for anonymous and signed readers without changing source terms', async t => {
    t.mock.method(Date, 'now', () => Date.parse('2026-10-24T00:00:00.000Z'));
    for (const signed of [false, true]) {
        const f = fixture(), expiry = { mode: 'FIXED', at: '2026-11-08T19:59:59.999Z' };
        f.request.authData = signed ? { tenant: 't', enterpriseCode: 'e', principalType: 'customer' } : {};
        f.row.payload.localizedAttributes.expiresAt = '2099-01-01T00:00:00.000Z';
        const original = structuredClone(f.row), promotions = SERVICE.DefaultPromotionOperationService.promotions;
        SERVICE.DefaultPromotionOperationService.promotions = async r => {
            const rows = await promotions(r); rows[0].couponOffer.expiry = expiry; return rows;
        };
        SERVICE.DefaultPromotionDistributionAdmissionService = { selected: () => true,
            publicAvailabilityBatch: async () => new Map([['offer', { ...known, expiry }]]) };
        const rows = await f.reader.search(f.request, f.reader.query(f.request), {});
        const detail = await f.reader.detail({ ...f.request, productCode: 'offer' });
        for (const card of [f.reader.card(rows[0]), detail.product]) {
            assert.deepEqual(card.availability.expiry, expiry);
            assert.notEqual(card.availability.expiry, expiry);
            assert.equal(card.localizedAttributes.expiresAt, undefined);
        }
        assert.deepEqual(f.row, original);
    }
});

test('malformed and missing selected expiry reject before Digital fallback and never use indexed validity', async () => {
    const accessor = Object.defineProperty({}, 'mode', { enumerable: true, get: () => assert.fail('No accessor evaluation') });
    for (const expiry of [undefined, {}, accessor, { mode: 'NONE', private: 'secret' },
        { mode: 'FIXED', at: 'invalid' }, { mode: 'FIXED', at: '2026-11-08' }, { mode: 'RELATIVE', days: 30 }, null]) {
        const f = fixture();
        f.row.payload.localizedAttributes.expiresAt = '2099-01-01T00:00:00.000Z';
        SERVICE.DefaultPromotionDistributionAdmissionService = { selected: () => true,
            publicAvailabilityBatch: async () => new Map([['offer', { ...known, expiry }]]) };
        await assert.rejects(enrichment.consumerSummaries(f.request, f.rows));
        assert.equal(f.calls.pool.length, 0);
    }
});
