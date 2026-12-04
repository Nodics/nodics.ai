/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.commerce/test/commerceMethodCarrierAndCartApiContract.test
 * @description Exercises configured payment methods and carrier execution alongside their Cart API
 *   admission.
 * @layer test
 * @owner nodics.commerce
 * @override Extend the nodics.commerce test fixtures and expectations when this owner contract changes.
 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
'use strict';
const assert = require('node:assert/strict'); const path = require('node:path');
const root = path.resolve(__dirname, '../modules');
const routes = require(path.join(root, 'checkout/modules/cart/src/router/routers')).cart.customer;
assert.equal(routes.calculate.secured, true); assert.deepEqual(routes.calculate.authTokenTypes, ['access']); assert.equal(routes.calculate.permission, 'commerce.cart.own');
const checkoutRoute = require(path.join(root, 'checkout/modules/checkoutCore/src/router/routers')).checkoutCore.customer.place;
assert.equal(checkoutRoute.secured, true); assert.equal(checkoutRoute.permission, 'commerce.checkout.place');
const methodsRoot = path.join(root, 'payment/modules/paymentMethods/modules');
const card = require(path.join(methodsRoot, 'cardPayment/src/service/defaultCardPaymentMethodService'));
const wallet = require(path.join(methodsRoot, 'walletPayment/src/service/defaultWalletPaymentMethodService'));
const cod = require(path.join(methodsRoot, 'cashOnDeliveryPayment/src/service/defaultCashOnDeliveryPaymentMethodService'));
const bank = require(path.join(methodsRoot, 'bankTransferPayment/src/service/defaultBankTransferPaymentMethodService'));
assert.equal(card.prepare({ tenant: 't1', providerToken: 'tok_test', amount: '1', currency: 'USD' }).methodCode, 'CARD');
assert.equal(wallet.prepare({ tenant: 't1', providerToken: 'wallet_test' }).methodCode, 'WALLET');
assert.equal(cod.prepare({ tenant: 't1', acceptTerms: true }).methodCode, 'CASH_ON_DELIVERY');
assert.equal(bank.prepare({ tenant: 't1', bankReference: 'bank_test' }).methodCode, 'BANK_TRANSFER');
assert.throws(() => card.prepare({ tenant: 't1', providerToken: '4111111111111111' }), /requirements/u);
const carrier = require(path.join(root, 'fulfillment/modules/fulfillmentCore/src/service/defaultCarrierExecutionService'));
(async function () {
    let writes = 0; const value = await carrier.execute({ tenant: 't1', operation: 'CREATE_SHIPMENT', shipmentCode: 's1', idempotencyKey: 'i1', correlationId: 'x' }, { code: 'local-carrier', execute: async () => ({ reference: 'ref1', status: 'CREATED' }) }, { find: async () => null, record: async item => { writes += 1; return item; } });
    assert.equal(value.status, 'CREATED'); assert.equal(writes, 1);
    let sends = 0, retained;
    const adapter = { code: 'carrier', execute: async () => { sends++; return { reference: 'first', status: 'CREATED' }; } };
    const repository = { find: async () => retained, record: async record => (retained = record) };
    const command = { tenant: 't', shipmentCode: 'shipment', operation: 'CREATE_SHIPMENT', idempotencyKey: 'once',
        parcels: [{ quantity: 2, unit: 'piece' }], addressReference: 'private-address' };
    await assert.rejects(carrier.execute({ ...command, authData: { tenant: 'other' } }, adapter, {
        find: () => assert.fail('a mismatched principal must not read receipts'),
        record: () => assert.fail('a mismatched principal must not write receipts')
    }), /tenant/);
    assert.equal(sends, 0);
    const [first, retry] = await Promise.all([carrier.execute({ ...command, authData: { tenant: command.tenant } }, adapter, repository),
        carrier.execute({ ...command, correlationId: 'retry', parcels: [{ unit: 'piece', quantity: 2 }] }, adapter, repository)]);
    assert.equal(first, retry); assert.equal(sends, 1);
    assert(!JSON.stringify(first).includes('private-address'));
    for (const delta of [{ shipmentCode: 'other' }, { operation: 'CANCEL_SHIPMENT' }, { addressReference: 'other' }, { parcels: [] }])
        await assert.rejects(carrier.execute({ ...command, ...delta }, adapter, repository), /original operation/);
    await assert.rejects(carrier.execute(command, { ...adapter, code: 'other' }, repository), /original operation/);
    const historical = { ...first }; delete historical.selectionDigest; retained = historical;
    await assert.rejects(carrier.execute(command, adapter, repository), /original operation/);
    assert.equal(await carrier.execute({ ...command, parcels: undefined, addressReference: undefined }, adapter, repository), historical);
    retained = { ...historical, tenant: 'foreign' };
    await assert.rejects(carrier.execute({ ...command, parcels: undefined, addressReference: undefined }, adapter, repository), /original operation/);
    assert.equal(sends, 1);
    const checks = [];
    const layered = { ...carrier, selectionDigest: function (input) {
        checks.push('digest');
        return carrier.selectionDigest(input);
    }, verifyReceipt: function (...args) {
        checks.push('receipt');
        return carrier.verifyReceipt(...args);
    } };
    await layered.execute(command, adapter, { find: async () => null, record: async row => row });
    assert.deepEqual(checks, ['digest', 'receipt']);
    console.log('Commerce method, carrier, and Cart API contract validated');
})().catch(error => { console.error(error); process.exitCode = 1; });
