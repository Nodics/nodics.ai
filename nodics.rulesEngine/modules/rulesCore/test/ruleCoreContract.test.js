/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module rulesCore/test/ruleCoreContract.test
 * @description Exercises the Rules operators and the registries of properties and outcomes.
 * @layer test
 * @owner rulesCore
 * @override Extend the rulesCore test fixtures and expectations when this owner contract changes.
 */

'use strict';

const assert = require('assert');
const operators = require('../src/service/defaultRuleOperatorService');
const registry = require('../src/service/defaultRulePropertyCatalogueRegistryService');

assert.strictEqual(operators.evaluate('EQUALS', 'A', 'A'), true);
assert.strictEqual(operators.evaluate('IN', 'A', ['A','B']), true);
assert.strictEqual(operators.evaluate('BETWEEN', 5, 1, 10), true);
assert.strictEqual(operators.evaluate('CONTAINS_ALL', ['A','B','C'], ['A','C']), true);
assert.strictEqual(operators.evaluate('IS_NOT_AVAILABLE', undefined), true);
assert.strictEqual(operators.supports('GREATER_THAN_OR_EQUAL', 'NUMBER'), true);
assert.strictEqual(operators.supports('GREATER_THAN_OR_EQUAL', 'STRING'), false);
assert.strictEqual(operators.supports('CONTAINS_ANY', 'COLLECTION'), true);
assert.throws(() => operators.evaluate('SCRIPT', 1, 1), /Unsupported/);

registry.reset();
const provider = {
    getCatalogue: () => ({ code: 'sample', properties: [{ code: 'sample.value' }] }),
    resolveProperty: request => ({ available: true, value: request.context.value, quality: 'CUSTOMER_CONFIRMED' })
};
assert.strictEqual(registry.registerProvider('sample', provider), true);
assert.strictEqual(registry.getCatalogue('sample').code, 'sample');
assert.strictEqual(registry.resolveProperty('sample', { context: { value: 7 } }).value, 7);
assert.throws(() => registry.registerProvider('sample', {}), /getCatalogue/);
assert.throws(() => registry.getProvider('missing'), /unavailable/);

const outcomes = require('../src/service/defaultRuleOutcomeRegistryService');
const named = 'valueOf';
assert.equal(operators.supports(named, 'NUMBER'), false);
assert.throws(() => registry.getProvider(named), /unavailable/);
assert.deepEqual(outcomes.validate({ outcomeType: named }).issues[0].code, 'OUTCOME_TYPE_UNREGISTERED');
assert.equal(registry.registerProvider(named, provider), true);
assert.equal(registry.getProvider(named), provider);
assert.equal(registry.registerProvider(named, provider), true);
assert.throws(() => registry.registerProvider(named, { ...provider }), /already registered/);
const definition = { validate: () => ({ valid: true }) };
assert.equal(outcomes.registerOutcomeType(named, definition), true);
assert.deepEqual(outcomes.validate({ outcomeType: named }), { valid: true });
assert.throws(() => outcomes.registerOutcomeType(named, { ...definition }), /already registered/);
registry.reset();
delete outcomes.definitions[named];

console.log('Rules Core operator and provider registry contracts validated');
