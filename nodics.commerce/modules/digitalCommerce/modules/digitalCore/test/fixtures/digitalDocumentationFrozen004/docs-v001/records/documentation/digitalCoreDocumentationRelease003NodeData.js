/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module digitalCore/test/fixtures/digitalDocumentationFrozen004/docs-v001/records/documentation/digitalCoreDocumentationRelease003NodeData
 * @description Preserves the navigation node identities, hierarchy and ordering used by the archived documentation pack.
 * @owner digitalCore
 * @layer test
 * @override Use a successor fixture to review changed content. Preserve the exact historical member for checksum replay.
 */
/** @description Canonical digitalCore documentation CMS records; business setup remains independently selectable. */
module.exports = {
  "bundleGuide0": {
    "code": "nodicsDocsNodePagedigitalBundleHoldingsGifts",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSeccommerceCartAndCheckout",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "Whole Bundles, Gift Decisions and Delivery Evidence",
    "nodeSummary": "Coordinate immutable certificate/carbon bundles, participant-accepted gifts and postcommit notification delivery without confusing messages with ownership.",
    "nodeContentArea": {
      "route": "/docs/framework/digital-bundle-holdings-gifts",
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
    "targetDocumentationPage": "nodicsDocsMetadatadigitalBundleHoldingsGifts",
    "targetPage": "nodicsDocsPagedigitalBundleHoldingsGifts",
    "targetRoute": "nodicsDocsRoutedigitalBundleHoldingsGifts",
    "nodeOrder": 320,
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
    "lifecycleState": "DRAFT",
    "maturityState": "IMPLEMENTED",
    "searchKeywords": [
      "digital.bundle-holdings-gifts",
      "digitalCore",
      "ownership",
      "recovery",
      "qualification"
    ],
    "relatedNodes": [],
    "locale": "en",
    "channel": "web",
    "active": true
  },
  "record0": {
    "code": "nodicsDocsNodePagedigitalPurchaseDeliveryReveal",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSeccommerceCartAndCheckout",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "Digital Purchase, Delivery and Private Reveal",
    "nodeSummary": "Follow pinned coupon Product identity from non-reserving availability through Checkout allocation, captured Payment, complete entitlement/delivery evidence, private reveal and guarded reversal.",
    "nodeContentArea": {
      "route": "/docs/framework/digital-purchase-delivery-reveal",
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
    "targetDocumentationPage": "nodicsDocsMetadatadigitalPurchaseDeliveryReveal",
    "targetPage": "nodicsDocsPagedigitalPurchaseDeliveryReveal",
    "targetRoute": "nodicsDocsRoutedigitalPurchaseDeliveryReveal",
    "nodeOrder": 29310,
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
      "digital.purchase-delivery-reveal",
      "digitalCore",
      "original-replay",
      "scope",
      "recovery"
    ],
    "relatedNodes": [],
    "locale": "en",
    "channel": "web",
    "active": true
  }
};
