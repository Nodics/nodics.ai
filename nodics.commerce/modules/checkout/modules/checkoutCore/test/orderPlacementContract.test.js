/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module checkoutCore/test/orderPlacementContract.test
 * @description Checks the authoritative Enterprise spending total and original signed identity during Order
 *   placement.
 * @layer test
 * @owner checkoutCore
 * @override Extend the checkoutCore test fixtures and expectations when this owner contract changes.
 */

'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const placement = require('../src/service/defaultOrderPlacementService');
const placementPorts = require('../src/service/defaultCheckoutPlacementPortsService');

test('Enterprise spending uses the authoritative total and original signed participant before any acquisition', async t => {
    const previous = global.SERVICE;
    t.after(() => { global.SERVICE = previous; });
    const request = { tenant: 'tenant', idempotencyKey: 'place',
        ownerRef: { module: 'profile', schema: 'enterprise', code: 'enterprise' },
        actorRef: { principalType: 'human', code: 'employee', loginId: 'employee-login', enterpriseCode: 'enterprise' },
        authData: { tenant: 'tenant', principalType: 'human', tokenType: 'access' }, authorization: 'Bearer original',
        payload: { amount: '1.00', currency: 'FORGED' } };
    const calculation = { totalAmount: '9007199254740993.01', currency: 'POINTS' };
    const events = [];
    let outcome = { confirmed: true, policyRevision: 3 };
    global.SERVICE = {
      DefaultPaymentProviderSelectionService: require('./paymentOwnerFixture').selection, DefaultCommerceParticipantSpendService: { enforce: async (context, terms) => {
        events.push('admit'); assert.equal(context, request);
        assert.deepEqual(terms, { ownerRef: request.ownerRef, actorRef: request.actorRef,
            amount: calculation.totalAmount, currency: calculation.currency });
        return outcome;
    } } };
    const ports = { findPlacement: async () => undefined, calculateCart: async () => calculation,
        enforceParticipantSpend: placementPorts.create().enforceParticipantSpend,
        reserveInventory: async () => { events.push('reserve'); throw new Error('stop after admission'); },
        compensate: async checkpoint => { events.push('compensate');
            if (outcome?.confirmed) assert.equal(checkpoint.results.spending, outcome);
        } };
    await assert.rejects(placement.place(request, ports), /stop after admission/);
    assert.deepEqual(events, ['admit', 'reserve', 'compensate']);
    for (const denied of [undefined, {}, { confirmed: false }]) {
        events.length = 0; outcome = denied;
        await assert.rejects(placement.place(request, ports), /not confirmed/);
        assert.deepEqual(events, ['admit', 'compensate']);
    }
    events.length = 0; delete SERVICE.DefaultCommerceParticipantSpendService;
    await assert.rejects(placement.place(request, ports), /policy owner is unavailable/);
    assert.deepEqual(events, ['compensate']);
    delete ports.enforceParticipantSpend;
    await assert.rejects(placement.place(request, ports), /admission is unavailable/);
    const existing = { status: 'COMPLETED' };
    ports.findPlacement = async () => existing;
    assert.equal(await placement.place(request, ports), existing);
});

test('Checkout capture uses the retained adapter and original mode, ignoring browser selections and fresh policy', async t => {
    const previous = { CONFIG: global.CONFIG, SERVICE: global.SERVICE };
    t.after(() => { global.CONFIG = previous.CONFIG; global.SERVICE = previous.SERVICE; });
    const fixture = require('./paymentOwnerFixture');
    const adapter = { code: 'stripe-sandbox', paymentMode: 'LOCAL_SANDBOX_DEMO', execute: async () => { throw new Error('Isolated Payment adapter'); } };
    global.CONFIG = { get: () => { throw new Error('Current policy cannot reselect an original charge'); } };
    let dispatched, stored, terminal = 'CAPTURED';
    global.SERVICE = {
        DefaultPaymentProviderSelectionService: fixture.selection, DefaultStripeSandboxAdapterService: adapter,
        DefaultPaymentExecutionService: { execute: async (request, selected) => {
            assert.equal(selected, adapter); dispatched = request;
            return fixture.receipt(request, terminal, 'original-capture');
        } },
    };
    const owner = { ...placementPorts, paymentRepository: () => ({ find: async () => stored }) }, ports = owner.create();
    const request = { tenant: 't', enterpriseCode: 'e', ownerId: 'buyer', authData: { entCode: 'e' },
        idempotencyKey: 'placement-command', payload: { orderCode: 'order', cartCode: 'cart',
            sandboxMode: 'FORGED_BROWSER_MODE', sandboxRefundOutcome: 'REFUND_SUCCEEDED', originalCaptureReceipt: {} } };
    const authorization = fixture.receipt({ tenant: 't', enterpriseCode: 'e', ownerId: 'buyer', orderCode: 'order',
        cartCode: 'cart', idempotencyKey: 'placement-command:payment', operation: 'AUTHORIZE',
        methodCode: 'CARD', providerCode: 'stripe-sandbox', amount: '12.00', currency: 'USD',
        paymentMode: 'LOCAL_SANDBOX_DEMO' }, 'AUTHORIZED', 'original-authorization');
    const order = { code: 'order', cartCode: 'cart' };
    stored = await ports.capturePayment(request, order, authorization);
    assert.equal(dispatched.sandboxMode, 'LOCAL_SANDBOX_DEMO'); assert.equal(dispatched.enterpriseCode, 'e');
    assert.equal(dispatched.ownerId, 'buyer'); assert.equal(dispatched.idempotencyKey, 'placement-command:payment:capture');
    assert.equal(dispatched.providerReference, 'original-authorization');
    assert.equal(dispatched.originalCaptureReceipt, undefined); assert.equal(dispatched.sandboxRefundOutcome, undefined);
    dispatched = undefined; assert.deepEqual(await ports.capturePayment(request, order, authorization), stored);
    assert.equal(dispatched, undefined);
    stored = undefined; terminal = 'CAPTURE_PENDING';
    await assert.rejects(ports.capturePayment(request, order, authorization), { code: 'ERR_CHECKOUT_PAYMENT_CAPTURE_UNCONFIRMED' });
    dispatched = undefined;
    delete authorization.evidence.paymentIntent.mode;
    await assert.rejects(ports.capturePayment(request, order, authorization));
    assert.equal(dispatched, undefined);
});

test('Order placement passes authenticated context into idempotency checkpoint lookup', async () => {
    const authData = { tenant: 'default', userGroups: ['customerUserGroup'] };
    let lookup;
    const existing = { code: 'order-1', status: 'COMPLETED' };
    const request = {
        tenant: 'default',
        ownerId: 'customer-1',
        authData,
        idempotencyKey: 'order-1:place'
    };
    const result = await placement.place(request, {
        findPlacement: async receivedRequest => {
            lookup = receivedRequest;
            return existing;
        }
    });
    assert.equal(result, existing);
    assert.equal(lookup, request);
});

test('Order placement validates calculates reserves digital coupons before payment and releases on failure', async () => {
    const completed = [];
    const request = {
        tenant: 'default',
        ownerId: 'customer-1',
        authData: { tenant: 'default' },
        idempotencyKey: 'order-1:place',
        correlationId: 'corr-1',
        payload: { cartCode: 'cart-1', orderCode: 'order-1' }
    };
    const calculation = {
        code: 'calc-1',
        currency: 'USD',
        totalAmount: '5.00',
        entries: [{ code: 'entry-1', productCode: 'coupon-product', sku: 'COUPON-SKU', quantity: '1', availability: { inventoryStrategy: 'COUPON_CODE_POOL', couponBatchCode: 'batch-1' } }]
    };
    const digitalReservation = [{ code: 'coupon-row-1', entryCode: 'entry-1', status: 'RESERVED' }];
    let releasedDigital = false;
    await assert.rejects(() => placement.place(request, {
        findPlacement: async () => undefined,
        validateCart: async () => {
            completed.push('validate');
            return { status: 'VALID' };
        },
        calculateCart: async () => {
            completed.push('calculate');
            return calculation;
        },
        reserveInventory: async () => {
            completed.push('reserveInventory');
            return [];
        },
        reserveDigitalUnits: async () => {
            completed.push('reserveDigitalUnits');
            return digitalReservation;
        },
        authorizePayment: async () => {
            completed.push('authorizePayment');
            throw new Error('payment failed');
        },
        compensate: async checkpoint => {
            releasedDigital = checkpoint.results.digitalReservation[0].code === 'coupon-row-1';
            completed.push('compensate');
        }
    }), /payment failed/);
    assert.deepEqual(completed, ['validate', 'calculate', 'reserveInventory', 'reserveDigitalUnits', 'authorizePayment', 'compensate']);
    assert.equal(releasedDigital, true);
});

test('Order placement records digital sale and delivery after payment authorization', async () => {
    const completed = [];
    const request = {
        tenant: 'default',
        ownerId: 'customer-1',
        authData: { tenant: 'default' },
        idempotencyKey: 'order-2:place',
        correlationId: 'corr-2',
        payload: { cartCode: 'cart-2', orderCode: 'order-2' }
    };
    const calculation = { code: 'calc-2', currency: 'USD', totalAmount: '5.00', entries: [] };
    const digitalReservation = [{ code: 'coupon-row-2', entryCode: 'entry-2', status: 'RESERVED' }];
    const digitalSale = [{ code: 'coupon-row-2', entryCode: 'entry-2', status: 'SOLD' }];
    const digitalDelivery = [{ code: 'coupon-row-2', entryCode: 'entry-2', status: 'DELIVERED' }];
    const result = await placement.place(request, {
        findPlacement: async () => undefined,
        validateCart: async () => {
            completed.push('validate');
            return { status: 'VALID' };
        },
        calculateCart: async () => {
            completed.push('calculate');
            return calculation;
        },
        reserveInventory: async () => {
            completed.push('reserveInventory');
            return [];
        },
        reserveDigitalUnits: async () => {
            completed.push('reserveDigitalUnits');
            return digitalReservation;
        },
        authorizePayment: async () => {
            completed.push('authorizePayment');
            return { status: 'AUTHORIZED' };
        },
        createOrder: async () => {
            completed.push('createOrder');
            return { code: 'order-2', cartCode: 'cart-2' };
        },
        commitPromotions: async () => {
            completed.push('commitPromotions');
            return { redemption: { code: 'redemption-1', promotionCode: 'coupon5', couponCode: 'coupon-row-1' } };
        },
        confirmDigitalSale: async () => {
            completed.push('confirmDigitalSale');
            return digitalSale;
        },
        releaseFulfillment: async () => {
            completed.push('releaseFulfillment');
            return { code: 'order-2:1' };
        },
        deliverDigitalUnits: async () => {
            completed.push('deliverDigitalUnits');
            return digitalDelivery;
        },
        complete: async (checkpoint, finalResult) => {
            completed.push('complete');
            return { checkpoint, finalResult };
        },
        compensate: async () => completed.push('compensate')
    });
    assert.deepEqual(completed, ['validate', 'calculate', 'reserveInventory', 'reserveDigitalUnits', 'authorizePayment', 'createOrder', 'commitPromotions', 'confirmDigitalSale', 'releaseFulfillment', 'deliverDigitalUnits', 'complete']);
    assert.deepEqual(result.checkpoint.completed, ['VALIDATED', 'CALCULATED', 'RESERVED', 'DIGITAL_RESERVED', 'AUTHORIZED', 'ORDERED', 'PROMOTION_COMMITTED', 'DIGITAL_SOLD', 'RELEASED', 'DIGITAL_DELIVERED']);
    assert.equal(result.finalResult.promotionCommit.redemption.code, 'redemption-1');
    assert.equal(result.finalResult.digitalSale[0].status, 'SOLD');
    assert.equal(result.finalResult.digitalDelivery[0].status, 'DELIVERED');
});


test('Cart validation and payment decisions need affirmative owner evidence before acquiring the next effect', async () => {
    const request = { tenant: 'default', idempotencyKey: 'owner-decisions' };
    for (const [name, value, expected, message] of [
        ['validateCart', undefined, [], /Cart validation failed/],
        ['validateCart', { status: 'SKIPPED' }, [], /Cart validation failed/],
        ['validateCart', { status: 'VALID', success: false }, [], /Cart validation failed/],
        ['requiresPayment', undefined, ['calculate', 'reserve'], /Payment requirement/],
        ['requiresPayment', 'false', ['calculate', 'reserve'], /Payment requirement/],
        ['requiresProviderCapture', null, ['calculate', 'reserve', 'authorize'], /capture requirement/],
    ]) {
        const effects = [];
        let checkpoint;
        const ports = {
            findPlacement: async () => undefined, validateCart: async () => ({ status: 'VALID' }),
            calculateCart: async () => { effects.push('calculate'); return {}; },
            reserveInventory: async () => { effects.push('reserve'); return []; },
            requiresPayment: () => true,
            authorizePayment: async () => { effects.push('authorize'); return { status: 'AUTHORIZED' }; },
            createOrder: async () => { effects.push('order'); throw Error('unexpected order'); },
            compensate: async original => { checkpoint = original; },
            [name]: async () => value,
        };
        await assert.rejects(placement.place(request, ports), message);
        assert.deepEqual(effects, expected);
        assert.equal(checkpoint.completed.includes('VALIDATED'), name !== 'validateCart');
        assert.equal(checkpoint.results.paymentAttempted === true, name === 'requiresProviderCapture');
        assert.equal(checkpoint.results.authorization?.status, name === 'requiresProviderCapture' ? 'AUTHORIZED' : undefined);
    }
});

test('guest admission pins the physical Store and releases the claim before any effect on denial',async()=>{
 const scope=require('node:crypto').createHash('sha256').update(JSON.stringify(['t','e','shop'])).digest('hex').slice(0,32);
 const request={tenant:'t',participantEnterpriseCode:'e',merchantScope:{storeCode:'shop'},ownerId:'owner',
  authData:{principalType:'customer',accessRestriction:{purpose:'PHYSICAL_PURCHASE',scope}},
  payload:{orderCode:'o',cartCode:'c'},idempotencyKey:'key'};
 const entries=[{availability:{inventoryStrategy:'PHYSICAL_STOCK'}}];
 let released=0, seen=0;
 const ports={findPlacement:async()=>undefined,cartWrites:{acquireCheckoutClaim:async()=>({cartCode:'c',cartRevision:1}),
   releaseCheckoutClaim:async()=>{released++;}},
  calculateCart:async()=>({entries,cartCode:'c',cartRevision:1}),
  preparePhysicalDelivery:async()=>{seen++;throw Error('reached delivery');}};
 await assert.rejects(placement.place(request,ports),/reached delivery/);
 request.merchantScope.storeCode='other';
 await assert.rejects(placement.place(request,ports),/physical basket/);
 request.merchantScope.storeCode='shop';
 entries.push({availability:{inventoryStrategy:'COUPON_CODE_POOL'}});
 await assert.rejects(placement.place(request,ports),/physical basket/);
 assert.deepEqual([released,seen],[3,1]);
});
