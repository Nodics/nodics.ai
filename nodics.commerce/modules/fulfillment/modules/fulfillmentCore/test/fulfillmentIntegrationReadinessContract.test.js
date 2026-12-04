/*
 *  Copyright (c) 2026 Nodics All rights reserved.
 *
 *  This source code is licensed under the license found in the
 *  LICENSE file in the root directory of this source tree.
 */

/**
 * @module fulfillmentCore/test/fulfillmentIntegrationReadinessContract.test
 * @description Checks Fulfillment integration readiness for carrier, warehouse and dispatch dependencies.
 * @layer test
 * @owner fulfillmentCore
 * @override Extend the fulfillmentCore test fixtures and expectations when this owner contract changes.
 */

'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const readiness = require('../src/service/defaultFulfillmentIntegrationReadinessService');

test('Fulfillment integration readiness requires carrier warehouse and disposition controls', () => {
    const contract = readiness.contract();
    assert.equal(contract.ownerModule, 'fulfillmentCore');
    assert.equal(contract.secretPolicy, 'RUNTIME_CONFIGURATION_ONLY');
    assert(contract.returnMethods.includes('PICKUP'));
    assert(contract.carrierEvents.includes('LABEL_CREATED'));
    assert(contract.warehouseEvents.includes('DISPOSITION_RECORDED'));
    assert(contract.disposition.allowedValues.includes('REJECT_RETURN'));
    assert.deepEqual(contract.liveCertification.requiredFields, ['liveEvidenceReference', 'certifiedAt', 'certifiedBy', 'productionTrafficApproved']);
    assert.equal(contract.liveCertification.productionTrafficApprovalRequired, true);
    assert(contract.customerSafety.neverExpose.includes('warehouseBin'));
    assert(!contract.customerSafety.exposeOnly.includes('supplierCost'));
});

test('Fulfillment integration readiness rejects carrier declarations without secured webhook and idempotency controls', () => {
    assert.deepEqual(readiness.validateAdapter({
        providerCode: 'carrier',
        supportedReturnMethods: ['PICKUP', 'DROP_OFF', 'STORE_RETURN'],
        supportedEvents: ['LABEL_CREATED', 'DELIVERED'],
        webhookSignatureValidation: true,
        idempotencyRequired: true,
        secretSource: 'RUNTIME_CONFIGURATION',
        liveEvidenceReference: 'CERT-FUL-001',
        certifiedAt: '2026-08-15T10:00:00.000Z',
        certifiedBy: 'fulfillment-ops',
        productionTrafficApproved: true
    }), { ready: true, missing: [] });
    assert.deepEqual(readiness.validateAdapter({
        providerCode: 'unsafe',
        supportedReturnMethods: ['PICKUP'],
        supportedEvents: ['LABEL_CREATED'],
        secretSource: 'SOURCE_CODE'
    }), {
        ready: false,
        missing: [
            'supportedReturnMethods.DROP_OFF',
            'supportedEvents.DELIVERED',
            'webhookSignatureValidation',
            'idempotencyRequired',
            'secretSource',
            'liveEvidenceReference',
            'certifiedAt',
            'certifiedBy',
            'productionTrafficApproved'
        ]
    });
});

test('Absent descriptors and malformed certification evidence produce readiness diagnostics', () => {
    for (const candidate of [undefined, null, false, [], 'missing']) {
        const result = readiness.validateAdapter(candidate);
        assert.equal(result.ready, false);
        assert(result.missing.includes('adapter'));
    }
    const invalid = readiness.validateAdapter({ providerCode: ' ', certifiedBy: {}, liveEvidenceReference: true, certifiedAt: 'invalid-instant' });
    for (const key of ['providerCode', 'certifiedBy', 'liveEvidenceReference', 'certifiedAt']) assert(invalid.missing.includes(key));
    for (const certifiedAt of [new Date('2026-08-15T10:00:00Z'), Date.parse('2026-08-15T10:00:00Z')]) {
        assert(!readiness.validateAdapter({ certifiedAt }).missing.includes('certifiedAt'));
    }
});
