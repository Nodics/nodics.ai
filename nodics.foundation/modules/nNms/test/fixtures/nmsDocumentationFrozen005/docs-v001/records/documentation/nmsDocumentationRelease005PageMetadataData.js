/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module nNms/test/fixtures/nmsDocumentationFrozen005/docs-v001/records/documentation/nmsDocumentationRelease005PageMetadataData
 * @description Retains the page identities, titles, audiences and visibility used to compare this historical documentation release.
 * @owner nNms
 * @layer test
 * @override Use a successor fixture to review changed content. Preserve the exact historical member for checksum replay.
 */
/** @description Module-owned documentation page metadata. */
module.exports = {
  "record0": {
    "code": "nodicsDocsMetadatafoundationNmsRuntimeMonitoring",
    "product": "nodicsDocumentationProduct",
    "documentId": "foundation.nms-runtime-monitoring",
    "title": "NMS Runtime Monitoring",
    "summary": "How NMS captures node health, runtime roles, responsibility, capability state, degraded conditions, and operator recovery evidence.",
    "businessSummary": "NMS Runtime Monitoring explains the business purpose, supported decisions, operational impact, and controls for the Runtime Health and Support journey.",
    "technicalSummary": "NMS Runtime Monitoring has canonical documentation records in nms at data/docs-v001/records/documentation/nmsDocumentationComponentData.js, with functional visibility under nodics.foundation. Referenced capability modules retain their own implementation and validation authority.",
    "ownerFunctionalModule": "nodics.foundation",
    "technicalModule": "nms",
    "targetPage": "nodicsDocsPagefoundationNmsRuntimeMonitoring",
    "targetRoute": "nodicsDocsRoutefoundationNmsRuntimeMonitoring",
    "articleComponent": "nodicsDocsComponentfoundationNmsRuntimeMonitoring",
    "template": "nodicsDocumentationArticleTemplate",
    "searchMetadata": "nodicsDocsSearchpagenodicsdocsmetadatafoundationnmsruntimemonitoring",
    "headings": [
      {
        "text": "Source map",
        "anchor": "foundationNmsRuntimeMonitoring-1-source-map",
        "level": 2
      },
      {
        "text": "Monitoring model",
        "anchor": "foundationNmsRuntimeMonitoring-2-monitoring-model",
        "level": 2
      },
      {
        "text": "Health contract",
        "anchor": "foundationNmsRuntimeMonitoring-3-health-contract",
        "level": 2
      },
      {
        "text": "Customization and extension guidance",
        "anchor": "foundationNmsRuntimeMonitoring-4-customization-and-extension-guidance",
        "level": 2
      },
      {
        "text": "Implementation handoff",
        "anchor": "foundationNmsRuntimeMonitoring-5-implementation-handoff",
        "level": 2
      },
      {
        "text": "Common mistakes",
        "anchor": "foundationNmsRuntimeMonitoring-6-common-mistakes",
        "level": 2
      },
      {
        "text": "Verification",
        "anchor": "foundationNmsRuntimeMonitoring-7-verification",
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
      },
      {
        "kind": "table",
        "title": "Signal, Meaning, Consumer"
      }
    ],
    "visualRequirements": [
      "diagram",
      "table",
      "troubleshooting-matrix"
    ],
    "relatedPages": [
      "framework.devops-runtime",
      "framework.local-verification-checklist",
      "process.runtime-lifecycle"
    ],
    "sourceRepository": "nodics.ai",
    "sourcePath": "data/docs-v001/records/documentation/nmsDocumentationRelease005ComponentData.js",
    "sourceChecksum": "521b037bcb6356d3a9a3e5e433cf4e152b85c76e483c597bf94add74ff232c67",
    "sourceWordCount": 1080,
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
    "wordCount": 1080,
    "sourceEvidence": [
      "../../../nodics.docs/data/manifest.json",
      "../../../nodics.docs/data/docs-v001/records/documentation/nodicsDocumentationComponentData.js",
      "package.json",
      "src/schemas",
      "src/service"
    ]
  }
};
