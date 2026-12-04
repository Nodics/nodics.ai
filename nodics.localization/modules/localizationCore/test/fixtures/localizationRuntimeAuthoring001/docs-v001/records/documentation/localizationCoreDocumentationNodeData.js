/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module localizationCore/test/fixtures/localizationRuntimeAuthoring001/docs-v001/records/documentation/localizationCoreDocumentationNodeData
 * @description Preserves the navigation node identities, hierarchy and ordering used by the archived documentation pack.
 * @owner localizationCore
 * @layer test
 * @override Use a successor fixture to review changed content. Preserve the exact historical member for checksum replay.
 */
/** @description Generated Nodics framework documentation hierarchy nodes. */
module.exports = {
  "record0": {
    "code": "nodicsDocsNodePagelocalizationInternationalization",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSeclocalizationAndInternationalization",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "Localization and Internationalization",
    "nodeSummary": "Locales, translations, fallback behavior, localized content, project overrides, and release validation for multilingual customer experiences.",
    "nodeContentArea": {
      "route": "/docs/framework/localization-internationalization",
      "documentType": "configuration",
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
    "targetDocumentationPage": "nodicsDocsMetadatalocalizationInternationalization",
    "targetPage": "nodicsDocsPagelocalizationInternationalization",
    "targetRoute": "nodicsDocsRoutelocalizationInternationalization",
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
      "localization-and-internationalization",
      "localized-experience-management",
      "localization-and-internationalization"
    ],
    "relatedNodes": [
      "nodicsDocsNodePagewcmsOverview",
      "nodicsDocsNodePagecommerceCartOrder",
      "nodicsDocsNodePagedocsDocumentationRoadmap"
    ],
    "locale": "en",
    "channel": "web",
    "active": true
  },
  "record1": {
    "code": "nodicsDocsNodePagelocalizationRuntimeAuthoring",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSeclocalizationAndInternationalization",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "Localization Runtime Authoring",
    "nodeSummary": "How localized records, fallback behavior, content and product translation, import data, and runtime API boundaries work.",
    "nodeContentArea": {
      "route": "/docs/framework/localization-runtime-authoring",
      "documentType": "how-to",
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
    "targetDocumentationPage": "nodicsDocsMetadatalocalizationRuntimeAuthoring",
    "targetPage": "nodicsDocsPagelocalizationRuntimeAuthoring",
    "targetRoute": "nodicsDocsRoutelocalizationRuntimeAuthoring",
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
      "localization",
      "fallback",
      "locale",
      "translation",
      "authoring"
    ],
    "relatedNodes": [
      "nodicsDocsNodePagelocalizationInternationalization",
      "nodicsDocsNodePagewcmsCmsSourceMapAuthoringContract",
      "nodicsDocsNodePagecommerceDataAuthoringFulfillment"
    ],
    "locale": "en",
    "channel": "web",
    "active": true
  }
};
