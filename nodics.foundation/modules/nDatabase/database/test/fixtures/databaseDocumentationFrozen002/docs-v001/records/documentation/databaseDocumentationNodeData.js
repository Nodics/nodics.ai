/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module database/test/fixtures/databaseDocumentationFrozen002/docs-v001/records/documentation/databaseDocumentationNodeData
 * @description Preserves the navigation node identities, hierarchy and ordering used by the archived documentation pack.
 * @owner database
 * @layer test
 * @override Use a successor fixture to review changed content. Preserve the exact historical member for checksum replay.
 */
/** @description Generated Nodics framework documentation hierarchy nodes. */
module.exports = {
  "record0": {
    "code": "nodicsDocsNodePageschemaDataModelingManagement",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSecdataModelingAndSchemaManagement",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "Data Modeling and Schema Management",
    "nodeSummary": "How schemas define model behavior, generated services, API contracts, validation, and project-layer property extension.",
    "nodeContentArea": {
      "route": "/docs/framework/schema-data-modeling-management",
      "documentType": "customization",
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
    "targetDocumentationPage": "nodicsDocsMetadataschemaDataModelingManagement",
    "targetPage": "nodicsDocsPageschemaDataModelingManagement",
    "targetRoute": "nodicsDocsRouteschemaDataModelingManagement",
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
      "data-modeling-and-schema-management",
      "schema-and-model-extension",
      "data-modeling-and-schema-management"
    ],
    "relatedNodes": [
      "nodicsDocsNodePagepersistenceProviderDataAccessLayer",
      "nodicsDocsNodePageframeworkCustomizationGuide",
      "nodicsDocsNodePageaxisBusinessCustomization"
    ],
    "locale": "en",
    "channel": "web",
    "active": true
  },
  "record1": {
    "code": "nodicsDocsNodePagepersistenceProviderDataAccessLayer",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSecdatabaseAndPersistenceManagement",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "Provider and Data Access Layer",
    "nodeSummary": "How the Nodics data access layer uses MongoDB today while preserving provider seams for additional database providers.",
    "nodeContentArea": {
      "route": "/docs/framework/persistence-provider-data-access-layer",
      "documentType": "configuration",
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
    "targetDocumentationPage": "nodicsDocsMetadatapersistenceProviderDataAccessLayer",
    "targetPage": "nodicsDocsPagepersistenceProviderDataAccessLayer",
    "targetRoute": "nodicsDocsRoutepersistenceProviderDataAccessLayer",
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
      "database-and-persistence-management",
      "provider-and-data-access-layer",
      "provider-and-data-access-layer"
    ],
    "relatedNodes": [
      "nodicsDocsNodePageschemaDataModelingManagement",
      "nodicsDocsNodePageconfigurationRuntimeBehaviorManagement",
      "nodicsDocsNodePagefoundationOverview"
    ],
    "locale": "en",
    "channel": "web",
    "active": true
  },
  "record2": {
    "code": "nodicsDocsNodePagefoundationDatabaseProviderBoundaries",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSecdatabaseAndPersistenceManagement",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "Database Provider Boundaries",
    "nodeSummary": "How MongoDB, virtual DB, Cassandra, Elasticsearch, schemas, query translation, indexes, migration, and provider validation are separated.",
    "nodeContentArea": {
      "route": "/docs/framework/foundation-database-provider-boundaries",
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
    "targetDocumentationPage": "nodicsDocsMetadatafoundationDatabaseProviderBoundaries",
    "targetPage": "nodicsDocsPagefoundationDatabaseProviderBoundaries",
    "targetRoute": "nodicsDocsRoutefoundationDatabaseProviderBoundaries",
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
      "database",
      "mongodb",
      "cassandra",
      "elasticsearch",
      "provider"
    ],
    "relatedNodes": [
      "nodicsDocsNodePagepersistenceProviderDataAccessLayer",
      "nodicsDocsNodePagefoundationCacheProviderRunbooks",
      "nodicsDocsNodePagediscoverySearchIndexing"
    ],
    "locale": "en",
    "channel": "web",
    "active": true
  }
};
