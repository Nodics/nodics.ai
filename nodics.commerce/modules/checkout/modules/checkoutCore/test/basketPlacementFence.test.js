/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module checkoutCore/test/basketPlacementFence.test
 * @description Exercises the placement boundary between a stable Cart revision and the first irreversible owner effect.
 * @layer test
 * @owner checkoutCore
 * @override Keep claim acquisition, dispatch, compensation and replay checks when extending Checkout.
 */
'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const placement = require('../src/service/defaultOrderPlacementService');
const operations = require('../src/service/defaultCheckoutOperationService');

const request = { tenant: 't', enterpriseCode: 'enterprise', ownerId: 'buyer', idempotencyKey: 'checkout',
    ownerRef: { module: 'profile', schema: 'customer', code: 'buyer' }, actorRef: { code: 'buyer' },
    merchantScope: { storeCode: 'store' }, participantEnterpriseCode: 'enterprise',
    payload: { cartCode: 'cart', orderCode: 'order', expectedCartRevision: '7' } };

function setup(t) {
    const previousClasses = global.CLASSES;
    t.after(() => { global.CLASSES = previousClasses; });
    global.CLASSES = { NodicsError: class extends Error { constructor(code) { super(code); this.code = code; } } };
    const effects = [];
    const claim = { cartCode: 'cart', orderCode: 'order', cartRevision: 7, epoch: 23 };
    const calculation = { cartCode: 'cart', cartRevision: 7 };
    const cartWrites = {
        acquireCheckoutClaim: async (input, orderCode) => {
            assert.equal(input, request);
            assert.equal(orderCode, 'order');
            effects.push('claim');
            return claim;
        },
        startCheckoutEffects: async (input, handle) => {
            assert.equal(handle, claim);
            effects.push('start');
        },
        releaseCheckoutClaim: async (input, handle) => {
            assert.equal(handle, claim);
            effects.push('release');
        },
    };
    const ports = {
        cartWrites,
        findPlacement: async () => undefined,
        validateCart: async () => { effects.push('validate'); return { status: 'VALID' }; },
        calculateCart: async () => { effects.push('calculate'); return calculation; },
        reserveInventory: async () => { effects.push('reserve'); return []; },
        requiresPayment: async () => false,
        createOrder: async () => ({ code: 'order', cartCode: 'cart' }),
        releaseFulfillment: async () => ({}),
        complete: async checkpoint => {
            assert.equal(checkpoint.cartWriteClaim, claim);
            return { status: 'COMPLETED' };
        },
        compensate: async () => { effects.push('compensate'); return { status: 'COMPENSATION_REQUIRED' }; },
    };
    return { ports, cartWrites, effects };
}

test('checkout holds the original basket across validation, calculation, admission and finalization', async t => {
    const { ports, effects } = setup(t);
    assert.deepEqual(await placement.place(request, ports), { status: 'COMPLETED' });
    assert.deepEqual(effects, ['claim', 'validate', 'calculate', 'start', 'reserve']);
});

test('an acknowledged completed placement replays before acquiring any basket claim', async t => {
    const { ports, effects } = setup(t);
    ports.findPlacement = async () => ({ status: 'COMPLETED', revision: 2 });
    assert.deepEqual(await placement.place(request, ports), { status: 'COMPLETED', revision: 2 });
    assert.deepEqual(effects, []);
});

test('a losing checkout leaves the other basket writer and the business owners alone', async t => {
    const { ports, cartWrites, effects } = setup(t);
    cartWrites.acquireCheckoutClaim = async () => { throw Error('owner busy'); };
    await assert.rejects(placement.place(request, ports), /owner busy/);
    assert.deepEqual(effects, []);
});

test('a stale calculated revision releases the prepared claim before any reservation', async t => {
    const { ports, effects } = setup(t);
    ports.calculateCart = async () => ({ cartCode: 'cart', cartRevision: 6 });
    await assert.rejects(placement.place(request, ports), { code: 'ERR_CART_WRITE_CONFLICT' });
    assert.deepEqual(effects, ['claim', 'validate', 'release']);
});

test('an interrupted dispatch claim cannot start compensation or a second business effect', async t => {
    const { ports, cartWrites, effects } = setup(t);
    cartWrites.startCheckoutEffects = async () => { throw Error('unknown CAS acknowledgement'); };
    await assert.rejects(placement.place(request, ports), /unknown CAS/);
    assert.deepEqual(effects, ['claim', 'validate', 'calculate']);
});

test('an unconfirmed reservation retains the claim for the original compensation path', async t => {
    const { ports, effects } = setup(t);
    ports.reserveInventory = async () => { effects.push('reserve'); throw Error('reservation acknowledgement lost'); };
    await assert.rejects(placement.place(request, ports), /reservation acknowledgement/);
    assert.deepEqual(effects, ['claim', 'validate', 'calculate', 'start', 'reserve', 'compensate']);
});

test('interrupted final closure never sends an already successful purchase to financial compensation', async t => {
    const { ports, effects } = setup(t);
    ports.complete = async checkpoint => { checkpoint.cartFinalizationStarted = true; throw Error('closing interrupted'); };
    await assert.rejects(placement.place(request, ports), /closing interrupted/);
    assert.deepEqual(effects, ['claim', 'validate', 'calculate', 'start', 'reserve']);
});

test('only the same compensated command can release the basket and a live order retains the fence', async t => {
    const previous = global.SERVICE;
    t.after(() => { global.SERVICE = previous; });
    const row = { ...request, code: 'checkout', cartCode: 'cart', orderCode: 'order', status: 'COMPENSATED',
        evidence: { orderCode: 'order', ownerRef: request.ownerRef, actorRef: request.actorRef,
            merchantScope: request.merchantScope, participantEnterpriseCode: 'enterprise', compensation: [] } };
    let orders = [], releases = 0;
    global.SERVICE = {
        DefaultCheckoutCompensationRecoveryService: { checkpoint: async () => row, rows: async () => orders },
        DefaultCartOperationService: { releaseCompensatedCheckoutClaim: async (scope, orderCode) => {
            assert.equal(scope.idempotencyKey, 'checkout'); assert.equal(scope.cartCode, 'cart');
            assert.equal(orderCode, 'order'); releases++;
        } },
    };
    await operations.releaseCompensatedCart({ ...request, tenant: 'other' }, row);
    await operations.releaseCompensatedCart({ ...request, actorRef: { code: 'other' } }, row);
    await operations.releaseCompensatedCart(request, { ...row, status: 'COMPENSATION_REQUIRED' });
    orders = [{ ...row, status: 'PLACED' }];
    await operations.releaseCompensatedCart(request, row);
    assert.equal(releases, 0);
    orders = [];
    await operations.releaseCompensatedCart(request);
    assert.equal(releases, 1);
});
