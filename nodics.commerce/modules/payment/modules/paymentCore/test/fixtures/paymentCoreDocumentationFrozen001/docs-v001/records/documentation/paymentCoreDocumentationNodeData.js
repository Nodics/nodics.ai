/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module paymentCore/test/fixtures/paymentCoreDocumentationFrozen001/docs-v001/records/documentation/paymentCoreDocumentationNodeData
 * @description Preserves the navigation node identities, hierarchy and ordering used by the archived documentation pack.
 * @owner paymentCore
 * @layer test
 * @override Use a successor fixture to review changed content. Preserve the exact historical member for checksum replay.
 */
/** @description Generated Nodics framework documentation hierarchy nodes. */
module.exports = {
  "record0": {
    "code": "nodicsDocsNodePagecommercePaymentFulfillment",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSecpaymentManagement",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "Payment and fulfillment operations",
    "nodeSummary": "Provider-safe payment and fulfillment guide covering methods, adapters, callbacks, reconciliation, shipment, tracking, warehouse work, and returns.",
    "nodeContentArea": {
      "route": "/docs/framework/commerce-payment-fulfillment",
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
    "targetDocumentationPage": "nodicsDocsMetadatacommercePaymentFulfillment",
    "targetPage": "nodicsDocsPagecommercePaymentFulfillment",
    "targetRoute": "nodicsDocsRoutecommercePaymentFulfillment",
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
      "payment-management",
      "payment-and-fulfillment-boundary",
      "payment-and-fulfillment-operations"
    ],
    "relatedNodes": [
      "nodicsDocsNodePagecommerceCartOrder",
      "nodicsDocsNodePagecommerceReturnsRefunds"
    ],
    "locale": "en",
    "channel": "web",
    "active": true
  },
  "record1": {
    "code": "nodicsDocsNodePagecommercePaymentProviderBoundaries",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSecpaymentManagement",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "Payment Core and Provider Boundaries",
    "nodeSummary": "How Payment Core, payment methods, gateway providers, safe payloads, reconciliation, refunds, and provider extension boundaries work.",
    "nodeContentArea": {
      "route": "/docs/framework/commerce-payment-provider-boundaries",
      "documentType": "contract",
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
    "targetDocumentationPage": "nodicsDocsMetadatacommercePaymentProviderBoundaries",
    "targetPage": "nodicsDocsPagecommercePaymentProviderBoundaries",
    "targetRoute": "nodicsDocsRoutecommercePaymentProviderBoundaries",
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
      "payment",
      "provider",
      "method",
      "reconciliation",
      "refund"
    ],
    "relatedNodes": [
      "nodicsDocsNodePagecommercePaymentFulfillment",
      "nodicsDocsNodePagecommerceCartOrder",
      "nodicsDocsNodePagecommerceReturnsRefunds"
    ],
    "locale": "en",
    "channel": "web",
    "active": true
  }
};
