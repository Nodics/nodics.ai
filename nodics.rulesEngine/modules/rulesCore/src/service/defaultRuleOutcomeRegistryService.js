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
            authoring: { label: { en: 'Add score', ar: 'إضافة نقاط' }, fields: [{ code: 'score', dataType: 'NUMBER', required: true }] },
            /** Implements validate as an overrideable service operation. */
            validate: function (outcome) {
                let score = ruleNumber(outcome && outcome.parameters && outcome.parameters.score);
                return Number.isFinite(score)
                    ? { valid: true, issues: [] }
                    : { valid: false, issues: [{ code: 'ADD_SCORE_NUMERIC_REQUIRED' }] };
            }
        }
    },

    /** Implements registerOutcomeType as an overrideable service operation. */
    registerOutcomeType: function (code, definition) {
        if (typeof code !== 'string' || !code.trim() || !definition || typeof definition.validate !== 'function') {
            throw new Error('Rule outcome definition must provide a validator');
        }
        if (Object.hasOwn(this.definitions, code) && this.definitions[code] !== definition) {
            throw new Error('Rule outcome type is already registered: ' + code);
        }
        if (!Object.hasOwn(this.definitions, code)) Object.defineProperty(this.definitions, code, {
            value: definition, enumerable: true, writable: true, configurable: true,
        });
        return true;
    },

    /** Implements get as an overrideable service operation. */
    get: function (code) {
        return Object.hasOwn(this.definitions, code) ? this.definitions[code] : undefined;
    },

    /** Implements validate as an overrideable service operation. */
    validate: function (outcome) {
        if (!outcome || !outcome.outcomeType) {
            return { valid: false, issues: [{ code: 'OUTCOME_TYPE_REQUIRED' }] };
        }
        let definition = this.get(outcome.outcomeType);
        if (!definition) {
            return { valid: false, issues: [{ code: 'OUTCOME_TYPE_UNREGISTERED', outcomeType: outcome.outcomeType }] };
        }
        return definition.validate(outcome);
    }
};
