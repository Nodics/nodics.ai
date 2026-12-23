/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

const dates = require('../utils/utils');

const { ruleNumber } = require('../../../rulesCore/src/utils/utils');

/**
 * @module rulesDefinition/src/service/defaultRuleDefinitionValidationService
 * @description Validates generic RuleGroup graphs, consumer property/operator compatibility, score bands and policy dates before publication.
 * @layer service
 * @owner rulesDefinition
 * @override A later active module can extend DefaultRuleDefinitionValidationService through the service loader using the same artifact name.
 */
module.exports = {
    /**
     * Read bounded rule validation limits for the tenant.
     * @param {string} tenant Resolved tenant code.
     * @returns {Object}
     */
    limits: function (tenant) {
        let config = typeof CONFIG !== 'undefined' && CONFIG.get ? CONFIG.get('rulesEngine', tenant) : {};
        const limits = Object.assign(
            {},
            require('../../config/properties').rulesEngine.limits,
            config && config.limits
        );
        for (const field of ['maximumGroupDepth', 'maximumConditionsPerGroup', 'maximumRuleGroupsPerSet']) {
            const input = limits[field];
            const value = typeof input === 'string' && input.trim() ? Number(input) : input;
            if (!Number.isSafeInteger(value) || value < 0) throw new RangeError('Invalid Rules limit ' + field);
            limits[field] = value;
        }
        return limits;
    },

    /**
     * Locate registered property providers.
     * @returns {Object}
     */
    providerRegistry: function () {
        return typeof SERVICE !== 'undefined' && SERVICE.DefaultRulePropertyCatalogueRegistryService
            ? SERVICE.DefaultRulePropertyCatalogueRegistryService
            : require('../../../rulesCore/src/service/defaultRulePropertyCatalogueRegistryService');
    },

    /**
     * Locate the comparison definitions used during validation.
     * @returns {Object}
     */
    operatorService: function () {
        return typeof SERVICE !== 'undefined' && SERVICE.DefaultRuleOperatorService
            ? SERVICE.DefaultRuleOperatorService
            : require('../../../rulesCore/src/service/defaultRuleOperatorService');
    },

    /**
     * Locate the registered outcome validators.
     * @returns {Object}
     */
    outcomeRegistry: function () {
        return typeof SERVICE !== 'undefined' && SERVICE.DefaultRuleOutcomeRegistryService
            ? SERVICE.DefaultRuleOutcomeRegistryService
            : require('../../../rulesCore/src/service/defaultRuleOutcomeRegistryService');
    },

    /**
     * Index the provider’s exposed properties by code.
     * @param {string} providerCode Registered property owner.
     * @param {Object} context Owner dependencies and caller scope.
     * @returns {Object}
     */
    propertyMap: function (providerCode, context) {
        let catalogue = this.providerRegistry().getCatalogue(providerCode, context || {});
        let properties = (catalogue && catalogue.properties) || [];
        return properties.reduce((map, property) => {
            map[property.code] = property;
            return map;
        }, Object.create(null));
    },

    /**
     * Append property and operator errors at this condition path.
     * @param {*} condition Predicate or rule under validation.
     * @param {*} propertyMap Fields indexed by code.
     * @param {Array} issues Validation issue collector.
     * @param {*} path Location to report in validation issues.
     * @returns {void}
     * @sideEffects Appends diagnostics to the supplied issues array.
     */
    validateCondition: function (condition, propertyMap, issues, path) {
        if (!condition || !condition.code) issues.push({ path: path, code: 'CONDITION_CODE_REQUIRED' });
        if (!condition || !condition.propertyCode || !Object.hasOwn(propertyMap, condition.propertyCode)) {
            issues.push({
                path: path,
                code: 'PROPERTY_UNAVAILABLE',
                propertyCode: condition && condition.propertyCode,
            });
            return;
        }
        let property = propertyMap[condition.propertyCode];
        if (!this.operatorService().operators().includes(condition.operatorCode)) {
            issues.push({ path: path, code: 'OPERATOR_UNSUPPORTED', operatorCode: condition.operatorCode });
        } else if (property.dataType && !this.operatorService().supports(condition.operatorCode, property.dataType)) {
            issues.push({
                path: path,
                code: 'OPERATOR_TYPE_INVALID',
                operatorCode: condition.operatorCode,
                dataType: property.dataType,
            });
        } else if (
            Array.isArray(property.allowedOperators) &&
            !property.allowedOperators.includes(condition.operatorCode)
        ) {
            issues.push({
                path: path,
                code: 'OPERATOR_NOT_ALLOWED_FOR_PROPERTY',
                operatorCode: condition.operatorCode,
            });
        }
        const descriptor = this.operatorService().definitions()[condition.operatorCode];
        if (descriptor && descriptor.valueShape !== 'NONE') {
            const shape = descriptor.valueShape;
            const scalarValid = value =>
                property.dataType === 'NUMBER' || property.dataType === 'DATE'
                    ? typeof value === 'number' && Number.isFinite(value)
                    : property.dataType === 'BOOLEAN'
                      ? typeof value === 'boolean'
                      : typeof value === 'string' && value.length > 0;
            const values = shape === 'LIST' ? condition.value : [condition.value];
            if (
                !Array.isArray(values) ||
                !values.length ||
                !values.every(scalarValid) ||
                (shape === 'RANGE' && (!scalarValid(condition.valueTo) || condition.valueTo < condition.value))
            )
                issues.push({ path: path, code: 'CONDITION_VALUE_INVALID' });
            if (
                Array.isArray(property.allowedValues) &&
                Array.isArray(values) &&
                values.some(value => !property.allowedValues.includes(value))
            )
                issues.push({ path: path, code: 'CONDITION_VALUE_NOT_ALLOWED' });
        }
        if (!['REQUIRED', 'OPTIONAL', 'FALLBACK_ALLOWED'].includes(condition.missingValueBehavior)) {
            issues.push({ path: path, code: 'MISSING_VALUE_BEHAVIOR_INVALID' });
        }
        if (condition.missingValueBehavior === 'FALLBACK_ALLOWED' && property.supportsFallback !== true) {
            issues.push({ path: path, code: 'PROPERTY_FALLBACK_UNSUPPORTED' });
        }
        if (
            condition.minimumConfidence !== undefined &&
            condition.minimumConfidence !== null &&
            condition.minimumConfidence !== ''
        ) {
            let confidence = ruleNumber(condition.minimumConfidence);
            if (!Number.isFinite(confidence) || confidence < 0 || confidence > 100) {
                issues.push({ path: path, code: 'MINIMUM_CONFIDENCE_INVALID' });
            }
        }
    },

    /**
     * Validate nested groups, depth and identity constraints while collecting issues.
     * @param {*} group Nested rule group.
     * @param {*} propertyMap Fields indexed by code.
     * @param {Array} issues Validation issue collector.
     * @param {*} path Location to report in validation issues.
     * @param {number} depth Current nesting level.
     * @param {*} seenCodes Identifiers already visited.
     * @param {*} [limits] Validation bounds.
     * @returns {void}
     * @sideEffects Appends diagnostics to the supplied issues array.
     */
    validateGroup: function (group, propertyMap, issues, path, depth, seenCodes, limits = this.limits()) {
        if (depth > limits.maximumGroupDepth) {
            issues.push({ path: path, code: 'GROUP_DEPTH_EXCEEDED' });
            return;
        }
        if (!group || !group.code) issues.push({ path: path, code: 'GROUP_CODE_REQUIRED' });
        if (group && group.code) {
            if (seenCodes.has(group.code))
                issues.push({ path: path, code: 'GROUP_CODE_DUPLICATE', groupCode: group.code });
            seenCodes.add(group.code);
        }
        if (!group || !['ALL', 'ANY'].includes(group.operator))
            issues.push({ path: path, code: 'GROUP_OPERATOR_INVALID' });
        let conditions = (group && group.conditions) || [];
        let children = (group && group.childGroups) || [];
        if (!Array.isArray(conditions) || !Array.isArray(children)) {
            issues.push({ path: path, code: 'GROUP_MEMBERS_INVALID' });
            return;
        }
        if (conditions.length + children.length === 0) issues.push({ path: path, code: 'GROUP_EMPTY' });
        if (conditions.length > limits.maximumConditionsPerGroup)
            issues.push({ path: path, code: 'CONDITION_LIMIT_EXCEEDED' });
        conditions.forEach((condition, index) =>
            this.validateCondition(condition, propertyMap, issues, path + '.conditions[' + index + ']')
        );
        children.forEach((child, index) =>
            this.validateGroup(
                child,
                propertyMap,
                issues,
                path + '.childGroups[' + index + ']',
                depth + 1,
                seenCodes,
                limits
            )
        );
        if (!group || !group.outcome || !group.outcome.outcomeType) {
            if (depth === 1) issues.push({ path: path, code: 'TOP_LEVEL_OUTCOME_REQUIRED' });
        } else {
            let outcomeValidation = this.outcomeRegistry().validate(group.outcome);
            (outcomeValidation.issues || []).forEach(issue =>
                issues.push(Object.assign({ path: path + '.outcome' }, issue))
            );
        }
    },

    /**
     * Check the submitted rule definition and return all validation issues.
     * @param {Object} request Caller context with definition, tenant, propertyProviderCode, context.
     * @returns {Object} Validity flag and field-level issues.
     */
    validateDefinition: function (request) {
        let definition = (request && request.definition) || {};
        let groups = definition.groups || [];
        let limits = this.limits(request?.tenant);
        let issues = [];
        if (!Array.isArray(groups) || groups.length === 0)
            return { valid: false, issues: [{ path: 'definition.groups', code: 'RULE_GROUPS_REQUIRED' }] };
        if (groups.length > limits.maximumRuleGroupsPerSet)
            issues.push({ path: 'definition.groups', code: 'RULE_GROUP_LIMIT_EXCEEDED' });
        let propertyMap = this.propertyMap(request.propertyProviderCode, request.context);
        let seenCodes = new Set();
        groups.forEach((group, index) =>
            this.validateGroup(group, propertyMap, issues, 'definition.groups[' + index + ']', 1, seenCodes, limits)
        );
        return { valid: issues.length === 0, issues: issues };
    },

    /**
     * Check score band ranges against the selected gap behavior.
     * @param {Array} bands Score ranges.
     * @param {string} gapBehavior Policy for unmatched scores.
     * @returns {Object}
     */
    validateBands: function (bands, gapBehavior) {
        let issues = [];
        if (!Array.isArray(bands) || bands.length === 0)
            return { valid: false, issues: [{ path: 'bands', code: 'BANDS_REQUIRED' }] };
        const normalized = [];
        bands.forEach((band, index) => {
            if (!band || typeof band !== 'object' || Array.isArray(band)) {
                issues.push({ path: 'bands[' + index + ']', code: 'BAND_RANGE_INVALID' });
                return;
            }
            if (band.enabled === false) return;
            let min = ruleNumber(band.minScore);
            let open = band.maxScore === undefined || band.maxScore === null || band.maxScore === '';
            let max = open ? null : ruleNumber(band.maxScore);
            if (!Number.isFinite(min) || (!open && !Number.isFinite(max)) || (!open && max < min)) {
                issues.push({ path: 'bands[' + index + ']', code: 'BAND_RANGE_INVALID' });
            }
            if (!band.code) issues.push({ path: 'bands[' + index + ']', code: 'BAND_CODE_REQUIRED' });
            if (!band.outcome) issues.push({ path: 'bands[' + index + ']', code: 'BAND_OUTCOME_REQUIRED' });
            normalized.push({ min: min, max: max, index: index });
        });
        if (gapBehavior === 'REJECT' && !normalized.length && !issues.length) {
            issues.push({ path: 'bands', code: 'BANDS_REQUIRED' });
        }
        normalized.sort((a, b) => a.min - b.min);
        for (let i = 1; i < normalized.length; i += 1) {
            let previous = normalized[i - 1],
                current = normalized[i];
            if (previous.max === null || current.min <= previous.max) {
                issues.push({ path: 'bands[' + current.index + ']', code: 'BAND_OVERLAP' });
            } else if (gapBehavior === 'REJECT' && current.min > previous.max + 1) {
                issues.push({ path: 'bands[' + current.index + ']', code: 'BAND_GAP' });
            }
        }
        if (gapBehavior === 'REJECT' && normalized.length && normalized[normalized.length - 1].max !== null) {
            issues.push({ path: 'bands', code: 'OPEN_FINAL_BAND_REQUIRED' });
        }
        return { valid: issues.length === 0, issues: issues };
    },

    /**
     * Validate the effective interval before publication.
     * @param {*} effectiveFrom Start of validity.
     * @param {*} effectiveTo End of validity.
     * @returns {Object}
     */
    validateDates: function (effectiveFrom, effectiveTo) {
        return dates.validEffectiveWindow(effectiveFrom, effectiveTo)
            ? { valid: true, issues: [] }
            : { valid: false, issues: [{ path: 'effectiveTo', code: 'EFFECTIVE_RANGE_INVALID' }] };
    },
};
