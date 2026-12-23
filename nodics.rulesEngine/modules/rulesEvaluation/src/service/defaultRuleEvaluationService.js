/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

const evaluationBounds = require('../utils/utils');

const crypto = require('node:crypto');

const { ruleNumber } = require('../../../rulesCore/src/utils/utils');

/**
 * @module rulesEvaluation/src/service/defaultRuleEvaluationService
 * @description Evaluates a complete immutable rule-set snapshot into deterministic generic outcomes and explainable score-band evidence.
 * @layer service
 * @owner rulesEvaluation
 * @override A later active module can extend DefaultRuleEvaluationService through the service loader using the same artifact name.
 */
module.exports = {
    /**
     * Resolve the nested group evaluator.
     * @returns {Object}
     */
    groupService: function () {
        return typeof SERVICE !== 'undefined' && SERVICE.DefaultRuleGroupEvaluationService
            ? SERVICE.DefaultRuleGroupEvaluationService
            : require('./defaultRuleGroupEvaluationService');
    },

    /**
     * Use a finite numeric score or the supplied fallback.
     * @param {*} value Input value.
     * @param {*} fallback Alternative when the preferred input is unavailable.
     * @returns {number}
     */
    number: function (value, fallback) {
        let parsed = ruleNumber(value);
        return Number.isFinite(parsed) ? parsed : fallback;
    },

    /**
     * Extract the score contribution from an outcome.
     * @param {Object} outcome Selected rule outcome.
     * @returns {number}
     * @throws {Error} ADD_SCORE outcome requires numeric score.
     */
    scoreFromOutcome: function (outcome) {
        if (!outcome || outcome.outcomeType !== 'ADD_SCORE') return 0;
        let score = ruleNumber(outcome.parameters && outcome.parameters.score);
        if (!Number.isFinite(score)) throw new Error('ADD_SCORE outcome requires numeric score');
        return score;
    },

    /**
     * Flatten nested group evidence for scoring.
     * @param {Array} groups Rule groups to flatten.
     * @returns {Array}
     */
    flattenGroups: function (groups) {
        let result = [];
        let visit = function (group) {
            result.push(group);
            (group.childGroups || []).forEach(visit);
        };
        (groups || []).forEach(visit);
        return result;
    },

    /**
     * Constrain the accumulated score to the configured range.
     * @param {number} score Calculated score.
     * @param {*} minimum Lower bound.
     * @param {*} maximum Upper bound.
     * @returns {number}
     */
    clamp: function (score, minimum, maximum) {
        let result = score;
        const lower = ruleNumber(minimum),
            upper = ruleNumber(maximum);
        if (Number.isFinite(lower)) result = Math.max(result, lower);
        if (Number.isFinite(upper)) result = Math.min(result, upper);
        return result;
    },

    /**
     * Locate the score band resolver.
     * @returns {Object}
     */
    bandService: function () {
        return typeof SERVICE !== 'undefined' && SERVICE.DefaultScoreBandResolutionService
            ? SERVICE.DefaultScoreBandResolutionService
            : require('./defaultScoreBandResolutionService');
    },

    /**
     * Locate the registered rule outcomes.
     * @returns {Object}
     */
    outcomeRegistry: function () {
        return typeof SERVICE !== 'undefined' && SERVICE.DefaultRuleOutcomeRegistryService
            ? SERVICE.DefaultRuleOutcomeRegistryService
            : require('../../../rulesCore/src/service/defaultRuleOutcomeRegistryService');
    },

    /**
     * Project the evidence used to identify a repeatable evaluation.
     * @param {*} evidence Collected owner evidence.
     * @returns {Object}
     */
    sourceHashEvidence: function (evidence) {
        return {
            ruleSetCode: evidence.ruleSetCode,
            ruleSetVersion: evidence.ruleSetVersion,
            propertyCatalogueCode: evidence.propertyCatalogueCode,
            propertyCatalogueVersion: evidence.propertyCatalogueVersion,
            bandSetCode: evidence.bandSetCode,
            bandSetVersion: evidence.bandSetVersion,
            calculatedScore: evidence.calculatedScore,
            finalScore: evidence.finalScore,
            scoreBandCode: evidence.scoreBandCode,
            rewardOutcome: evidence.rewardOutcome,
            outcomes: evidence.outcomes,
            groupResults: evidence.groupResults,
            matchedRules: evidence.matchedRules,
            skippedRules: evidence.skippedRules,
        };
    },

    /**
     * Reads the persisted explanation in traversal order, including older group evidence.
     * @param {*} groups Rule groups to flatten.
     * @returns {Array}
     */
    skippedGroupCodes: function (groups) {
        return groups
            .filter(group => !group.matched && (group.outcomeSkipped === true || group.outcome))
            .map(group => group.groupCode);
    },

    /**
     * Compares a new evaluation to an immutable receipt created before skipped outcomes were recorded.
     * @param {Object} evaluation Recomputed rule evidence.
     * @param {*} recordedHash Historical explanation hash.
     * @param {*} recordedGroups Previously evaluated groups.
     * @param {*} recordedSkipped Previously skipped groups.
     * @returns {boolean}
     */
    matchesPreviousExplanation: function (evaluation, recordedHash, recordedGroups, recordedSkipped) {
        if (
            !Array.isArray(recordedGroups) ||
            !Array.isArray(recordedSkipped) ||
            recordedSkipped.length ||
            this.flattenGroups(recordedGroups).some(group => Object.hasOwn(group, 'outcomeSkipped')) ||
            !this.flattenGroups(evaluation.groupResults).some(group => group.outcomeSkipped === true)
        )
            return false;

        const previousGroup = group => {
            const { outcomeSkipped, ...previous } = group;
            previous.childGroups = group.childGroups.map(previousGroup);
            return previous;
        };
        const previous = this.sourceHashEvidence({
            ...evaluation,
            groupResults: evaluation.groupResults.map(previousGroup),
            skippedRules: [],
        });
        if (JSON.stringify(previous.groupResults) !== JSON.stringify(recordedGroups)) return false;
        return crypto.createHash('sha256').update(JSON.stringify(previous)).digest('hex') === recordedHash;
    },

    /**
     * Evaluate rule groups, apply score bounds and return frozen outcome evidence.
     * @param {Object} request Caller context with ruleSet, propertyProviderCode, input, maximumGroupDepth, correlationId.
     * @returns {Object} Frozen evidence of the score and selected outcome.
     * @throws {Error} Rule-set snapshot and property provider are required or Aggregate rule score must be finite.
     */
    evaluate: function (request) {
        if (!request || !request.ruleSet || !request.propertyProviderCode) {
            throw new Error('Rule-set snapshot and property provider are required');
        }
        let ruleSet = request.ruleSet;
        let evaluationContext = {
            propertyProviderCode: request.propertyProviderCode,
            input: request.input || {},
            maximumGroupDepth: evaluationBounds.maximumGroupDepth(request.maximumGroupDepth),
            correlationId: request.correlationId,
        };
        let groupResults = (ruleSet.groups || [])
            .filter(group => group.enabled !== false)
            .sort((left, right) => (left.sequence || 0) - (right.sequence || 0))
            .map(group => this.groupService().evaluate(group, evaluationContext, 1));

        let allGroupResults = this.flattenGroups(groupResults);
        let matchedOutcomes = allGroupResults
            .filter(result => result.matched && result.outcome)
            .map(result => ({ groupCode: result.groupCode, outcome: result.outcome }));
        matchedOutcomes.forEach(result => {
            let validation = this.outcomeRegistry().validate(result.outcome);
            if (!validation || validation.valid !== true) {
                let error = new Error('Rule outcome validation failed during evaluation');
                error.issues = (validation && validation.issues) || [];
                throw error;
            }
        });
        let calculatedScore = matchedOutcomes.reduce(
            (total, result) => total + this.scoreFromOutcome(result.outcome),
            0
        );
        if (!Number.isFinite(calculatedScore)) throw new Error('Aggregate rule score must be finite');
        let finalScore = this.clamp(calculatedScore, ruleSet.minimumScore, ruleSet.maximumScore);
        let scoreBands = ruleSet.scoreBands || [];
        let scoreBand = scoreBands.length
            ? this.bandService().resolve({
                  score: finalScore,
                  bands: scoreBands,
                  gapBehavior: ruleSet.gapBehavior || 'REJECT',
              })
            : null;

        let evidence = {
            ruleSetCode: ruleSet.code,
            ruleSetVersion: ruleSet.version,
            propertyCatalogueCode: request.propertyCatalogueCode,
            propertyCatalogueVersion: request.propertyCatalogueVersion,
            bandSetCode: request.bandSetCode || null,
            bandSetVersion: request.bandSetVersion || null,
            calculatedScore: calculatedScore,
            finalScore: finalScore,
            scoreBandCode: scoreBand && scoreBand.code,
            rewardOutcome: (scoreBand && scoreBand.outcome) || null,
            outcomes: matchedOutcomes,
            groupResults: groupResults,
            matchedRules: allGroupResults
                .filter(result => result.matched && result.outcome)
                .map(result => result.groupCode),
            skippedRules: this.skippedGroupCodes(allGroupResults),
            correlationId: request.correlationId || null,
        };
        evidence.sourceHash = crypto
            .createHash('sha256')
            .update(JSON.stringify(this.sourceHashEvidence(evidence)))
            .digest('hex');
        return Object.freeze(evidence);
    },
};
