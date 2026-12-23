/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

const evaluationBounds = require('../utils/utils');

/**
 * @module rulesEvaluation/src/service/defaultRuleGroupEvaluationService
 * @description Recursively evaluates ALL/ANY rule groups while preserving optional-condition semantics and explanation evidence.
 * @layer service
 * @owner rulesEvaluation
 * @override A later active module can extend DefaultRuleGroupEvaluationService through the service loader using the same artifact name.
 */
module.exports = {
    /**
     * Resolve the evaluator for individual conditions.
     * @returns {Object}
     */
    conditionService: function () {
        return typeof SERVICE !== 'undefined' && SERVICE.DefaultRuleConditionEvaluationService
            ? SERVICE.DefaultRuleConditionEvaluationService
            : require('./defaultRuleConditionEvaluationService');
    },

    /**
     * Evaluate the nested conditions and combine their results under the group operator.
     * @param {*} group Nested rule group.
     * @param {Object} evaluationContext Scoped facts and evidence for this evaluation.
     * @param {number} depth Current nesting level.
     * @returns {Object}
     * @throws {Error} Rule group nesting exceeds configured maximum depth or Rule group operator must be ALL or ANY.
     */
    evaluate: function (group, evaluationContext, depth) {
        depth = depth || 1;
        let maximumDepth = evaluationBounds.maximumGroupDepth(evaluationContext.maximumGroupDepth);
        if (depth > maximumDepth) throw new Error('Rule group nesting exceeds configured maximum depth');
        if (!group || !['ALL', 'ANY'].includes(group.operator))
            throw new Error('Rule group operator must be ALL or ANY');

        let conditionResults = (group.conditions || [])
            .filter(condition => condition.enabled !== false)
            .map(condition => this.conditionService().evaluate(condition, evaluationContext));
        let childResults = (group.childGroups || [])
            .filter(child => child.enabled !== false)
            .map(child => this.evaluate(child, evaluationContext, depth + 1));

        let applicable = conditionResults
            .filter(result => result.applicable !== false)
            .map(result => result.matched)
            .concat(childResults.filter(result => result.applicable !== false).map(result => result.matched));

        let matched =
            applicable.length > 0 && (group.operator === 'ALL' ? applicable.every(Boolean) : applicable.some(Boolean));

        return {
            groupCode: group.code,
            name: group.name,
            operator: group.operator,
            applicable: applicable.length > 0,
            matched: matched,
            applicableCount: applicable.length,
            conditionResults: conditionResults,
            childGroups: childResults,
            ...(!matched && group.outcome ? { outcomeSkipped: true } : {}),
            outcome: matched ? group.outcome || null : null,
        };
    },
};
