/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cart/test/cartActivatedPolicyPorts
 * @description Tests ordinary Cart ports against real domain activated readers with retained receipt
 *   fixtures; no runtime/database effects.
 * @layer test
 * @owner cart
 * @override Extend the cart test fixtures and expectations when this owner contract changes.
 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const base = path.resolve(__dirname, '../../../../baseCommerce/modules');
const portsService = require('../src/service/defaultCommerceCalculationPortsService');
const owner = (domain, name) => require(path.join(base, domain, 'src/service', name));
const cart = { tenant: 'tenant-a', enterpriseCode: 'enterprise-a', storeCode: 'store-a', jurisdiction: 'AE', code: 'cart-a', ownerId: 'customer-a', correlationId: 'cart-correlation' };
const input = { tenant: cart.tenant, enterpriseCode: cart.enterpriseCode, productCode: 'product-a', sku: 'sku-a', quantity: '2', currency: 'USD', taxableAmount: '100', storeCode: 'store-a' };

test('Store-scoped rollout uses persisted Cart store and leaves unrelated stores on legacy policies', async () => {
    const f = setup();
    for (const domain of ['pricing', 'inventory', 'tax']) f.selections[domain].storeCode = 'qualified-store';
    const qualified = portsService.create({ ...cart, storeCode: 'qualified-store' });
    assert.equal((await qualified.pricing({ ...input, storeCode: 'spoofed-store' })).unitAmount, '12');
    assert.equal((await qualified.tax(input)).taxAmount, '5');
    assert.deepEqual((await qualified.inventory(input)).candidates.map(row => row.warehouseCode), ['warehouse-a']);
    const legacy = portsService.create({ ...cart, storeCode: 'real-store' });
    let legacyReads = 0;
    global.SERVICE.DefaultPriceBookService = { get: async () => { legacyReads++; return { result: [] }; } };
    global.SERVICE.DefaultPriceRowService = { get: async () => { legacyReads++; return { result: [] }; } };
    await assert.rejects(legacy.pricing({ ...input, storeCode: 'qualified-store' }), /No eligible price/);
    assert.equal(legacyReads, 2);
    global.SERVICE.DefaultTaxPolicyService = { get: async () => ({ result: [{
        tenant: cart.tenant, enterpriseCode: cart.enterpriseCode, code: 'tax-legacy', taxCode: 'LEGACY', jurisdiction: 'AE', status: 'ACTIVE', rate: '0.07', revision: 4
    }] }) };
    assert.equal((await legacy.tax({ ...input, storeCode: 'qualified-store' })).taxAmount, '7');
    assert((await legacy.inventory(input)).candidates.some(row => row.warehouseCode === 'unpublished'));
});

/** Installs read-only retained policies and receipts, using the actual owner readers and decision engines. */
function setup() {
    global.UTILS = { ...global.UTILS, readScopedGeneratedRows: require('../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils').readScopedGeneratedRows };
    const settings = { runtimeRole: { publication: 'OPERATIONAL' } }, selections = {}, evidence = {}, balances = [
        { ...cart, code: 'balance-a', warehouseCode: 'warehouse-a', sku: 'sku-a', available: '3', revision: 1 },
        { ...cart, code: 'balance-unpublished', warehouseCode: 'unpublished', sku: 'sku-a', available: '999', revision: 1 }
    ];
    global.CONFIG = { get: domain => settings[domain] || {} };
    const forbidden = { get: async () => { assert.fail('Activated Cart must not read mutable source policies'); } };
    global.SERVICE = {
        DefaultPriceBookService: forbidden, DefaultPriceRowService: forbidden,
        DefaultModuleService: { isLocalModuleActive: domain => domain === 'publish' || Object.hasOwn(selections, domain) },
        DefaultPublicationDeliverySelectionService: { resolve: async (request, domain) => {
            assert.equal(request.tenant, cart.tenant);
            const selection = selections[domain];
            if (!selection) return { adopted: false };
            if (request.storeCode !== selection.storeCode) return { adopted: true, selected: false };
            return { adopted: true, selected: true, rootCodes: [...selection.rootCodes], revision: 1 };
        } },
        DefaultTaxPolicyService: forbidden, DefaultPromotionService: forbidden,
        DefaultExactAmountService: owner('pricing', 'defaultExactAmountService'),
        DefaultPriceSelectionService: owner('pricing', 'defaultPriceSelectionService'),
        DefaultPricingDecisionService: owner('pricing', 'defaultPricingDecisionService'),
        DefaultInventorySourcingService: owner('inventory', 'defaultInventorySourcingService'),
        DefaultTaxDecisionEngineService: owner('tax', 'defaultTaxDecisionEngineService'),
        DefaultInventoryBalanceService: { get: async () => ({ result: structuredClone(balances) }) }
    };
    const scope = { tenant: cart.tenant, enterpriseCode: cart.enterpriseCode };
    const definitions = {
        pricing: { rootType: 'priceBook', rootCode: 'book-a', records: [
            { schema: 'priceBook', policy: { ...scope, code: 'book-a', versionId: 0, revision: 1, currency: 'USD', status: 'ACTIVE' } },
            { schema: 'priceRow', policy: { ...scope, code: 'row-a', versionId: 2, revision: 7, priceBookCode: 'book-a', productCode: 'product-a', unitAmount: '12.00', minQuantity: '1', currency: 'USD' } }
        ] },
        inventory: { rootType: 'warehouse', rootCode: 'warehouse-a', records: [
            { schema: 'warehouse', policy: { ...scope, code: 'warehouse-a', versionId: 0, revision: 1, status: 'ACTIVE', priority: 9 } }
        ] },
        tax: { rootType: 'taxPolicy', rootCode: 'tax-a', records: [
            { schema: 'taxPolicy', policy: { ...scope, code: 'tax-a', versionId: 2, revision: 99, status: 'ACTIVE', taxCode: 'VAT', jurisdiction: 'AE', rate: '0.05' } }
        ] }
    };
    for (const [domain, definition] of Object.entries(definitions)) {
        const cap = domain[0].toUpperCase() + domain.slice(1);
        settings[domain] = { publication: { runtimeRole: 'ONLINE' } };
        selections[domain] = { storeCode: cart.storeCode, rootCodes: [definition.rootCode] };
        const provider = { ...owner(domain, 'default' + cap + 'PublicationService') };
        const payload = { ...scope, ...definition }, code = provider.fingerprint(payload);
        const release = { ...scope, code, rootType: definition.rootType, rootCode: definition.rootCode, payload, fingerprint: code };
        const pointer = { ...scope, code: provider.pointerCode(definition, cart), version: code, revision: 2, receiptCode: 'receipt-' + domain };
        const receipt = { ...scope, code: pointer.receiptCode, pointerCode: pointer.code, targetVersion: code, expectedRevision: 1, fingerprint: code, applied: true };
        const rows = { release: [release], pointer: [pointer], receipt: [receipt] };
        provider.targetServices = () => Object.fromEntries(Object.entries(rows).map(([key, records]) => [key, {
            get: async ({ query }) => {
                const result = records.filter(record => Object.entries(query).every(([field, value]) => record[field] === value)).map(record => structuredClone(record));
                return { code: 'SUC_FIND_00000', count: result.length, result };
            }
        }]));
        global.SERVICE['Default' + cap + 'PublicationService'] = provider;
        evidence[domain] = rows;
    }
    settings.pricing.publication.delivery = { rowReleases: false };
    settings.promotion = { publication: { runtimeRole: 'ONLINE' } };
    selections.promotion = { storeCode: cart.storeCode, rootCodes: ['offer-a'] };
    SERVICE.DefaultPromotionPublicationService = owner('promotion', 'defaultPromotionPublicationService');
    return { ports: portsService.create(cart), settings, selections, evidence, balances };
}

test('ordinary Cart Pricing and async Tax use retained receipts without source pre-reads', async () => {
    const { ports } = setup();
    const price = await ports.pricing(input);
    assert.equal(price.unitAmount, '12');
    assert.equal(price.totalAmount, '24');
    const tax = await ports.tax(input);
    assert.equal(tax.taxAmount, '5');
    assert.equal(tax.policyVersion, '2');
    assert.equal(tax.jurisdiction, 'AE');
});

test('ordinary Cart Inventory uses active warehouse policy and live physical balances only', async () => {
    const { ports, balances } = setup();
    assert.deepEqual((await ports.inventory(input)).candidates.map(item => item.warehouseCode), ['warehouse-a']);
    balances[0].available = '1';
    assert.equal((await ports.inventory(input)).available, false);
    balances.splice(0, balances.length, { ...cart, sku: 'sku-a', available: '8', revision: 9, inventoryStrategy: 'COUPON_CODE_POOL', couponBatchCode: 'batch-a' });
    const unsupported = await ports.inventory(input);
    assert.equal(unsupported.strategy, 'PHYSICAL_STOCK');
    assert.equal(unsupported.available, false);
});

test('missing active receipts and conflicting Cart scope reject without source fallback', async () => {
    const { ports, evidence } = setup();
    for (const domain of ['pricing', 'inventory', 'tax']) {
        evidence[domain].receipt.length = 0;
        await assert.rejects(ports[domain](input), /receipt mismatch/);
        await assert.rejects(ports[domain]({ ...input, enterpriseCode: 'other' }), /scope mismatch/);
    }
    await assert.rejects(ports.promotion(input), /Activated Promotion owner/);
});

test('Promotion delegates the existing quote owner and negotiated Pricing retains its private authority', async () => {
    setup();
    const ownerRef = { module: 'profile', schema: 'customer', code: cart.ownerId };
    const scopedCart = { ...cart, locale: 'en', ownerRef };
    const ports = portsService.create(scopedCart, { tenant: cart.tenant, enterpriseCode: 'participant', locale: 'en',
        ownerId: 'signed-actor-not-canonical-owner', ownerRef: { module: 'profile', schema: 'customer', code: 'signed-actor-not-canonical-owner' },
        authData: { tenant: cart.tenant, enterpriseCode: 'participant', tokenType: 'access', principalType: 'customer', principalId: cart.ownerId } });
    global.SERVICE.DefaultPromotionOperationService = { trustedQuote: async (original, request) => {
        assert.equal(original.ownerId, cart.ownerId);
        assert.deepEqual(original.ownerRef, ownerRef);
        assert.equal(request.enterpriseCode, cart.enterpriseCode);
        assert.equal(request.authData.tenant, cart.tenant);
        assert.equal(request.authData.principalType, 'service');
        return { discountAmount: '4' };
    } };
    assert.equal((await ports.promotion(input)).discountAmount, '4');
    global.SERVICE.DefaultNegotiatedPriceService = { decide: async request => ({ quote: request.priceQuoteCode }) };
    assert.equal((await ports.pricing({ ...input, priceQuoteCode: 'private-quote' })).quote, 'private-quote');
});

test('unselected delivery retains ordinary reads and synchronous Tax compatibility', async () => {
    const { ports, selections } = setup();
    selections.pricing.storeCode = 'other-store';
    selections.tax.storeCode = 'other-store';
    let reads = 0;
    global.SERVICE.DefaultPriceBookService = { get: async () => { reads++; return { result: [{ ...cart, code: 'b', currency: 'USD', status: 'ACTIVE' }] }; } };
    global.SERVICE.DefaultPriceRowService = { get: async () => { reads++; return { result: [{ ...cart, code: 'r', productCode: 'product-a', priceBookCode: 'b', currency: 'USD', unitAmount: '2', minQuantity: '1' }] }; } };
    global.SERVICE.DefaultTaxPolicyService = { get: async () => { reads++; return { result: [{ ...cart, code: 'tax-vat', taxCode: 'VAT', status: 'ACTIVE', rate: '0.02', revision: 1 }] }; } };
    assert.equal((await ports.pricing(input)).unitAmount, '2');
    assert.equal((await ports.tax(input)).taxAmount, '2');
    assert.equal(reads, 3);
});

test('activated Promotion quote separates detached original authority from seller service auth', async t => {
    const previous = { SERVICE: global.SERVICE, CONFIG: global.CONFIG };
    t.after(() => Object.assign(global, previous));
    const { selections } = setup();
    const authData = { tenant: cart.tenant, enterpriseCode: cart.enterpriseCode, tokenType: 'access',
        principalType: 'customer', principalId: cart.ownerId };
    const original = { ...input, ownerId: cart.ownerId, authData: structuredClone(authData) };
    const ports = portsService.create(cart, original), reads = [];
    SERVICE.DefaultPromotionOperationService = { trustedQuote: async (source, request) => { reads.push({ source, request }); return { discountAmount: '0' }; },
        quote: async request => { reads.push({ request }); return { discountAmount: '0' }; } };
    original.authData.enterpriseCode = 'foreign';
    await ports.promotion(input);
    assert.deepEqual(reads[0].source.authData, authData);
    assert.equal(reads[0].request.authData.principalType, 'service');
    assert.notEqual(reads[0].source.authData, original.authData);
    reads[0].source.authData.enterpriseCode = 'mutated-downstream';
    await ports.promotion(input);
    assert.deepEqual(reads[1].source.authData, authData, 'A quote cannot alter the retained origin for the next call');
    assert.notEqual(reads[0].source.authData, reads[1].source.authData);
    await assert.rejects(ports.promotion({ ...input, enterpriseCode: 'foreign' }), /scope mismatch/);
    assert.equal(reads.length, 2);
    selections.promotion.storeCode = 'other-store';
    await portsService.create(cart, original).promotion({ ...input, authData: { principalType: 'customer' } });
    assert.equal(reads[2].request.authData.principalType, 'service', 'Unselected defaults preserve existing internal calculation authority');
});

test('row delivery Cart pricing obtains exact owner Product pins and ignores supplied pins', async t => {
    const previous = { SERVICE: global.SERVICE, CONFIG: global.CONFIG };
    t.after(() => Object.assign(global, previous));
    const f = setup(), reads = [], pins = [{ productCode: 'product-a', storeCode: 'store-a', targetVersion: 'a'.repeat(64) }];
    delete f.settings.pricing.publication.delivery.rowReleases;
    SERVICE.DefaultProductDiscoveryService = { consumerReferences: async (context, items) => {
        assert.equal(context.locale, 'en'); assert.equal(context.storeCode, 'store-a');
        assert.equal(context.authData.principalType, 'service');
        assert.deepEqual(items, [{ productCode: 'product-a', sku: 'sku-a', variantCode: undefined }]);
        return structuredClone(pins);
    } };
    const publication = SERVICE.DefaultPricingPublicationService;
    publication.rowProductCodes = async () => publication.rowDeliveryAllowed() ? ['product-a'] : [];
    const read = publication.readConfigured.bind(publication);
    publication.readConfigured = async request => { reads.push(structuredClone(request)); return read(request); };
    const ports = portsService.create({ ...cart, storeCode: 'store-a', locale: 'en' });
    assert.equal((await ports.pricing({ ...input, productReferences: [{ targetVersion: 'foreign' }] })).totalAmount, '24');
    assert.deepEqual(reads[0].productReferences, pins);
    SERVICE.DefaultProductDiscoveryService.consumerReferences = async () => { throw new Error('Product pin failure'); };
    await assert.rejects(ports.pricing(input), /Product pin failure/);
    delete SERVICE.DefaultProductDiscoveryService;
    await assert.rejects(ports.pricing(input), /Product publication owner/);
    assert.equal(reads.length, 1, 'No price read without the consumed Product');
    f.settings.pricing.publication.delivery.rowReleases = false;
    assert.equal((await ports.pricing(input)).totalAmount, '24');
});

test('global row delivery leaves book-only and unrelated Cart prices unchanged without Product admission', async t => {
    const previous = { SERVICE: global.SERVICE, CONFIG: global.CONFIG };
    t.after(() => Object.assign(global, previous));
    const f = setup();
    f.settings.pricing.publication.delivery.rowReleases = true;
    SERVICE.DefaultProductDiscoveryService = { consumerReferences: () => assert.fail('Unrelated Cart must not request Product authority') };
    const ports = portsService.create({ ...cart, storeCode: 'store-a' });
    assert.equal((await ports.pricing(input)).totalAmount, '24');
    for (const change of [{ productCode: 'unrelated' }, { storeCode: 'unrelated' }, { priceBookCode: 'unrelated' }]) {
        f.evidence.pricing.pointer.push({ tenant: cart.tenant, enterpriseCode: cart.enterpriseCode,
            code: 'unrelated-row', rootType: 'priceRow', rootCode: 'unrelated', priceBookCode: 'book-a',
            storeCode: 'store-a', productCode: input.productCode, version: 'a'.repeat(64), receiptCode: 'unread', ...change });
        assert.equal((await ports.pricing({ ...input, productReferences: [{ targetVersion: 'forged' }] })).totalAmount, '24');
        f.evidence.pricing.pointer.pop();
    }
});

test('all calculation ports enforce the retained Cart tenant and merchant before choosing owner policies', async () => {
    const f = setup(), ports = f.ports;
    for (const selected of ['pricing', 'inventory', 'tax', 'promotion']) {
        for (const change of [{ enterpriseCode: 'foreign' }, { tenant: 'foreign' }])
            await assert.rejects(ports[selected]({ ...input, ...change }), /Cart calculation scope mismatch/);
    }
    await assert.rejects(ports.pricing({ ...input, priceQuoteCode: 'private-quote', enterpriseCode: 'foreign' }),
        /Cart calculation scope mismatch/);
});
