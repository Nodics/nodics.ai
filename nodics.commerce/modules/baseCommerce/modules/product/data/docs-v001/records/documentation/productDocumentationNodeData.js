/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module product/data/docs-v001/records/documentation/productDocumentationNodeData
 * @owner product
 * @layer data
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
 *  @description Owner-authored auction documentation CMS Node records; Staged pending review. */
module.exports = {
  "record0": {
    "code": "nodicsDocsNodePagecatalogProductDiscoveryManagement",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSecproductCatalogAndDiscovery",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "Product Catalog and Discovery Management",
    "nodeSummary": "Products, categories, variants, localized attributes, catalog publication, discovery projections, and project customization.",
    "nodeContentArea": {
      "route": "/docs/framework/catalog-product-discovery-management",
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
    "targetDocumentationPage": "nodicsDocsMetadatacatalogProductDiscoveryManagement",
    "targetPage": "nodicsDocsPagecatalogProductDiscoveryManagement",
    "targetRoute": "nodicsDocsRoutecatalogProductDiscoveryManagement",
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
    "lifecycleState": "STAGED",
    "maturityState": "IMPLEMENTED",
    "searchKeywords": [
      "product-catalog-and-discovery",
      "catalog-model-and-publication",
      "product-catalog-and-discovery-management"
    ],
    "relatedNodes": [
      "nodicsDocsNodePagecommerceBaseFoundations",
      "nodicsDocsNodePagediscoverySearchIndexing",
      "nodicsDocsNodePagewcmsMediaManagement"
    ],
    "locale": "en",
    "channel": "web",
    "active": true
  }
};
