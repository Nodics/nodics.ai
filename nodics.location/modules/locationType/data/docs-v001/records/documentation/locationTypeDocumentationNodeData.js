/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module locationType/data/docs-v001/records/documentation/locationTypeDocumentationNodeData
 * @owner locationType
 * @layer data
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
 *  @description Canonical module-owned documentation CMS component records. */
module.exports = {
  "nodicsDocsNodePagelocationTaxonomySchemaBoundary": {
    "code": "nodicsDocsNodePagelocationTaxonomySchemaBoundary",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSecframeworkArchitectureAndDesign",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "Location Categories Types and Capabilities",
    "nodeSummary": "Location Categories Types and Capabilities: source-backed behavior, ownership, extension, failure handling and acceptance boundaries.",
    "nodeContentArea": {
      "route": "/docs/framework/location-taxonomy-schema-boundary",
      "documentType": "how-to",
      "businessAudience": [
        "business user",
        "implementation partner",
        "locationType capability owner"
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
    "targetDocumentationPage": "nodicsDocsMetadatalocationTaxonomySchemaBoundary",
    "targetPage": "nodicsDocsPagelocationTaxonomySchemaBoundary",
    "targetRoute": "nodicsDocsRoutelocationTaxonomySchemaBoundary",
    "nodeOrder": 2008,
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
      "locationType",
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
