/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module redisCache/test/fixtures/documentationReviewPredecessor/docs-v001/records/documentation/redisCacheDocumentationNodeData
 * @description Preserves the navigation node identities, hierarchy and ordering used by the archived documentation pack.
 * @owner redisCache
 * @layer test
 * @override Use a successor fixture to review changed content. Preserve the exact historical member for checksum replay.
 */
/** @description Canonical module-owned documentation CMS component records. */
module.exports = {
  "nodicsDocsNodePagefoundationRedisProviderOperations": {
    "code": "nodicsDocsNodePagefoundationRedisProviderOperations",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSeccachingAndRuntimeStateManagement",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "Redis Cache Provider Operations",
    "nodeSummary": "Redis Cache Provider Operations: source-backed behavior, ownership, extension, failure handling and acceptance boundaries.",
    "nodeContentArea": {
      "route": "/docs/framework/foundation-redis-provider-operations",
      "documentType": "how-to",
      "businessAudience": [
        "business user",
        "implementation partner",
        "redisCache capability owner"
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
    "targetDocumentationPage": "nodicsDocsMetadatafoundationRedisProviderOperations",
    "targetPage": "nodicsDocsPagefoundationRedisProviderOperations",
    "targetRoute": "nodicsDocsRoutefoundationRedisProviderOperations",
    "nodeOrder": 2011,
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
      "redisCache",
      "source-backed",
      "ownership",
      "operations"
    ],
    "relatedNodes": [
      "nodicsDocsNodePagefoundationCacheProviderRunbooks",
      "nodicsDocsNodePagefoundationDatabaseProviderBoundaries"
    ],
    "locale": "en",
    "channel": "web",
    "active": true
  }
};
