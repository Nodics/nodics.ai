/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module inventory/data/docs-v001/records/documentation/inventoryDocumentationNodeData
 * @owner inventory
 * @layer data
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
 *  @description Generated Nodics framework documentation hierarchy nodes. */
module.exports = {
  "record0": {
    "code": "nodicsDocsNodePageinventoryStockManagement",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSecinventoryAndStockManagement",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "Inventory and Stock Management",
    "nodeSummary": "Inventory balances, stock movements, reservations, warehouse relationships, availability summaries, and checkout protection.",
    "nodeContentArea": {
      "route": "/docs/framework/inventory-stock-management",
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
    "targetDocumentationPage": "nodicsDocsMetadatainventoryStockManagement",
    "targetPage": "nodicsDocsPageinventoryStockManagement",
    "targetRoute": "nodicsDocsRouteinventoryStockManagement",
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
      "inventory-and-stock-management",
      "stock-availability-and-reservation",
      "atomic-reservation",
      "return-authority",
      "compensation-required"
    ],
    "relatedNodes": [
      "nodicsDocsNodePagecommerceCartOrder",
      "nodicsDocsNodePagecatalogProductDiscoveryManagement",
      "nodicsDocsNodePagefulfillmentShippingManagement"
    ],
    "locale": "en",
    "channel": "web",
    "active": true
  }
};
