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
const registry = require('../src/service/defaultDiscoverySourceRegistryService');

/**
 * @module discoverySource/test/discoverySourceContract
 * @description Verifies Discovery source provider registration.
 * @layer test
 * @owner discoverySource
 * @override Extend the discoverySource test fixtures and expectations when this owner contract changes.
 */

assert(schemas.discoverySource.discoverySourceProvider);
assert.equal(registry.register('PRODUCT', 'productSearchProjection', { list: async () => [] }), true);
assert(registry.resolve('PRODUCT', 'productSearchProjection'));

const regionalProvider = { name: 'regional' };
const sourceProvider = { name: 'source' };
const literalPercentProvider = { name: 'literal-percent' };
registry.register('retail:west', 'catalogue', regionalProvider);
registry.register('retail', 'west:catalogue', sourceProvider);
registry.register('retail%3Awest', 'catalogue', literalPercentProvider);
assert.equal(registry.resolve('retail:west', 'catalogue'), regionalProvider);
assert.equal(registry.resolve('retail', 'west:catalogue'), sourceProvider);
assert.equal(registry.resolve('retail%3Awest', 'catalogue'), literalPercentProvider);
assert.equal(registry.resolve('retail', 'unregistered'), undefined);
assert.equal(registry.resolve('retail', undefined), undefined);

console.log('Discovery source contract validated');
