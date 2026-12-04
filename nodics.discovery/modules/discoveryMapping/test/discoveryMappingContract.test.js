/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

const assert = require('node:assert/strict');
const schemas = require('../src/schemas/schemas');
const policy = require('../src/service/defaultDiscoveryFieldPolicyService');

/**
 * @module discoveryMapping/test/discoveryMappingContract
 * @description Verifies Discovery field policy contracts.
 * @layer test
 * @owner discoveryMapping
 * @override Extend the discoveryMapping test fixtures and expectations when this owner contract changes.
 */

const definition = schemas.discoveryMapping.discoveryFieldMapping.definition;
assert.equal(definition.sensitiveFields.type, 'array');
assert.equal(definition.displayFields.type, 'array');
const document = { code: 'p1', name: 'Product', sku: 'stock-unit', supplier: 'owner' };
const mapping = { displayFields: ['code', 'name', 'sku'], sensitiveFields: ['sku'] };
assert.deepEqual(policy.filterDisplayDocument(mapping, document), { code: 'p1', name: 'Product' });
assert.deepEqual(policy.filterDisplayDocument({ sensitiveFields: ['sku'] }, document),
    { code: 'p1', name: 'Product', supplier: 'owner' });
assert.deepEqual(policy.filterDisplayDocument({ displayFields: [], sensitiveFields: null }, document), document);
assert.deepEqual(policy.filterDisplayDocument(undefined, document), document);
for (const field of ['displayFields', 'sensitiveFields']) {
    for (const invalid of ['sku', 1, {}, ['code', null], [' '], Array(1)]) {
        assert.equal(policy.allowsDisplayField({ [field]: invalid }, 'code'), false);
        assert.deepEqual(policy.filterDisplayDocument({ [field]: invalid }, document), {});
    }
}
assert.deepEqual(policy.filterDisplayDocument('invalid', document), {});
assert.deepEqual(document, { code: 'p1', name: 'Product', sku: 'stock-unit', supplier: 'owner' });

console.log('Discovery mapping contract validated');
