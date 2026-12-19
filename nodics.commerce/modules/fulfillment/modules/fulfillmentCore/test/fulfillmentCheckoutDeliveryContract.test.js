/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
'use strict';
/**
 * @module fulfillmentCore/test/fulfillmentCheckoutDeliveryContract
 * @description Verifies private destination ownership, exact command binding and recovery of customer-safe shipping references.
 * @owner fulfillmentCore
 * @layer test
 * @override Exercise the normal Fulfillment and Cart policies and generated persistence guards for each contract change.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const delivery = require('../src/service/defaultFulfillmentCheckoutDeliveryService');
const operation = require('../src/service/defaultFulfillmentOperationService');
const execution = require('../src/service/defaultFulfillmentReturnExecutionService');
const cartAuthority = require('../../../../checkout/modules/cart/src/service/defaultCartMerchantScopeService');
const schemas = require('../src/schemas/schemas').fulfillmentCore;
const guards = require('../src/interceptors/interceptors');
const address = { line1: '24 Sample Street', city: 'Test City', country: 'AE', postalCode: '00000' };
const method = { code: 'STANDARD', label: 'Standard', requiresAddress: true, price: '0.00',
    currency: 'AED', promise: 'Three days', returnEligible: true };
const pickup = { ...method, code: 'PICKUP', requiresAddress: false };
const original = { cartCode: 'cartA', orderCode: 'orderA', storeCode: 'storeA' };
function fixture() {
    const ownerRef = { module: 'profile', schema: 'customer', code: 'buyerA' };
    const merchantScope = { contractVersion: 1, storeCode: 'storeA', enterpriseCode: 'merchantA', revision: 1 };
    const request = { tenant: 'tenantA', enterpriseCode: 'merchantA', ownerId: 'buyerA', ownerRef,
        actorRef: { principalType: 'customer', loginId: 'buyerA', code: 'buyerA', enterpriseCode: 'buyerEnterprise' },
        participantEnterpriseCode: 'buyerEnterprise', merchantScope, idempotencyKey: 'purchase-9',
        authData: { principalType: 'customer', tokenType: 'access', loginId: 'buyerA', principalId: 'buyerA',
            tenant: 'tenantA', enterpriseCode: 'buyerEnterprise' },
        httpRequest: {}, payload: { cartCode: 'cartA', orderCode: 'orderA', shippingMethod: 'STANDARD', shippingAddress: { ...address } } };
    const cart = { code: 'cartA', currency: 'AED', tenant: request.tenant, enterpriseCode: request.enterpriseCode, ownerId: request.ownerId,
        storeCode: merchantScope.storeCode, ownerRef: structuredClone(ownerRef), participantEnterpriseCode: request.participantEnterpriseCode,
        merchantScope: structuredClone(merchantScope) };
    const rows = new Map();
    const privacy = new WeakSet([request.httpRequest]);
    const calls = { methods: 0, inserts: 0 };
    global.CLASSES = { NodicsError: class extends Error { constructor(code) { super(code); this.code = code; } } };
    global.SERVICE = { DefaultCartMerchantScopeService: cartAuthority, DefaultFulfillmentOperationService: operation,
        DefaultFulfillmentReturnExecutionService: execution,
        DefaultLoggerService: { assertSensitiveRequest: httpRequest => assert.ok(privacy.has(httpRequest)) },
        DefaultFulfillmentMethodReviewService: { store: async () => ({ code: cart.storeCode, enterpriseCode: cart.enterpriseCode, currency: cart.currency }) },
        DefaultFulfillmentCustomerMethodsService: { get: async input => {
            calls.methods++;
            assert.equal(input.tenant, request.tenant);
            return { code: 'SUC_FIND_00000', result: [{ code: input.query.code, storeCode: request.storeCode || cart.storeCode, enterpriseCode: cart.enterpriseCode, tenant: input.tenant, active: true,
                methods: [method, pickup], returnMethods: [] }] };
        } },
        DefaultFulfillmentCheckoutDeliveryRecordService: {
            get: async input => {
                assert.equal(delivery.guardRead(input), true);
                const row = rows.get(input.query.code);
                const result = row ? [structuredClone(row)] : [];
                return { code: 'SUC_FIND_00000', result, count: result.length };
            },
            save: async input => {
                assert.equal(delivery.guardSave(input), true);
                if (rows.has(input.model.code)) throw new Error('Duplicate order');
                calls.inserts++;
                rows.set(input.model.code, structuredClone(input.model));
                return { code: 'SUC_SAVE_00000', result: structuredClone(input.model) };
            },
        } };
    return { request, cart, rows, calls, privacy };
}

test('physical Checkout persists approved terms privately and projects only the two public fields', async () => {
    const { request, cart, rows, calls } = fixture();
    const publicTerms = await delivery.select(request, cart);
    assert.deepEqual(Object.keys(publicTerms).sort(), ['deliveryReference', 'shippingMethod']);
    assert.match(publicTerms.deliveryReference, /^fulfillment-delivery-[a-f0-9]{64}$/);
    assert.equal(publicTerms.shippingMethod, 'STANDARD');
    const saved = rows.get(publicTerms.deliveryReference);
    assert.deepEqual(saved.destination, address);
    assert.deepEqual(saved.method, method);
    assert.deepEqual(saved.purchase.merchantScope, cart.merchantScope);
    assert.equal(saved.purchase.idempotencyKey, request.idempotencyKey);
    assert.equal(Object.hasOwn(saved.purchase, 'authData'), false);
    assert.doesNotMatch(JSON.stringify(publicTerms), /Sample Street|Test City|00000/);
    assert.deepEqual(calls, { methods: 1, inserts: 1 });
});

test('idempotent resume/recovery accepts omitted fields, pins original catalogue and rejects replacement terms', async () => {
    const { request, cart, calls } = fixture();
    const selected = await delivery.select(request, cart);
    SERVICE.DefaultFulfillmentCustomerMethodsService.get = () => assert.fail('a retained selection never reads the current catalogue');
    request.cartCode = 'cartA';
    request.orderCode = 'orderA';
    request.payload = {};
    assert.deepEqual(await delivery.select(request, cart), selected);
    assert.deepEqual(await delivery.retained(request, original, selected), selected);
    request.payload.shippingAddress = { ...address, line1: 'New address' };
    await assert.rejects(delivery.select(request, cart));
    await assert.rejects(delivery.retained(request, original, selected));
    request.payload = { shippingMethod: 'PICKUP' };
    await assert.rejects(delivery.select(request, cart));
    await assert.rejects(delivery.retained(request, original, selected));
    request.payload = {};
    await assert.rejects(delivery.retained(request, original, { ...selected, shippingMethod: 'PICKUP' }));
    await assert.rejects(delivery.retained(request, original, { ...selected, deliveryReference: 'other' }));
    assert.deepEqual(calls, { methods: 1, inserts: 1 });
});

test('tenant, purchasing actor, command, Store, ordered Cart and merchant revision cannot change on readback', async () => {
    const { request, cart, privacy, calls } = fixture();
    const selection = await delivery.select(request, cart);
    for (const edit of [
        r => { r.tenant = r.authData.tenant = 'tenantB'; }, r => { r.idempotencyKey = 'key2'; },
        r => { r.ownerId = r.ownerRef.code = r.authData.principalId = r.actorRef.code = 'buyerB'; },
        r => { r.authData.loginId = r.actorRef.loginId = 'other-login'; },
        r => { r.participantEnterpriseCode = r.authData.enterpriseCode = r.actorRef.enterpriseCode = 'otherEnterprise'; },
        r => { r.merchantScope.storeCode = 'storeB'; }, r => { r.merchantScope.revision = 2; },
        r => { r.enterpriseCode = r.merchantScope.enterpriseCode = 'merchantB'; },
        r => { r.cartCode = 'cartB'; }, r => { r.orderCode = 'orderB'; },
    ]) {
        const changed = structuredClone(request);
        privacy.add(changed.httpRequest);
        edit(changed);
        await assert.rejects(delivery.retained(changed, original, selection));
    }
    for (const field of ['code', 'tenant', 'storeCode', 'enterpriseCode', 'ownerId', 'participantEnterpriseCode']) {
        await assert.rejects(delivery.select(request, { ...cart, [field]: 'other' }));
    }
    await assert.rejects(delivery.select(request, { ...cart, ownerRef: { ...cart.ownerRef, code: 'foreign' } }));
    assert.equal(calls.inserts, 1);
});

test('first use needs complete governed shipping terms and only the destination required by the selected method', async () => {
    for (const change of [p => { delete p.shippingMethod; }, p => { p.shippingMethod = 'UNKNOWN'; },
        p => { delete p.shippingAddress.city; }, p => { p.shippingAddress.city = 'x\u0000y'; },
        p => { p.shippingAddress.country = 'x'.repeat(129); }, p => { p.shippingAddress.freeText = 'unrequested'; },
        p => { p.shippingAddress = []; }, p => { p.shippingMethod = 'PICKUP'; }]) {
        const { request, cart, calls } = fixture();
        change(request.payload);
        await assert.rejects(delivery.select(request, cart));
        assert.equal(calls.inserts, 0);
    }
    const { request, cart, rows } = fixture();
    request.payload.shippingMethod = 'PICKUP';
    delete request.payload.shippingAddress;
    const selection = await delivery.select(request, cart);
    assert.equal(selection.shippingMethod, 'PICKUP');
    assert.equal(Object.hasOwn(rows.get(selection.deliveryReference), 'destination'), false);
    assert.deepEqual(await delivery.retained(request, original, selection), selection);
});

test('uncertain, partial, missing and conflicting owner receipts cannot fabricate historical evidence', async () => {
    const { request, cart, calls } = fixture();
    const originalService = SERVICE.DefaultFulfillmentCheckoutDeliveryRecordService;
    for (const response of [undefined, { code: 'SUC_FIND_00000', result: [], count: 0, total: 2 },
        { code: 'SUC_FIND_00000', result: [], count: 0, failed: true }]) {
        SERVICE.DefaultFulfillmentCheckoutDeliveryRecordService = { ...originalService, get: async () => response };
        await assert.rejects(delivery.select(request, cart));
    }
    SERVICE.DefaultFulfillmentCheckoutDeliveryRecordService = { ...originalService, get: async () => { throw new Error(address.line1); } };
    await assert.rejects(delivery.select(request, cart), e => !e.message.includes(address.line1));
    SERVICE.DefaultFulfillmentCheckoutDeliveryRecordService = { ...originalService, save: async () => ({ code: 'SUC_SAVE_00000', result: {} }) };
    await assert.rejects(delivery.select(request, cart));
    SERVICE.DefaultFulfillmentCheckoutDeliveryRecordService = { ...originalService, save: async () => { throw new Error('unknown'); } };
    await assert.rejects(delivery.select(request, cart));
    await assert.rejects(delivery.retained(request, original, { shippingMethod: 'STANDARD', deliveryReference: 'old' }));
    assert.equal(calls.inserts, 0);
});

test('concurrent purchases and lost acknowledgements reconcile only the original private terms', async () => {
    const { request, cart, rows, calls } = fixture();
    const save = SERVICE.DefaultFulfillmentCheckoutDeliveryRecordService.save;
    SERVICE.DefaultFulfillmentCheckoutDeliveryRecordService.save = async input => { await save(input); throw new Error('reply lost'); };
    const [first, replay] = await Promise.all([delivery.select(request, cart), delivery.select(request, cart)]);
    assert.deepEqual(first, replay);
    assert.deepEqual(rows.get(first.deliveryReference).destination, address);
    assert.equal(calls.inserts, 1);
    const service = SERVICE.DefaultFulfillmentCheckoutDeliveryRecordService;
    const normalGet = service.get;
    service.get = async input => {
        const result = await normalGet(input);
        result.result[0].method.price = 'invalid';
        return result;
    };
    await assert.rejects(delivery.select(request, cart));
});

test('new paid delivery cannot be accepted and a fee introduced later cannot break historical recovery', async () => {
    const { request, cart, calls } = fixture();
    const fetchMethods = SERVICE.DefaultFulfillmentCustomerMethodsService.get;
    let price = '0.0001';
    SERVICE.DefaultFulfillmentCustomerMethodsService.get = async input => {
        const response = await fetchMethods(input);
        response.result[0].methods = [{ ...method, price }];
        return response;
    };
    for (const paid of ['0.0001', '1', '10.00', '9999999999999999.9999']) {
        price = paid;
        await assert.rejects(delivery.select(request, cart));
    }
    assert.equal(calls.inserts, 0);
    price = '0.0000';
    cart.currency = 'USD';
    await assert.rejects(delivery.select(request, cart));
    assert.equal(calls.inserts, 0);
    cart.currency = 'AED';
    const selection = await delivery.select(request, cart);
    price = '22.99';
    cart.currency = 'USD';
    assert.deepEqual(await delivery.select(request, cart), selection);
    assert.deepEqual(await delivery.retained(request, original, selection), selection);
    assert.equal(calls.inserts, 1);
});

test('privacy capture, model capabilities and generated guards restrict access to the owner', async () => {
    const { request, cart, calls } = fixture();
    request.httpRequest = {};
    await assert.rejects(delivery.select(request, cart));
    assert.equal(calls.inserts, 0);
    assert.throws(() => delivery.guardRead({}));
    assert.throws(() => delivery.guardSave({ options: { insertOnly: true } }));
    assert.throws(() => delivery.denyMutation());
    assert.deepEqual(Object.values(guards).map(g => g.trigger).sort(), ['preGet','preRemove','preSave','preUpdate']);
    const schema = schemas.fulfillmentCheckoutDeliveryRecord;
    for (const feature of ['router','backoffice','search','cache','event']) assert.equal(schema[feature].enabled, false);
    assert.equal(schema.indexes.individual.deliveryReference.options.unique, true);
    assert.equal(schemas.consignment.definition.deliveryReference.required, false);
    assert.equal(schemas.consignment.definition.shippingMethod.required, false);
    assert.equal(schemas.consignment.definition.shippingAddress, undefined);
});
