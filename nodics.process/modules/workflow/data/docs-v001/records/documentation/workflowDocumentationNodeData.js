/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module workflow/data/docs-v001/records/documentation/workflowDocumentationNodeData
 * @owner workflow
 * @layer data
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
 *  @description Generated Nodics framework documentation hierarchy nodes. */
module.exports = {
  "record0": {
    "code": "nodicsDocsNodePageprocessVisualDesigner",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSecaxisAndBackofficeOperations",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "Visual Workflow Designer Contract",
    "nodeSummary": "Describe the backend-owned graph contract, Axis editor projection, and validation workflow for the visual designer.",
    "nodeContentArea": {
      "route": "/docs/framework/process/visual-designer",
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
    "targetDocumentationPage": "nodicsDocsMetadataprocessVisualDesigner",
    "targetPage": "nodicsDocsPageprocessVisualDesigner",
    "targetRoute": "nodicsDocsRouteprocessVisualDesigner",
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
      "axis-and-backoffice-operations",
      "visual-workflow-designer",
      "visual-workflow-designer-contract"
    ],
    "relatedNodes": [
      "nodicsDocsNodePageprocessFirstHumanTask",
      "nodicsDocsNodePageprocessOverview"
    ],
    "locale": "en",
    "channel": "web",
    "active": true
  },
  "record1": {
    "code": "nodicsDocsNodePageprocessDeveloperCustomization",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSecdeveloperExtensionAndProjectCustomization",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "Developer Customization Guide",
    "nodeSummary": "Show where developers extend Process behavior, where domain actions belong, and how customer modules customize safely.",
    "nodeContentArea": {
      "route": "/docs/framework/process/developer-customization",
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
    "targetDocumentationPage": "nodicsDocsMetadataprocessDeveloperCustomization",
    "targetPage": "nodicsDocsPageprocessDeveloperCustomization",
    "targetRoute": "nodicsDocsRouteprocessDeveloperCustomization",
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
      "developer-extension-and-project-customization",
      "process-customization",
      "developer-customization-guide"
    ],
    "relatedNodes": [
      "nodicsDocsNodePageprocessCustomProjectExtension",
      "nodicsDocsNodePageprocessActionAdapters"
    ],
    "locale": "en",
    "channel": "web",
    "active": true
  },
  "record2": {
    "code": "nodicsDocsNodePageprocessCustomProjectExtension",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSecdeveloperExtensionAndProjectCustomization",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "Custom Project Extension Guide",
    "nodeSummary": "Explain how customer overlays customize Process behavior while preserving functional module identity and backend governance.",
    "nodeContentArea": {
      "route": "/docs/framework/process/custom-project-extension",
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
    "targetDocumentationPage": "nodicsDocsMetadataprocessCustomProjectExtension",
    "targetPage": "nodicsDocsPageprocessCustomProjectExtension",
    "targetRoute": "nodicsDocsRouteprocessCustomProjectExtension",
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
      "developer-extension-and-project-customization",
      "customer-project-extensions",
      "custom-project-extension-guide"
    ],
    "relatedNodes": [
      "nodicsDocsNodePageframeworkCustomizationGuide",
      "nodicsDocsNodePageprocessDeveloperCustomization"
    ],
    "locale": "en",
    "channel": "web",
    "active": true
  },
  "record3": {
    "code": "nodicsDocsNodePageprocessOverview",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSecprocessAndWorkflowAutomation",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "Business Process and Automation Overview",
    "nodeSummary": "Understand why nodics.process exists, how it helps business users, developers, and operators, and where it fits with Core, Cron, Platform, Axis, and customer modules.",
    "nodeContentArea": {
      "route": "/docs/framework/process",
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
    "targetDocumentationPage": "nodicsDocsMetadataprocessOverview",
    "targetPage": "nodicsDocsPageprocessOverview",
    "targetRoute": "nodicsDocsRouteprocessOverview",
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
      "process-and-workflow-automation",
      "process-overview",
      "business-process-and-automation-overview"
    ],
    "relatedNodes": [
      "nodicsDocsNodePageprocessFirstWorkflow",
      "nodicsDocsNodePageprocessRuntimeLifecycle",
      "nodicsDocsNodePageprocessWorkflowOrchestrationPatterns",
      "nodicsDocsNodePagecronOperations"
    ],
    "locale": "en",
    "channel": "web",
    "active": true
  },
  "record4": {
    "code": "nodicsDocsNodePageprocessRuntimeLifecycle",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSecprocessAndWorkflowAutomation",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "Runtime Instance and Task Lifecycle",
    "nodeSummary": "Learn the backend-owned lifecycle for definitions, versions, instances, tasks, audit events, and scheduled trigger relationships.",
    "nodeContentArea": {
      "route": "/docs/framework/process/runtime-lifecycle",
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
    "targetDocumentationPage": "nodicsDocsMetadataprocessRuntimeLifecycle",
    "targetPage": "nodicsDocsPageprocessRuntimeLifecycle",
    "targetRoute": "nodicsDocsRouteprocessRuntimeLifecycle",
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
      "process-and-workflow-automation",
      "runtime-lifecycle",
      "runtime-instance-and-task-lifecycle"
    ],
    "relatedNodes": [
      "nodicsDocsNodePageprocessOverview",
      "nodicsDocsNodePageprocessIncidentRecovery",
      "nodicsDocsNodePageprocessWorkflowOrchestrationPatterns"
    ],
    "locale": "en",
    "channel": "web",
    "active": true
  },
  "record5": {
    "code": "nodicsDocsNodePageprocessWorkflowOrchestrationPatterns",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSecprocessAndWorkflowAutomation",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "Workflow Orchestration Patterns",
    "nodeSummary": "How Process workflows govern long-running business lifecycle with product export aggregation, filters, multi-target branching, ACTION adapters, retry, and recovery.",
    "nodeContentArea": {
      "route": "/docs/framework/process/workflow-orchestration-patterns",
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
    "targetDocumentationPage": "nodicsDocsMetadataprocessWorkflowOrchestrationPatterns",
    "targetPage": "nodicsDocsPageprocessWorkflowOrchestrationPatterns",
    "targetRoute": "nodicsDocsRouteprocessWorkflowOrchestrationPatterns",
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
      "workflow",
      "process",
      "product-export",
      "multi-target-export",
      "target-branching",
      "action-adapter",
      "processDefinition",
      "processInstance",
      "processTask",
      "processIncident",
      "data-export",
      "filters",
      "aggregation"
    ],
    "relatedNodes": [
      "nodicsDocsNodePageprocessOverview",
      "nodicsDocsNodePageprocessRuntimeLifecycle",
      "nodicsDocsNodePageprocessActionAdapters",
      "nodicsDocsNodePageprocessIncidentRecovery",
      "nodicsDocsNodePagepipelineBusinessLogicOrchestration",
      "nodicsDocsNodePagedataImportExportMigration",
      "nodicsDocsNodePagecatalogProductDiscoveryManagement",
      "nodicsDocsNodePagepricingPromotionsTaxManagement",
      "nodicsDocsNodePageinventoryStockManagement"
    ],
    "locale": "en",
    "channel": "web",
    "active": true
  },
  "record6": {
    "code": "nodicsDocsNodePageprocessFirstWorkflow",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSecprocessAndWorkflowAutomation",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "Build Your First Workflow",
    "nodeSummary": "Create a first Process workflow from START through TASK, DECISION, ACTION, TIMER, SUB_PROCESS, and END with beginner-safe examples.",
    "nodeContentArea": {
      "route": "/docs/framework/process/first-workflow",
      "documentType": "quickstart",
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
    "targetDocumentationPage": "nodicsDocsMetadataprocessFirstWorkflow",
    "targetPage": "nodicsDocsPageprocessFirstWorkflow",
    "targetRoute": "nodicsDocsRouteprocessFirstWorkflow",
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
      "process-and-workflow-automation",
      "workflow-getting-started",
      "build-your-first-workflow"
    ],
    "relatedNodes": [
      "nodicsDocsNodePageprocessOverview",
      "nodicsDocsNodePageprocessFirstHumanTask",
      "nodicsDocsNodePageprocessWorkflowOrchestrationPatterns"
    ],
    "locale": "en",
    "channel": "web",
    "active": true
  },
  "record7": {
    "code": "nodicsDocsNodePageprocessFirstHumanTask",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSecprocessAndWorkflowAutomation",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "Build Your First Human Task Flow",
    "nodeSummary": "Understand task lifecycle, assignment, Axis presentation, and customer customization for human workflow steps.",
    "nodeContentArea": {
      "route": "/docs/framework/process/first-human-task",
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
    "targetDocumentationPage": "nodicsDocsMetadataprocessFirstHumanTask",
    "targetPage": "nodicsDocsPageprocessFirstHumanTask",
    "targetRoute": "nodicsDocsRouteprocessFirstHumanTask",
    "nodeOrder": 10060,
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
      "process-and-workflow-automation",
      "human-task-flow",
      "build-your-first-human-task-flow"
    ],
    "relatedNodes": [
      "nodicsDocsNodePageprocessFirstWorkflow",
      "nodicsDocsNodePageprocessVisualDesigner"
    ],
    "locale": "en",
    "channel": "web",
    "active": true
  },
  "record8": {
    "code": "nodicsDocsNodePageprocessBusinessValue",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSecprocessAndWorkflowAutomation",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "Business Value and Adoption Model",
    "nodeSummary": "Explain the business problems Process solves, how it lowers operating cost, and how business users should think about automation governance.",
    "nodeContentArea": {
      "route": "/docs/framework/process/business-value",
      "documentType": "concept",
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
    "targetDocumentationPage": "nodicsDocsMetadataprocessBusinessValue",
    "targetPage": "nodicsDocsPageprocessBusinessValue",
    "targetRoute": "nodicsDocsRouteprocessBusinessValue",
    "nodeOrder": 10070,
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
      "process-and-workflow-automation",
      "business-value-and-adoption",
      "business-value-and-adoption-model"
    ],
    "relatedNodes": [
      "nodicsDocsNodePageprocessOverview",
      "nodicsDocsNodePageprocessFirstWorkflow"
    ],
    "locale": "en",
    "channel": "web",
    "active": true
  },
  "record9": {
    "code": "nodicsDocsNodePageprocessProcessCronRuntime",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSeccronAndScheduledAutomation",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "Process and Cronjob Shared Runtime",
    "nodeSummary": "Clarify how processServer can include workflow and cronjob while each module keeps a separate ownership boundary.",
    "nodeContentArea": {
      "route": "/docs/framework/process/process-cron-runtime",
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
    "targetDocumentationPage": "nodicsDocsMetadataprocessProcessCronRuntime",
    "targetPage": "nodicsDocsPageprocessProcessCronRuntime",
    "targetRoute": "nodicsDocsRouteprocessProcessCronRuntime",
    "nodeOrder": 10060,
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
      "process-and-cron-runtime-boundary",
      "process-and-cronjob-shared-runtime"
    ],
    "relatedNodes": [
      "nodicsDocsNodePagecronOperations",
      "nodicsDocsNodePageprocessScheduledAutomation"
    ],
    "locale": "en",
    "channel": "web",
    "active": true
  },
  "record10": {
    "code": "nodicsDocsNodePageprocessScheduledAutomation",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSeccronAndScheduledAutomation",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "Scheduled Automation and Cron Triggers",
    "nodeSummary": "Show how active Process triggers are executed by Cron or another authorized scheduler with correlation and audit evidence.",
    "nodeContentArea": {
      "route": "/docs/framework/process/scheduled-automation",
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
    "targetDocumentationPage": "nodicsDocsMetadataprocessScheduledAutomation",
    "targetPage": "nodicsDocsPageprocessScheduledAutomation",
    "targetRoute": "nodicsDocsRouteprocessScheduledAutomation",
    "nodeOrder": 10070,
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
      "scheduled-automation-triggers",
      "scheduled-automation-and-cron-triggers"
    ],
    "relatedNodes": [
      "nodicsDocsNodePagecronOperations",
      "nodicsDocsNodePageprocessProcessCronRuntime"
    ],
    "locale": "en",
    "channel": "web",
    "active": true
  },
  "record11": {
    "code": "nodicsDocsNodePageprocessActionAdapters",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSecsystemIntegrationAndExternalConnectivity",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "Action Adapter Contract",
    "nodeSummary": "Learn why ACTION nodes use registered declarative adapters and how customer and domain modules own business execution.",
    "nodeContentArea": {
      "route": "/docs/framework/process/action-adapters",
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
    "targetDocumentationPage": "nodicsDocsMetadataprocessActionAdapters",
    "targetPage": "nodicsDocsPageprocessActionAdapters",
    "targetRoute": "nodicsDocsRouteprocessActionAdapters",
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
      "system-integration-and-external-connectivity",
      "action-adapter-integration",
      "action-adapter-contract"
    ],
    "relatedNodes": [
      "nodicsDocsNodePageprocessDeveloperCustomization",
      "nodicsDocsNodePagecommunicationOverview"
    ],
    "locale": "en",
    "channel": "web",
    "active": true
  },
  "record12": {
    "code": "nodicsDocsNodePageprocessIncidentRecovery",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSecoperationsMonitoringAndRecovery",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "Incident, Retry, and Compensation Operations",
    "nodeSummary": "Operate failed ACTION nodes through Process-owned incidents, bounded retries, dead-letter handling, and declarative domain-owned compensation.",
    "nodeContentArea": {
      "route": "/docs/framework/process/incident-recovery",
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
    "targetDocumentationPage": "nodicsDocsMetadataprocessIncidentRecovery",
    "targetPage": "nodicsDocsPageprocessIncidentRecovery",
    "targetRoute": "nodicsDocsRouteprocessIncidentRecovery",
    "nodeOrder": 10060,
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
      "operations-monitoring-and-recovery",
      "process-incident-recovery",
      "incident-retry-and-compensation-operations"
    ],
    "relatedNodes": [
      "nodicsDocsNodePageprocessRuntimeLifecycle",
      "nodicsDocsNodePageprocessQaRegressionGuide"
    ],
    "locale": "en",
    "channel": "web",
    "active": true
  },
  "record13": {
    "code": "nodicsDocsNodePageprocessDevopsTopology",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSecoperationsMonitoringAndRecovery",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "DevOps and Runtime Topology",
    "nodeSummary": "Explain deployment topology, observability, fresh bootstrap evidence, and production sustainability for Process runtimes.",
    "nodeContentArea": {
      "route": "/docs/framework/process/devops-topology",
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
    "targetDocumentationPage": "nodicsDocsMetadataprocessDevopsTopology",
    "targetPage": "nodicsDocsPageprocessDevopsTopology",
    "targetRoute": "nodicsDocsRouteprocessDevopsTopology",
    "nodeOrder": 10080,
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
      "operations-monitoring-and-recovery",
      "process-runtime-topology",
      "devops-and-runtime-topology"
    ],
    "relatedNodes": [
      "nodicsDocsNodePageprocessOverview",
      "nodicsDocsNodePageframeworkDevopsRuntime"
    ],
    "locale": "en",
    "channel": "web",
    "active": true
  },
  "record14": {
    "code": "nodicsDocsNodePageprocessQaRegressionGuide",
    "product": "nodicsDocumentationProduct",
    "navigation": "nodicsDocumentationNavigation",
    "parentNode": "nodicsDocsNodeSecqualityTestingAndCertification",
    "nodeLevel": "PAGE_LINK",
    "nodeType": "PAGE",
    "nodeTitle": "Process QA and Regression Guide",
    "nodeSummary": "Define backend, fresh database, Axis smoke, and negative regression checks for Process and Cron automation.",
    "nodeContentArea": {
      "route": "/docs/framework/process/qa-regression-guide",
      "documentType": "reference",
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
    "targetDocumentationPage": "nodicsDocsMetadataprocessQaRegressionGuide",
    "targetPage": "nodicsDocsPageprocessQaRegressionGuide",
    "targetRoute": "nodicsDocsRouteprocessQaRegressionGuide",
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
      "quality-testing-and-certification",
      "process-regression-evidence",
      "process-qa-and-regression-guide"
    ],
    "relatedNodes": [
      "nodicsDocsNodePageprocessIncidentRecovery",
      "nodicsDocsNodePageframeworkLocalVerificationChecklist"
    ],
    "locale": "en",
    "channel": "web",
    "active": true
  }
};
