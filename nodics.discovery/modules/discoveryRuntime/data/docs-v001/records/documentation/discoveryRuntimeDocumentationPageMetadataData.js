/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module discoveryRuntime/data/docs-v001/records/documentation/discoveryRuntimeDocumentationPageMetadataData
 * @owner discoveryRuntime
 * @layer data
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
 *  @description Module-owned documentation page metadata. */
module.exports = {
  "record0": {
    "code": "nodicsDocsMetadatadiscoverySearchIndexing",
    "product": "nodicsDocumentationProduct",
    "documentId": "discovery.search-indexing",
    "title": "Search, Indexing, and Discovery",
    "summary": "Elasticsearch, Solr, provider adapters, catalog/content indexing, ranking, query profiles, and search metadata governance.",
    "businessSummary": "Search, Indexing, and Discovery explains the business purpose, supported decisions, operational impact, and controls for the Search Providers and Indexing journey.",
    "technicalSummary": "Search, Indexing, and Discovery has canonical documentation records in discoveryRuntime at data/docs-v001/records/documentation/discoveryRuntimeDocumentationComponentData.js, with functional visibility under nodics.discovery. Referenced capability modules retain their own implementation and validation authority.",
    "ownerFunctionalModule": "nodics.discovery",
    "technicalModule": "discoveryRuntime",
    "targetPage": "nodicsDocsPagediscoverySearchIndexing",
    "targetRoute": "nodicsDocsRoutediscoverySearchIndexing",
    "articleComponent": "nodicsDocsComponentdiscoverySearchIndexing",
    "template": "nodicsDocumentationArticleTemplate",
    "searchMetadata": "nodicsDocsSearchpagenodicsdocsmetadatadiscoverysearchindexing",
    "headings": [
      {
        "text": "Business context",
        "anchor": "discoverySearchIndexing-1-business-context",
        "level": 2
      },
      {
        "text": "Journey and ownership",
        "anchor": "discoverySearchIndexing-2-journey-and-ownership",
        "level": 2
      },
      {
        "text": "Data and configuration detail",
        "anchor": "discoverySearchIndexing-3-data-and-configuration-detail",
        "level": 2
      },
      {
        "text": "Customization and extension",
        "anchor": "discoverySearchIndexing-4-customization-and-extension",
        "level": 2
      },
      {
        "text": "Operations and governance",
        "anchor": "discoverySearchIndexing-5-operations-and-governance",
        "level": 2
      },
      {
        "text": "Common mistakes",
        "anchor": "discoverySearchIndexing-6-common-mistakes",
        "level": 2
      },
      {
        "text": "Verification",
        "anchor": "discoverySearchIndexing-7-verification",
        "level": 2
      },
      {
        "text": "Current implementation coverage",
        "anchor": "discoverySearchIndexing-8-current-implementation-coverage",
        "level": 2
      }
    ],
    "diagrams": [
      {
        "language": "mermaid"
      },
      {
        "language": "mermaid"
      }
    ],
    "visualAssets": [
      {
        "kind": "table",
        "title": "Business question, Answer for this topic"
      },
      {
        "kind": "table",
        "title": "Responsibility, Owner, Notes"
      },
      {
        "kind": "table",
        "title": "Detail area, What to document, Verification signal"
      },
      {
        "kind": "table",
        "title": "Customization type, Recommended path, Avoid"
      },
      {
        "kind": "table",
        "title": "Operational concern, Required documentation detail"
      },
      {
        "kind": "table",
        "title": "Discovery item, What it controls, Evidence to maintain"
      }
    ],
    "visualRequirements": [
      "diagram",
      "configuration-table",
      "code-example",
      "troubleshooting-matrix"
    ],
    "relatedPages": [
      "catalog.product-discovery-management",
      "docs.overview",
      "persistence.provider-data-access-layer"
    ],
    "sourceRepository": "nodics.ai",
    "sourcePath": "data/docs-v001/records/documentation/discoveryRuntimeDocumentationComponentData.js",
    "sourceChecksum": "ecfa668906b9b0394d76e2b1f01c27050cc85831974ab5d9566a7a2d70dbb31a",
    "sourceWordCount": 1406,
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
    "wordCount": 1406,
    "sourceEvidence": [
      "../../../nodics.docs/data/manifest.json",
      "../../../nodics.docs/data/docs-v001/records/documentation/nodicsDocumentationComponentData.js",
      "package.json",
      "src/service"
    ]
  }
};
