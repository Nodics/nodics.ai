/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/** @module wasteCore/src/service/defaultWasteDataContributionPolicyService @description Validates schema-driven Waste data contributions from accelerators and partner projects. @layer service @owner wasteCore @override Later modules may add allowed schema names only when nodics.waste owns the reusable contract. */
const allowedSchemaNames = [
    'wasteLifecyclePolicy',
    'wasteAssetCreationPolicy',
    'wasteAssetType',
    'wasteAsset',
    'wasteAssetMarketplaceProjection',
    'wasteAssetOwnershipEvent',
    'wasteAssetTransferPolicy',
    'wasteMarketplaceEligibilityPolicy',
    'wasteRewardSettlementPolicy',
    'wasteCarbonSettlementPolicy',
    'wasteCouponRedemptionSettlementPolicy',
    'wasteFamily',
    'wasteCategory',
    'wasteItemType',
    'wasteMaterialType',
    'wasteConditionGrade',
    'wasteEvidencePolicy',
    'wasteCollectionPointType',
    'wasteCollectionPoint',
    'wasteCollectionAcceptanceRule',
    'wasteCollectionPreset',
    'wasteReceiptPolicy',
    'wasteSubmission',
    'wasteEvidence',
    'wasteMetadataSuggestion',
    'wasteVerificationPolicy',
    'wasteVerification',
    'wasteReceipt',
    'wasteImpactMetric',
    'wasteImpactProfile',
    'wasteImpactResult',
    'wasteBatch',
    'wasteMovement',
    'wasteComplianceProfile',
    'wasteComplianceEvidence'
];

const forbiddenRecordFields = [
    'tenant',
    'tenantCode',
    'enterpriseCode',
    'rewardEligibility',
    'rewardFormula',
    'couponCode',
    'mapProvider',
    'mapboxToken',
    'vendorCode',
    'vendorRef',
    'recyclerAdapter',
    'logisticsAdapter'
];

const layerPrecedence = ['FRAMEWORK', 'ACCELERATOR_UMBRELLA', 'SCENARIO_ACCELERATOR', 'ACCELERATOR', 'PROJECT', 'TENANT', 'ENVIRONMENT'];

module.exports = {
    /** Flattens import header entries for contribution validation. */
    flattenHeaderEntries: function (header) {
        return Object.keys(header || {}).flatMap(function (sectionName) {
            return Object.keys(header[sectionName] || {}).map(function (entryName) {
                return Object.assign({ sectionName: sectionName, entryName: entryName }, header[sectionName][entryName]);
            });
        });
    },

    /** Raises a contribution policy failure with its stable code. */
    fail: function (code, message) {
        let error = typeof CLASSES !== 'undefined' && CLASSES.NodicsError ? new CLASSES.NodicsError(code, message) : new Error(message);
        error.code = code;
        throw error;
    },


    allowedSchemaNames: allowedSchemaNames.slice(),
    forbiddenRecordFields: forbiddenRecordFields.slice(),
    layerPrecedence: layerPrecedence.slice(),
    projectLayerKinds: layerPrecedence.slice(),

    /** Requires enabled saveAll contributions to supported Waste schemas using stable code-based import queries. */
    validateHeader: function (header) {
        let entries = this.flattenHeaderEntries(header);
        if (!entries.length) this.fail('ERR_WASTE_DATA_CONTRIBUTION_EMPTY', 'Waste data contribution header must contain at least one import entry');
        entries.forEach((entry) => {
            if (!entry.options || entry.options.enabled !== true) this.fail('ERR_WASTE_DATA_CONTRIBUTION_DISABLED', entry.entryName + ' must be explicitly enabled');
            if (entry.options.operation !== 'saveAll') this.fail('ERR_WASTE_DATA_CONTRIBUTION_OPERATION', entry.entryName + ' must use saveAll for idempotent code-based contribution');
            if (!this.allowedSchemaNames.includes(entry.options.schemaName)) this.fail('ERR_WASTE_DATA_CONTRIBUTION_SCHEMA', entry.entryName + ' targets unsupported Waste schema ' + entry.options.schemaName);
            if (entry.query && Object.prototype.hasOwnProperty.call(entry.query, 'tenant')) this.fail('ERR_WASTE_DATA_CONTRIBUTION_SCOPE', entry.entryName + ' must not scope imports by tenant');
            if (!entry.query || entry.query.code !== '$code') this.fail('ERR_WASTE_DATA_CONTRIBUTION_QUERY', entry.entryName + ' must use code as the idempotent contribution key');
        });
        return entries;
    },

    /** Requires a supported Waste DATA_RELEASE type and the WASTE runtime destination. */
    validateManifestSection: function (section) {
        if (!section || section.kind !== 'DATA_RELEASE') this.fail('ERR_WASTE_DATA_MANIFEST_KIND', 'Waste contribution section must be a DATA_RELEASE');
        if (section.destinationRole !== 'WASTE') this.fail('ERR_WASTE_DATA_MANIFEST_DESTINATION', 'Waste contribution section must target WASTE destination role');
        if (!['core', 'sample', 'project', 'tenant'].includes(section.dataType)) this.fail('ERR_WASTE_DATA_MANIFEST_TYPE', 'Waste contribution dataType is not supported');
        return section;
    },

    /** Requires a stable record code and supported layer while rejecting foreign capability and runtime-scope fields. */
    validateRecord: function (record, layerKind) {
        if (!record || !record.code) this.fail('ERR_WASTE_DATA_RECORD_CODE', 'Waste contribution records require a stable code');
        if (layerKind && !this.layerPrecedence.includes(layerKind)) this.fail('ERR_WASTE_DATA_LAYER_KIND', 'Waste contribution layer is not supported');
        this.forbiddenRecordFields.forEach((fieldName) => {
            if (Object.prototype.hasOwnProperty.call(record, fieldName)) this.fail('ERR_WASTE_DATA_RECORD_FIELD', 'Waste contribution record must not own ' + fieldName);
        });
        return record;
    },

    /** Merges validated contributions in declared layer order and retains provenance for each effective code. */
    resolveByCode: function (contributions) {
        let effective = {};
        const precedence = this.layerPrecedence;
        (contributions || []).slice().sort((left, right) => {
            let leftIndex = precedence.indexOf(left.layerKind);
            let rightIndex = precedence.indexOf(right.layerKind);
            return (leftIndex === -1 ? precedence.length : leftIndex) - (rightIndex === -1 ? precedence.length : rightIndex);
        }).forEach(contribution => {
            (contribution.records || []).forEach(record => {
                this.validateRecord(record, contribution.layerKind);
                effective[record.code] = Object.assign({}, record, {
                    _contributionLayer: contribution.layerKind,
                    _contributionModule: contribution.moduleName
                });
            });
        });
        return effective;
    }
};
