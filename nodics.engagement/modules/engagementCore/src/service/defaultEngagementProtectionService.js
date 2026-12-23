/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
const UTILS = require('../utils/utils');

/**
 * @module engagementCore/src/service/defaultEngagementProtectionService
 * @description Sanitizes bounded evidence and applies an optional risk adapter.
 * @layer service
 * @owner engagementCore
 * @override Later modules may strengthen protection; denied secret keys must remain fail-closed.
 */
const ownerDefaults = require('../../config/properties').engagementCore;
const policyValues = require('../utils/engagementPolicyValues');

module.exports = {
    /**
     * Recursively sanitize values within configured nesting limits.
     * @param {*} value Input value.
     * @param {Object} configuration Effective tenant settings.
     * @param {number} depth Current nesting level.
     * @returns {*}
     * @throws {TypeError} Invalid Engagement policy deniedEvidenceKeys.
     */
    sanitize: function (value, configuration, depth) {
        configuration = configuration || {};
        depth = depth || 0;
        if (
            depth >
            policyValues.integer(
                configuration.maximumEvidenceDepth,
                ownerDefaults.protection.maximumEvidenceDepth,
                'maximumEvidenceDepth',
                0
            )
        )
            return '[TRUNCATED]';
        if (Array.isArray(value))
            return value
                .slice(
                    0,
                    policyValues.integer(
                        configuration.maximumCollectionItems,
                        ownerDefaults.protection.maximumCollectionItems,
                        'maximumCollectionItems',
                        0
                    )
                )
                .map(item => this.sanitize(item, configuration, depth + 1));
        if (value && typeof value === 'object') {
            const extraKeys = configuration.deniedEvidenceKeys === undefined ? [] : configuration.deniedEvidenceKeys;
            if (!Array.isArray(extraKeys) || extraKeys.some(key => typeof key !== 'string' || !key.trim())) {
                throw new TypeError('Invalid Engagement policy deniedEvidenceKeys');
            }
            const deniedKeys = ownerDefaults.protection.deniedEvidenceKeys
                .concat(extraKeys)
                .map(key => key.toLowerCase());
            return Object.fromEntries(
                Object.entries(value).map(([key, item]) => {
                    const denied = deniedKeys.some(field => key.toLowerCase().includes(field));
                    return [key, denied ? '[REDACTED]' : this.sanitize(item, configuration, depth + 1)];
                })
            );
        }
        return typeof value === 'string' ? value.trim() : value;
    },

    /**
     * Apply tenant input protections and consult the configured risk adapter.
     * @param {Object} request Caller context with payload.
     * @param {Object} configuration Effective tenant settings.
     * @param {Object} riskAdapter Risk assessment provider.
     * @returns {Promise}
     */
    protect: async function (request, configuration, riskAdapter) {
        let protectedRequest = Object.assign({}, request, {
            payload: this.sanitize(request.payload || {}, configuration),
        });
        let risk = riskAdapter ? await riskAdapter.evaluate(protectedRequest) : { decision: 'ALLOW', provider: 'NONE' };
        if (
            !risk ||
            risk.error ||
            risk.failed === true ||
            risk.success === false ||
            risk.acknowledged === false ||
            (risk.errors !== undefined && (!Array.isArray(risk.errors) || risk.errors.length)) ||
            typeof risk.decision !== 'string' ||
            !risk.decision.trim() ||
            ['DENY', 'REJECT', 'BLOCK'].includes(risk.decision.trim().toUpperCase())
        ) {
            let error = new Error('protection policy rejected request');
            error.code = 'ERR_ENG_00009';
            throw error;
        }
        return { request: protectedRequest, risk: this.sanitize(risk, configuration) };
    },
};
