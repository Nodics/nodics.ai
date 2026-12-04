/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module customerFeedback/data/docs-v001/records/documentation/customerFeedbackDocumentationPageMetadataData
 * @owner customerFeedback
 * @layer data
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
 *  @description Module-owned documentation page metadata. */
module.exports = {
  "record0": {
    "code": "nodicsDocsMetadataengagementCustomerFeedback",
    "product": "nodicsDocumentationProduct",
    "documentId": "engagement.customer-feedback",
    "title": "Customer feedback, complaints, and closed-loop action",
    "summary": "Beginner-to-operator journey for feedback intake, triage, follow-up, resolution, handoffs, surveys, insights, recovery, and safe customization.",
    "businessSummary": "Customer feedback, complaints, and closed-loop action explains the business purpose, supported decisions, operational impact, and controls for the Feedback and Complaints journey.",
    "technicalSummary": "Customer feedback, complaints, and closed-loop action has canonical documentation records in customerFeedback at data/docs-v001/records/documentation/customerFeedbackDocumentationComponentData.js, with functional visibility under nodics.engagement. Referenced capability modules retain their own implementation and validation authority.",
    "ownerFunctionalModule": "nodics.engagement",
    "technicalModule": "customerFeedback",
    "targetPage": "nodicsDocsPageengagementCustomerFeedback",
    "targetRoute": "nodicsDocsRouteengagementCustomerFeedback",
    "articleComponent": "nodicsDocsComponentengagementCustomerFeedback",
    "template": "nodicsDocumentationArticleTemplate",
    "searchMetadata": "nodicsDocsSearchpagenodicsdocsmetadataengagementcustomerfeedback",
    "headings": [
      {
        "text": "Who uses it and why",
        "anchor": "engagementCustomerFeedback-1-who-uses-it-and-why",
        "level": 2
      },
      {
        "text": "End-to-end journey",
        "anchor": "engagementCustomerFeedback-2-end-to-end-journey",
        "level": 2
      },
      {
        "text": "Customer journey",
        "anchor": "engagementCustomerFeedback-3-customer-journey",
        "level": 2
      },
      {
        "text": "Axis business-user journey",
        "anchor": "engagementCustomerFeedback-4-axis-business-user-journey",
        "level": 2
      },
      {
        "text": "Follow-up, resolution, and downstream handoff",
        "anchor": "engagementCustomerFeedback-5-follow-up-resolution-and-downstream-handoff",
        "level": 2
      },
      {
        "text": "Classification and insights",
        "anchor": "engagementCustomerFeedback-6-classification-and-insights",
        "level": 2
      },
      {
        "text": "API and security boundaries",
        "anchor": "engagementCustomerFeedback-7-api-and-security-boundaries",
        "level": 2
      },
      {
        "text": "Configure and extend safely",
        "anchor": "engagementCustomerFeedback-8-configure-and-extend-safely",
        "level": 2
      },
      {
        "text": "Operations and recovery",
        "anchor": "engagementCustomerFeedback-9-operations-and-recovery",
        "level": 2
      },
      {
        "text": "Common mistakes",
        "anchor": "engagementCustomerFeedback-10-common-mistakes",
        "level": 2
      },
      {
        "text": "Verification",
        "anchor": "engagementCustomerFeedback-11-verification",
        "level": 2
      },
      {
        "text": "Customization and extension",
        "anchor": "engagementCustomerFeedback-12-customization-and-extension",
        "level": 2
      }
    ],
    "diagrams": [
      {
        "language": "mermaid"
      }
    ],
    "visualAssets": [
      {
        "kind": "table",
        "title": "Reader, Primary outcome"
      },
      {
        "kind": "table",
        "title": "Failure, Safe recovery"
      }
    ],
    "visualRequirements": [
      "diagram",
      "table"
    ],
    "relatedPages": [
      "engagement.unified-operations",
      "engagement.governed-automation"
    ],
    "sourceRepository": "nodics.ai",
    "sourcePath": "data/docs-v001/records/documentation/customerFeedbackDocumentationComponentData.js",
    "sourceChecksum": "9312e0e15b3cd8a59c80db2e9a6f7f68a4dffbb704dd9c1a16ac3672f2c8060d",
    "sourceWordCount": 1388,
    "audience": [
      "business",
      "architect",
      "administrator",
      "developer",
      "operator",
      "qa",
      "ai-tool"
    ],
    "managedInAxis": true,
    "axisAuthoringPermissions": [
      "documentation.draft.update"
    ],
    "workflowRequired": true,
    "workflowTriggers": [
      "CONTENT_CHANGE",
      "ACCESS_POLICY_CHANGE",
      "SOURCE_EVIDENCE_CHANGE"
    ],
    "accessPolicy": "nodicsDocsAccessPublic",
    "accessMode": "PUBLIC",
    "lifecycleState": "ONLINE",
    "maturityState": "IMPLEMENTED",
    "active": true,
    "wordCount": 1388,
    "sourceEvidence": [
      "../../../nodics.docs/data/manifest.json",
      "../../../nodics.docs/data/docs-v001/records/documentation/nodicsDocumentationComponentData.js",
      "package.json",
      "src/schemas",
      "src/service"
    ]
  }
};
