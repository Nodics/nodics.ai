/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.commerce/test/commercePhases3To7Contract.test
 * @description Exercises Cart calculation, order placement and payment execution across the Commerce
 *   lifecycle.
 * @layer test
 * @owner nodics.commerce
 * @override Extend the nodics.commerce test fixtures and expectations when this owner contract changes.
 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
'use strict';
const assert = require('node:assert/strict'); const path = require('node:path'); const crypto = require('node:crypto');
const root = path.resolve(__dirname, '../modules');
const exact = require(path.join(root, 'baseCommerce/modules/pricing/src/service/defaultExactAmountService'));
const cart = require(path.join(root, 'checkout/modules/cart/src/service/defaultCartCalculationEngineService'));
const placement = require(path.join(root, 'checkout/modules/checkoutCore/src/service/defaultOrderPlacementService'));
const payment = require(path.join(root, 'payment/modules/paymentCore/src/service/defaultPaymentExecutionService'));
const callback = require(path.join(root, 'payment/modules/paymentProviders/modules/paymentProviderCore/src/service/defaultPaymentCallbackSecurityService'));
const stripeSandbox = require(path.join(root, 'payment/modules/paymentProviders/modules/stripeProvider/src/service/defaultStripeSandboxAdapterService'));
const fulfillment = require(path.join(root, 'fulfillment/modules/fulfillmentCore/src/service/defaultFulfillmentLifecycleService'));
const lifecycle = require(path.join(root, 'checkout/modules/order/src/service/defaultOrderLifecycleService'));
(async function () {
    const calculation = await cart.calculate({ tenant: 't1', code: 'c1', revision: 1, storeCode: 's1', currency: 'USD', correlationId: 'x', entries: [{ code: 'e1', sku: 'sku', productCode: 'p', quantity: '2' }] }, {
        exact, inventory: async () => ({ available: true }), pricing: async () => ({ totalAmount: '20', sourceHash: 'p' }),
        promotion: async () => ({ discountAmount: '2', sourceHash: 'd' }), tax: async () => ({ taxAmount: '0.9', sourceHash: 't' })
    });
    assert.equal(calculation.totalAmount, '18.9');
    const completed = [];
    const placed = await placement.place({ tenant: 't1', idempotencyKey: 'i', correlationId: 'x' }, {
        findPlacement: async () => null, calculateCart: async () => 'calc', reserveInventory: async () => 'reserve',
        authorizePayment: async () => ({ status: 'AUTHORIZED', providerReference: 'auth' }), createOrder: async () => ({ code: 'o1' }), releaseFulfillment: async () => 'release',
        complete: async (checkpoint, result) => { completed.push(...checkpoint.completed); return result; }, compensate: async () => { throw new Error('unexpected compensation'); }
    });
    assert.equal(placed.order.code, 'o1');
    assert.deepEqual(completed, ['VALIDATED', 'CALCULATED', 'RESERVED', 'DIGITAL_RESERVED', 'AUTHORIZED', 'ORDERED', 'DIGITAL_SOLD', 'RELEASED', 'DIGITAL_DELIVERED']);
    assert.deepEqual(placed.digitalReservation, []);
    assert.deepEqual(placed.digitalSale, []);
    assert.deepEqual(placed.digitalDelivery, []);
    assert.equal(placed.capture, undefined);
    assert.equal(placed.promotionCommit, undefined);
    let compensation;
    await assert.rejects(() => placement.place({ tenant: 't1', idempotencyKey: 'failed', correlationId: 'failure' }, {
        findPlacement: async () => null, calculateCart: async () => 'calc', reserveInventory: async () => ['reserve'],
        authorizePayment: async () => { throw Object.assign(new Error('provider unavailable'), { code: 'PROVIDER_UNAVAILABLE' }); },
        createOrder: async () => { throw new Error('must not create'); }, releaseFulfillment: async () => { throw new Error('must not release'); },
        complete: async () => { throw new Error('must not complete'); }, compensate: async (checkpoint, error, request) => { compensation = { checkpoint, error, request }; }
    }), /provider unavailable/u);
    assert.deepEqual(compensation.checkpoint.completed, ['VALIDATED', 'CALCULATED', 'RESERVED', 'DIGITAL_RESERVED']);
    assert.deepEqual(compensation.checkpoint.results.validation, { status: 'SKIPPED' });
    assert.deepEqual(compensation.checkpoint.results.digitalReservation, []);
    assert.equal(compensation.checkpoint.results.authorization, undefined);
    assert.equal(compensation.error.code, 'PROVIDER_UNAVAILABLE'); assert.equal(compensation.request.idempotencyKey, 'failed');
    let records = 0; const paid = await payment.execute({ tenant: 't1', operation: 'AUTHORIZE', amount: '18.9', currency: 'USD', providerToken: 'opaque', idempotencyKey: 'p1', correlationId: 'x' }, { code: 'sandbox', execute: async () => ({ reference: 'ref', status: 'AUTHORIZED' }) }, { find: async () => null, record: async value => { records += 1; return value; } });
    assert.equal(paid.status, 'AUTHORIZED'); assert.equal(records, 1);
    const sandboxAuthorization = await stripeSandbox.execute({ tenant: 't1', operation: 'AUTHORIZE', providerToken: 'tok_test_ok', idempotencyKey: 'sandbox-1' });
    const replayedAuthorization = await stripeSandbox.execute({ tenant: 't1', operation: 'AUTHORIZE', providerToken: 'tok_test_ok', idempotencyKey: 'sandbox-1' });
    assert.equal(sandboxAuthorization.status, 'AUTHORIZED'); assert.equal(sandboxAuthorization.reference, replayedAuthorization.reference);
    assert.equal((await stripeSandbox.execute({ tenant: 't1', operation: 'REFUND', providerToken: 'tok_test_ok', idempotencyKey: 'sandbox-2' })).status, 'REFUNDED');
    const secret = 'test-secret'; const timestamp = Date.now(); const body = '{"id":"1"}'; const signature = crypto.createHmac('sha256', secret).update(timestamp + '.' + body).digest('hex');
    assert.equal((await callback.verify({ signature, timestamp, body, eventId: 'evt1' }, secret, { exists: async () => false, record: async () => true }, timestamp)).verified, true);
    const noReplayAccess = {
        exists: () => assert.fail('Invalid callback time must be rejected before replay storage'),
        record: () => assert.fail('Invalid callback time must not be recorded')
    };
    for (const invalidTime of ['unknown', ' ', Infinity, timestamp - 300001, timestamp + 300001]) {
        await assert.rejects(callback.verify({ signature, timestamp: invalidTime, body, eventId: 'evt2' },
            secret, noReplayAccess, timestamp), /Callback expired/u);
    }
    await assert.rejects(callback.verify({ signature, timestamp, body, eventId: 'evt1' },
        secret, noReplayAccess, NaN), /Callback expired/u);
    await assert.rejects(callback.verify({ signature, timestamp, body, eventId: 'evt1' }, secret,
        { exists: async () => true, record: () => assert.fail('Duplicate must not be recorded') }, timestamp), /Callback replay/u);
    const bytes = Buffer.from([0xff, 0, 0x01]);
    const rawSignature = crypto.createHmac('sha256', secret).update(String(timestamp) + '.').update(bytes).digest('hex');
    let recorded = 0; const concurrentStore = { exists: async () => false, record: async () => { recorded++; } };
    const event = { signature: rawSignature, timestamp, body: bytes, eventId: 'binary-event' };
    const deliveries = await Promise.allSettled([callback.verify(event, secret, concurrentStore, timestamp),
        callback.verify(event, secret, concurrentStore, timestamp)]);
    assert.equal(deliveries.filter(result => result.status === 'fulfilled').length, 1);
    assert.equal(recorded, 1);
    await assert.rejects(callback.verify({ ...event, signature: 'invalid-signature' }, secret, noReplayAccess, timestamp), /evidence/);
    await assert.rejects(callback.verify({ ...event, body: {} }, secret, noReplayAccess, timestamp), /evidence/);
    await assert.rejects(callback.verify(event, secret, { exists: async () => false, record: async () => false }, timestamp), /receipt was refused/);
    await assert.rejects(callback.verify(event, secret, { exists: async () => undefined, record: () => assert.fail('Unknown replay state') }, timestamp), /unconfirmed/);
    assert.throws(() => fulfillment.transition({ tenant: 't1', status: 'READY', revision: 1 }, 'DELIVERED', 'u1'), /Invalid/u);
    assert.equal(fulfillment.transition({ tenant: 't1', status: 'READY', revision: '1' }, 'SHIPPED', 'u1').revision, 2);
    for (const revision of [undefined, null, false, '1x', 1.5, -1, Number.MAX_SAFE_INTEGER])
        assert.throws(() => fulfillment.transition({ tenant: 't1', status: 'READY', revision }, 'SHIPPED', 'u1'), /Invalid fulfillment transition/);
    assert.throws(() => fulfillment.transition({ tenant: 't1', status: 'constructor', revision: 0 }, 'SHIPPED', 'u1'), /Invalid fulfillment transition/);
    assert.equal(fulfillment.transition({ tenant: 't1', orderCode: 'o1', status: 'READY', revision: 1, correlationId: 'x' }, 'SHIPPED', 'u1').toStatus, 'SHIPPED');
    const reversed = await lifecycle.process({ tenant: 't1', orderCode: 'o1', requestType: 'RETURN', idempotencyKey: 'r1' }, {
        find: async () => null, evaluatePolicy: async () => ({ eligible: true, requiresApproval: false }),
        fulfillmentIntent: async () => ({ status: 'RECEIVED', code: 'return-receipt' }),
        inventoryDisposition: async () => ({ status: 'RESTOCKED', code: 'return-disposition' }),
        paymentIntent: async () => ({ status: 'REFUND_SUCCEEDED', transactionCode: 'refund-transaction' }),
        complete: async (request, evidence) => ({ status: 'COMPLETED', ...evidence })
    });
    assert.equal(reversed.status, 'COMPLETED');
    assert.equal(reversed.fulfillment.status, 'RECEIVED');
    assert.equal(reversed.inventory.status, 'RESTOCKED');
    assert.deepEqual(reversed.payment, { status: 'REFUND_SUCCEEDED', transactionCode: 'refund-transaction' });
    console.log('Commerce transaction and checkout contract validated');
})().catch(error => { console.error(error); process.exitCode = 1; });
