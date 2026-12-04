/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module wasteImpact/data/docs-v001/records/documentation/wasteImpactDocumentationPageMetadataData
 * @owner wasteImpact
 * @layer data
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
 *  @description Module-owned documentation page metadata. */
module.exports = {
  "record0": {
    "code": "nodicsDocsMetadatawasteImpactProviders",
    "product": "nodicsDocumentationProduct",
    "documentId": "waste.impact-providers",
    "title": "Waste impact providers and mock carbon estimates",
    "summary": "Configure illustrative carbon calculations, preserve provenance, and replace the mock through the standard provider and configuration hierarchy.",
    "businessSummary": "Waste impact providers and mock carbon estimates explains the business purpose, supported decisions, operational impact, and controls for the Modularity and Ownership journey.",
    "technicalSummary": "Waste impact providers and mock carbon estimates has canonical documentation records in wasteImpact at data/docs-v001/records/documentation/wasteImpactDocumentationComponentData.js, with functional visibility under nodics.waste. Referenced capability modules retain their own implementation and validation authority.",
    "ownerFunctionalModule": "nodics.waste",
    "technicalModule": "wasteImpact",
    "targetPage": "nodicsDocsPagewasteImpactProviders",
    "targetRoute": "nodicsDocsRoutewasteImpactProviders",
    "articleComponent": "nodicsDocsComponentwasteImpactProviders",
    "template": "nodicsDocumentationArticleTemplate",
    "searchMetadata": "nodicsDocsSearchpagenodicsdocsmetadatawasteimpactproviders",
    "headings": [
      {
        "text": "Purpose and ownership",
        "anchor": "wasteImpactProviders-1-purpose-and-ownership",
        "level": 2
      },
      {
        "text": "Execution and prerequisites",
        "anchor": "wasteImpactProviders-2-execution-and-prerequisites",
        "level": 2
      },
      {
        "text": "Customize and extend safely",
        "anchor": "wasteImpactProviders-3-customize-and-extend-safely",
        "level": 2
      },
      {
        "text": "Replacing the mock with an authorized provider",
        "anchor": "wasteImpactProviders-4-replacing-the-mock-with-an-authorized-provider",
        "level": 2
      },
      {
        "text": "Failure, recovery and operational evidence",
        "anchor": "wasteImpactProviders-5-failure-recovery-and-operational-evidence",
        "level": 2
      },
      {
        "text": "Common mistakes",
        "anchor": "wasteImpactProviders-6-common-mistakes",
        "level": 2
      },
      {
        "text": "Verification",
        "anchor": "wasteImpactProviders-7-verification",
        "level": 2
      },
      {
        "text": "Environmental properties and credit status",
        "anchor": "wasteImpactProviders-8-environmental-properties-and-credit-status",
        "level": 2
      },
      {
        "text": "Immutable assessment history and acceptance",
        "anchor": "wasteImpactProviders-9-immutable-assessment-history-and-acceptance",
        "level": 2
      },
      {
        "text": "Sourced energy and prospective input metrics",
        "anchor": "wasteImpactProviders-10-sourced-energy-and-prospective-input-metrics",
        "level": 2
      },
      {
        "text": "Persisted carbon evidence handoff",
        "anchor": "waste-impact-carbon-evidence",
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
        "title": "Setting under wasteImpact.calculation, Behavior"
      }
    ],
    "visualRequirements": [
      "architecture-diagram",
      "table",
      "diagram"
    ],
    "relatedPages": [
      "framework.modular-architecture",
      "framework.customization-guide"
    ],
    "sourceRepository": "nodics.ai",
    "sourcePath": "data/docs-v001/records/documentation/wasteImpactDocumentationComponentData.js",
    "sourceChecksum": "338f4b796d0b5159caae8901712a6687becf1c3a0321094e83b18836810b7b03",
    "sourceWordCount": 2352,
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
    "wordCount": 2352,
    "sourceEvidence": [
      "../../../nodics.docs/data/docs-v001/records/documentation/nodicsDocumentationComponentData.js",
      "config/properties.js",
      "src/service/defaultWasteImpactCalculationService.js",
      "src/service/defaultWasteImpactMockProviderService.js",
      "test/wasteImpactProviderContract.test.js",
      "package.json",
      "src/schemas",
      "src/service",
      "src/service/defaultWasteImpactAssessmentService.js"
    ]
  }
};
