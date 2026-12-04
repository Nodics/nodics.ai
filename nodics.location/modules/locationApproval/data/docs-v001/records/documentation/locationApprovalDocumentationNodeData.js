/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module locationApproval/data/docs-v001/records/documentation/locationApprovalDocumentationNodeData
 * @owner locationApproval
 * @layer data
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
 *  @description Canonical module-owned documentation CMS component records. */
module.exports = {
  "nodicsDocsNodePagelocationApprovalSchemaBoundary": {
    "code": "nodicsDocsNodePagelocationApprovalSchemaBoundary",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSecframeworkArchitectureAndDesign",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "Location Approval Records and Workflow Boundary",
    "nodeSummary": "Location Approval Records and Workflow Boundary: source-backed behavior, ownership, extension, failure handling and acceptance boundaries.",
    "nodeContentArea": {
      "route": "/docs/framework/location-approval-schema-boundary",
      "documentType": "how-to",
      "businessAudience": [
        "business user",
        "implementation partner",
        "locationApproval capability owner"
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
    "targetDocumentationPage": "nodicsDocsMetadatalocationApprovalSchemaBoundary",
    "targetPage": "nodicsDocsPagelocationApprovalSchemaBoundary",
    "targetRoute": "nodicsDocsRoutelocationApprovalSchemaBoundary",
    "nodeOrder": 2004,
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
      "locationApproval",
      "source-backed",
      "ownership",
      "operations"
    ],
    "relatedNodes": [
      "nodicsDocsNodePagelocationSharedMapConfiguration",
      "nodicsDocsNodePageframeworkModularArchitecture"
    ],
    "locale": "en",
    "channel": "web",
    "active": true
  }
};
