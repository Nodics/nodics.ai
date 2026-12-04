/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module rulesEvaluation/test/ruleEvaluationContract.test
 * @description Exercises rule and group evaluation through the actual operators and property providers.
 * @layer test
 * @owner rulesEvaluation
 * @override Extend the rulesEvaluation test fixtures and expectations when this owner contract changes.
 */

'use strict';

const assert = require('assert');
const registry = require('../../rulesCore/src/service/defaultRulePropertyCatalogueRegistryService');
const evaluator = require('../src/service/defaultRuleEvaluationService');

registry.reset();
registry.registerProvider('sample', {
    getCatalogue: () => ({ code: 'sample', version: 1 }),
    resolveProperty: request => {
        const row = request.context[request.propertyCode];
        return row || { available: false, quality: 'UNAVAILABLE' };
    },
    resolveFallback: request => {
        const row = request.context.fallback && request.context.fallback[request.propertyCode];
        return row || { available: false, quality: 'UNAVAILABLE' };
    }
});

const base = {
    code: 'TEST',
    version: 1,
    minimumScore: 0,
    maximumScore: 100,
    groups: [
        {
            code: 'BASE',
            operator: 'ALL',
            conditions: [
                { code: 'C1', propertyCode: 'domain', operatorCode: 'EQUALS', value: 'ELECTRONICS', missingValueBehavior: 'REQUIRED' },
                { code: 'C2', propertyCode: 'brand', operatorCode: 'IN', value: ['APPLE','SAMSUNG'], missingValueBehavior: 'OPTIONAL' }
            ],
            outcome: { outcomeType: 'ADD_SCORE', parameters: { score: 40 } }
        },
        {
            code: 'CARBON',
            operator: 'ALL',
            conditions: [
                { code: 'C3', propertyCode: 'carbon', operatorCode: 'GREATER_THAN_OR_EQUAL', value: 10, missingValueBehavior: 'FALLBACK_ALLOWED', minimumInputQuality: 'AI_INFERRED' }
            ],
            outcome: { outcomeType: 'ADD_SCORE', parameters: { score: 30 } }
        },
        {
            code: 'RECOVERY',
            operator: 'ALL',
            conditions: [],
            childGroups: [
                {
                    code: 'RECOVERY_ANY',
                    operator: 'ANY',
                    conditions: [
                        { code: 'C4', propertyCode: 'recovery', operatorCode: 'EQUALS', value: 'HIGH', missingValueBehavior: 'REQUIRED' },
                        { code: 'C5', propertyCode: 'reuse', operatorCode: 'EQUALS', value: 'HIGH', missingValueBehavior: 'REQUIRED' }
                    ]
                }
            ],
            outcome: { outcomeType: 'ADD_SCORE', parameters: { score: 20 } }
        },
        {
            code: 'HAZARD',
            operator: 'ANY',
            conditions: [
                { code: 'C6', propertyCode: 'hazards', operatorCode: 'CONTAINS', value: 'SWOLLEN_BATTERY', missingValueBehavior: 'OPTIONAL' }
            ],
            outcome: { outcomeType: 'ADD_SCORE', parameters: { score: -10 } }
        }
    ],
    scoreBands: [
        { code: 'LOW', minScore: 0, maxScore: 39, outcome: { rewardTypeCode: 'POINTS', amount: 20 } },
        { code: 'MID', minScore: 40, maxScore: 79, outcome: { rewardTypeCode: 'POINTS', amount: 200 } },
        { code: 'HIGH', minScore: 80, maxScore: null, outcome: { rewardTypeCode: 'POINTS', amount: 500 } }
    ]
};

const input = {
    domain: { available: true, value: 'ELECTRONICS', quality: 'CUSTOMER_CONFIRMED', confidence: 1 },
    recovery: { available: true, value: 'HIGH', quality: 'AI_OBSERVED', confidence: 0.9 },
    reuse: { available: true, value: 'LOW', quality: 'AI_OBSERVED', confidence: 0.9 },
    hazards: { available: true, value: ['SWOLLEN_BATTERY'], quality: 'AI_OBSERVED', confidence: 0.9 },
    fallback: {
        carbon: { available: true, value: 14.6, quality: 'AI_INFERRED', confidence: 0.8 }
    }
};

const result = evaluator.evaluate({
    ruleSet: base,
    propertyProviderCode: 'sample',
    propertyCatalogueCode: 'sample',
    propertyCatalogueVersion: 1,
    bandSetCode: 'sampleBands',
    bandSetVersion: 1,
    input: input,
    correlationId: 'corr-001'
});

assert.strictEqual(result.calculatedScore, 80);
assert.strictEqual(result.finalScore, 80);
assert.strictEqual(result.scoreBandCode, 'HIGH');
assert.deepStrictEqual(result.matchedRules, ['BASE','CARBON','RECOVERY','HAZARD']);
assert.strictEqual(result.groupResults[0].conditionResults[1].result, 'IGNORED');
assert.strictEqual(result.groupResults[1].conditionResults[0].fallbackUsed, true);
assert.strictEqual(result.bandSetCode, 'sampleBands');
assert.strictEqual(result.bandSetVersion, 1);
assert.strictEqual(evaluator.evaluate({
    ruleSet: base,
    propertyProviderCode: 'sample',
    propertyCatalogueCode: 'sample',
    propertyCatalogueVersion: 1,
    bandSetCode: 'sampleBands',
    bandSetVersion: 1,
    input: input,
    correlationId: 'corr-002'
}).sourceHash, result.sourceHash, 'request correlation must not change deterministic business evidence hash');
assert.strictEqual(evaluator.evaluate({
    ruleSet: Object.assign({}, base, { maximumScore: 60 }),
    propertyProviderCode: 'sample',
    propertyCatalogueCode: 'sample',
    propertyCatalogueVersion: 1,
    input: input
}).finalScore, 60);

console.log('Rules Evaluation recursive, fallback, quality and scoring contracts validated');

const groupEvaluator = require('../src/service/defaultRuleGroupEvaluationService');
const smallest = { code: 'ROOT', operator: 'ALL', conditions: [] };
const depthCase = { propertyProviderCode: 'sample', ruleSet: { code: 'SNAPSHOT', version: 1, groups: [smallest] } };
assert.equal(evaluator.evaluate(depthCase).sourceHash, evaluator.evaluate({ ...depthCase, maximumGroupDepth: 5 }).sourceHash);
assert.throws(() => evaluator.evaluate({ ...depthCase, maximumGroupDepth: 0 }), /nesting exceeds/);
assert.throws(() => groupEvaluator.evaluate(smallest, { maximumGroupDepth: 0 }), /nesting exceeds/);
assert.equal(groupEvaluator.evaluate(smallest, { maximumGroupDepth: '1' }).groupCode, 'ROOT');
for (const invalid of [false, null, '', 'invalid', Infinity, -1, 1.5, {}]) {
  assert.throws(() => evaluator.evaluate({ ...depthCase, ruleSet: { groups: [] }, maximumGroupDepth: invalid }), /Invalid Rules evaluation group depth/);
  assert.throws(() => groupEvaluator.evaluate(smallest, { maximumGroupDepth: invalid }), /Invalid Rules evaluation group depth/);
}
