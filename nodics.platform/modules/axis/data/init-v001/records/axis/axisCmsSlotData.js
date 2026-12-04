/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module axis/data/init-v001/records/axis/axisCmsSlotData
 * @description Declares initial Axis template slot contracts.
 * @layer data
 * @owner axis
 * @override Select a separately reviewed axis release to change the authored values while preserving previous installation receipts.
 */
const AXIS_FUNCTIONAL_MODULE = 'nodics.platform';
const withAxisOwnership = records => {
    Object.keys(records).forEach(key => {
        records[key].functionalModule = AXIS_FUNCTIONAL_MODULE;
        records[key].activationMode = 'PLATFORM_ACTIVE';
    });
    return records;
};

module.exports = withAxisOwnership({
    "record0": {
        "code": "axisAuthenticationShowcaseSlot",
        "template": "axisAuthenticationPageTemplate",
        "name": "showcase",
        "minItems": 1,
        "maxItems": 1,
        "allowedComponentTypes": [
            "axisAuthenticationShowcaseComponentType"
        ],
        "active": true
    },
    "record1": {
        "code": "axisAuthenticationBrandSlot",
        "template": "axisAuthenticationPageTemplate",
        "name": "brand",
        "minItems": 1,
        "maxItems": 1,
        "allowedComponentTypes": [
            "axisBrandComponentType"
        ],
        "active": true
    },
    "record2": {
        "code": "axisAuthenticationIntroductionSlot",
        "template": "axisAuthenticationPageTemplate",
        "name": "introduction",
        "minItems": 1,
        "maxItems": 2,
        "allowedComponentTypes": [
            "axisMessageComponentType"
        ],
        "active": true
    },
    "record3": {
        "code": "axisAuthenticationFormSlot",
        "template": "axisAuthenticationPageTemplate",
        "name": "authentication",
        "minItems": 1,
        "maxItems": 1,
        "allowedComponentTypes": [
            "axisEmployeeLoginFormComponentType",
            "axisEmployeeRecoveryFormComponentType",
            "axisEmployeeLockFormComponentType"
        ],
        "active": true
    },
    "record4": {
        "code": "axisAuthenticationAssistanceSlot",
        "template": "axisAuthenticationPageTemplate",
        "name": "assistance",
        "minItems": 0,
        "maxItems": 3,
        "allowedComponentTypes": [
            "axisLinkComponentType",
            "axisMessageComponentType"
        ],
        "active": true
    },
    "record5": {
        "code": "axisAuthenticationLegalSlot",
        "template": "axisAuthenticationPageTemplate",
        "name": "legal",
        "minItems": 0,
        "maxItems": 3,
        "allowedComponentTypes": [
            "axisLinkComponentType",
            "axisMessageComponentType"
        ],
        "active": true
    },
    "record6": {
        "code": "axisAssistantHeaderSlot",
        "template": "axisAssistantPageTemplate",
        "name": "header",
        "minItems": 1,
        "maxItems": 2,
        "allowedComponentTypes": [
            "axisBrandComponentType",
            "axisMessageComponentType"
        ],
        "active": true
    },
    "record7": {
        "code": "axisAssistantWorkspaceSlot",
        "template": "axisAssistantPageTemplate",
        "name": "workspace",
        "minItems": 1,
        "maxItems": 1,
        "allowedComponentTypes": [
            "axisAssistantWorkspaceComponentType"
        ],
        "active": true
    },
    "record8": {
        "code": "axisSchemaWorkbenchHeaderSlot",
        "template": "axisSchemaWorkbenchPageTemplate",
        "name": "header",
        "minItems": 1,
        "maxItems": 1,
        "allowedComponentTypes": [
            "axisBrandComponentType"
        ],
        "active": true
    },
    "record9": {
        "code": "axisSchemaWorkbenchContentSlot",
        "template": "axisSchemaWorkbenchPageTemplate",
        "name": "content",
        "minItems": 1,
        "maxItems": 1,
        "allowedComponentTypes": [
            "axisSchemaWorkbenchComponentType"
        ],
        "active": true
    },
    "record10": {
        "code": "axisMediaManagementWorkspaceSlot",
        "template": "axisMediaManagementPageTemplate",
        "name": "workspace",
        "minItems": 1,
        "maxItems": 1,
        "allowedComponentTypes": [
            "axisMediaManagementWorkspaceComponentType"
        ],
        "active": true
    },
    "record11": {
        "code": "axisPlatformContentSlot",
        "template": "axisPlatformPageTemplate",
        "name": "content",
        "minItems": 1,
        "maxItems": 1,
        "allowedComponentTypes": [
            "axisPlatformSummaryComponentType",
            "axisPlatformInitializeComponentType",
            "axisRuntimeModulesRegistryComponentType"
        ],
        "active": true
    },
    "record12": {
        "code": "axisDashboardWorkspaceSlot",
        "template": "axisDashboardWorkspaceTemplate",
        "name": "workspace",
        "minItems": 1,
        "maxItems": 1,
        "allowedComponentTypes": [
            "axisDashboardWorkspaceComponentType"
        ],
        "active": true
    }
});


// Explicit fresh-source ownership; never infer ownership for installed records.
for (const record of Object.values(module.exports)) {
    record.authoringScope = { enterpriseCode: 'default', catalogCode: 'axisContentCatalog' };
}
