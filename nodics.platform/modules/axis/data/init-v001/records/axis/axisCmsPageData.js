/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module axis/data/init-v001/records/axis/axisCmsPageData
 * @description Composes the initial Axis login, employee recovery, and workspace pages.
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
        "code": "axisLoginPage",
        "name": "Axis Employee Login",
        "cmsSite": [
            "axisCmsSite"
        ],
        "typeCode": "axisAuthenticationPageType",
        "template": "axisAuthenticationPageTemplate",
        "renderer": "axis.page.authentication",
        "cmsComponents": [
            {
                "target": "axisAuthenticationShowcaseComponent",
                "slot": "showcase",
                "index": 5,
                "active": true
            },
            {
                "target": "axisBrandComponent",
                "slot": "brand",
                "index": 10,
                "active": true
            },
            {
                "target": "axisLoginIntroductionComponent",
                "slot": "introduction",
                "index": 20,
                "active": true
            },
            {
                "target": "axisEmployeeLoginFormComponent",
                "slot": "authentication",
                "index": 30,
                "active": true
            },
            {
                "target": "axisForgotPasswordLinkComponent",
                "slot": "assistance",
                "index": 40,
                "active": true
            },
            {
                "target": "axisLoginSecurityComponent",
                "slot": "assistance",
                "index": 50,
                "active": true
            },
            {
                "target": "axisLegalComponent",
                "slot": "legal",
                "index": 60,
                "active": true
            }
        ],
        "active": true
    },
    "record1": {
        "code": "axisForgotPasswordPage",
        "name": "Axis Employee Password Recovery",
        "cmsSite": [
            "axisCmsSite"
        ],
        "typeCode": "axisAuthenticationPageType",
        "template": "axisAuthenticationPageTemplate",
        "renderer": "axis.page.authentication",
        "cmsComponents": [
            {
                "target": "axisAuthenticationShowcaseComponent",
                "slot": "showcase",
                "index": 5,
                "active": true
            },
            {
                "target": "axisBrandComponent",
                "slot": "brand",
                "index": 10,
                "active": true
            },
            {
                "target": "axisForgotPasswordIntroductionComponent",
                "slot": "introduction",
                "index": 20,
                "active": true
            },
            {
                "target": "axisEmployeeRecoveryFormComponent",
                "slot": "authentication",
                "index": 30,
                "active": true
            },
            {
                "target": "axisBackToLoginLinkComponent",
                "slot": "assistance",
                "index": 40,
                "active": true
            },
            {
                "target": "axisLegalComponent",
                "slot": "legal",
                "index": 50,
                "active": true
            }
        ],
        "active": true
    },
    "record2": {
        "code": "axisLockScreenPage",
        "name": "Axis Employee Lock Screen",
        "cmsSite": [
            "axisCmsSite"
        ],
        "typeCode": "axisAuthenticationPageType",
        "template": "axisAuthenticationPageTemplate",
        "renderer": "axis.page.authentication",
        "cmsComponents": [
            {
                "target": "axisLockShowcaseComponent",
                "slot": "showcase",
                "index": 5,
                "active": true
            },
            {
                "target": "axisLockBrandComponent",
                "slot": "brand",
                "index": 10,
                "active": true
            },
            {
                "target": "axisLockIntroductionComponent",
                "slot": "introduction",
                "index": 20,
                "active": true
            },
            {
                "target": "axisEmployeeLockFormComponent",
                "slot": "authentication",
                "index": 30,
                "active": true
            },
            {
                "target": "axisLockLegalComponent",
                "slot": "legal",
                "index": 40,
                "active": true
            }
        ],
        "active": true
    },
    "record3": {
        "code": "axisAssistantPage",
        "name": "Axis Assistant",
        "cmsSite": [
            "axisCmsSite"
        ],
        "typeCode": "axisAssistantPageType",
        "template": "axisAssistantPageTemplate",
        "renderer": "axis.page.assistant",
        "cmsComponents": [
            {
                "target": "axisAssistantHeaderComponent",
                "slot": "header",
                "index": 10,
                "active": true
            },
            {
                "target": "axisAssistantWorkspaceComponent",
                "slot": "workspace",
                "index": 20,
                "active": true
            }
        ],
        "active": true
    },
    "record4": {
        "code": "axisSchemaWorkbenchPage",
        "name": "Axis Schema Workbench",
        "cmsSite": [
            "axisCmsSite"
        ],
        "typeCode": "axisSchemaWorkbenchPageType",
        "template": "axisSchemaWorkbenchPageTemplate",
        "renderer": "axis.page.schema-workbench",
        "cmsComponents": [
            {
                "target": "axisSchemaWorkbenchHeaderComponent",
                "slot": "header",
                "index": 10,
                "active": true
            },
            {
                "target": "axisSchemaWorkbenchComponent",
                "slot": "content",
                "index": 20,
                "active": true
            }
        ],
        "active": true
    },
    "record5": {
        "code": "axisMediaManagementPage",
        "name": "Axis Media Management",
        "cmsSite": [
            "axisCmsSite"
        ],
        "typeCode": "axisMediaManagementPageType",
        "template": "axisMediaManagementPageTemplate",
        "renderer": "axis.page.media-management",
        "cmsComponents": [
            {
                "target": "axisMediaManagementWorkspaceComponent",
                "slot": "workspace",
                "index": 10,
                "active": true
            }
        ],
        "active": true
    },
    "record6": {
        "code": "axisPlatformDashboardPage",
        "name": "Platform Dashboard",
        "cmsSite": [
            "axisCmsSite"
        ],
        "typeCode": "axisPlatformPageType",
        "template": "axisPlatformPageTemplate",
        "renderer": "axis.page.platform",
        "cmsComponents": [
            {
                "target": "axisPlatformDashboardSummaryComponent",
                "slot": "content",
                "index": 10,
                "active": true
            }
        ],
        "active": true
    },
    "record7": {
        "code": "axisPlatformInitializePage",
        "name": "Platform Initialize",
        "cmsSite": [
            "axisCmsSite"
        ],
        "typeCode": "axisPlatformPageType",
        "template": "axisPlatformPageTemplate",
        "renderer": "axis.page.platform",
        "cmsComponents": [
            {
                "target": "axisPlatformInitializeComponent",
                "slot": "content",
                "index": 10,
                "active": true
            }
        ],
        "active": true
    },
    "record8": {
        "code": "axisRuntimeModulesRegistryPage",
        "name": "Runtime Modules Registry",
        "cmsSite": [
            "axisCmsSite"
        ],
        "typeCode": "axisPlatformPageType",
        "template": "axisPlatformPageTemplate",
        "renderer": "axis.page.platform",
        "cmsComponents": [
            {
                "target": "axisRuntimeModulesRegistryComponent",
                "slot": "content",
                "index": 10,
                "active": true
            }
        ],
        "active": true
    },
    "record9": {
        "code": "axisDashboardPage",
        "name": "Axis Dashboard",
        "cmsSite": [
            "axisCmsSite"
        ],
        "typeCode": "axisDashboardPageType",
        "template": "axisDashboardWorkspaceTemplate",
        "renderer": "axis.page.dashboard",
        "cmsComponents": [
            {
                "target": "axisFrameworkDashboardWorkspaceComponent",
                "slot": "workspace",
                "index": 10,
                "active": true
            }
        ],
        "active": true
    }
});


// Explicit fresh-source ownership; never infer ownership for installed records.
for (const record of Object.values(module.exports)) {
    record.authoringScope = { enterpriseCode: 'default', catalogCode: 'axisContentCatalog', siteCode: 'axisCmsSite' };
    for (const placement of record.cmsComponents || []) {
        if (placement && typeof placement === 'object') placement.authoringScope = { ...record.authoringScope };
    }
}
