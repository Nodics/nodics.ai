/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module copilotEvaluation/test/fixtures/copilotEvaluationDocumentationFrozen001/docs-v001/records/documentation/copilotEvaluationDocumentationNodeData
 * @description Preserves the navigation node identities, hierarchy and ordering used by the archived documentation pack.
 * @owner copilotEvaluation
 * @layer test
 * @override Use a successor fixture to review changed content. Preserve the exact historical member for checksum replay.
 */
/** @description Canonical module-owned documentation CMS component records. */
module.exports = {
  "nodicsDocsNodePagecopilotEvaluationReleaseGates": {
    "code": "nodicsDocsNodePagecopilotEvaluationReleaseGates",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSecaiAndDeveloperTooling",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "Copilot Evaluation and Release Gates",
    "nodeSummary": "Copilot Evaluation and Release Gates: source-backed behavior, ownership, extension, failure handling and acceptance boundaries.",
    "nodeContentArea": {
      "route": "/docs/framework/copilot-evaluation-release-gates",
      "documentType": "how-to",
      "businessAudience": [
        "business user",
        "implementation partner",
        "copilotEvaluation capability owner"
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
    "targetDocumentationPage": "nodicsDocsMetadatacopilotEvaluationReleaseGates",
    "targetPage": "nodicsDocsPagecopilotEvaluationReleaseGates",
    "targetRoute": "nodicsDocsRoutecopilotEvaluationReleaseGates",
    "nodeOrder": 2001,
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
    "lifecycleState": "STAGED",
    "maturityState": "REFERENCE",
    "searchKeywords": [
      "copilotEvaluation",
      "source-backed",
      "ownership",
      "operations"
    ],
    "relatedNodes": [
      "nodicsDocsNodePagecopilotProviderUsageBudgets",
      "nodicsDocsNodePagecopilotOriginalBusinessResults"
    ],
    "locale": "en",
    "channel": "web",
    "active": true
  }
};
