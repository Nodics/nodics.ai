/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module domainCommerceCore/test/domainCommerceCoreContract.test
 * @description Covers the scenarios “Apparel products share one physical order partition” and “tenant correlation and idempotency context are mandatory”.
 * @layer test
 * @owner domainCommerceCore
 * @override Add project-specific cases in the contributing module’s test suite.
 */
'use strict';
const assert = require('node:assert/strict'); const test = require('node:test'); const policy = require('../src/service/defaultDomainCommerceCorePolicyService');
const context = { tenant: 'default', correlationId: 'corr-1', idempotencyKey: 'checkout-1' };
test('Apparel products share one physical order partition', () => { const result = policy.compose({ ...context, entries: [{ domain: 'apparel', productCode: 'dress' }, { domain: 'apparel', productCode: 'shirt' }] }); assert.equal(result.accepted, true); assert.deepEqual(result.partitions, [{ type: 'PHYSICAL_ORDER', entries: ['dress', 'shirt'] }]); });
test('tenant correlation and idempotency context are mandatory', () => { assert.throws(() => policy.compose({ entries: [] }), /DOMAIN_COMMERCE_CONTEXT_REQUIRED/); });
