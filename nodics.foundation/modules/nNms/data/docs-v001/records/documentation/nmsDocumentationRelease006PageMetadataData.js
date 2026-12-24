/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module nms/data/docs-v001/records/documentation/nmsDocumentationRelease006PageMetadataData
 * @owner nms
 * @layer data
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
 *  @description Module-owned documentation page metadata. */
module.exports = {
  "record0": {
    "code": "nodicsDocsMetadatafoundationNmsRuntimeMonitoring",
    "product": "nodicsDocumentationProduct",
    "documentId": "foundation.nms-runtime-monitoring",
    "title": "NMS Runtime Monitoring",
    "summary": "How NMS captures node health, runtime roles, responsibility, capability state, degraded conditions, and operator recovery evidence.",
    "businessSummary": "NMS Runtime Monitoring explains the business purpose, supported decisions, operational impact, and controls for the Runtime Health and Support journey.",
    "technicalSummary": "NMS Runtime Monitoring has canonical documentation records in nms at data/docs-v001/records/documentation/nmsDocumentationRelease006ComponentData.js, with functional visibility under nodics.foundation. Referenced capability modules retain their own implementation and validation authority.",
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
        "text": "When a peer stops responding",
        "anchor": "nms-recovery-observation",
        "level": 2
      },
      {
        "text": "Customize and extend safely",
        "anchor": "nms-monitor-extension",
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
    "sourcePath": "data/docs-v001/records/documentation/nmsDocumentationRelease006ComponentData.js",
    "sourceChecksum": "618473da60c11ce6e85d6ac0fbe5dd7fef0d7e3f597871af3c9c24d789454135",
    "sourceWordCount": 1587,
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
    "wordCount": 1587,
    "sourceEvidence": [
      "../../../nodics.docs/data/manifest.json",
      "../../../nodics.docs/data/docs-v001/records/documentation/nodicsDocumentationComponentData.js",
      "package.json",
      "src/schemas",
      "src/service",
      "src/service/node/defaultNodeManagerService.js",
      "src/service/config/defaultNodeConfigurationService.js",
      "src/service/node/defaultNodeUpHandlerService.js",
      "src/service/node/defaultNodeDownHandlerService.js",
      "test/nodeMonitoringRoutes.test.js"
    ]
  }
};
