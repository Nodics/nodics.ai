/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module cronjob/test/fixtures/cronjobDocumentationSearchFrozen006/docs-v001/records/documentation/cronjobDocumentationNodeData
 * @description Preserves the navigation node identities, hierarchy and ordering used by the archived documentation pack.
 * @owner cronjob
 * @layer test
 * @override Use a successor fixture to review changed content. Preserve the exact historical member for checksum replay.
 */
/** @description Generated Nodics framework documentation hierarchy nodes. */
module.exports = {
  "record0": {
    "code": "nodicsDocsNodePagecronInactiveScheduleDrafts",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSeccronAndScheduledAutomation",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "Inactive Process Schedule Drafts",
    "nodeSummary": "Review deployment-approved Process targets, save inactive Cron definitions once, and inspect uncertain saves without replay or activation.",
    "nodeContentArea": {
      "route": "/docs/framework/cron/inactive-schedule-drafts",
      "documentType": "operations",
      "businessAudience": [],
      "technicalAudience": []
    },
    "childSummaryCards": [],
    "childJourneyLinks": [],
    "childStatusSummary": {
      "childCount": 0
    },
    "targetDocumentationPage": "nodicsDocsMetadatacronInactiveScheduleDrafts",
    "targetPage": "nodicsDocsPagecronInactiveScheduleDrafts",
    "targetRoute": "nodicsDocsRoutecronInactiveScheduleDrafts",
    "nodeOrder": 10040,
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
      "cron",
      "schedule",
      "draft",
      "copilot",
      "recovery"
    ],
    "relatedNodes": [
      "nodicsDocsNodePagecronOperations",
      "nodicsDocsNodePageprocessScheduledAutomation",
      "nodicsDocsNodePagecopilotKnowledgeGenerationRecovery"
    ],
    "locale": "en",
    "channel": "web",
    "active": true
  },
  "record1": {
    "code": "nodicsDocsNodePagecronOperations",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSeccronAndScheduledAutomation",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "Cron operations",
    "nodeSummary": "Scheduled job ownership, runtime placement, lifecycle commands, resilience, and production safety.",
    "nodeContentArea": {
      "route": "/docs/framework/cron-operations",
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
    "targetDocumentationPage": "nodicsDocsMetadatacronOperations",
    "targetPage": "nodicsDocsPagecronOperations",
    "targetRoute": "nodicsDocsRoutecronOperations",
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
      "cron-and-scheduled-automation",
      "cron-operations",
      "cron-operations"
    ],
    "relatedNodes": [
      "nodicsDocsNodePagecronNodeResponsibilityTee",
      "nodicsDocsNodePagecronProjectCustomization",
      "nodicsDocsNodePageprocessScheduledAutomation",
      "nodicsDocsNodePageprocessProcessCronRuntime"
    ],
    "locale": "en",
    "channel": "web",
    "active": true
  },
  "record2": {
    "code": "nodicsDocsNodePagecronNodeResponsibilityTee",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSeccronAndScheduledAutomation",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "Cron Node Responsibility and TEE",
    "nodeSummary": "How scheduled work ownership, failover, responsibility transfer, recovery, and TEE references should be documented.",
    "nodeContentArea": {
      "route": "/docs/framework/cron-node-responsibility-tee",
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
    "targetDocumentationPage": "nodicsDocsMetadatacronNodeResponsibilityTee",
    "targetPage": "nodicsDocsPagecronNodeResponsibilityTee",
    "targetRoute": "nodicsDocsRoutecronNodeResponsibilityTee",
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
      "cron-node-responsibility",
      "tee",
      "task-execution-engine",
      "cluster-failover"
    ],
    "relatedNodes": [
      "nodicsDocsNodePageprocessScheduledAutomation",
      "nodicsDocsNodePageprocessProcessCronRuntime"
    ],
    "locale": "en",
    "channel": "web",
    "active": true
  },
  "record3": {
    "code": "nodicsDocsNodePagecronProjectCustomization",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSeccronAndScheduledAutomation",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "Project Cron Customization",
    "nodeSummary": "How customer projects add scheduled business work with job definitions, triggers, permissions, retry, audit, and tests.",
    "nodeContentArea": {
      "route": "/docs/framework/cron-project-customization",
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
    "targetDocumentationPage": "nodicsDocsMetadatacronProjectCustomization",
    "targetPage": "nodicsDocsPagecronProjectCustomization",
    "targetRoute": "nodicsDocsRoutecronProjectCustomization",
    "nodeOrder": 10030,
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
      "project-cron-customization",
      "scheduled-job-extension",
      "cron-project-module"
    ],
    "relatedNodes": [
      "nodicsDocsNodePageprocessScheduledAutomation",
      "nodicsDocsNodePageprocessProcessCronRuntime"
    ],
    "locale": "en",
    "channel": "web",
    "active": true
  },
  "record4": {
    "code": "nodicsDocsNodePageprocessCronjobDataAuthoring",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSeccronAndScheduledAutomation",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "CronJob Data Authoring",
    "nodeSummary": "How CronJob records, headers, schedules, execution policy, retry, idempotency, and Process server ownership are authored and verified.",
    "nodeContentArea": {
      "route": "/docs/framework/process-cronjob-data-authoring",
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
    "targetDocumentationPage": "nodicsDocsMetadataprocessCronjobDataAuthoring",
    "targetPage": "nodicsDocsPageprocessCronjobDataAuthoring",
    "targetRoute": "nodicsDocsRouteprocessCronjobDataAuthoring",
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
      "cronjob",
      "scheduled-job",
      "data-authoring",
      "retry",
      "idempotency"
    ],
    "relatedNodes": [
      "nodicsDocsNodePagecronOperations",
      "nodicsDocsNodePageprocessProcessCronRuntime",
      "nodicsDocsNodePagecronProjectCustomization"
    ],
    "locale": "en",
    "channel": "web",
    "active": true
  }
};
