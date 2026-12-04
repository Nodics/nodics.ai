/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module nexus.web/data/docs-v001/records/documentation/nexus_webDocumentationPageMetadataData
 * @owner nexus.web
 * @layer data
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
 *  @description Module-owned documentation page metadata. */
module.exports = {
  "record0": {
    "code": "nodicsDocsMetadataapplicationsNexusDataContentGuide",
    "product": "nodicsDocumentationProduct",
    "documentId": "applications.nexus-data-content-guide",
    "title": "Nexus Data and Content Guide",
    "summary": "How Nexus corporate content, media, editorial, engagement, Staged publication, Online delivery, and browser validation are authored from accelerator-owned reference releases and customer overlays.",
    "businessSummary": "Nexus Data and Content Guide explains the business purpose, supported decisions, operational impact, and controls for the Application Overview journey.",
    "technicalSummary": "Nexus Data and Content Guide has canonical documentation records in nexus.web at data/docs-v001/records/documentation/nexus_webDocumentationComponentData.js, with functional visibility under nodics.accelerators. Referenced capability modules retain their own implementation and validation authority.",
    "ownerFunctionalModule": "nodics.accelerators",
    "technicalModule": "nexus.web",
    "targetPage": "nodicsDocsPageapplicationsNexusDataContentGuide",
    "targetRoute": "nodicsDocsRouteapplicationsNexusDataContentGuide",
    "articleComponent": "nodicsDocsComponentapplicationsNexusDataContentGuide",
    "template": "nodicsDocumentationArticleTemplate",
    "searchMetadata": "nodicsDocsSearchpagenodicsdocsmetadataapplicationsnexusdatacontentguide",
    "headings": [
      {
        "text": "Source map",
        "anchor": "applicationsNexusDataContentGuide-1-source-map",
        "level": 2
      },
      {
        "text": "Release layout",
        "anchor": "applicationsNexusDataContentGuide-2-release-layout",
        "level": 2
      },
      {
        "text": "Header contract",
        "anchor": "applicationsNexusDataContentGuide-3-header-contract",
        "level": 2
      },
      {
        "text": "Import and publication flow",
        "anchor": "applicationsNexusDataContentGuide-4-import-and-publication-flow",
        "level": 2
      },
      {
        "text": "Customization and extension guidance",
        "anchor": "applicationsNexusDataContentGuide-5-customization-and-extension-guidance",
        "level": 2
      },
      {
        "text": "Troubleshooting",
        "anchor": "applicationsNexusDataContentGuide-6-troubleshooting",
        "level": 2
      },
      {
        "text": "Common mistakes",
        "anchor": "applicationsNexusDataContentGuide-7-common-mistakes",
        "level": 2
      },
      {
        "text": "Verification",
        "anchor": "applicationsNexusDataContentGuide-8-verification",
        "level": 2
      },
      {
        "text": "Source migration and independent consumers",
        "anchor": "applicationsNexusDataContentGuide-9-source-migration-and-independent-consumers",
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
        "title": "Area, Current source"
      },
      {
        "kind": "table",
        "title": "Symptom, Likely owner, User-safe message, Technical evidence"
      }
    ],
    "visualRequirements": [
      "diagram",
      "table",
      "code-example",
      "troubleshooting-matrix"
    ],
    "relatedPages": [
      "applications.suite",
      "wcms.overview",
      "wcms.media-import-publication",
      "wcms.publishing-lifecycle"
    ],
    "sourceRepository": "nodics.ai",
    "sourcePath": "data/docs-v001/records/documentation/nexus_webDocumentationComponentData.js",
    "sourceChecksum": "ae5f8224e40d56466449cac38d9f7c690bf2144968a81c5d64d379f4a95a6878",
    "sourceWordCount": 1020,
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
    "wordCount": 1020,
    "sourceEvidence": [
      "../../../../../nodics.docs/data/manifest.json",
      "../../../../../nodics.docs/data/docs-v001/records/documentation/nodicsDocumentationComponentData.js",
      "package.json",
      "data/manifest.json",
      "data/sample-v001/content/assets/nexus-cms-media/assetManifest.js",
      "test/nexusCorporateContentContract.test.mjs",
      "../../../../../../nodics.exp/nodics.nexus/package.json"
    ]
  }
};
