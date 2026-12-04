/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
"use strict";
/**
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
 * @module profile/data/docs-v001/records/documentation/profileNotificationRecipientsDocumentationNodeData
 * @description Owns canonical profileNotificationRecipientsDocumentationNodeData successor records; installation and publication remain governed.
 * @layer data
 * @owner profile
 */
module.exports = {
  "record0": {
    "code": "nodicsDocsNodePageprofileNotificationRecipients",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSecsecurityGovernanceAndCompliance",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "Source-Proven Notification Recipients",
    "nodeSummary": "A business participant is not always the person using the application. A Customer receives an opted-in message in its own inbox. An Enterprise receives messages only through an explicitly selected roster of genuine Employees whose current authority and preferences still qualify. Profile resolves that distinction; it does not turn an Employee into a Customer, select the employee who clicked a button, or own gift, auction, coupon or reward accounting.",
    "nodeContentArea": {
      "route": "/docs/framework/profile-notification-recipients",
      "documentType": "integration",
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
    "targetDocumentationPage": "nodicsDocsMetadataprofileNotificationRecipients",
    "targetPage": "nodicsDocsPageprofileNotificationRecipients",
    "targetRoute": "nodicsDocsRouteprofileNotificationRecipients",
    "nodeOrder": 10090,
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
      "notification",
      "recipient",
      "permission",
      "gift",
      "auction",
      "coupon",
      "transfer",
      "employee"
    ],
    "relatedNodes": [],
    "locale": "en",
    "channel": "web",
    "active": true
  }
};
