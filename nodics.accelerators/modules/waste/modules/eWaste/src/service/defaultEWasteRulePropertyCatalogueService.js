/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

const descriptor = require('../../../../../../../nodics.waste/modules/wasteMaterial/src/utils/descriptorDefinitions');

/**
 * @module eWaste/src/service/defaultEWasteRulePropertyCatalogueService
 * @description Contributes Electronics/eWaste reward properties and resolves normalized values for the generic Rules Engine.
 * @layer service
 * @owner eWaste
 * @override Partner projects may extend catalogue labels, allowed values and approved fallback sources without moving domain semantics into rulesEngine.
 */
module.exports = {
    providerCode: 'eWaste.reward',

    /**
     * Register the eWaste catalogue when the Rules registry is available.
     * @returns {Promise<boolean>} Resolves to true when the hook completes.
     */
    init: function () {
        if (typeof SERVICE !== 'undefined' && SERVICE.DefaultRulePropertyCatalogueRegistryService) {
            SERVICE.DefaultRulePropertyCatalogueRegistryService.registerProvider(this.providerCode, this);
        }
        return Promise.resolve(true);
    },

    /**
     * Complete catalogue startup after provider discovery.
     * @returns {Promise<boolean>} Resolves to true when the hook completes.
     */
    postInit: function () {
        return Promise.resolve(true);
    },

    /**
     * Describe one selectable rule field with its type and supported comparisons.
     * @param {string} code Owner identifier.
     * @param {string} displayName Author-facing label.
     * @param {string} dataType Property data type.
     * @param {*} operators Permitted comparisons.
     * @param {Object} options Operation options.
     * @returns {Object}
     */
    property: function (code, displayName, dataType, operators, options) {
        return Object.assign(
            {
                code: code,
                displayName: displayName,
                dataType: dataType,
                allowedOperators: operators,
                qualityAware: true,
                supportsFallback: false,
            },
            options || {}
        );
    },

    /**
     * Offer the active reward consumer for an empty Enterprise draft, without a scoring or settlement decision.
     * @param {string} tenant Resolved tenant code.
     * @returns {Object|undefined}
     */
    authoringChoice: function (tenant) {
        const settings = SERVICE.DefaultEWasteRewardAssessmentOperationService.settings(tenant);
        if (settings.propertyProviderCode !== this.providerCode) return undefined;
        return { policyType: settings.policyType, label: 'Electronic waste rewards', bandOutcome: settings.policyType };
    },

    /**
     * Expose the versioned eWaste property definitions to rule authors.
     * @returns {Object}
     */
    getCatalogue: function () {
        const equality = ['EQUALS', 'NOT_EQUALS', 'IN', 'NOT_IN', 'IS_AVAILABLE', 'IS_NOT_AVAILABLE'];
        const numeric = [
            'EQUALS',
            'NOT_EQUALS',
            'GREATER_THAN',
            'GREATER_THAN_OR_EQUAL',
            'LESS_THAN',
            'LESS_THAN_OR_EQUAL',
            'BETWEEN',
            'IS_AVAILABLE',
            'IS_NOT_AVAILABLE',
        ];
        const collection = [
            'CONTAINS',
            'DOES_NOT_CONTAIN',
            'CONTAINS_ANY',
            'CONTAINS_ALL',
            'IS_AVAILABLE',
            'IS_NOT_AVAILABLE',
        ];
        return {
            code: 'EWASTE_REWARD_PROPERTIES',
            simulationInputPath: ['properties'],
            version: '1',
            providerCode: this.providerCode,
            consumerModule: 'eWaste',
            properties: [
                this.property('asset.domain', 'Domain', 'STRING', equality, { allowedValues: ['ELECTRONICS'] }),
                this.property('asset.family', 'Waste family', 'STRING', equality),
                this.property('asset.category', 'Category', 'STRING', equality),
                this.property('asset.subCategory', 'Sub-category', 'STRING', equality),
                this.property('asset.itemType', 'Item type', 'STRING', equality),
                this.property('asset.brand', 'Brand', 'STRING', equality),
                this.property('asset.model', 'Model', 'STRING', equality),
                this.property('asset.condition', 'Condition', 'STRING', equality),
                this.property('asset.quantity', 'Quantity', 'NUMBER', numeric),
                this.property('asset.handlingSize', 'Handling size', 'STRING', equality),
                this.property('asset.recordedWeight', 'Recorded weight', 'NUMBER', numeric, {
                    unit: 'KG',
                    supportsFallback: true,
                }),
                this.property('asset.approximateWeight', 'Approximate weight', 'NUMBER', numeric, {
                    unit: 'KG',
                    supportsFallback: true,
                }),
                this.property('asset.length', 'Length', 'NUMBER', numeric, { unit: 'CM' }),
                this.property('asset.width', 'Width', 'NUMBER', numeric, { unit: 'CM' }),
                this.property('asset.height', 'Height', 'NUMBER', numeric, { unit: 'CM' }),
                this.property('environment.carbonImpact', 'Estimated carbon impact', 'NUMBER', numeric, {
                    unit: 'KG_CO2E',
                    supportsFallback: true,
                }),
                this.property('environment.recyclability', 'Recyclability', 'STRING', equality),
                this.property('environment.reusePotential', 'Reuse potential', 'STRING', equality),
                this.property('environment.refurbishmentPotential', 'Refurbishment potential', 'STRING', equality),
                this.property('environment.recoveryPotential', 'Material recovery potential', 'STRING', equality),
                this.property('environment.landfillDiversion', 'Landfill diversion', 'NUMBER', numeric, { unit: 'KG' }),
                this.property('environment.contamination', 'Contamination', 'STRING', equality),
                this.property('materials', 'Materials', 'COLLECTION', collection),
                this.property('components', 'Components', 'COLLECTION', collection),
                this.property('hazards', 'Hazards', 'COLLECTION', collection),
                this.property('metadata.overallConfidence', 'Metadata confidence', 'NUMBER', numeric),
                this.property('metadata.completenessScore', 'Metadata completeness', 'NUMBER', numeric),
                this.property('metadata.manualVerificationRequired', 'Manual verification required', 'BOOLEAN', [
                    'IS_TRUE',
                    'IS_FALSE',
                    'EQUALS',
                    'NOT_EQUALS',
                ]),
                this.property('metadata.unknownFields', 'Unknown metadata fields', 'COLLECTION', collection),
                this.property(
                    'metadata.lowConfidenceFields',
                    'Low-confidence metadata fields',
                    'COLLECTION',
                    collection
                ),
                this.property('evidence.imageEvidenceType', 'Image evidence type', 'STRING', equality, {
                    allowedValues: [...descriptor.imageSourceTypes],
                }),
                this.property('evidence.imageEvidenceConfidence', 'Image evidence confidence', 'NUMBER', numeric),
                this.property('evidence.manualReviewRequired', 'Image manual review required', 'BOOLEAN', [
                    'IS_TRUE',
                    'IS_FALSE',
                    'EQUALS',
                    'NOT_EQUALS',
                ]),
                this.property('evidence.qualityFlags', 'Image quality flags', 'COLLECTION', collection),
                this.property('verification.status', 'Verification status', 'STRING', equality),
            ],
        };
    },

    /**
     * Read the selected property and preserve an unavailable resolution for absent evidence.
     * @param {Object} request Caller context with context, propertyCode.
     * @returns {Object}
     */
    resolveProperty: function (request) {
        let context = (request && request.context) || {};
        let properties = context.properties || {};
        let resolution = properties[request.propertyCode];
        return resolution || { available: false, quality: 'UNAVAILABLE', source: 'UNAVAILABLE' };
    },

    /**
     * Choose a readable label with the record code as the final fallback.
     * @param {*} record Selected record.
     * @returns {string}
     */
    label: function (record) {
        if (!record) return '';
        if (typeof record.name === 'string') return record.name;
        if (record.name && typeof record.name === 'object') {
            return (
                record.name.en ||
                record.name['en-US'] ||
                record.name['en-GB'] ||
                Object.values(record.name).find(value => typeof value === 'string') ||
                record.code
            );
        }
        return record.code;
    },

    /**
     * Convert owner records into selectable codes and labels.
     * @param {Array} records Records in the authorized scope.
     * @returns {Array}
     */
    values: function (records) {
        return (records || []).map(record => ({
            value: record.code,
            label: this.label(record),
        }));
    },

    /**
     * Resolve selectable values for the requested catalogue field in its owner scope.
     * @param {Object} request Caller context with propertyCode, context.
     * @returns {Promise}
     * @throws {Error} Waste verification status vocabulary is unavailable.
     */
    resolveAllowedValues: async function (request) {
        let propertyCode = request.propertyCode;
        let property = this.getCatalogue().properties.find(item => item.code === propertyCode);
        if (!property) return [];
        if (Array.isArray(property.allowedValues)) {
            return property.allowedValues.map(value => ({ value: value, label: value }));
        }

        let context = request.context || {};
        let runtimeRequest = context.request;
        let store = typeof SERVICE !== 'undefined' && SERVICE.DefaultWastePersistenceService;
        let filters = context.filters || {};
        if (store && runtimeRequest) {
            if (propertyCode === 'asset.family') {
                return this.values(await store.list('wasteFamily', runtimeRequest, { status: 'ACTIVE' }, 100));
            }
            if (propertyCode === 'asset.category') {
                let query = { status: 'ACTIVE' };
                if (filters.familyCode) query.familyCode = filters.familyCode;
                return this.values(await store.list('wasteCategory', runtimeRequest, query, 500));
            }
            if (propertyCode === 'asset.itemType') {
                let query = { status: 'ACTIVE' };
                if (filters.categoryCode) query.categoryCode = filters.categoryCode;
                return this.values(await store.list('wasteItemType', runtimeRequest, query, 500));
            }
            if (propertyCode === 'asset.condition') {
                return this.values(await store.list('wasteConditionGrade', runtimeRequest, { status: 'ACTIVE' }, 100));
            }
            if (propertyCode === 'materials' || propertyCode === 'components') {
                let query = { status: 'ACTIVE' };
                if (propertyCode === 'components') query.materialKind = 'COMPONENT';
                return this.values(await store.list('wasteMaterialType', runtimeRequest, query, 500));
            }
        }

        if (propertyCode === 'asset.handlingSize') {
            return descriptor.sizeClasses.map(value => ({ value: value, label: value }));
        }
        if (propertyCode === 'environment.recyclability') {
            return descriptor.recyclability.map(value => ({ value: value, label: value }));
        }
        if (propertyCode === 'environment.contamination') {
            return descriptor.contamination.map(value => ({ value: value, label: value }));
        }
        if (propertyCode === 'hazards') {
            return descriptor.hazards.map(value => ({ value: value, label: value }));
        }
        if (propertyCode === 'evidence.qualityFlags') {
            return descriptor.qualityFlags.map(value => ({ value: value, label: value }));
        }
        if (propertyCode === 'verification.status') {
            const schemas =
                global.NODICS?.getModule?.('wasteVerification')?.rawSchema ||
                require('../../../../../../../nodics.waste/modules/wasteVerification/src/schemas/schemas')
                    .wasteVerification;
            const statuses = schemas.wasteVerification?.definition?.verificationStatus?.enum;
            if (!Array.isArray(statuses) || statuses.some(value => typeof value !== 'string' || !value))
                throw new Error('Waste verification status vocabulary is unavailable');
            return statuses.map(value => ({ value, label: value }));
        }
        return [];
    },

    /**
     * Locate the Rules quality service when its module is active.
     * @returns {Object}
     */
    qualityService: function () {
        return typeof SERVICE !== 'undefined' && SERVICE.DefaultRuleQualityService
            ? SERVICE.DefaultRuleQualityService
            : require('../../../../../../../nodics.rulesEngine/modules/rulesEvaluation/src/service/defaultRuleQualityService');
    },

    /**
     * Select a usable fallback from the supplied property resolutions.
     * @param {Object} request Caller context with context, propertyCode, minimumInputQuality, minimumConfidence.
     * @returns {Object|undefined}
     */
    resolveFallback: function (request) {
        let context = (request && request.context) || {};
        let fallback = context.fallbacks && context.fallbacks[request.propertyCode];
        if (!Array.isArray(fallback)) return { available: false, quality: 'UNAVAILABLE', source: 'UNAVAILABLE' };
        let quality = this.qualityService();
        return (
            fallback.find(
                candidate =>
                    candidate &&
                    candidate.available === true &&
                    quality.meets(candidate.quality, request.minimumInputQuality) &&
                    quality.confidenceMeets(candidate.confidence, request.minimumConfidence)
            ) || { available: false, quality: 'UNAVAILABLE', source: 'UNAVAILABLE' }
        );
    },

    /**
     * Map observation provenance to a quality rank or mark it unavailable.
     * @param {*} basis Reported provenance.
     * @returns {string}
     */
    normalizeQuality: function (basis) {
        const map = {
            OPERATOR_MEASURED: 'VERIFIED_MEASUREMENT',
            VERIFIED_MEASUREMENT: 'VERIFIED_MEASUREMENT',
            OPERATOR_VERIFIED: 'OPERATOR_VERIFIED',
            CUSTOMER_CONFIRMED: 'CUSTOMER_CONFIRMED',
            AI_OBSERVED: 'AI_OBSERVED',
            OBSERVED: 'AI_OBSERVED',
            AI_INFERRED: 'AI_INFERRED',
            INFERRED: 'AI_INFERRED',
            ITEM_TYPE_DEFAULT: 'REFERENCE_DEFAULT',
            CATEGORY_DEFAULT: 'REFERENCE_DEFAULT',
            DOMAIN_DEFAULT: 'REFERENCE_DEFAULT',
            REFERENCE_DEFAULT: 'REFERENCE_DEFAULT',
        };
        return map[basis] || 'UNAVAILABLE';
    },
};
