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
 * @module rulesEvaluation/src/service/defaultRuleQualityService
 * @description Compares normalized rule-input quality without understanding consumer-domain provenance semantics.
 * @layer service
 * @owner rulesEvaluation
 * @override A later active module can extend DefaultRuleQualityService through the service loader using the same artifact name.
 */
module.exports = {
    /**
     * Expose the ordered evidence quality levels.
     * @returns {Object}
     */
    ranks: function () {
        return Object.freeze({
            UNAVAILABLE: 0,
            REFERENCE_DEFAULT: 1,
            AI_INFERRED: 2,
            AI_OBSERVED: 3,
            CUSTOMER_CONFIRMED: 4,
            CONTACT_VERIFIED: 4,
            OPERATOR_VERIFIED: 5,
            VERIFIED_MEASUREMENT: 6,
        });
    },

    /**
     * Compare an observed evidence rank to the required minimum.
     * @param {*} actual Observed value.
     * @param {*} minimum Lower bound.
     * @returns {boolean}
     */
    meets: function (actual, minimum) {
        if (!minimum) return true;
        let ranks = this.ranks();
        return (
            Object.prototype.hasOwnProperty.call(ranks, actual) &&
            Object.prototype.hasOwnProperty.call(ranks, minimum) &&
            ranks[actual] >= ranks[minimum]
        );
    },

    /**
     * Accept finite confidence values within the unit interval.
     * @param {*} value Input value.
     * @returns {number|undefined}
     */
    normalizeConfidence: function (value) {
        if (value === undefined || value === null || value === '') return undefined;
        let normalized = ruleNumber(value);
        if (!Number.isFinite(normalized)) return undefined;
        if (normalized > 1 && normalized <= 100) normalized = normalized / 100;
        return normalized >= 0 && normalized <= 1 ? normalized : undefined;
    },

    /**
     * Check normalized confidence against the requested threshold.
     * @param {*} actual Observed value.
     * @param {*} minimum Lower bound.
     * @returns {boolean}
     * @throws {Error} Rule minimum confidence must be between 0 and 1, or a percentage up to 100.
     */
    confidenceMeets: function (actual, minimum) {
        if (minimum === undefined || minimum === null || minimum === '') return true;
        let required = this.normalizeConfidence(minimum);
        let supplied = this.normalizeConfidence(actual);
        if (required === undefined)
            throw new Error('Rule minimum confidence must be between 0 and 1, or a percentage up to 100');
        return supplied !== undefined && supplied >= required;
    },
};
