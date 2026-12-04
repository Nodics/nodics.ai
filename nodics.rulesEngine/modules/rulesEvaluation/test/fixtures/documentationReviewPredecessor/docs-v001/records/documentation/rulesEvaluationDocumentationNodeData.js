/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module rulesEvaluation/test/fixtures/documentationReviewPredecessor/docs-v001/records/documentation/rulesEvaluationDocumentationNodeData
 * @description Preserves the navigation node identities, hierarchy and ordering used by the archived documentation pack.
 * @owner rulesEvaluation
 * @layer test
 * @override Use a successor fixture to review changed content. Preserve the exact historical member for checksum replay.
 */
/** @description Canonical module-owned documentation CMS component records. */
module.exports = {
  "nodicsDocsNodePagerulesDeterministicEvaluation": {
    "code": "nodicsDocsNodePagerulesDeterministicEvaluation",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSecpipelineAndBusinessLogicOrchestration",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "Deterministic Rules Evaluation",
    "nodeSummary": "Deterministic Rules Evaluation: source-backed behavior, ownership, extension, failure handling and acceptance boundaries.",
    "nodeContentArea": {
      "route": "/docs/framework/rules-deterministic-evaluation",
      "documentType": "how-to",
      "businessAudience": [
        "business user",
        "implementation partner",
        "rulesEvaluation capability owner"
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
    "targetDocumentationPage": "nodicsDocsMetadatarulesDeterministicEvaluation",
    "targetPage": "nodicsDocsPagerulesDeterministicEvaluation",
    "targetRoute": "nodicsDocsRouterulesDeterministicEvaluation",
    "nodeOrder": 2002,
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
      "rulesEvaluation",
      "source-backed",
      "ownership",
      "operations"
    ],
    "relatedNodes": [
      "nodicsDocsNodePagecopilotRulesInspection",
      "nodicsDocsNodePageloyaltyWalletsRewardsLedger"
    ],
    "locale": "en",
    "channel": "web",
    "active": true
  }
};
