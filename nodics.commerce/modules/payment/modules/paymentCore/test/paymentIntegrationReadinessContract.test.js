/*
 *  Copyright (c) 2026 Nodics All rights reserved.
 *
 *  This source code is licensed under the license found in the
 *  LICENSE file in the root directory of this source tree.
 */

/**
 * @module paymentCore/test/paymentIntegrationReadinessContract.test
 * @description Checks Payment readiness for webhook signature verification and idempotent processing.
 * @layer test
 * @owner paymentCore
 * @override Extend the paymentCore test fixtures and expectations when this owner contract changes.
 */

'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const readiness = require('../src/service/defaultPaymentIntegrationReadinessService');

test('Payment integration readiness requires webhook signatures idempotency and runtime secrets', () => {
    const contract = readiness.contract();
    assert.equal(contract.ownerModule, 'paymentCore');
    assert.equal(contract.secretPolicy, 'RUNTIME_CONFIGURATION_ONLY');
    assert.equal(contract.webhook.signatureValidationRequired, true);
    assert.equal(contract.webhook.replayProtectionRequired, true);
    assert(contract.webhook.requiredEvents.includes('REFUND_SUCCEEDED'));
    assert(contract.reconciliation.delayedStatuses.includes('REFUND_PENDING'));
    assert.deepEqual(contract.liveCertification.requiredFields, ['liveEvidenceReference', 'certifiedAt', 'certifiedBy', 'productionTrafficApproved']);
    assert.equal(contract.liveCertification.productionTrafficApprovalRequired, true);
    assert(contract.customerSafety.neverExpose.includes('rawCardNumber'));
    assert(!contract.customerSafety.exposeOnly.includes('providerSecret'));
});

test('Payment integration readiness rejects non-production provider declarations', () => {
    assert.deepEqual(readiness.validateAdapter({
        providerCode: 'stripe',
        supportedOperations: ['AUTHORIZE', 'CAPTURE', 'REFUND'],
        webhookSignatureValidation: true,
        idempotencyRequired: true,
        secretSource: 'RUNTIME_CONFIGURATION',
        liveEvidenceReference: 'CERT-PAY-001',
        certifiedAt: '2026-08-15T10:00:00.000Z',
        certifiedBy: 'payments-ops',
        productionTrafficApproved: true
    }), { ready: true, missing: [] });
    assert.deepEqual(readiness.validateAdapter({
        providerCode: 'unsafe',
        supportedOperations: ['AUTHORIZE'],
        secretSource: 'SOURCE_CODE'
    }), {
        ready: false,
        missing: [
            'supportedOperations.REFUND',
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
