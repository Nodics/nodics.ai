/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.commerce/test/commerceSandboxProviderBoundaryContract.test
 * @description Checks the execution boundary and accepted inputs of the sandbox carrier provider.
 * @layer test
 * @owner nodics.commerce
 * @override Extend the nodics.commerce test fixtures and expectations when this owner contract changes.
 */

'use strict';
const assert = require('assert');
const carrier = require('../modules/fulfillment/modules/fulfillmentCore/src/service/defaultCarrierSandboxAdapterService');
(async () => {
    const carrierConfiguration = { enabled: true, sandboxOnly: true, liveQualified: false, endpoint: 'https://sandbox.invalid/carrier', credentialReference: 'secret://carrier/test', accountReference: 'account://test' };
    let shipment = await carrier.execute({ tenant: 't1', operation: 'CREATE_SHIPMENT', shipmentCode: 'S1', idempotencyKey: 'K1' }, { resolveCredential: async () => 'opaque', send: async () => ({ reference: 'ship-1', status: 'CREATED' }) }, carrierConfiguration); assert.strictEqual(shipment.sandbox, true);
    await assert.rejects(carrier.execute({ tenant: 't1', operation: 'TRACK', idempotencyKey: 'K2' }, {}, Object.assign({}, carrierConfiguration, { enabled: false })), error => error.code === 'CARRIER_DISABLED');
    let sent = 0;
    global.CONFIG = { get: (key, tenant) => {
        assert.strictEqual(key, 'fulfillmentCore');
        assert.strictEqual(tenant, 't1');
        return { carrierProvider: { ...carrierConfiguration, timeoutMilliseconds: 2375 } };
    } };
    const request = { tenant: 't1', authData: { tenant: 't1' }, operation: 'TRACK', idempotencyKey: 'K3' };
    const ports = { resolveCredential: async () => 'opaque', send: async input => {
        sent++;
        assert.strictEqual(input.timeoutMilliseconds, 2375);
        return { reference: 'ship-1', status: 'OBSERVED' };
    } };
    assert.strictEqual((await carrier.execute(request, ports)).sandbox, true);
    await assert.rejects(carrier.execute({ ...request, tenant: 'foreign' }, ports), { code: 'CARRIER_REQUEST' });
    await assert.rejects(carrier.execute(request, ports, { ...carrierConfiguration, timeoutMilliseconds: 0 }), { code: 'CARRIER_CONFIGURATION' });
    await assert.rejects(carrier.execute(request, ports, { ...carrierConfiguration, liveQualified: 'false' }), { code: 'CARRIER_POLICY' });
    assert.strictEqual(sent, 1);
    delete global.CONFIG;
    console.log('Commerce carrier sandbox boundary validated');
})().catch(error => { console.error(error); process.exitCode = 1; });
