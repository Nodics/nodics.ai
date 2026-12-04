/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module cms/test/fixtures/documentationReviewPredecessor/docs-v001/records/documentation/cmsDocumentationNodeData
 * @description Preserves the navigation node identities, hierarchy and ordering used by the archived documentation pack.
 * @owner cms
 * @layer test
 * @override Use a successor fixture to review changed content. Preserve the exact historical member for checksum replay.
 */
/** @description Generated Nodics framework documentation hierarchy nodes. */
module.exports = {
  "record0": {
    "code": "nodicsDocsNodePagewcmsPublishingLifecycle",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSecreleaseStagingAndPublication",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "Staged-to-Online publishing lifecycle",
    "nodeSummary": "Author, approve, deploy, recover, and customize immutable WCMS releases across physically separated Staged and Online runtimes.",
    "nodeContentArea": {
      "route": "/docs/framework/wcms-publishing-lifecycle",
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
    "targetDocumentationPage": "nodicsDocsMetadatawcmsPublishingLifecycle",
    "targetPage": "nodicsDocsPagewcmsPublishingLifecycle",
    "targetRoute": "nodicsDocsRoutewcmsPublishingLifecycle",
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
      "release-staging-and-publication",
      "content-publication-lifecycle",
      "staged-to-online-publishing-lifecycle"
    ],
    "relatedNodes": [
      "nodicsDocsNodePagewcmsOverview",
      "nodicsDocsNodePagedocsOverview"
    ],
    "locale": "en",
    "channel": "web",
    "active": true
  },
  "record1": {
    "code": "nodicsDocsNodePagewcmsCmsSourceMapAuthoringContract",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSecwcmsAndContentManagement",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "CMS Source Map and Authoring Contract",
    "nodeSummary": "Exact CMS implementation map for sites, routes, pages, components, renderers, migration, publication manifests, delivery cache, and governance.",
    "nodeContentArea": {
      "route": "/docs/framework/wcms-cms-source-map-authoring-contract",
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
    "targetDocumentationPage": "nodicsDocsMetadatawcmsCmsSourceMapAuthoringContract",
    "targetPage": "nodicsDocsPagewcmsCmsSourceMapAuthoringContract",
    "targetRoute": "nodicsDocsRoutewcmsCmsSourceMapAuthoringContract",
    "nodeOrder": 10050,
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
      "cms",
      "source-map",
      "authoring",
      "publication-manifest",
      "delivery-cache"
    ],
    "relatedNodes": [
      "nodicsDocsNodePagewcmsOverview",
      "nodicsDocsNodePagewcmsContentCatalogModel",
      "nodicsDocsNodePagewcmsPageDesignerComponents",
      "nodicsDocsNodePagewcmsPublishingLifecycle"
    ],
    "locale": "en",
    "channel": "web",
    "active": true
  }
};
