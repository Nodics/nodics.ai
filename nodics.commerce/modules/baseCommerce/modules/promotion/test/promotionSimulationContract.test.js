/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module promotion/test/promotionSimulationContract.test
 * @description Exercises Promotion simulation and checks how the selected rules and priorities appear in its
 *   explanation.
 * @layer test
 * @owner promotion
 * @override Extend the promotion test fixtures and expectations when this owner contract changes.
 */
'use strict';
const assert = require('assert');
const simulation = require('../src/service/defaultPromotionSimulationService');
const promotions = [
    { code: 'vip', tenant: 't1', status: 'ACTIVE', priority: 100, conditions: { customerGroups: ['VIP'] }, actions: { exclusionGroup: 'cart' } },
    { code: 'general', tenant: 't1', status: 'ACTIVE', priority: 50, conditions: { minimumSubtotal: 50 }, actions: { exclusionGroup: 'cart' } },
    { code: 'spent', tenant: 't1', status: 'ACTIVE', priority: 10, conditions: {}, actions: {}, budget: { limit: 100, spent: 100 } },
    { code: 'foreign', tenant: 't2', status: 'ACTIVE', priority: 1000, conditions: {}, actions: {} }
];
const result = simulation.simulate({ tenant: 't1', context: { subtotal: 100, customerGroup: 'VIP' } }, promotions);
assert.deepStrictEqual(result.selected.map(item => item.code), ['vip']);
assert.strictEqual(result.mutationPerformed, false);
assert.strictEqual(result.explanation.find(item => item.promotionCode === 'general').reason, 'EXCLUDED_BY_HIGHER_PRIORITY');
assert.strictEqual(result.explanation.find(item => item.promotionCode === 'spent').reason, 'BUDGET_EXHAUSTED');
assert.strictEqual(result.explanation.some(item => item.promotionCode === 'foreign'), false);
const couponMissing = simulation.simulate({ tenant: 't1', context: { subtotal: 100 } }, [
    { code: 'couponOnly', tenant: 't1', status: 'ACTIVE', priority: 1, conditions: { couponRequired: true }, actions: {} }
]);
assert.deepStrictEqual(couponMissing.selected, []);
assert.strictEqual(couponMissing.explanation[0].reason, 'COUPON_REQUIRED');
const exactPolicy = { code: 'exact', tenant: 't1', status: 'ACTIVE', conditions: { minimumSubtotal: '9999999999999999.02' },
    budget: { spent: '9999999999999999.01', limit: '9999999999999999.02' } };
const comparePolicy = (campaign, subtotal) => simulation.simulate({ tenant: 't1', context: { subtotal } }, [campaign]).explanation[0].reason;
assert.equal(comparePolicy(exactPolicy, '9999999999999999.01'), 'MINIMUM_SUBTOTAL');
assert.equal(comparePolicy(exactPolicy, '9999999999999999.02'), 'ELIGIBLE');
assert.equal(comparePolicy({ ...exactPolicy, budget: { ...exactPolicy.budget, spent: exactPolicy.budget.limit } },
    '9999999999999999.02'), 'BUDGET_EXHAUSTED');
for (const bad of [undefined, null, '', 'bad', {}, false, NaN, Infinity, 2 ** 53]) {
    assert.equal(comparePolicy(exactPolicy, bad), 'MINIMUM_SUBTOTAL');
    assert.equal(comparePolicy({ ...exactPolicy, budget: { limit: bad } }, exactPolicy.conditions.minimumSubtotal), 'BUDGET_EXHAUSTED');
}
assert.equal(comparePolicy({ ...exactPolicy, conditions: { minimumSubtotal: 1e-7 }, budget: { limit: '1' } }, '0.0000001'), 'ELIGIBLE');
const operands = [];
const extension = { ...simulation, operand: function (value) {
    operands.push(value);
    return simulation.operand(value);
} };
assert.equal(extension.eligible({ status: 'ACTIVE', conditions: { minimumSubtotal: '4' } }, { subtotal: 5 }), 'ELIGIBLE');
assert.deepEqual(operands, [5, '4']);

console.log('Promotion simulation and explainability contract passed');
