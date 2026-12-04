/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module domainCommerceCore/test/fixtures/agoraCatalogOwnerPredecessor/docs-v001/records/documentation/domainCommerceCoreDocumentationRelease002PageMetadataData
 * @description Retains the page identities, titles, audiences and visibility used to compare this historical documentation release.
 * @owner domainCommerceCore
 * @layer test
 * @override Use a successor fixture to review changed content. Preserve the exact historical member for checksum replay.
 */
/** @description Module-owned documentation page metadata. */
module.exports = {
  "record0": {
    "code": "nodicsDocsMetadataacceleratorsDomainCommerceSourceMap",
    "product": "nodicsDocumentationProduct",
    "documentId": "accelerators.domain-commerce-source-map",
    "title": "Domain Commerce Accelerator Source Map",
    "summary": "How Apparel enriches canonical Commerce products and how the domain composition policy groups physical order entries.",
    "businessSummary": "Domain Commerce Accelerator Source Map explains the business purpose, supported decisions, operational impact, and controls for the Agora Accelerator Family journey.",
    "technicalSummary": "Domain Commerce Accelerator Source Map has canonical documentation records in domainCommerceCore at data/docs-v001/records/documentation/domainCommerceCoreDocumentationRelease002ComponentData.js, with functional visibility under nodics.accelerators. Referenced capability modules retain their own implementation and validation authority.",
    "ownerFunctionalModule": "nodics.accelerators",
    "technicalModule": "domainCommerceCore",
    "targetPage": "nodicsDocsPageacceleratorsDomainCommerceSourceMap",
    "targetRoute": "nodicsDocsRouteacceleratorsDomainCommerceSourceMap",
    "articleComponent": "nodicsDocsComponentacceleratorsDomainCommerceSourceMap",
    "template": "nodicsDocumentationArticleTemplate",
    "searchMetadata": "nodicsDocsSearchpagenodicsdocsmetadataacceleratorsdomaincommercesourcemap",
    "headings": [
      {
        "text": "Business problem",
        "anchor": "acceleratorsDomainCommerceSourceMap-1-business-problem",
        "level": 2
      },
      {
        "text": "Source map",
        "anchor": "acceleratorsDomainCommerceSourceMap-2-source-map",
        "level": 2
      },
      {
        "text": "Layering model",
        "anchor": "acceleratorsDomainCommerceSourceMap-3-layering-model",
        "level": 2
      },
      {
        "text": "Contract",
        "anchor": "acceleratorsDomainCommerceSourceMap-4-contract",
        "level": 2
      },
      {
        "text": "Customization and extension guidance",
        "anchor": "acceleratorsDomainCommerceSourceMap-5-customization-and-extension-guidance",
        "level": 2
      },
      {
        "text": "Operating rules",
        "anchor": "acceleratorsDomainCommerceSourceMap-6-operating-rules",
        "level": 2
      },
      {
        "text": "Common mistakes",
        "anchor": "acceleratorsDomainCommerceSourceMap-7-common-mistakes",
        "level": 2
      },
      {
        "text": "Verification",
        "anchor": "acceleratorsDomainCommerceSourceMap-8-verification",
        "level": 2
      },
      {
        "text": "Reusable domain composition and actual scope",
        "anchor": "accelerators-domain-commerce-source-map-source-depth-1",
        "level": 2
      },
      {
        "text": "Recurring charges compatibility and partitioning",
        "anchor": "accelerators-domain-commerce-source-map-source-depth-2",
        "level": 2
      },
      {
        "text": "Worked accelerator journey and extension",
        "anchor": "accelerators-domain-commerce-source-map-source-depth-3",
        "level": 2
      },
      {
        "text": "Verification and acceptance boundary",
        "anchor": "accelerators-domain-commerce-source-map-source-depth-4",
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
      "accelerators.agora-industry-templates",
      "accelerators.agora-apparel-product-data-authoring",
      "commerce.search-guide"
    ],
    "sourceRepository": "nodics.ai",
    "sourcePath": "data/docs-v001/records/documentation/domainCommerceCoreDocumentationRelease002ComponentData.js",
    "sourceChecksum": "88ae51d78afecfadbd8431bac00c66231554b547eacfdbd86824f25695004952",
    "sourceWordCount": 1502,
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
    "wordCount": 1502,
    "sourceEvidence": [
      "../../../nodics.docs/data/manifest.json",
      "../../package.json",
      ".",
      "package.json",
      "src/schemas",
      "src/service",
      "src/service/defaultDomainCommerceCorePolicyService.js",
      "test/domainCommerceCoreContract.test.js",
      "test/domainSearchEnrichmentContract.test.js",
      "../apparel/modules/apparelProduct"
    ],
    "sourceCoverage": [
      {
        "modulePath": ".",
        "implementationState": "IMPLEMENTED",
        "anchors": [
          "accelerators-domain-commerce-source-map-source-depth-1",
          "accelerators-domain-commerce-source-map-source-depth-2",
          "accelerators-domain-commerce-source-map-source-depth-3",
          "accelerators-domain-commerce-source-map-source-depth-4"
        ],
        "evidence": [
          "src/service/defaultDomainCommerceCorePolicyService.js",
          "test/domainCommerceCoreContract.test.js",
          "test/domainSearchEnrichmentContract.test.js"
        ]
      }
    ]
  }
};
