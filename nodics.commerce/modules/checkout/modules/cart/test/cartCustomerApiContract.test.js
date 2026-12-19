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
 * @module cart/test/cartCustomerApiContract
 * @description Verifies customer Cart lifecycle route and service contracts.
 * @layer test
 * @owner cart
 * @override Extend the cart test fixtures and expectations when this owner contract changes.
 */

const properties = require('../config/properties');
const routers = require('../src/router/routers');
const pipelines = require('../src/pipelines/pipelines');
const controller = require('../src/controller/defaultCartCustomerController');
const facade = require('../src/facade/defaultCartCustomerFacade');
const service = require('../src/service/defaultCartOperationService');
const storeContext = require('../../../../baseCommerce/modules/store/src/service/defaultStoreContextService');

test('Cart variant resolution delegates to Product without mutable source or caller SKU fallback', async () => {
    const previous = global.SERVICE;
    const previousClasses = global.CLASSES;
    global.CLASSES = { NodicsError: class extends Error {} };
    const request = { tenant: 't', storeCode: 's', locale: 'en', payload: { productCode: 'p', variantCode: 'v' } };
    try {
        global.SERVICE = {
            DefaultProductDiscoveryService: { activeSelection: async input => { global.SERVICE.selectedRequest = input; return []; }, resolveVariantSku: async input => {
                assert.equal(input, global.SERVICE.selectedRequest);
                assert.equal(input.storeCode, 's'); assert.equal(input.productCode, 'p');
                assert.equal(input.variantCode, 'v'); return 'trusted';
            } },
            DefaultProductVariantService: { get: () => assert.fail('No source fallback') },
            DefaultProductSearchProjectionService: { get: () => assert.fail('No duplicate projection query') }
        };
        assert.equal(await service.resolveSku(request), 'trusted');
        await assert.rejects(service.resolveSku({ ...request, payload: { ...request.payload, sku: 'untrusted' } }), /ERR_CART_PRODUCT_UNAVAILABLE/);
        SERVICE.DefaultProductDiscoveryService.resolveVariantSku = async () => undefined;
        assert.equal(await service.resolveSku(request), undefined);
    } finally { global.SERVICE = previous; global.CLASSES = previousClasses; }
});

test('Cart entry distinguishes unresolved variants from missing lookup services and owner failures', async () => {
    const previous = { service: global.SERVICE, classes: global.CLASSES };
    const request = { tenant: 't', storeCode: 's', payload: { productCode: 'p', variantCode: 'v', quantity: '1' } };
    try {
        global.CLASSES = { NodicsError: class extends Error {} };
        global.SERVICE = { DefaultProductDiscoveryService: { activeSelection: async () => [], resolveVariantSku: async () => undefined } };
        await assert.rejects(service.entryModel(request), /ERR_CART_PRODUCT_UNAVAILABLE/);
        global.SERVICE = { DefaultProductVariantService: { get: async () => ({ result: [] }) } };
        await assert.rejects(service.entryModel(request), /ERR_CART_PRODUCT_UNAVAILABLE/);
        const fault = new Error('Product owner read failed');
        global.SERVICE.DefaultProductVariantService.get = async () => { throw fault; };
        await assert.rejects(service.entryModel(request), error => error === fault);
        global.SERVICE = {};
        await assert.rejects(service.entryModel(request), /Product variant lookup is unavailable/);
    } finally { global.SERVICE = previous.service; global.CLASSES = previous.classes; }
});

test('Unselected Cart keeps legacy variant lookup with reader present and no locale', async () => {
    const previous = global.SERVICE;
    try {
        global.SERVICE = {
            DefaultProductDiscoveryService: { activeSelection: async () => undefined,
                resolveVariantSku: () => assert.fail('Unselected store must keep legacy path') },
            DefaultProductVariantService: { get: async input => {
                assert.equal(input.query.code, 'v'); assert.equal(input.query.productCode, 'p');
                return { result: [{ sku: 'legacy-sku' }] };
            } }
        };
        const request = { tenant: 't', storeCode: 'unselected', payload: { productCode: 'p', variantCode: 'v' } };
        assert.equal(await service.resolveSku(request), 'legacy-sku');
        assert.equal(await service.resolveSku({ ...request, payload: { productCode: 'p', sku: 'legacy-explicit' } }), 'legacy-explicit');
    } finally { global.SERVICE = previous; }
});

test('Selected Cart explicit SKU requires activated Product membership', async () => {
    const previous = global.SERVICE;
    const previousClasses = global.CLASSES;
    global.CLASSES = { NodicsError: class extends Error {} };
    try {
        const request = { tenant: 't', storeCode: 's', locale: 'en', payload: { productCode: 'p', sku: 'trusted' } };
        global.SERVICE = { DefaultProductDiscoveryService: {
            activeSelection: async () => ['selected'],
            resolveVariantSku: async input => {
                assert.equal(input.variantCode, undefined);
                assert.equal(input.productCode, 'p');
                return input.sku === 'trusted' ? input.sku : undefined;
            }
        }, DefaultProductVariantService: { get: () => assert.fail('No source fallback') } };
        assert.equal(await service.resolveSku(request), 'trusted');
        await assert.rejects(service.resolveSku({ ...request, payload: { productCode: 'p', sku: 'foreign' } }), /ERR_CART_PRODUCT_UNAVAILABLE/);
        SERVICE.DefaultProductDiscoveryService.activeSelection = async () => [];
        SERVICE.DefaultProductDiscoveryService.resolveVariantSku = async () => undefined;
        await assert.rejects(service.resolveSku(request), /ERR_CART_PRODUCT_UNAVAILABLE/);
        assert.equal(require('../src/utils/statusDefinitions').ERR_CART_PRODUCT_UNAVAILABLE.code, '409');
    } finally { global.SERVICE = previous; global.CLASSES = previousClasses; }
});

test('Cart unavailable inventory maps to a typed business rejection before pricing', async () => {
    const previous = { CONFIG: global.CONFIG, SERVICE: global.SERVICE, CLASSES: global.CLASSES };
    const NodicsError = require('../../../../../../nodics.foundation/modules/nCommon/src/lib/nodicsError');
    try {
        global.CONFIG = { get: () => ({ NodicsError: 'ERR_SYS_00000' }) };
        global.SERVICE = { DefaultStatusService: { get: code => require('../src/utils/statusDefinitions')[code] } };
        global.CLASSES = { NodicsError };
        const engine = require('../src/service/defaultCartCalculationEngineService');
        await assert.rejects(engine.calculate({ tenant: 't', entries: [{ sku: 's', quantity: '1' }] }, {
            inventory: async () => ({ available: false }), pricing: () => assert.fail('No price on rejection'),
            tax: () => {}, promotion: () => {}, exact: {}
        }), error => error.code === 'ERR_CART_INVENTORY_UNAVAILABLE' && error.responseCode === '409');
    } finally { Object.assign(global, previous); }
});
const validationService = require('../src/service/defaultCartValidationService');
test('Cart entry response maps validation rejections without calculation or masking owner faults', async () => {
    const previous = { CONFIG: global.CONFIG, SERVICE: global.SERVICE, CLASSES: global.CLASSES };
    const NodicsError = require('../../../../../../nodics.foundation/modules/nCommon/src/lib/nodicsError');
    try {
        global.CONFIG = { get: () => ({ NodicsError: 'ERR_SYS_00000' }) };
        global.SERVICE = { DefaultStatusService: { get: code => require('../src/utils/statusDefinitions')[code] } };
        global.CLASSES = { NodicsError };
        const cart = { code: 'partner-cart', revision: 4 };
        let validation;
        const effective = { ...service, cartSnapshot: async () => cart,
            validateDirect: async request => {
                assert.equal(request.cartCode, cart.code);
                assert.equal(request.payload.expectedRevision, 4);
                return validation;
            }, calculateDirect: () => assert.fail('Blocked validation must not calculate') };
        for (const reasons of [[{ code: 'STOCK_UNAVAILABLE' }], [{ code: 'INVALID_QUANTITY' }],
            [{ code: 'STOCK_UNAVAILABLE' }, { code: 'MISSING_PRODUCT_OR_SKU' }], []]) {
            validation = { status: 'BLOCKED', blockingReasons: reasons };
            const stockOnly = reasons.length && reasons.every(reason => reason.code === 'STOCK_UNAVAILABLE');
            await assert.rejects(effective.responseWithValidationAndCalculation({ payload: {} }), error =>
                error.code === (stockOnly ? 'ERR_CART_INVENTORY_UNAVAILABLE' : 'ERR_CART_VALIDATION_FAILED') &&
                error.responseCode === (stockOnly ? '409' : '422') && error.validation === validation);
        }
        const ownerError = new Error('Owner evidence unavailable');
        effective.validateDirect = async () => { throw ownerError; };
        await assert.rejects(effective.responseWithValidationAndCalculation({ payload: {} }), error => error === ownerError);
        effective.validateDirect = async () => ({ status: 'VALID', blockingReasons: [] });
        effective.calculateDirect = async () => ({ code: 'partner-calculation' });
        assert.equal((await effective.responseWithValidationAndCalculation({ payload: {} })).calculation.code, 'partner-calculation');
    } finally { Object.assign(global, previous); }
});
const calculationEngine = require('../src/service/defaultCartCalculationEngineService');
const calculationPipelineService = require('../src/service/pipelines/defaultCartCalculationPipelineService');
const calculationPorts = require('../src/service/defaultCommerceCalculationPortsService');
const exact = require('../../../../baseCommerce/modules/pricing/src/service/defaultExactAmountService');
const pricingDecision = require('../../../../baseCommerce/modules/pricing/src/service/defaultPricingDecisionService');
const priceSelection = require('../../../../baseCommerce/modules/pricing/src/service/defaultPriceSelectionService');
const inventorySourcing = require('../../../../baseCommerce/modules/inventory/src/service/defaultInventorySourcingService');
const promotionDecision = require('../../../../baseCommerce/modules/promotion/src/service/defaultPromotionDecisionService');
const taxDecision = require('../../../../baseCommerce/modules/tax/src/service/defaultTaxDecisionEngineService');

let carts;
let entries;
let productVariantLookups;
let productProjectionLookups;

const { generated, installCartWriteClaimFixture } = require('./helpers/cartWriteClaimFixture');

function installGlobals() {
    global.UTILS = { ...global.UTILS, readScopedGeneratedRows: require('../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils').readScopedGeneratedRows };
    carts = [];
    entries = [];
    productVariantLookups = [];
    productProjectionLookups = [];
    delete global.CLASSES;
    global.CONFIG = { get: key => key === 'cart' ? properties.cart : key === 'commerce' ? { enterpriseTenants: { enterpriseX: 'default' } } : undefined };
    global.SERVICE = {
        DefaultCartOperationService: service,
        DefaultStoreContextService: storeContext,
        DefaultCartValidationService: validationService,
        DefaultCartCalculationEngineService: calculationEngine,
        DefaultExactAmountService: exact,
        DefaultPricingDecisionService: pricingDecision,
        DefaultPriceSelectionService: priceSelection,
        DefaultInventorySourcingService: inventorySourcing,
        DefaultPromotionDecisionService: promotionDecision,
        DefaultTaxDecisionEngineService: taxDecision,
        DefaultCartService: generated(carts),
        DefaultCartEntryService: generated(entries),
        DefaultCartCalculationService: {
            save: async request => ({ result: request.model })
        },
        DefaultPriceBookService: {
            get: async request => ({ result: [{ tenant: request.tenant, enterpriseCode: request.query.enterpriseCode, code: 'retailUsd', currency: 'USD', status: 'ACTIVE' }] })
        },
        DefaultPriceRowService: {
            get: async request => ({ result: [{ tenant: request.tenant, enterpriseCode: request.query.enterpriseCode, code: 'active-price-' + request.query.productCode, priceBookCode: 'retailUsd', productCode: request.query.productCode, unitAmount: '10.00', currency: request.query.currency || 'USD', minQuantity: '1', status: 'ACTIVE' }] })
        },
        DefaultInventoryBalanceService: {
            get: async request => ({ result: [{ tenant: request.tenant, enterpriseCode: request.query.enterpriseCode, code: 'balance-main', warehouseCode: 'main', sku: request.query.sku, available: '25', priority: 1, revision: 1 }] })
        },
        DefaultPromotionService: {
            get: async () => ({ result: [] })
        },
        DefaultTaxPolicyService: {
            get: async request => ({ result: [{ tenant: request.tenant, enterpriseCode: request.query.enterpriseCode, code: 'tax-zero', taxCode: 'zero', jurisdiction: 'US', status: 'ACTIVE', rate: '0', revision: 1 }] })
        },
        DefaultProductVariantService: {
            get: async request => {
                productVariantLookups.push(request);
                return {
                    result: request.query.code === 'agoraLinenWrapDressNaturalS' && request.query.productCode === 'agoraLinenWrapDress'
                        ? [{ code: 'agoraLinenWrapDressNaturalS', tenant: request.tenant, productCode: 'agoraLinenWrapDress', sku: 'AGORA-DRESS-LINEN-NAT-S', status: 'ACTIVE' }]
                        : []
                };
            }
        },
        DefaultProductSearchProjectionService: {
            get: async request => {
                productProjectionLookups.push(request);
                return {
                    result: request.query.productCode === 'agoraLeatherTote'
                        ? [{
                            code: 'agoraLeatherTote|agoraApparelStore|en',
                            tenant: request.tenant,
                            productCode: 'agoraLeatherTote',
                            storeCode: 'agoraApparelStore',
                            locale: 'en',
                            status: 'CURRENT',
                            payload: { variantSkuMap: { agoraLeatherToteTanOne: 'AGORA-ACC-TOTE-TAN-ONE' } }
                        }]
                        : []
                };
            }
        },
        DefaultCommerceCalculationPortsService: calculationPorts
    };
    // Operation fixtures isolate admission; merchantScopeContract exercises real Profile/Store/retained scope composition.
    installCartWriteClaimFixture();
    global.FACADE = { DefaultCartCustomerFacade: { ...facade, context: async request => {
        const auth = request.authData || {}, payload = request.payload || {};
        const enterpriseCode = auth.enterpriseCode || auth.entCode || request.enterpriseCode || payload.enterpriseCode;
        const tenant = auth.tenant || request.tenant || CONFIG.get('commerce')?.enterpriseTenants?.[enterpriseCode];
        const ownerId = auth.principalId || auth.code || auth.loginId;
        if (!tenant || !ownerId) throw new Error('Authenticated tenant and customer are required');
        return { ...request, tenant, enterpriseCode, ownerId };
    } } };
}

test.beforeEach(installGlobals);

test('Customer entry mutations preserve typed stock/quantity errors and require inspecting persisted entries', async () => {
    const get = global.CONFIG.get;
    global.CONFIG.get = key => key === 'defaultErrorCodes' ? { NodicsError: 'ERR_SYS_00000' } : get(key);
    global.CLASSES = { NodicsError: require('../../../../../../nodics.foundation/modules/nCommon/src/lib/nodicsError') };
    global.SERVICE.DefaultStatusService = { get: code => require('../src/utils/statusDefinitions')[code] };
    global.SERVICE.DefaultInventoryBalanceService.get = async () => ({ result: [] });
    global.SERVICE.DefaultCartCalculationEngineService = { calculate: () => assert.fail('Blocked entry must not calculate') };
    const authData = { tenant: 'partner-tenant', principalId: 'customer-1' };
    await controller.create({ authData, httpRequest: { body: { cartCode: 'rejected-cart', storeCode: 'partner-store' } } });
    await assert.rejects(controller.addEntry({ authData, httpRequest: {
        params: { cartCode: 'rejected-cart' }, body: { productCode: 'partner-product', sku: 'partner-sku', quantity: '1' }
    } }), error => error.code === 'ERR_CART_INVENTORY_UNAVAILABLE' && error.responseCode === '409');
    const read = await controller.read({ authData, httpRequest: { params: { cartCode: 'rejected-cart' } } });
    assert.equal(read.data.entries.length, 1, 'A rejected response must not be advertised as transaction rollback');
    await assert.rejects(controller.updateEntry({ authData, httpRequest: {
        params: { cartCode: 'rejected-cart', entryCode: read.data.entries[0].code }, body: { quantity: '-1' }
    } }), error => error.code === 'ERR_CART_VALIDATION_FAILED' && error.responseCode === '422');
});

test('Cart detects malformed decimal quantities before Inventory and preserves the owner-owned rejection', async () => {
    const line = { code: 'entry', productCode: 'product', sku: 'sku' };
    const inventory = async () => { throw Error('Invalid quantity reached Inventory'); };
    for (const quantity of ['0x10', '1e2', '01', ' 1 ', 'NaN', '0', '-1', true, ['1']]) {
        const result = await validationService.validateEntry({}, { ...line, quantity }, { inventory });
        assert.deepEqual(result.blockingReasons.map(reason => reason.code), ['INVALID_QUANTITY']);
    }
    for (const quantity of ['0.25', 2]) {
        const stored = service.entryQuantity(quantity);
        const result = await validationService.validateEntry({}, { ...line, quantity: stored }, { inventory: async () => ({ available: true }) });
        assert.equal(result.status, 'VALID');
    }
    const previous = global.CLASSES;
    try {
        global.CLASSES = { NodicsError: class extends Error { constructor(code) { super(code); this.code = code; } } };
        for (const value of [true, ['1'], { quantity: '1' }])
            assert.throws(() => service.entryQuantity(value), { code: 'ERR_CART_VALIDATION_FAILED' });
    } finally { global.CLASSES = previous; }
});

test('Cart preserves explicit zero and out-of-stock decisions while refusing unconfirmed owner results', async () => {
    const cart = { tenant: 'tenant', code: 'cart', entries: [{ code: 'line', productCode: 'product', sku: 'sku', quantity: '1' }] };
    let taxCalls = 0;
    const ports = { exact, inventory: async () => ({ available: true }), pricing: async () => ({ totalAmount: '1.25' }),
        promotion: async () => ({ discountAmount: '0' }), tax: async () => { taxCalls++; return { taxAmount: '0' }; } };
    await assert.rejects(validationService.validate(cart, {}), /Inventory owner/);
    for (const result of [undefined, {}, { available: 'true' }, { available: false, success: false },
        { available: true, failed: true }, { available: true, tenant: 'another' }, { available: true, errors: ['rejected'] }]) {
        const invalid = { ...ports, inventory: async () => result };
        await assert.rejects(validationService.validate(cart, invalid), /decision is unavailable/);
        await assert.rejects(calculationEngine.calculate(cart, invalid), /decision is unavailable/);
    }
    assert.equal((await validationService.validate(cart, { ...ports, inventory: async () => ({ available: false }) })).status, 'BLOCKED');
    for (const result of [undefined, {}, { discountAmount: null }, { discountAmount: '' }, { discountAmount: false },
        { discountAmount: '0', success: false }]) {
        await assert.rejects(calculationEngine.calculate(cart, { ...ports, promotion: async () => result }));
    }
    assert.equal(taxCalls, 0);
    for (const discountAmount of ['0.00', 0]) {
        const result = await calculationEngine.calculate(cart, { ...ports, promotion: async () => ({ discountAmount }) });
        assert.equal(result.discountAmount, '0');
        assert.equal(result.totalAmount, '1.25');
    }
    assert.equal(taxCalls, 2);
    for (const [owner, field] of [['pricing', 'totalAmount'], ['promotion', 'discountAmount'], ['tax', 'taxAmount']]) {
        for (const evidence of [{ tenant: 'other' }, { currency: 'OTHER' }, { success: false }, { error: true }, { failed: true },
            { acknowledged: false }, { errors: ['refused'] }, { code: 'ERR_OWNER' }]) {
            const faulty = { ...ports, [owner]: async () => ({ [field]: '0', ...evidence }) };
            await assert.rejects(calculationEngine.calculate({ ...cart, currency: 'POINTS' }, faulty), /scoped owner decision/);
        }
    }
});

test('Cart customer routes expose create read entry mutation and calculation through secured customer permission', () => {
    assert.equal(routers.cart.customer.create.key, '/carts');
    assert.equal(routers.cart.customer.read.key, '/carts/:cartCode');
    assert.equal(routers.cart.customer.addEntry.key, '/carts/:cartCode/entries');
    assert.equal(routers.cart.customer.updateEntry.method, 'PATCH');
    assert.equal(routers.cart.customer.removeEntry.method, 'DELETE');
    assert.equal(routers.cart.customer.calculate.permission, 'commerce.cart.own');
});

test('Cart calculation pipeline preserves framework error terminal to avoid recursive error handling', () => {
    assert.equal(pipelines.commerceCartCalculationPipeline.handleError, 'handleError');
    assert.equal(pipelines.commerceCartCalculationPipeline.nodes.handleError, undefined);
    assert.equal(pipelines.commerceCartCalculationPipeline.nodes.successEnd, undefined);
});

test('Cart calculation pipeline writes framework success payload for downstream checkout', async () => {
    const response = {};
    const expected = { code: 'calc-1', entries: [] };
    global.SERVICE.DefaultCartOperationService = { calculateDirect: async () => expected };
    await new Promise((resolve, reject) => {
        calculationPipelineService.calculate({}, response, {
            nextSuccess: () => {
                try {
                    assert.equal(response.success, expected);
                    resolve();
                } catch (error) {
                    reject(error);
                }
            },
            error: (request, output, error) => reject(error)
        });
    });
});

test('Cart calculation API redacts backend-only evidence unless called internally', async () => {
    const raw = {
        code: 'calc-1',
        entries: [{
            productCode: 'agoraLinenWrapDress',
            priceDecision: { unitAmount: '129.00', priceRowCode: 'internal-row' },
            availability: { available: true, candidates: [{ warehouseCode: 'internal-warehouse' }] }
        }]
    };
    global.SERVICE.DefaultPipelineService = { start: async () => raw };
    const customer = await service.calculate({});
    assert.equal(JSON.stringify(customer).includes('priceRowCode'), false);
    assert.equal(JSON.stringify(customer).includes('warehouseCode'), false);
    const internal = await service.calculate({ internalUse: true });
    assert.equal(internal, raw);
});

test('Cart customer facade uses customer-owned direct calculation snapshots', async () => {
    let called;
    global.SERVICE.DefaultCartOperationService = {
        calculateDirect: async request => {
            called = request;
            return { code: 'calc-cart1', status: 'CURRENT' };
        },
        calculate: async () => {
            throw new Error('generic calculation pipeline must not handle customer cart calculation route');
        }
    };
    const response = await FACADE.DefaultCartCustomerFacade.calculate({
        authData: { tenant: 'default', principalId: 'customer-1' },
        cartCode: 'cart1',
        payload: { calculationCode: 'calc-cart1' }
    });
    assert.equal(response.code, 'calc-cart1');
    assert.equal(called.ownerId, 'customer-1');
    assert.equal(called.tenant, 'default');
});

test('Cart customer calculation creates stable snapshot code when browser payload omits calculationCode', async () => {
    global.SERVICE.DefaultCartCalculationEngineService = {
        calculate: async cart => ({
            tenant: cart.tenant,
            cartCode: cart.code,
            entries: [{
                productCode: 'agoraLinenWrapDress',
                priceDecision: { unitAmount: '129.00', priceRowCode: 'internal-row' },
                availability: { available: true, candidates: [{ warehouseCode: 'internal-warehouse' }] }
            }]
        })
    };
    global.SERVICE.DefaultCartCalculationService = {
        save: async request => ({ result: request.model })
    };
    carts.push({ code: 'cartPreview', tenant: 'default', ownerId: 'customer-1', storeCode: 'storeOne', revision: 2, currency: 'USD' });
    const calculated = await service.calculateDirect({
        tenant: 'default',
        ownerId: 'customer-1',
        cartCode: 'cartPreview',
        authData: { tenant: 'default', principalId: 'customer-1' },
        payload: { expectedRevision: 2 }
    });
    assert.equal(calculated.code, 'calc-cartPreview-2');
    assert.equal(calculated.cartRevision, 2);
    assert.equal(JSON.stringify(calculated).includes('priceRowCode'), false);
    assert.equal(JSON.stringify(calculated).includes('warehouseCode'), false);
    const internal = await service.calculateDirect({
        tenant: 'default',
        ownerId: 'customer-1',
        cartCode: 'cartPreview',
        authData: { tenant: 'default', principalId: 'customer-1' },
        payload: { expectedRevision: 2 },
        internalUse: true
    });
    assert.equal(JSON.stringify(internal).includes('priceRowCode'), true);
    assert.equal(JSON.stringify(internal).includes('warehouseCode'), true);
});

test('Cart customer API creates a cart and manages active entries for the authenticated owner', async () => {
    let authData = { tenant: 'default', principalId: 'customer-1' };
    let created = await controller.create({ authData, httpRequest: { body: { cartCode: 'cart1', storeCode: 'agoraApparelStore' } } });
    assert.equal(created.data.cart.code, 'cart1');
    assert.equal(created.data.cart.ownerId, 'customer-1');
    assert.equal(created.data.cart.active, true);
    assert.equal(created.data.cart.jurisdiction, properties.cart.customerApi.defaultJurisdiction);
    assert.equal(created.data.cart.currency, properties.cart.customerApi.defaultCurrency);

    let added = await controller.addEntry({ authData, httpRequest: { params: { cartCode: 'cart1' }, body: { productCode: 'agoraLinenWrapDress', sku: 'AGORA-DRESS-S', quantity: '2' } } });
    assert.equal(added.data.entries.length, 1);
    assert.equal(added.data.entries[0].status, 'ACTIVE');
    assert.equal(added.data.entries[0].active, true);
    assert.equal(added.data.validation.status, 'VALID');
    assert.equal(added.data.calculation.cartCode, 'cart1');
    assert.equal(added.data.calculation.entries.length, 1);

    let updated = await controller.updateEntry({ authData, httpRequest: { params: { cartCode: 'cart1', entryCode: 'cart1|agoraLinenWrapDress|AGORA-DRESS-S' }, body: { quantity: '3' } } });
    assert.equal(updated.data.entries[0].quantity, '3');
    assert.equal(updated.data.validation.status, 'VALID');
    assert.equal(updated.data.calculation.entries[0].quantity, '3');

    let removed = await controller.removeEntry({ authData, httpRequest: { params: { cartCode: 'cart1', entryCode: 'cart1|agoraLinenWrapDress|AGORA-DRESS-S' } } });
    assert.equal(removed.data.entries.length, 0);
    assert.equal(removed.data.validation.status, 'VALID');
    assert.equal(removed.data.calculation.entries.length, 0);
});

test('Cart customer API accepts Product variant identity and resolves internal SKU server-side', async () => {
    let authData = { tenant: 'default', principalId: 'customer-1' };
    await controller.create({ authData, httpRequest: { body: { cartCode: 'cartVariant', storeCode: 'agoraApparelStore' } } });

    let added = await controller.addEntry({
        authData,
        httpRequest: {
            params: { cartCode: 'cartVariant' },
            body: { productCode: 'agoraLinenWrapDress', variantCode: 'agoraLinenWrapDressNaturalS', quantity: '1' }
        }
    });

    assert.equal(added.data.entries.length, 1);
    assert.equal(added.data.entries[0].variantCode, 'agoraLinenWrapDressNaturalS');
    assert.equal(added.data.entries[0].sku, 'AGORA-DRESS-LINEN-NAT-S');
    assert.equal(added.data.entries[0].active, true);
    assert.equal(added.data.entries[0].code, 'cartVariant|agoraLinenWrapDress|AGORA-DRESS-LINEN-NAT-S');
    assert.equal(productVariantLookups[0].authData.principalType, 'service');
    assert.deepEqual(productVariantLookups[0].authData.userGroups, ['serviceAccountUserGroup']);
    assert.deepEqual(productVariantLookups[0].authData.groups, ['serviceAccountUserGroup']);
});

test('Cart customer API derives runtime tenant from enterprise and scopes business reads by enterpriseCode', async () => {
    const authData = { enterpriseCode: 'enterpriseX', principalId: 'customer-1' };
    const created = await controller.create({ authData, httpRequest: { body: { cartCode: 'cartEnterprise', storeCode: 'agoraApparelStore' } } });
    const added = await controller.addEntry({ authData, httpRequest: { params: { cartCode: 'cartEnterprise' }, body: { productCode: 'agoraLinenWrapDress', sku: 'AGORA-DRESS-S', quantity: '1' } } });

    assert.equal(created.data.cart.tenant, 'default');
    assert.equal(created.data.cart.enterpriseCode, 'enterpriseX');
    assert.equal(added.data.entries[0].enterpriseCode, 'enterpriseX');
    assert.equal(added.data.validation.enterpriseCode, 'enterpriseX');
    assert.equal(added.data.calculation.enterpriseCode, 'enterpriseX');
});

test('Cart customer API resolves SKU from internal Product search projection when raw variants are unavailable online', async () => {
    let authData = { tenant: 'default', principalId: 'customer-1' };
    await controller.create({ authData, httpRequest: { body: { cartCode: 'cartProjection', storeCode: 'agoraApparelStore', locale: 'en' } } });

    let added = await controller.addEntry({
        authData,
        httpRequest: {
            params: { cartCode: 'cartProjection' },
            body: { productCode: 'agoraLeatherTote', variantCode: 'agoraLeatherToteTanOne', quantity: '1' }
        }
    });

    assert.equal(added.data.entries.length, 1);
    assert.equal(added.data.entries[0].sku, 'AGORA-ACC-TOTE-TAN-ONE');
    assert.equal(productProjectionLookups[0].query.storeCode, 'agoraApparelStore');
    assert.equal(productProjectionLookups[0].query.locale, 'en');
    assert.equal(productProjectionLookups[0].authData.principalType, 'service');
    assert.deepEqual(productProjectionLookups[0].authData.userGroups, ['serviceAccountUserGroup']);
});

test('Cart calculation ports read owner services with internal service groups', async () => {
    let ownerRequests = [];
    global.SERVICE.DefaultExactAmountService = exact;
    global.SERVICE.DefaultPricingDecisionService = pricingDecision;
    global.SERVICE.DefaultPriceSelectionService = priceSelection;
    global.SERVICE.DefaultPriceBookService = {
        get: async request => {
            ownerRequests.push({ service: 'priceBook', request });
            return { result: [{ tenant: 'default', code: 'retailUsd', currency: 'USD', status: 'ACTIVE' }] };
        }
    };
    global.SERVICE.DefaultInventorySourcingService = inventorySourcing;
    global.SERVICE.DefaultPromotionDecisionService = promotionDecision;
    global.SERVICE.DefaultTaxDecisionEngineService = taxDecision;
    global.SERVICE.DefaultPriceRowService = {
        get: async request => {
            ownerRequests.push({ service: 'price', request });
            return {
                result: [
                    { tenant: 'default', code: 'stale-price', productCode: 'agoraDress', unitAmount: '59.99', currency: 'USD', minQuantity: '1' },
                    { tenant: 'default', code: 'active-price', priceBookCode: 'retailUsd', productCode: 'agoraDress', unitAmount: '129.00', currency: 'USD', minQuantity: '1', status: 'ACTIVE' }
                ]
            };
        }
    };
    global.SERVICE.DefaultInventoryBalanceService = {
        get: async request => {
            ownerRequests.push({ service: 'inventory', request });
            return { result: [{ tenant: 'default', code: 'balance-main', warehouseCode: 'main', sku: 'AGORA-DRESS-S', available: '5', priority: 1, revision: 3 }] };
        }
    };
    global.SERVICE.DefaultPromotionService = {
        get: async request => {
            ownerRequests.push({ service: 'promotion', request });
            return { result: [{ tenant: 'default', code: 'welcome10', status: 'ACTIVE', actions: { discountAmount: '10.00' }, conditions: { minimumSubtotal: '100.00' }, revision: 1 }] };
        }
    };
    global.SERVICE.DefaultTaxPolicyService = {
        get: async request => {
            ownerRequests.push({ service: 'tax', request });
            return { result: [{ tenant: 'default', code: 'tax-vat', taxCode: 'vat', jurisdiction: 'AE', status: 'ACTIVE', rate: '0.05', revision: 1 }] };
        }
    };

    let ports = calculationPorts.create({ tenant: 'default', code: 'cart1', jurisdiction: 'AE', correlationId: 'corr-1' });
    await ports.inventory({ tenant: 'default', sku: 'AGORA-DRESS-S', quantity: '1' });
    let price = await ports.pricing({ tenant: 'default', storeCode: 'agoraApparelStore', productCode: 'agoraDress', quantity: '1', currency: 'USD' });
    await ports.promotion({ tenant: 'default', cartCode: 'cart1', subtotal: '129.00', currency: 'USD' });
    await ports.tax({ tenant: 'default', taxableAmount: '119.00', currency: 'USD' });

    assert.equal(price.priceRowCode, 'active-price');
    assert.equal(price.unitAmount, '129');
    assert.deepEqual(ownerRequests.map(item => item.service).sort(), ['inventory', 'price', 'priceBook', 'promotion', 'tax']);
    for (const item of ownerRequests) {
        assert.equal(item.request.authData.principalType, 'service');
        assert.deepEqual(item.request.authData.userGroups, ['serviceAccountUserGroup']);
        assert.deepEqual(item.request.authData.groups, ['serviceAccountUserGroup']);
    }
});

test('Cart customer calculation forwards coupon context through the Promotion owner quote', async () => {
    let promotionQuoteRequest;
    global.SERVICE.DefaultExactAmountService = exact;
    global.SERVICE.DefaultCartCalculationEngineService = calculationEngine;
    global.SERVICE.DefaultPricingDecisionService = pricingDecision;
    global.SERVICE.DefaultPriceSelectionService = priceSelection;
    global.SERVICE.DefaultInventorySourcingService = inventorySourcing;
    global.SERVICE.DefaultTaxDecisionEngineService = taxDecision;
    global.SERVICE.DefaultPriceBookService = {
        get: async () => ({ result: [{ tenant: 'default', code: 'retailUsd', currency: 'USD', status: 'ACTIVE' }] })
    };
    global.SERVICE.DefaultPriceRowService = {
        get: async () => ({ result: [{ tenant: 'default', code: 'active-price', priceBookCode: 'retailUsd', productCode: 'agoraDress', unitAmount: '100.00', currency: 'USD', minQuantity: '1', status: 'ACTIVE' }] })
    };
    global.SERVICE.DefaultInventoryBalanceService = {
        get: async () => ({ result: [{ tenant: 'default', code: 'balance-main', warehouseCode: 'main', sku: 'AGORA-DRESS-S', available: '5', priority: 1, revision: 3 }] })
    };
    global.SERVICE.DefaultPromotionOperationService = {
        quote: async request => {
            promotionQuoteRequest = request;
            return { promotionCode: 'coupon10', couponCode: 'coupon-row-1', discountAmount: '10.00', currency: request.currency, reasonCode: 'COUPON10', sourceHash: 'quote-hash', mutationPerformed: false };
        }
    };
    global.SERVICE.DefaultTaxPolicyService = {
        get: async () => ({ result: [{ tenant: 'default', code: 'tax-vat', taxCode: 'vat', jurisdiction: 'AE', status: 'ACTIVE', rate: '0.05', revision: 1 }] })
    };
    global.SERVICE.DefaultCartCalculationService = {
        save: async request => ({ result: request.model })
    };
    carts.push({ code: 'cartCoupon', tenant: 'default', ownerId: 'customer-1', storeCode: 'agoraApparelStore', jurisdiction: 'AE', revision: 2, currency: 'USD' });
    entries.push({ code: 'entry-1', tenant: 'default', ownerId: 'customer-1', cartCode: 'cartCoupon', productCode: 'agoraDress', sku: 'AGORA-DRESS-S', quantity: '1', status: 'ACTIVE' });

    const calculated = await service.calculateDirect({
        tenant: 'default',
        ownerId: 'customer-1',
        cartCode: 'cartCoupon',
        authData: { tenant: 'default', principalId: 'customer-1' },
        payload: { expectedRevision: 2, couponCode: 'SAVE10', customerGroup: 'VIP', idempotencyKey: 'cart-coupon-1' }
    });

    assert.equal(calculated.discountAmount, '10');
    assert.equal(calculated.totalAmount, '94.5');
    assert.equal(promotionQuoteRequest.couponCode, 'SAVE10');
    assert.equal(promotionQuoteRequest.customerGroup, 'VIP');
    assert.deepEqual(promotionQuoteRequest.productCodes, ['agoraDress']);
    assert.equal(promotionQuoteRequest.idempotencyKey, 'cart-coupon-1');
    assert.equal(promotionQuoteRequest.authData.principalType, 'service');
});

test('Cart customer API rejects unauthenticated ownership context', async () => {
    await assert.rejects(() => controller.create({ httpRequest: { body: { cartCode: 'cart1' } } }), /Authenticated tenant and customer are required/);
});

test('Cart customer API maps non-owned cart reads to access denied when Nodics errors are available', async () => {
    global.CLASSES = {
        NodicsError: class NodicsError extends Error {
            constructor(code, message) {
                super(message);
                this.code = code;
            }
        }
    };
    await controller.create({ authData: { tenant: 'default', principalId: 'customer-1' }, httpRequest: { body: { cartCode: 'cart1', storeCode: 'storeOne' } } });

    await assert.rejects(
        () => controller.read({ authData: { tenant: 'default', principalId: 'customer-2' }, httpRequest: { params: { cartCode: 'cart1' } } }),
        error => error.code === 'ERR_AUTH_00003'
    );
});

test('Cart requires explicit store context even when a legacy configuration fallback exists', async () => {
    assert.equal(properties.cart.customerApi.defaultStoreCode, undefined);
    global.CONFIG = { get: key => key === 'cart' ? { customerApi: { defaultStoreCode: 'legacyStore' } } : undefined };
    for (const storeCode of [undefined, null, '', ' ', ' storeOne', 42, {}, []]) {
        await assert.rejects(() => controller.create({
            authData: { tenant: 'default', principalId: 'customer-1' },
            httpRequest: { body: { storeCode } }
        }), /Store code/);
    }
    assert.equal(carts.length, 0);
});

test('Cart uses the same explicit store for payload, request context and generated identity', async () => {
    const crypto = require('node:crypto');
    const authData = { tenant: 'default', principalId: 'customer-1' };
    const created = [];
    for (const storeCode of ['duStore', 'independentStore']) {
        const fromContext = await controller.create({ authData, storeCode, httpRequest: { body: {} } });
        const fromPayload = await controller.create({ authData, httpRequest: { body: { storeCode } } });
        const legacyExplicitCode = 'cart_' + crypto.createHash('sha1').update(['default', 'customer-1', storeCode].join('|')).digest('hex').slice(0, 16);
        assert.equal(fromContext.data.cart.code, legacyExplicitCode);
        assert.equal(fromPayload.data.cart.code, legacyExplicitCode);
        assert.equal(fromPayload.data.cart.storeCode, storeCode);
        created.push(fromContext.data.cart.code);
    }
    assert.notEqual(created[0], created[1]);
    assert.equal(carts.length, 2);
});

test('recreating an owned Cart inherits its retained market when the request omits it', async () => {
    const authData = { tenant: 'default', principalId: 'customer-1' };
    const save = market => controller.create({ authData, httpRequest: { body: {
        cartCode: 'retainedMarket', storeCode: 'duStore', ...market
    } } });
    await save({ jurisdiction: 'AE', currency: 'AED' });
    const same = await save({});
    assert.equal(same.data.cart.jurisdiction, 'AE');
    assert.equal(same.data.cart.currency, 'AED');
    const explicit = await save({ jurisdiction: 'US', currency: 'USD' });
    assert.equal(explicit.data.cart.jurisdiction, 'US');
    assert.equal(explicit.data.cart.currency, 'USD');
});

test('Cart rejects conflicting store input and rebinding an existing cart before any save', async () => {
    const authData = { tenant: 'default', principalId: 'customer-1' };
    await controller.create({ authData, httpRequest: { body: { cartCode: 'existingCart', storeCode: 'duStore' } } });
    const before = JSON.stringify(carts);
    await assert.rejects(() => controller.create({ authData, storeCode: 'otherStore', httpRequest: { body: { storeCode: 'duStore' } } }), /Store context does not match/);
    await assert.rejects(() => controller.create({ authData, httpRequest: { body: { cartCode: 'existingCart', storeCode: 'otherStore' } } }), /Store context does not match/);
    await assert.rejects(() => controller.addEntry({ authData, storeCode: 'otherStore', httpRequest: { params: { cartCode: 'existingCart' }, body: { productCode: 'p1', sku: 'sku1', quantity: '1' } } }), /Store context does not match/);
    assert.equal(JSON.stringify(carts), before);
    assert.equal(entries.length, 0);
});

test('Existing owned Cart IDs keep persisted store context without rewriting legacy records', async () => {
    const legacy = { code: 'legacyContextOnlyCart', tenant: 'default', ownerId: 'customer-1', storeCode: 'duStore', revision: 7, currency: 'AED' };
    carts.push({ ...legacy });
    const authData = { tenant: 'default', principalId: 'customer-1' };
    const read = await controller.read({ authData, httpRequest: { params: { cartCode: legacy.code } } });
    assert.deepEqual(read.data.cart, legacy);
    assert.deepEqual(carts[0], legacy);
    for (const auth of [{ tenant: 'otherTenant', principalId: 'customer-1' }, { tenant: 'default', principalId: 'otherCustomer' }]) {
        await assert.rejects(() => controller.read({ authData: auth, httpRequest: { params: { cartCode: legacy.code } } }), /Customer Cart not found/);
    }
    delete carts[0].storeCode;
    await assert.rejects(() => controller.read({ authData, storeCode: 'duStore', httpRequest: { params: { cartCode: legacy.code } } }), /Store code is required/);
});

test('Cart delegates context to the effective Store service and fails closed if it is unavailable', async () => {
    const request = { authData: { tenant: 'default', principalId: 'customer-1' }, httpRequest: { body: { storeCode: 'duStore' } } };
    global.SERVICE.DefaultStoreContextService = { ...storeContext, resolveStoreCode: () => { throw new Error('Project store policy rejected'); } };
    await assert.rejects(() => controller.create(request), /Project store policy rejected/);
    delete global.SERVICE.DefaultStoreContextService;
    await assert.rejects(() => controller.create(request), /Store context service is unavailable/);
    assert.equal(carts.length, 0);
});

test('Cart refuses a partial owned basket before pricing and reads over-limit history with its original owner', async () => {
    const tenant = 'dedicated', request = { tenant, ownerId: 'buyer', cartCode: 'cart', authData: { tenant } };
    global.CONFIG = { get: (key, t) => key === 'cart' && t === tenant ? { limits: { maximumCartEntries: 2 } } : undefined };
    const query = { tenant, ownerId: 'buyer', cartCode: 'cart', status: 'ACTIVE' };
    const rows = [1, 2, 3].map(value => ({ ...query, code: String(value) }));
    SERVICE.DefaultCartEntryService.get = async input => {
        const { pageNumber, pageSize } = input.searchOptions;
        assert.equal(pageSize, 2);
        return { code: 'SUC_FIND_00000', count: 3, result: rows.slice((pageNumber - 1) * pageSize, pageNumber * pageSize) };
    };
    await assert.rejects(service.loadEntries(request, true), /limit/);
    assert.deepEqual(await service.loadEntries(request), rows);
    for (const invalid of [null, 0, true, 'NaN', 1.7]) {
        global.CONFIG = { get: () => ({ limits: { maximumCartEntries: invalid } }) };
        assert.throws(() => service.entryLimit(tenant), /Invalid Cart entry limit/);
    }
});

test('repeat shopping keeps the retired source immutable and selects one stable active successor even for concurrent starts', async t => {
    const previousClasses=global.CLASSES;global.CLASSES={NodicsError:class extends Error {}};
    t.after(()=>{global.CLASSES=previousClasses;});
    const authData = { tenant:'default', principalId:'customer-1' };
    const create = body => controller.create({ authData, httpRequest:{ body:{storeCode:'duStore', ...body} } });
    const first = await create({});
    const former = carts.find(row => row.code === first.data.cart.code);
    Object.assign(former,{ status:'PLACED',active:false,revision:5 });
    const snapshot = structuredClone(former);
    const originalSave = SERVICE.DefaultCartService.save;
    SERVICE.DefaultCartService.save = async request => {
        assert.equal(request.options.insertOnly,true);
        if (carts.some(row=>row.code===request.model.code)) throw Error('Duplicate code');
        return originalSave(request);
    };
    const [left,right] = await Promise.all([create({}),create({})]);
    assert.deepEqual(left.data.cart,right.data.cart);
    assert.notEqual(left.data.cart.code,former.code);
    assert.equal(left.data.cart.status,'ACTIVE');
    assert.equal(carts.length,2);
    const explicit = { cartCode:former.code };
    await assert.rejects(create(explicit),/ERR_CART_CLOSED/);
    for(const [operation, body] of [['addEntry',{productCode:'p1',sku:'sku1',quantity:'1'}],['updateEntry',{quantity:'2'}],['removeEntry',{}]]) {
        await assert.rejects(controller[operation]({ authData, httpRequest:{params:{cartCode:former.code,entryCode:'unchanged'},body} }),/ERR_CART_CLOSED/);
    }
    assert.deepEqual(former,snapshot);
    assert.equal(entries.length,0);
    for(let index=1;index<=34;index++) {
        const opened=await create({});
        const row=carts.find(r=>r.code===opened.data.cart.code);
        assert.equal(row.code,former.code+'_'+index);
        Object.assign(row,{status:'PLACED',active:false,revision:1});
    }
    assert.equal((await create({})).data.cart.code,former.code+'_35');
});
test('an active replacement racing checkout cannot overwrite a terminal Cart',async()=>{
    global.CLASSES={NodicsError:class extends Error {}};
    const authData={tenant:'default',principalId:'customer-1'};
    const post = body => controller.create({authData,httpRequest:{body:{storeCode:'duStore',cartCode:'activeToPlaced',...body}}});
    await post({currency:'AED'});
    const update=SERVICE.DefaultCartService.update;
    SERVICE.DefaultCartService.update = async r=>{
        Object.assign(carts[0],{status:'PLACED',active:false,revision:1});
        return update(r);
    };
    await assert.rejects(post({currency:'USD'}),/ERR_CART_WRITE_CONFLICT/);
    assert.deepEqual([carts[0].status,carts[0].revision,carts[0].currency],['PLACED',1,'AED']);
});

function claimFixture() {
    global.CLASSES = {NodicsError:class extends Error { constructor(code) { super(code); this.code = code; } }};
    const request = {tenant:'default', ownerId:'buyer', enterpriseCode:'merchant', storeCode:'store', cartCode:'flow',
        authData:{tenant:'default',principalType:'customer',principalId:'buyer'}, idempotencyKey:'original-place',
        payload:{cartCode:'flow',orderCode:'order-1'}};
    carts.push({tenant:'default', enterpriseCode:'merchant',ownerId:'buyer',storeCode:'store',code:'flow',
        status:'ACTIVE',active:true,revision:0, currency:'USD'});
    const write=SERVICE.DefaultCartWriteClaimService;
    const add={tenant:'default',enterpriseCode:'merchant',ownerId:'buyer',cartCode:'flow',code:'line',productCode:'p',
        sku:'sku',quantity:'1',status:'ACTIVE',active:true,revision:0,correlationId:'trace'};
    return { request, write, add, edit:(key,kind,patch,extra={}) => write.edit(
        {...request,idempotencyKey:key,payload:{},...extra},kind,'line',patch) };
}

test('an original entry can resume after the write and before release; a delayed insert or revision write never overwrites a newer change',async()=>{
    const {request,write,add,edit}=claimFixture();
    let signal,release,first=true;
    const atWrite=new Promise(resolve=>{signal=resolve;});
    const wait=new Promise(resolve=>{release=resolve;});
    const generated=SERVICE.DefaultCartEntryService,original=generated.save;
    generated.save=async input=>{
        assert.equal(input.options.insertOnly,true);
        const result=await original(input);
        if(first){first=false;signal();await wait;}
        return result;
    };
    const delayed=edit('add','ADD',add);
    await atWrite;
    await assert.rejects(service.acquireCheckoutClaim(request,'order-1'),{code:'ERR_CART_WRITE_CONFLICT'});
    await assert.rejects(edit('competing','UPDATE',{quantity:'9'}),{code:'ERR_CART_WRITE_CONFLICT'});
    await edit('add','ADD',add);
    assert.equal(carts[0].revision,1);
    await edit('change','UPDATE',{quantity:'3'});
    release();
    await assert.rejects(delayed,{code:'ERR_CART_WRITE_CONFLICT'});
    await edit('add','ADD',add);
    assert.deepEqual([entries[0].quantity,entries[0].revision,carts[0].revision],['3',1,2]);
    await assert.rejects(edit('change','UPDATE',{quantity:'4'}),{code:'ERR_CART_WRITE_CONFLICT'});

    first=true; let finish,pause;
    const applied=new Promise(resolve=>{pause=resolve;}); const releaseUpdate=new Promise(resolve=>{finish=resolve;});
    const update=generated.update;
    generated.update=async input=>{
        const result=await update(input);
        if(first){first=false;pause();await releaseUpdate;}
        return result;
    };
    const prior=edit('later','UPDATE',{quantity:'2'});
    await applied;
    await edit('later','UPDATE',{quantity:'2'});
    await edit('end','REMOVE',{status:'REMOVED',active:true});
    finish();
    await assert.rejects(prior,{code:'ERR_CART_WRITE_CONFLICT'});
    assert.deepEqual([entries[0].status,entries[0].revision,carts[0].revision],['REMOVED',3,4]);
    // Neither public owner response nor generated entry includes the separate private gate or a pending operation.
    const visible=JSON.stringify(await service.read(request));
    assert.doesNotMatch(visible,/commandDigest|cartLock_|cartEdit_|"epoch"/);
    assert.equal(write!==undefined,true);
});

test('checkout serializes preparation, one effects dispatcher, exact compensation and immutable closure with its original line count',async()=>{
    const {request,add,edit}=claimFixture();
    await edit('one','ADD',add);
    const other={...request,idempotencyKey:'other'};
    await assert.rejects(service.acquireCheckoutClaim({...request,expectedCartRevision:0},'order-1'),{code:'ERR_CART_WRITE_CONFLICT'});
    const handle=await service.acquireCheckoutClaim({...request,expectedCartRevision:1},'order-1');
    assert.equal(handle.cartRevision,1);
    assert.deepEqual(await service.acquireCheckoutClaim(request,'order-1'),handle);
    await assert.rejects(service.acquireCheckoutClaim(other,'order-1'),{code:'ERR_CART_WRITE_CONFLICT'});
    await assert.rejects(edit('blocked','UPDATE',{quantity:'20'}),{code:'ERR_CART_WRITE_CONFLICT'});
    await service.releaseCheckoutClaim(request,handle);
    const reacquired=await service.acquireCheckoutClaim(request,'order-1');
    assert.ok(reacquired.epoch>handle.epoch);
    await assert.rejects(service.releaseCheckoutClaim(request,handle),{code:'ERR_CART_WRITE_CONFLICT'});
    const attempts=await Promise.allSettled([service.startCheckoutEffects(request,reacquired),service.startCheckoutEffects(request,reacquired)]);
    assert.equal(attempts.filter(r=>r.status==='fulfilled').length,1);
    assert.equal(attempts.filter(r=>r.status==='rejected'&&r.reason.code==='ERR_CART_WRITE_CONFLICT').length,1);
    await assert.rejects(service.releaseCheckoutClaim(request,reacquired),{code:'ERR_CART_WRITE_CONFLICT'});
    assert.equal(await service.releaseCompensatedCheckoutClaim(other,'order-1'),false);
    assert.equal(await service.releaseCompensatedCheckoutClaim(request,'order-1'),true);
    assert.equal(await service.releaseCompensatedCheckoutClaim(request,'order-1'),false);
    await assert.rejects(service.acquireCheckoutClaim(request,'order-1'),{code:'ERR_CART_WRITE_CONFLICT'});
    const alternate = {...request, idempotencyKey:'new-independent-order',payload:{cartCode:'flow',orderCode:'order-2'}};
    const final=await service.acquireCheckoutClaim(alternate,'order-2');
    await service.startCheckoutEffects(alternate,final);
    entries.push({...entries[0],code:'unreviewed'});
    await assert.rejects(service.finishCheckoutClaim(alternate,final),{code:'ERR_CART_WRITE_CONFLICT'});
    assert.equal(entries[0].status,'ACTIVE');
    entries.pop();
    assert.equal(await service.releaseCompensatedCheckoutClaim(alternate,'order-2'),false);
    const receipt=await service.finishCheckoutClaim(alternate,final);
    assert.deepEqual(receipt,{cartCode:'flow',cartClosed:true,orderedEntryCount:1});
    assert.deepEqual(await service.finishCheckoutClaim(alternate,final),receipt);
    assert.deepEqual(await service.retainedCheckoutClaim(alternate,'order-2'),{...final,closed:true});
    assert.equal(await service.retainedCheckoutClaim(other,'order-1'),undefined);
    await assert.rejects(service.startCheckoutEffects(alternate,final),{code:'ERR_CART_WRITE_CONFLICT'});
    assert.deepEqual([carts[0].revision,carts[0].status,entries[0].status,entries[0].active],[2,'PLACED','REMOVED',false]);
});

test('historical closed rows stay as retained and the verified already-placed close-only claim never starts financial effects',async()=>{
    const {request,add,edit}=claimFixture();
    assert.equal(await service.retainedCheckoutClaim(request,'order-1'),undefined);
    assert.equal(await service.releaseCompensatedCheckoutClaim(request,'order-1'),false);
    await edit('one','ADD',add);
    await assert.rejects(service.adoptPlacedCheckoutClaim(request,'order-1',['different']),{code:'ERR_CART_WRITE_CONFLICT'});
    const close=await service.adoptPlacedCheckoutClaim(request,'order-1',['line']);
    await assert.rejects(service.startCheckoutEffects(request,close),{code:'ERR_CART_WRITE_CONFLICT'});
    const update=SERVICE.DefaultCartService.update;
    let interrupt=true;
    SERVICE.DefaultCartService.update=async input=>{
        if(interrupt&&input.model.$set.status==='PLACED'){interrupt=false;throw Error('Interrupted after retiring entries');}
        return update(input);
    };
    await assert.rejects(service.finishCheckoutClaim(request,close),/Interrupted/);
    const retained=await service.retainedCheckoutClaim(request,'order-1');
    const done=await service.finishCheckoutClaim(request,retained);
    assert.equal(done.orderedEntryCount,1);
    assert.equal(carts[0].status,'PLACED');
    carts.push({...carts[0],code:'historic'});
    const history={...request,cartCode:'historic',payload:{...request.payload,cartCode:'historic'}};
    assert.equal(await service.retainedCheckoutClaim(history,'order-1'),undefined);
    await assert.rejects(service.acquireCheckoutClaim(history,'order-1'),{code:'ERR_CART_CLOSED'});
});

test('Cart refuses missing storage fences, stale edits, foreign Store and generic Cart or entry authoring',async()=>{
    const {request,add,edit}=claimFixture();
    const inspect=SERVICE.DefaultDatabaseModelHandlerService.inspectIndexes;
    SERVICE.DefaultDatabaseModelHandlerService.inspectIndexes=async()=>({versioned:false,indexes:[]});
    await assert.rejects(edit('one','ADD',add),{code:'ERR_CART_WRITE_CONFLICT'});
    assert.equal(entries.length,0);
    SERVICE.DefaultDatabaseModelHandlerService.inspectIndexes=inspect;
    await assert.rejects(edit('one','ADD',add,{payload:{expectedRevision:1}}),{code:'ERR_CART_WRITE_CONFLICT'});
    await edit('one','ADD',add,{payload:{expectedRevision:0}});
    await assert.rejects(service.acquireCheckoutClaim({...request,storeCode:'foreign'},'order-1'));
    const defs=require('../src/schemas/schemas').cart;
    assert.equal(defs.cartWriteClaimRecord.router.enabled,false);
    assert.equal(defs.cartWriteClaimRecord.backoffice.enabled,false);
    assert.deepEqual(defs.cartWriteClaimRecord.backoffice.operations,[]);
    assert.equal(defs.cartWriteClaimRecord.backoffice.mutationMode,'READ_ONLY');
    for(const schema of [defs.cart,defs.cartEntry]){
        assert.deepEqual(schema.backoffice.operations,['search','read']);
        assert.equal(schema.backoffice.mutationMode,'READ_ONLY');
        assert.equal(schema.service.enabled,true);
    }
});

test('a stable header replacement resumes after the Cart itself was updated; a delayed retry cannot overwrite a new replacement',async()=>{
    const {write,request}=claimFixture();
    const model={currency:'AED',locale:'en'};
    const ctx={...request,idempotencyKey:'change-header',payload:{}};
    const original=SERVICE.DefaultCartWriteClaimRecordService.save;
    let crashed=false;
    SERVICE.DefaultCartWriteClaimRecordService.save=async input=>{
        if (input.model.state==='DONE'&&!crashed) {crashed=true;throw Error('Interrupted after changing header');}
        return original(input);
    };
    await assert.rejects(write.edit(ctx,'REPLACE','flow',model),/Interrupted/);
    assert.equal(carts[0].currency,'AED');
    await assert.rejects(service.acquireCheckoutClaim(request,'order-1'),{code:'ERR_CART_WRITE_CONFLICT'});
    await write.edit(ctx,'REPLACE','flow',model);
    await write.edit({...ctx,idempotencyKey:'new-header'},'REPLACE','flow',{currency:'EUR',locale:'en'});
    await write.edit(ctx,'REPLACE','flow',model);
    assert.equal(carts[0].currency,'EUR');
    assert.equal(carts[0].revision,2);
});

test('an originally retired line in a partially closed historical Order is verified alongside its remaining active line',async()=>{
    const {request,add,edit}=claimFixture();
    await edit('one','ADD',add);
    entries.push({...entries[0],code:'original-retired',revision:3,status:'REMOVED',active:false});
    await assert.rejects(service.adoptPlacedCheckoutClaim(request,'order-1',['line','invented']),{code:'ERR_CART_WRITE_CONFLICT'});
    const claim=await service.adoptPlacedCheckoutClaim(request,'order-1',['original-retired','line']);
    await assert.rejects(service.adoptPlacedCheckoutClaim(request,'order-1',['line']),{code:'ERR_CART_WRITE_CONFLICT'});
    assert.equal((await service.finishCheckoutClaim(request,claim)).orderedEntryCount,2);
    assert.equal(entries.find(row=>row.code==='original-retired').revision,3);
});

test('browser revision strings select the same reviewed basket and empty baskets stop before acquiring an execution claim', async () => {
    const { request, add, edit } = claimFixture();
    const scope = { ...request, payload: { ...request.payload, expectedCartRevision: '0' } };
    await assert.rejects(service.acquireCheckoutClaim(scope, 'order-1'), { code: 'ERR_CART_VALIDATION_FAILED' });
    assert.equal(await service.retainedCheckoutClaim(scope, 'order-1'), undefined);
    await edit('one', 'ADD', add, { payload: { expectedRevision: '0' } });
    for (const value of ['0', '', '1e0', '1.0', false, null, Number.MAX_SAFE_INTEGER + 1]) {
        await assert.rejects(service.acquireCheckoutClaim({ ...scope, payload: { ...scope.payload, expectedCartRevision: value } }, 'order-1'),
            { code: 'ERR_CART_WRITE_CONFLICT' });
    }
    await assert.rejects(service.acquireCheckoutClaim({ ...scope, expectedCartRevision: 1 }, 'order-1'), { code: 'ERR_CART_WRITE_CONFLICT' });
    const handle = await service.acquireCheckoutClaim({ ...scope, payload: { ...scope.payload, expectedCartRevision: '1' } }, 'order-1');
    assert.equal(handle.cartRevision, 1);
});

test('an ambiguous top tier cannot reach a Cart price decision even with a provisional selection', async () => {
    const original = global.SERVICE;
    let decisions = 0;
    global.SERVICE = { DefaultPriceSelectionService:{select:()=>({selected:{code:'first'},conflicts:['second']})},
        DefaultPricingDecisionService:{decide:()=>{ decisions++; }} };
    try {
        const ports = {...calculationPorts,ownerContext:input=>input,activatedDelivery:async()=>false,
            loadPriceRows:async()=>[],loadPriceBooks:async()=>[]};
        await assert.rejects(ports.price({}, {}, {}),/Ambiguous eligible price rows/);
        assert.equal(decisions,0);
    } finally {global.SERVICE=original;}
});
