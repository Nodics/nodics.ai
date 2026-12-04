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
 * @module profile/data/docs-v001/records/documentation/profileDocumentationNodeData
 * @description Owns canonical profileDocumentationNodeData successor records; installation and publication remain governed.
 * @layer data
 * @owner profile
 */
module.exports = {
  "record0": {
    "code": "nodicsDocsNodePageplatformOverview",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSecuserEnterpriseAndTenantManagement",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "Platform overview",
    "nodeSummary": "How Platform, Profile, BackOffice, authentication, authorization, Axis backend content, and module governance fit together.",
    "nodeContentArea": {
      "route": "/docs/framework/platform-overview",
      "documentType": "overview",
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
    "targetDocumentationPage": "nodicsDocsMetadataplatformOverview",
    "targetPage": "nodicsDocsPageplatformOverview",
    "targetRoute": "nodicsDocsRouteplatformOverview",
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
      "user-enterprise-and-tenant-management",
      "platform-and-profile-foundations",
      "platform-overview"
    ],
    "relatedNodes": [
      "nodicsDocsNodePageplatformModuleRegistry",
      "nodicsDocsNodePageframeworkModularArchitecture"
    ],
    "locale": "en",
    "channel": "web",
    "active": true
  },
  "record1": {
    "code": "nodicsDocsNodePagesecurityIdentityAccessGovernance",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSecsecurityGovernanceAndCompliance",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "Security, Identity, and Access Governance",
    "nodeSummary": "Authentication, authorization, groups, documentation authoring roles, read-only Axis access, tenant isolation, and audit responsibilities.",
    "nodeContentArea": {
      "route": "/docs/framework/security-identity-access-governance",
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
    "targetDocumentationPage": "nodicsDocsMetadatasecurityIdentityAccessGovernance",
    "targetPage": "nodicsDocsPagesecurityIdentityAccessGovernance",
    "targetRoute": "nodicsDocsRoutesecurityIdentityAccessGovernance",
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
      "security-governance-and-compliance",
      "identity-and-access-governance",
      "security-identity-and-access-governance",
      "ordinary-customer-signup",
      "optional-eligibility",
      "active-placement"
    ],
    "relatedNodes": [
      "nodicsDocsNodePageplatformOverview",
      "nodicsDocsNodePageaxisBusinessCustomization",
      "nodicsDocsNodePagedocsOverview"
    ],
    "locale": "en",
    "channel": "web",
    "active": true
  }
};
