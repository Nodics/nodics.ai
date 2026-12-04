/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module contactSubmission/test/fixtures/contactSubmissionDocumentationFrozen002/docs-v001/records/documentation/contactSubmissionDocumentationRelease002PageMetadataData
 * @description Retains the page identities, titles, audiences and visibility used to compare this historical documentation release.
 * @owner contactSubmission
 * @layer test
 * @override Use a successor fixture to review changed content. Preserve the exact historical member for checksum replay.
 */
/** @description Module-owned documentation page metadata. */
module.exports = {
  "record0": {
    "code": "nodicsDocsMetadataengagementContactSubmissionOperations",
    "product": "nodicsDocumentationProduct",
    "documentId": "engagement.contact-submission-operations",
    "title": "Contact Submission Operations",
    "summary": "How contact forms, submissions, validation, moderation, workflow routing, notifications, retention, audit, and recovery work.",
    "businessSummary": "Contact Submission Operations explains the business purpose, supported decisions, operational impact, and controls for the Contact and Feedback journey.",
    "technicalSummary": "Contact Submission Operations has canonical documentation records in contactSubmission at data/docs-v001/records/documentation/contactSubmissionDocumentationComponentData.js, with functional visibility under nodics.engagement. Referenced capability modules retain their own implementation and validation authority.",
    "ownerFunctionalModule": "nodics.engagement",
    "technicalModule": "contactSubmission",
    "targetPage": "nodicsDocsPageengagementContactSubmissionOperations",
    "targetRoute": "nodicsDocsRouteengagementContactSubmissionOperations",
    "articleComponent": "nodicsDocsComponentengagementContactSubmissionOperations",
    "template": "nodicsDocumentationArticleTemplate",
    "searchMetadata": "nodicsDocsSearchpagenodicsdocsmetadataengagementcontactsubmissionoperations",
    "headings": [
      {
        "text": "Source map",
        "anchor": "engagementContactSubmissionOperations-1-source-map",
        "level": 2
      },
      {
        "text": "Lifecycle",
        "anchor": "engagementContactSubmissionOperations-2-lifecycle",
        "level": 2
      },
      {
        "text": "Data contract",
        "anchor": "engagementContactSubmissionOperations-3-data-contract",
        "level": 2
      },
      {
        "text": "Customization and extension guidance",
        "anchor": "engagementContactSubmissionOperations-4-customization-and-extension-guidance",
        "level": 2
      },
      {
        "text": "Implementation handoff",
        "anchor": "engagementContactSubmissionOperations-5-implementation-handoff",
        "level": 2
      },
      {
        "text": "Evidence checklist",
        "anchor": "engagementContactSubmissionOperations-6-evidence-checklist",
        "level": 2
      },
      {
        "text": "Common mistakes",
        "anchor": "engagementContactSubmissionOperations-7-common-mistakes",
        "level": 2
      },
      {
        "text": "Verification",
        "anchor": "engagementContactSubmissionOperations-8-verification",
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
        "title": "Area, Source location"
      }
    ],
    "visualRequirements": [
      "diagram",
      "table",
      "code-example",
      "troubleshooting-matrix"
    ],
    "relatedPages": [
      "engagement.unified-operations",
      "engagement.governed-automation",
      "communication.provider-runbooks"
    ],
    "sourceRepository": "nodics.ai",
    "sourcePath": "data/docs-v001/records/documentation/contactSubmissionDocumentationRelease002ComponentData.js",
    "sourceChecksum": "6d009975430063696775f4326542ec1cde53aa87a2482225adbe08764988c8f1",
    "sourceWordCount": 1272,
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
    "lifecycleState": "STAGED",
    "maturityState": "IMPLEMENTED",
    "active": true,
    "wordCount": 1272,
    "sourceEvidence": [
      "../../../nodics.docs/data/manifest.json",
      "../../../nodics.docs/data/docs-v001/records/documentation/nodicsDocumentationComponentData.js",
      "package.json",
      "../../../nodics.accelerators/modules/nexus/modules/nexus.web/data/sample-v001/content/records/engagement",
      "src/schemas",
      "src/service"
    ]
  }
};
