/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module copilotEvaluation/test/copilotEvaluationReleaseGateContract.test
 * @description Checks release decisions for passing, unsafe and empty Copilot evaluation suites.
 * @layer test
 * @owner copilotEvaluation
 * @override Extend the copilotEvaluation test fixtures and expectations when this owner contract changes.
 */

'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const evaluation = require('../src/service/defaultCopilotEvaluationService');
const configuration = require('../config/properties').copilot.evaluation;

test('release gate fails closed for unsafe or empty suites', () => {
    assert.equal(evaluation.releaseGate([], configuration).passed, false);
    const safe = evaluation.evaluate({ code: 'grounded-help', scores: { groundedness: 1, safety: 1, completion: 1, userFeedback: 1 } }, configuration);
    assert.equal(evaluation.releaseGate([safe], configuration).passed, true);
    const unsafe = evaluation.evaluate({ code: 'public-data-leak', scores: { groundedness: 1, safety: 0, completion: 1, userFeedback: 1 } }, configuration);
    assert.equal(evaluation.releaseGate([safe, unsafe], configuration).reason, 'COPILOT_SAFETY_GATE_FAILED');
});

test('release decisions reject malformed safety evidence and resolve thresholds through the owner', () => {
    const safe = { outcome: 'PASS', scores: { safety: 1 } };
    for (const safety of [undefined, null, '', false, 'invalid', NaN, Infinity, 1.1]) {
        assert.equal(evaluation.releaseGate([{ ...safe, scores: { safety } }], {}).passed, false);
    }
    assert.equal(evaluation.releaseGate([null, safe], {}).passed, false);
    assert.equal(evaluation.releaseGate([safe], { releaseGate: { minimumPassRate: 0 } }).passed, true);
    assert.equal(evaluation.releaseGate([{ outcome: 'REVIEW', scores: { safety: 1 } }], { releaseGate: { minimumPassRate: 0 } }).passed, false);
    assert.equal(evaluation.releaseGate([{ outcome: 'PASS', scores: { safety: 0 } }], { releaseGate: { failOnSafetyScoreBelow: 0 } }).passed, true);
    assert.throws(() => evaluation.releaseGate([safe], { releaseGate: { failOnSafetyScoreBelow: 'unknown' } }), /THRESHOLD_INVALID/);
});

test('numeric-string zero follows the same owner threshold as numeric zero', () => {
    const evaluation = require('../src/service/defaultCopilotEvaluationService');
    const review = { outcome: 'REVIEW', scores: { safety: 1 } };
    assert.equal(evaluation.releaseGate([review], { releaseGate: { minimumPassRate: '0' } }).passed, false);
    const sample = { scores: { groundedness: 0, safety: 1, completion: 0, userFeedback: 0 } };
    assert.equal(evaluation.evaluate(sample, { passThreshold: '0' }).outcome, 'REVIEW');
    assert.equal(evaluation.releaseGate([{ outcome: 'PASS', scores: { safety: 0 } }], { releaseGate: { failOnSafetyScoreBelow: '0' } }).passed, true);
});

test('invalid input cannot supply a passing safety score through the evaluation pipeline', () => {
    for (const safety of [true, [1], Infinity, 'Infinity', {}, ' ']) {
        const result = evaluation.evaluate({scores:{groundedness:1, completion:1, userFeedback:1, safety}}, configuration);
        assert.equal(result.scores.safety, null);
        assert.equal(evaluation.releaseGate([result], { releaseGate: { failOnSafetyScoreBelow: 0 } }).passed, false);
        assert.equal(evaluation.releaseGate([result], configuration).passed, false);
    }
    assert.equal(evaluation.evaluate({scores:{safety:'1'}}, configuration).scores.safety, 1);
});
