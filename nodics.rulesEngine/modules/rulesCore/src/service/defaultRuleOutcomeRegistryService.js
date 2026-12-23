/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

const { ruleNumber } = require('../utils/utils');

/**
 * @module rulesCore/src/service/defaultRuleOutcomeRegistryService
 * @description Registers generic/consumer rule outcome definitions and validators without moving consumer execution into Rules Engine.
 * @layer service
 * @owner rulesCore
 * @override A later active module can extend DefaultRuleOutcomeRegistryService through the service loader using the same artifact name.
 */
module.exports = {
    definitions: {
        ADD_SCORE: {
            ownerModule: 'rulesCore',
            authoring: {
                label: { en: 'Add score', ar: 'إضافة نقاط' },
                fields: [{ code: 'score', dataType: 'NUMBER', required: true }],
            },
            /**
             * Reject a score increment unless its configured amount is finite.
             * @param {Object} outcome Candidate ADD_SCORE configuration.
             * @returns {Object} Validity flag and any numeric input issue.
             */
            validate: function (outcome) {
                let score = ruleNumber(outcome && outcome.parameters && outcome.parameters.score);
                return Number.isFinite(score)
                    ? { valid: true, issues: [] }
                    : { valid: false, issues: [{ code: 'ADD_SCORE_NUMERIC_REQUIRED' }] };
            },
        },
    },

    /**
     * Register the supplied outcome validator under its code.
     * @param {string} code Owner identifier.
     * @param {*} definition Outcome type definition.
     * @returns {boolean}
     * @throws {Error} Rule outcome definition must provide a validator.
     */
    registerOutcomeType: function (code, definition) {
        if (typeof code !== 'string' || !code.trim() || !definition || typeof definition.validate !== 'function') {
            throw new Error('Rule outcome definition must provide a validator');
        }
        if (Object.hasOwn(this.definitions, code) && this.definitions[code] !== definition) {
            throw new Error('Rule outcome type is already registered: ' + code);
        }
        if (!Object.hasOwn(this.definitions, code))
            Object.defineProperty(this.definitions, code, {
                value: definition,
                enumerable: true,
                writable: true,
                configurable: true,
            });
        return true;
    },

    /**
     * Look up an outcome definition without inheriting prototype members.
     * @param {string} code Owner identifier.
     * @returns {Object|undefined}
     */
    get: function (code) {
        return Object.hasOwn(this.definitions, code) ? this.definitions[code] : undefined;
    },

    /**
     * Validate the selected outcome against its registered type.
     * @param {Object} outcome Selected rule outcome.
     * @returns {Object}
     */
    validate: function (outcome) {
        if (!outcome || !outcome.outcomeType) {
            return { valid: false, issues: [{ code: 'OUTCOME_TYPE_REQUIRED' }] };
        }
        let definition = this.get(outcome.outcomeType);
        if (!definition) {
            return { valid: false, issues: [{ code: 'OUTCOME_TYPE_UNREGISTERED', outcomeType: outcome.outcomeType }] };
        }
        return definition.validate(outcome);
    },
};
