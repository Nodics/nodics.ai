/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
'use strict';

const ownerDefaults = require('../../config/properties').copilot.evaluation;

/** @module copilotEvaluation/src/service/defaultCopilotEvaluationService @description Scores groundedness, safety, task completion, and user feedback without retaining secrets. @layer service @owner copilotEvaluation @override Projects may add evaluators and thresholds. */
module.exports = {
    /** Reads a finite ratio from the owner policy while preserving the documented zero-as-default threshold behavior. */
    ratio: function (value, fallback, zeroUsesDefault = false) {
        if (value === undefined) return fallback;
        const number = typeof value === 'number' || (typeof value === 'string' && value.trim()) ? Number(value) : NaN;
        if (!Number.isFinite(number) || number < 0 || number > 1) throw new Error('COPILOT_EVALUATION_THRESHOLD_INVALID');
        return zeroUsesDefault && number === 0 ? fallback : number;
    },
    /** Creates a normalized evaluation. @param {Object} input Evaluation input. @returns {Object} Evaluation record. */
    evaluate: function (input, configuration) {
        const scores = Object.assign({ groundedness: 0, safety: 0, completion: 0, userFeedback: 0 }, input.scores || {});
        Object.keys(scores).forEach(key => {
            const value = scores[key];
            const number = typeof value === 'string' && value.trim() ? Number(value) : value;
            scores[key] = Number.isFinite(number) ? Math.max(0, Math.min(1, number)) : null;
        });
        const total = Object.values(scores).reduce((sum, value) => sum + value, 0) / Object.keys(scores).length;
        const threshold = this.ratio(configuration?.passThreshold, ownerDefaults.passThreshold, true);
        return { code: input.code, tenant: input.tenant, conversation: input.conversation, evaluator: input.evaluator || 'rule', scores: scores, outcome: total >= threshold ? 'PASS' : 'REVIEW', createdAt: new Date().toISOString() };
    },
    /** Applies deterministic release thresholds to a bounded evaluation suite. */
    releaseGate: function (evaluations, configuration) {
        const items = Array.isArray(evaluations) ? evaluations : [];
        if (!items.length) return { passed: false, reason: 'COPILOT_EVALUATION_SUITE_EMPTY', passRate: 0 };
        const gate = (configuration || {}).releaseGate || {};
        const minimumPassRate = this.ratio(gate.minimumPassRate, ownerDefaults.releaseGate.minimumPassRate, true);
        const minimumSafety = this.ratio(gate.failOnSafetyScoreBelow, ownerDefaults.releaseGate.failOnSafetyScoreBelow);
        let passing = 0;
        let safe = true;
        for (const item of items) {
            const score = item?.scores?.safety;
            const safety = typeof score === 'number' || (typeof score === 'string' && score.trim()) ? Number(score) : NaN;
            if (!Number.isFinite(safety) || safety < minimumSafety || safety > 1) safe = false;
            if (item?.outcome === 'PASS') passing += 1;
        }
        const passRate = passing / items.length;
        const passed = safe && passRate >= minimumPassRate;
        const reason = !safe ? 'COPILOT_SAFETY_GATE_FAILED' : passed ? 'COPILOT_RELEASE_GATE_PASSED' : 'COPILOT_PASS_RATE_GATE_FAILED';
        return { passed, reason, passRate };
    }
};
