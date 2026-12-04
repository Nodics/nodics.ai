/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module import/test/fixtures/documentationPolicyPredecessor/docs-v001/records/documentation/importDocumentationNodeData
 * @description Preserves the navigation node identities, hierarchy and ordering used by the archived documentation pack.
 * @owner import
 * @layer test
 * @override Use a successor fixture to review changed content. Preserve the exact historical member for checksum replay.
 */
/** @description Generated Nodics framework documentation hierarchy nodes. */
module.exports = {
  "record0": {
    "code": "nodicsDocsNodePagedataImportExportMigration",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSecdataImportExportAndMigration",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "Data Import, Export, and Migration",
    "nodeSummary": "Import definitions, data installation, exports, migration registers, release evidence, rollback boundaries, and customer onboarding.",
    "nodeContentArea": {
      "route": "/docs/framework/data-import-export-migration",
      "documentType": "operations",
      "businessAudience": [
        "business user",
        "administrator",
        "implementation partner"
      ],
      "technicalAudience": [
        "architect",
        "developer",
        "operator",
        "qa engineer",
        "ai tool"
      ]
    },
    "childSummaryCards": [],
    "childJourneyLinks": [],
    "childStatusSummary": {
      "childCount": 0
    },
    "targetDocumentationPage": "nodicsDocsMetadatadataImportExportMigration",
    "targetPage": "nodicsDocsPagedataImportExportMigration",
    "targetRoute": "nodicsDocsRoutedataImportExportMigration",
    "nodeOrder": 10010,
    "expandable": false,
    "expandedByDefault": false,
    "nodeIcon": "file-text",
    "nodeAudience": [
      "business",
      "architect",
      "administrator",
      "developer",
      "operator",
      "qa",
      "ai-tool"
    ],
    "accessPolicy": "nodicsDocsAccessPublic",
    "accessMode": "PUBLIC",
    "allowedRoles": [],
    "allowedGroups": [],
    "allowedPermissions": [],
    "managedInAxis": true,
    "axisAuthoringPermissions": [
      "documentation.navigation.update"
    ],
    "workflowRequired": true,
    "workflowTriggers": [
      "NAVIGATION_CHANGE",
      "DASHBOARD_CHANGE",
      "ACCESS_POLICY_CHANGE"
    ],
    "lifecycleState": "ONLINE",
    "maturityState": "IMPLEMENTED",
    "searchKeywords": [
      "data-import-export-and-migration",
      "data-movement-and-migration",
      "data-import-export-and-migration"
    ],
    "relatedNodes": [
      "nodicsDocsNodePagewcmsPublishingLifecycle",
      "nodicsDocsNodePagedocsOverview",
      "nodicsDocsNodePageframeworkLocalVerificationChecklist"
    ],
    "locale": "en",
    "channel": "web",
    "active": true
  },
  "record1": {
    "code": "nodicsDocsNodePagedataImportExportProviderGuides",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSecdataImportExportAndMigration",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "Import and Export Provider Guides",
    "nodeSummary": "Provider-level guide for JavaScript, JSON, CSV, and Excel import/export behavior, masking, parser rules, diagnostics, and extension boundaries.",
    "nodeContentArea": {
      "route": "/docs/framework/data-import-export-provider-guides",
      "documentType": "operations",
      "businessAudience": [
        "business user",
        "administrator",
        "implementation partner"
      ],
      "technicalAudience": [
        "architect",
        "developer",
        "operator",
        "qa engineer",
        "ai tool"
      ]
    },
    "childSummaryCards": [],
    "childJourneyLinks": [],
    "childStatusSummary": {
      "childCount": 0
    },
    "targetDocumentationPage": "nodicsDocsMetadatadataImportExportProviderGuides",
    "targetPage": "nodicsDocsPagedataImportExportProviderGuides",
    "targetRoute": "nodicsDocsRoutedataImportExportProviderGuides",
    "nodeOrder": 10020,
    "expandable": false,
    "expandedByDefault": false,
    "nodeIcon": "file-text",
    "nodeAudience": [
      "business",
      "architect",
      "administrator",
      "developer",
      "operator",
      "qa",
      "ai-tool"
    ],
    "accessPolicy": "nodicsDocsAccessPublic",
    "accessMode": "PUBLIC",
    "allowedRoles": [],
    "allowedGroups": [],
    "allowedPermissions": [],
    "managedInAxis": true,
    "axisAuthoringPermissions": [
      "documentation.navigation.update"
    ],
    "workflowRequired": true,
    "workflowTriggers": [
      "NAVIGATION_CHANGE",
      "DASHBOARD_CHANGE",
      "ACCESS_POLICY_CHANGE"
    ],
    "lifecycleState": "ONLINE",
    "maturityState": "IMPLEMENTED",
    "searchKeywords": [
      "import",
      "export",
      "provider",
      "javascript-data",
      "csv",
      "excel"
    ],
    "relatedNodes": [
      "nodicsDocsNodePagedataImportExportMigration",
      "nodicsDocsNodePagewcmsMediaOperationsRunbook",
      "nodicsDocsNodePageframeworkLocalVerificationChecklist"
    ],
    "locale": "en",
    "channel": "web",
    "active": true
  }
};
