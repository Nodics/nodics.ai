/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module nCommon/data/docs-v001/records/documentation/nCommonDocumentationNodeData
 * @owner nCommon
 * @layer data
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
 *  @description Generated Nodics framework documentation hierarchy nodes. */
module.exports = {
  "record0": {
    "code": "nodicsDocsNodePagefoundationErrorHandlingStatusCodes",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSecapplicationConfigurationAndRuntimeBehaviorManagement",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "Error Handling and Status Codes",
    "nodeSummary": "How Nodics errors, status definitions, response handlers, HTTP status codes, localization metadata, safe public messages, and project overrides work.",
    "nodeContentArea": {
      "route": "/docs/framework/foundation-error-handling-status-codes",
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
    "targetDocumentationPage": "nodicsDocsMetadatafoundationErrorHandlingStatusCodes",
    "targetPage": "nodicsDocsPagefoundationErrorHandlingStatusCodes",
    "targetRoute": "nodicsDocsRoutefoundationErrorHandlingStatusCodes",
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
    "allowedRoles": [
      "admin",
      "documentationAuthor",
      "axisViewer"
    ],
    "allowedGroups": [
      "documentationAuthorUserGroup",
      "axisReadOnlyUserGroup"
    ],
    "allowedPermissions": [
      "documentation.read",
      "router.configuration.read"
    ],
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
      "error-handling",
      "status-codes",
      "NodicsError",
      "DefaultStatusService",
      "responseCode",
      "HTTP status",
      "DefaultJsonResponseHandlerService",
      "statusDefinitions",
      "messageKey",
      "publicError"
    ],
    "relatedNodes": [
      "nodicsDocsNodePageconfigurationRuntimeBehaviorManagement",
      "nodicsDocsNodePageconfigurationFrameworkStartupLifecycle",
      "nodicsDocsNodePageroutingApiGovernance",
      "nodicsDocsNodePageroutingApiRequestLifecycle",
      "nodicsDocsNodePagepipelineBusinessLogicOrchestration",
      "nodicsDocsNodePageapplicationsAxisSetupErrorContracts"
    ],
    "locale": "en",
    "channel": "web",
    "active": true
  }
};
