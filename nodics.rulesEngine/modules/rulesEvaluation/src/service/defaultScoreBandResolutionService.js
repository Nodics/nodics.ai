/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

const { ruleNumber } = require('../../../rulesCore/src/utils/utils');

/**
 * @module rulesEvaluation/src/service/defaultScoreBandResolutionService
 * @description Resolves exactly one enabled score band from a deterministic final score.
 * @layer service
 * @owner rulesEvaluation
 * @override A later active module can extend DefaultScoreBandResolutionService through the service loader using the same artifact name.
 */
module.exports = {
    /**
     * Test the score against inclusive band limits and reject nonnumeric bounds.
     * @param {*} band Candidate score interval.
     * @param {number} score Calculated score.
     * @returns {boolean}
     * @throws {Error} Score band minimum must be numeric or Score band maximum must be numeric.
     */
    contains: function (band, score) {
        let minimum = ruleNumber(band.minScore);
        let maximum =
            band.maxScore === undefined || band.maxScore === null || band.maxScore === ''
                ? undefined
                : ruleNumber(band.maxScore);
        if (!Number.isFinite(minimum)) throw new Error('Score band minimum must be numeric');
        if (maximum !== undefined && !Number.isFinite(maximum)) throw new Error('Score band maximum must be numeric');
        return score >= minimum && (maximum === undefined || score <= maximum);
    },

    /**
     * Select one matching band, reject overlaps and apply the declared gap behavior.
     * @param {Object} request Caller context with score, bands, gapBehavior.
     * @returns {Object|undefined} A frozen band, or undefined for an allowed gap.
     * @throws {Error} A numeric score is required for band resolution or Score band configuration is ambiguous.
     */
    resolve: function (request) {
        request = request || {};
        let score = ruleNumber(request.score);
        if (!Number.isFinite(score)) throw new Error('A numeric score is required for band resolution');
        let matches = (request.bands || [])
            .filter(band => band && band.enabled !== false)
            .filter(band => this.contains(band, score));
        if (matches.length > 1) throw new Error('Score band configuration is ambiguous');
        if (matches.length === 0) {
            if (request.gapBehavior === 'NO_OUTCOME') return undefined;
            throw new Error('No score band covers the calculated score');
        }
        return Object.freeze(Object.assign({}, matches[0]));
    },
};
