/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module rulesEvaluation/src/service/defaultRulePropertyResolutionService
 * @description Resolves one consumer property and its approved fallback while enforcing normalized quality/confidence requirements.
 * @layer service
 * @owner rulesEvaluation
 * @override A later active module can extend DefaultRulePropertyResolutionService through the service loader using the same artifact name.
 */
module.exports = {
    /**
     * Locate the owner property registry.
     * @returns {Object}
     */
    registry: function () {
        return typeof SERVICE !== 'undefined' && SERVICE.DefaultRulePropertyCatalogueRegistryService
            ? SERVICE.DefaultRulePropertyCatalogueRegistryService
            : require('../../../rulesCore/src/service/defaultRulePropertyCatalogueRegistryService');
    },

    /**
     * Resolve the quality and confidence comparison service.
     * @returns {Object}
     */
    quality: function () {
        return typeof SERVICE !== 'undefined' && SERVICE.DefaultRuleQualityService
            ? SERVICE.DefaultRuleQualityService
            : require('./defaultRuleQualityService');
    },

    /**
     * Check whether the provider returned usable evidence.
     * @param {*} resolution Resolved evidence.
     * @returns {boolean}
     */
    available: function (resolution) {
        return Boolean(
            resolution &&
            resolution.available === true &&
            resolution.value !== undefined &&
            resolution.value !== null &&
            resolution.value !== ''
        );
    },

    /**
     * Check availability, quality and confidence against the condition.
     * @param {*} resolution Resolved evidence.
     * @param {*} condition Predicate or rule under validation.
     * @returns {boolean}
     */
    acceptable: function (resolution, condition) {
        return (
            this.available(resolution) &&
            this.quality().meets(resolution.quality, condition.minimumInputQuality) &&
            this.quality().confidenceMeets(resolution.confidence, condition.minimumConfidence)
        );
    },

    /**
     * Request the primary value from the selected provider.
     * @param {string} providerCode Registered property owner.
     * @param {*} condition Predicate or rule under validation.
     * @param {Object} evaluationContext Scoped facts and evidence for this evaluation.
     * @returns {Object}
     */
    primary: function (providerCode, condition, evaluationContext) {
        return (
            this.registry().resolveProperty(providerCode, {
                propertyCode: condition.propertyCode,
                condition: condition,
                context: evaluationContext.input || {},
                evaluationContext: evaluationContext,
            }) || { available: false, quality: 'UNAVAILABLE', source: 'UNAVAILABLE' }
        );
    },

    /**
     * Request a provider fallback using the current evidence.
     * @param {string} providerCode Registered property owner.
     * @param {*} condition Predicate or rule under validation.
     * @param {Object} evaluationContext Scoped facts and evidence for this evaluation.
     * @param {*} current Primary resolution.
     * @returns {Object|undefined}
     */
    fallback: function (providerCode, condition, evaluationContext, current) {
        return (
            this.registry().resolveFallback(providerCode, {
                propertyCode: condition.propertyCode,
                condition: condition,
                context: evaluationContext.input || {},
                currentResolution: current,
                minimumInputQuality: condition.minimumInputQuality,
                minimumConfidence: condition.minimumConfidence,
                evaluationContext: evaluationContext,
            }) || { available: false, quality: 'UNAVAILABLE', source: 'UNAVAILABLE' }
        );
    },

    /**
     * Select acceptable evidence and retain why a fallback or exclusion was required.
     * @param {string} providerCode Registered property owner.
     * @param {*} condition Predicate or rule under validation.
     * @param {Object} evaluationContext Scoped facts and evidence for this evaluation.
     * @returns {Object}
     */
    resolve: function (providerCode, condition, evaluationContext) {
        let resolution = this.primary(providerCode, condition, evaluationContext);
        let acceptable = this.acceptable(resolution, condition);
        let fallbackUsed = false;

        if (!acceptable && condition.missingValueBehavior === 'FALLBACK_ALLOWED') {
            resolution = this.fallback(providerCode, condition, evaluationContext, resolution);
            fallbackUsed = this.available(resolution);
            acceptable = this.acceptable(resolution, condition);
        }

        return {
            resolution: resolution,
            acceptable: acceptable,
            fallbackUsed: fallbackUsed,
        };
    },
};
