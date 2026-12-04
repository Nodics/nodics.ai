/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module nService/data/documentation/nServiceDocumentationRelease003NodeData
 * @description Defines nService documentation node for this CMS release.
 * @layer data
 * @owner nService
 * @override Author a reviewed successor through the nService documentation pack.
 */
module.exports = {
  "record0": {
    "code": "nodicsDocsNodePagefoundationServiceRuntimeOverrides",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSecpipelineAndBusinessLogicOrchestration",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "Service Runtime and Override Precedence",
    "nodeSummary": "How generated services, virtual services, module graph resolution, customer overrides, fallback behavior, and extension safety work.",
    "nodeContentArea": {
      "route": "/docs/framework/foundation-service-runtime-overrides",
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
    "targetDocumentationPage": "nodicsDocsMetadatafoundationServiceRuntimeOverrides",
    "targetPage": "nodicsDocsPagefoundationServiceRuntimeOverrides",
    "targetRoute": "nodicsDocsRoutefoundationServiceRuntimeOverrides",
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
      "nService",
      "vService",
      "override",
      "service-runtime",
      "module-graph"
    ],
    "relatedNodes": [
      "nodicsDocsNodePageframeworkModuleLoadingServicePrecedence",
      "nodicsDocsNodePageframeworkBackendExtensionPatterns",
      "nodicsDocsNodePageruntimeGovernedChange",
      "nodicsDocsNodePagefoundationModuleToModuleCommunication",
      "nodicsDocsNodePageroutingApiRequestLifecycle"
    ],
    "locale": "en",
    "channel": "web",
    "active": true
  },
  "record1": {
    "code": "nodicsDocsNodePagefoundationModuleToModuleCommunication",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSecpipelineAndBusinessLogicOrchestration",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "Module-to-Module Communication",
    "nodeSummary": "How DefaultModuleService invokes local services or remote module APIs through target authority, Runtime Registry, static endpoints, internal auth, retries, circuit breakers, and bounded external HTTP calls.",
    "nodeContentArea": {
      "route": "/docs/framework/foundation-module-to-module-communication",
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
    "targetDocumentationPage": "nodicsDocsMetadatafoundationModuleToModuleCommunication",
    "targetPage": "nodicsDocsPagefoundationModuleToModuleCommunication",
    "targetRoute": "nodicsDocsRoutefoundationModuleToModuleCommunication",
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
    "lifecycleState": "STAGED",
    "maturityState": "IMPLEMENTED",
    "searchKeywords": [
      "DefaultModuleService",
      "module communication",
      "invokeModule",
      "targetAuthority",
      "runtime registry",
      "internal auth",
      "circuit breaker"
    ],
    "relatedNodes": [
      "nodicsDocsNodePagefoundationServiceRuntimeOverrides",
      "nodicsDocsNodePageroutingApiRequestLifecycle",
      "nodicsDocsNodePageframeworkModuleLoadingServicePrecedence",
      "nodicsDocsNodePageframeworkBackendExtensionPatterns",
      "nodicsDocsNodePageruntimeGovernedChange"
    ],
    "locale": "en",
    "channel": "web",
    "active": true
  }
};
