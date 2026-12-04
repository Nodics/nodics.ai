/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module otp/data/documentation/otpDocumentationRelease002NodeData
 * @description Defines OTP documentation node for this CMS release.
 * @layer data
 * @owner otp
 * @override Author a reviewed successor through the OTP documentation pack.
 */
module.exports = {
  "record0": {
    "code": "nodicsDocsNodePagesecurityOtpSecurityFlow",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSecsecurityGovernanceAndCompliance",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "OTP and Security Flow",
    "nodeSummary": "OTP generation, delivery intent, verification, expiry, retry, throttling, lockout, audit, and secure frontend message behavior.",
    "nodeContentArea": {
      "route": "/docs/framework/security-otp-security-flow",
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
    "targetDocumentationPage": "nodicsDocsMetadatasecurityOtpSecurityFlow",
    "targetPage": "nodicsDocsPagesecurityOtpSecurityFlow",
    "targetRoute": "nodicsDocsRoutesecurityOtpSecurityFlow",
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
    "lifecycleState": "STAGED",
    "maturityState": "IMPLEMENTED",
    "searchKeywords": [
      "otp",
      "verification",
      "security",
      "throttling",
      "audit"
    ],
    "relatedNodes": [
      "nodicsDocsNodePagesecurityIdentityAccessGovernance",
      "nodicsDocsNodePagecommunicationOverview",
      "nodicsDocsNodePagecommunicationProviderRunbooks"
    ],
    "locale": "en",
    "channel": "web",
    "active": true
  }
};
