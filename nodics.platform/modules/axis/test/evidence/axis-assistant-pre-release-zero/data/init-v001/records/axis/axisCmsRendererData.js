/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module axis/test/evidence/axis-assistant-pre-release-zero/data/init-v001/records/axis/axisCmsRendererData
 * @description Retains the original Axis renderer descriptors for comparison with the Assistant Init composition.
 * @owner axis
 * @layer test
 * @override Keep the earlier behavior available to its historical comparison. Add a successor for a new policy or release.
 */
/**
 * @module axis/data/init-v001/records/axis/axisCmsRendererData
 * @description Maps Axis CMS page and component type codes to client renderer identities.
 * @layer data
 * @owner axis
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
        "code": "axisAuthenticationPageType",
        "renderer": "axis.page.authentication",
        "contractVersion": 0,
        "active": true
    },
    "record1": {
        "code": "axisDashboardPageType",
        "renderer": "axis.page.dashboard",
        "contractVersion": 0,
        "active": true
    },
    "record2": {
        "code": "axisBrandComponentType",
        "renderer": "axis.component.brand",
        "contractVersion": 0,
        "active": true
    },
    "record3": {
        "code": "axisMessageComponentType",
        "renderer": "axis.component.message",
        "contractVersion": 0,
        "active": true
    },
    "record4": {
        "code": "axisEmployeeLoginFormComponentType",
        "renderer": "axis.component.employee-login-form",
        "contractVersion": 0,
        "active": true
    },
    "record5": {
        "code": "axisEmployeeRecoveryFormComponentType",
        "renderer": "axis.component.employee-recovery-form",
        "contractVersion": 0,
        "active": true
    },
    "record6": {
        "code": "axisLinkComponentType",
        "renderer": "axis.component.link",
        "contractVersion": 0,
        "active": true
    },
    "record7": {
        "code": "axisAuthenticationShowcaseComponentType",
        "renderer": "axis.component.authentication-showcase",
        "contractVersion": 0,
        "channels": [
            "web",
            "mobile-webview"
        ],
        "deprecated": false,
        "active": true
    },
    "record8": {
        "code": "axisEmployeeLockFormComponentType",
        "renderer": "axis.component.employee-lock-form",
        "contractVersion": 0,
        "channels": [
            "web",
            "mobile-webview"
        ],
        "deprecated": false,
        "active": true
    },
    "record9": {
        "code": "axisAssistantPageType",
        "renderer": "axis.page.assistant",
        "contractVersion": 0,
        "channels": [
            "web",
            "mobile-webview"
        ],
        "deprecated": false,
        "active": true
    },
    "record10": {
        "code": "axisAssistantWorkspaceComponentType",
        "renderer": "axis.component.assistant-workspace",
        "contractVersion": 0,
        "channels": [
            "web",
            "mobile-webview"
        ],
        "deprecated": false,
        "active": true
    },
    "record11": {
        "code": "axisSchemaWorkbenchPageType",
        "renderer": "axis.page.schema-workbench",
        "contractVersion": 0,
        "channels": [
            "web",
            "mobile-webview"
        ],
        "deprecated": false,
        "active": true
    },
    "record12": {
        "code": "axisSchemaWorkbenchComponentType",
        "renderer": "axis.component.schema-workbench",
        "contractVersion": 0,
        "channels": [
            "web",
            "mobile-webview"
        ],
        "deprecated": false,
        "active": true
    },
    "record13": {
        "code": "axisMediaManagementPageType",
        "renderer": "axis.page.media-management",
        "contractVersion": 0,
        "channels": [
            "web",
            "mobile-webview"
        ],
        "deprecated": false,
        "active": true
    },
    "record14": {
        "code": "axisMediaManagementWorkspaceComponentType",
        "renderer": "axis.component.media-management-workspace",
        "contractVersion": 0,
        "channels": [
            "web",
            "mobile-webview"
        ],
        "deprecated": false,
        "active": true
    },
    "record15": {
        "code": "axisPlatformPageType",
        "renderer": "axis.page.platform",
        "contractVersion": 0,
        "channels": [
            "web",
            "mobile-webview"
        ],
        "deprecated": false,
        "active": true
    },
    "record16": {
        "code": "axisPlatformSummaryComponentType",
        "renderer": "axis.component.platform-summary",
        "contractVersion": 0,
        "channels": [
            "web",
            "mobile-webview"
        ],
        "deprecated": false,
        "active": true
    },
    "record17": {
        "code": "axisPlatformInitializeComponentType",
        "renderer": "axis.component.platform-initialize",
        "contractVersion": 0,
        "channels": [
            "web",
            "mobile-webview"
        ],
        "deprecated": false,
        "active": true
    },
    "record18": {
        "code": "axisRuntimeModulesRegistryComponentType",
        "renderer": "axis.component.runtime-modules-registry",
        "contractVersion": 0,
        "channels": [
            "web",
            "mobile-webview"
        ],
        "deprecated": false,
        "active": true
    },
    "record19": {
        "code": "axisDashboardWorkspaceComponentType",
        "renderer": "axis.component.dashboard-workspace",
        "contractVersion": 1,
        "channels": [
            "web",
            "mobile-webview"
        ],
        "deprecated": false,
        "active": true
    },
    "record20": {
        "code": "axisDashboardTabComponentType",
        "renderer": "axis.component.dashboard-tab",
        "contractVersion": 1,
        "channels": [
            "web",
            "mobile-webview"
        ],
        "deprecated": false,
        "active": true
    },
    "record21": {
        "code": "axisDashboardSectionComponentType",
        "renderer": "axis.component.dashboard-section",
        "contractVersion": 1,
        "channels": [
            "web",
            "mobile-webview"
        ],
        "deprecated": false,
        "active": true
    }
});


// Explicit fresh-source ownership; never infer ownership for installed records.
for (const record of Object.values(module.exports)) {
    record.authoringScope = { enterpriseCode: 'default', catalogCode: 'axisContentCatalog' };
}
