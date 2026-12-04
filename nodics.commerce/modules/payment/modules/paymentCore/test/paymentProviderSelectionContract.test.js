/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";
/**
 * @module paymentCore/test/paymentProviderSelectionContract
 * @description Verifies admitted new payments and retained original provider routing.
 * @layer test
 * @owner paymentCore
 * @override Extend the paymentCore test fixtures and expectations when this owner contract changes.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const service = require('../src/service/defaultPaymentProviderSelectionService');
const execution = require('../src/service/defaultPaymentExecutionService');
const defaults = require('../config/properties').commerce.payment;
const stripe = require('../../paymentProviders/modules/stripeProvider/config/properties').commerce.payment;
const loyalty = require('../../paymentProviders/modules/loyaltyRewardProvider/config/properties').commerce.payment;

/** Composes Framework and active provider settings with isolated adapters and a deliberate Local selection. */
function fixture() {
    const settings = structuredClone({
        providerSelection: { ...defaults.providerSelection },
        providerBindings: { ...stripe.providerBindings, ...loyalty.providerBindings }
    });
    const mock = { code: 'stripe-sandbox', paymentMode: 'LOCAL_SANDBOX_DEMO', admitNew: () => true, execute: async () => ({ sandbox: true }) };
    const future = { code: 'test-installed-provider', admitNew: () => true, execute: async () => ({}) };
    global.CONFIG = { get: key => key === 'commerce' ? { payment: settings } : {} };
    global.SERVICE = { DefaultStripeSandboxAdapterService: mock, DefaultTestInstalledProviderService: future };
    return { settings, mock, future };
}

test('an installed card provider remains unavailable until intentionally selected and admitted', () => {
    const { settings, mock } = fixture();
    assert.throws(() => service.newIntent('CARD'), /available/);
    assert.throws(() => service.newIntent('WALLET'), /available/);
    settings.providerSelection.CARD = mock.code;
    assert.deepEqual(service.newIntent('CARD'), { adapter: mock, providerCode: mock.code, paymentMode: 'LOCAL_SANDBOX_DEMO' });
    mock.admitNew = () => false;
    assert.throws(() => service.newIntent('CARD'), /available/);
    assert.equal(service.resolveOriginal('CARD', mock.code, 'CAPTURE'), mock);
});

test('a new selection never changes the original provider or its supported operations', () => {
    const { settings, future, mock } = fixture();
    settings.providerBindings[future.code] = { serviceName: 'DefaultTestInstalledProviderService', methods: ['CARD'], operations: ['AUTHORIZE'] };
    settings.providerSelection.CARD = future.code;
    assert.equal(service.resolveNew('CARD'), future);
    assert.equal(service.resolveOriginal('CARD', mock.code, 'VOID'), mock);
    assert.throws(() => service.resolveOriginal('CARD', future.code, 'CAPTURE'), /unavailable/);
    assert.throws(() => service.resolveOriginal('CARD', undefined, 'CAPTURE'), /unavailable/);
});

test('unknown, unavailable, mismatched and wrong-method providers refuse without fallback', () => {
    const { settings, mock } = fixture();
    assert.throws(() => service.resolveNew('UNKNOWN'), /unavailable/);
    settings.providerSelection.CARD = 'missing';
    assert.throws(() => service.resolveNew('CARD'), /unavailable/);
    assert.throws(() => service.resolveOriginal('CARD', 'loyalty-reward-points', 'CAPTURE'), /unavailable/);
    settings.providerBindings.missing = { serviceName: 'DefaultMissingService', methods: ['CARD'] };
    assert.throws(() => service.resolveNew('CARD'), /not available/);
    settings.providerBindings.missing.serviceName = 'DefaultStripeSandboxAdapterService';
    assert.throws(() => service.resolveNew('CARD'), /not available/);
    delete mock.admitNew;
    settings.providerSelection.CARD = mock.code;
    assert.throws(() => service.resolveNew('CARD'), /not available/);
    assert.equal(service.resolveOriginal('CARD', mock.code, 'CAPTURE'), mock);
});

test('authorization mode is retained through JSON persistence; replay cannot replace its financial identity', async () => {
    const { mock } = fixture();
    let row, calls = 0;
    const request = { tenant: 'tenant', enterpriseCode: 'merchant', ownerId: 'owner', orderCode: 'order',
        cartCode: 'cart', idempotencyKey: 'original:payment', operation: 'AUTHORIZE', methodCode: 'CARD',
        paymentMode: 'LOCAL_SANDBOX_DEMO', amount: '12.00', currency: 'USD', providerToken: 'private-token' };
    mock.execute = async input => {
        calls++;
        assert.equal(input.sandboxMode, undefined);
        return { status: 'AUTHORIZED', reference: 'original-authorization-reference', sandbox: true };
    };
    const repository = { find: async (_tenant, key) => row?.idempotencyKey === key ? structuredClone(row) : undefined,
        record: async model => { row = JSON.parse(JSON.stringify(model)); return row; } };
    const stored = await execution.execute(request, mock, repository);
    const original = service.originalIntent(stored);
    assert.equal(original.paymentMode, request.paymentMode);
    assert.equal(original.idempotencyKey, request.idempotencyKey);
    assert.equal(original.providerReference, 'original-authorization-reference');
    assert.equal(original.enterpriseCode, 'merchant');
    assert.equal(JSON.stringify(stored).includes('private-token'), false);
    for (const replacement of [{ paymentMode: undefined }, { amount: '25' }, { currency: 'EUR' },
        { ownerId: 'new-owner' }, { enterpriseCode: 'other' }, { methodCode: 'WALLET' }, { operation: 'VOID' }])
        await assert.rejects(execution.execute({ ...request, ...replacement }, mock, repository), /replay.*intent/i);
    assert.throws(() => service.originalIntent({ ...stored, enterpriseCode: 'foreign' }), /conflicting identity/);
    mock.admitNew = () => false;
    assert.deepEqual(await execution.execute(request, mock, repository), stored);
    await assert.rejects(execution.execute({ ...request, idempotencyKey: 'new:payment' }, mock, repository), /admitted provider mode/);
    assert.equal(calls, 1);
});

test('retained legacy authorizations cannot silently create bound offline captures', async () => {
    const { mock } = fixture();
    const original = service.originalIntent({ evidence: { operation: 'AUTHORIZE', methodCode: 'CARD', providerCode: mock.code } });
    assert.equal(original.paymentMode, undefined);
    assert.throws(() => service.resolveOriginal('CARD', mock.code, 'CAPTURE', original), /required.*mode/);
    assert.equal(service.resolveOriginal('CARD', mock.code, 'VOID', original), mock);
    mock.execute = async () => assert.fail('Unbound capture must refuse before dispatch');
    await assert.rejects(execution.execute({ tenant: 't', idempotencyKey: 'old:capture', operation: 'CAPTURE', methodCode: 'CARD' },
        mock, {}), /retained capture mode/);
});

test('unconfirmed capture receipt is retained as reconciliation and never redispatched on exact replay', async () => {
    const { future } = fixture();
    let row, calls = 0;
    const request = { tenant: 't', enterpriseCode: 'merchant', ownerId: 'customer', orderCode: 'order',
        idempotencyKey: 'original:capture', operation: 'CAPTURE', methodCode: 'CARD', amount: '9.00', currency: 'USD' };
    const repository = { find: async () => row, record: async value => (row = structuredClone(value)) };
    for (const response of [{ status: 'CAPTURED' },
        { status: 'CAPTURED', reference: 'claimed', errors: [{ code: 'ERR_CAPTURE' }] },
        { status: 'CAPTURED', reference: 'claimed', errors: 'unknown' },
        { status: 'CAPTURED', reference: 'claimed', code: 'UNKNOWN' },
        { status: 'CAPTURED', reference: 'claimed', result: { success: false } },
        { status: 'CAPTURED', reference: 'claimed', providerCode: 'other-provider' },
        { status: 'AUTHORIZED', reference: 'other-phase' }]) {
        row = undefined;
        const before = calls;
        future.execute = async () => { calls++; return response; };
        const outcome = await execution.execute(request, future, repository);
        assert.equal(outcome.status, 'RECONCILIATION_REQUIRED');
        assert.equal(outcome.reconciliationRequired, true);
        assert.equal(await execution.execute(request, future, repository), row);
        row.enterpriseCode = 'foreign';
        await assert.rejects(execution.execute(request, future, repository), /replay disagrees/);
        assert.equal(calls, before + 1);
    }
});
