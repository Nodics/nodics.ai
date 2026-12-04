/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
"use strict";
/**
 * @module wasteReward/data/docs-v001/records/documentation/wasteRewardDocumentationPageMetadataData
 * @owner wasteReward
 * @layer data
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
 *  @description Canonical wasteReward CMS documentation records; no separate authoring source or installed readiness claim. */
module.exports = {
  "record0": {
    "code": "nodicsDocsMetadatawasteMaterialValue",
    "product": "nodicsDocumentationProduct",
    "documentId": "waste.material-value",
    "title": "Recycler-Paid Material Value and Original Beneficiaries",
    "summary": "Trace confirmed recycler valuation through original-contributor attribution, qualified payment coverage and one canonical Loyalty earning.",
    "businessSummary": "Trace confirmed recycler valuation through original-contributor attribution, qualified payment coverage and one canonical Loyalty earning.",
    "technicalSummary": "Source-implemented owner APIs with isolated unit evidence; provider, runtime, permission and production acceptance remain independently qualified.",
    "ownerFunctionalModule": "nodics.waste",
    "technicalModule": "wasteReward",
    "targetPage": "nodicsDocsPagewasteMaterialValue",
    "targetRoute": "nodicsDocsRoutewasteMaterialValue",
    "articleComponent": "nodicsDocsComponentwasteMaterialValue",
    "template": "nodicsDocumentationArticleTemplate",
    "searchMetadata": "nodicsDocsSearchpagenodicsdocsmetadatawastematerialvalue",
    "headings": [
      {
        "level": 2,
        "text": "Purpose and ownership",
        "anchor": "wasteMaterialValue-purpose-and-ownership"
      },
      {
        "level": 2,
        "text": "Governed valuation and allocation",
        "anchor": "wasteMaterialValue-governed-valuation-and-allocation"
      },
      {
        "level": 2,
        "text": "Qualified payment gate",
        "anchor": "wasteMaterialValue-qualified-payment-gate"
      },
      {
        "level": 2,
        "text": "Owner projection and lifecycle",
        "anchor": "wasteMaterialValue-owner-projection-and-lifecycle"
      },
      {
        "level": 2,
        "text": "Credit and recovery",
        "anchor": "wasteMaterialValue-credit-and-recovery"
      },
      {
        "level": 2,
        "text": "Customization and common controls",
        "anchor": "wasteMaterialValue-customization-and-common-controls"
      },
      {
        "level": 2,
        "text": "Common mistakes",
        "anchor": "wasteMaterialValue-common-mistakes"
      },
      {
        "level": 2,
        "text": "Verification",
        "anchor": "wasteMaterialValue-verification"
      }
    ],
    "diagrams": [],
    "visualAssets": [
      {
        "kind": "table",
        "title": "State, Customer meaning"
      }
    ],
    "visualRequirements": [
      "table"
    ],
    "relatedPages": [],
    "sourceRepository": "nodics.ai",
    "sourcePath": "data/docs-v001/records/documentation/wasteRewardDocumentationComponentData.js",
    "sourceChecksum": "29a25d6d2c68f005b312091d8c14ac38604c653472ca8bacfd56428a54262a09",
    "sourceWordCount": 836,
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
    "lifecycleState": "DRAFT",
    "maturityState": "PARTIAL",
    "active": true,
    "wordCount": 836,
    "sourceEvidence": [
      "config/properties.js",
      "src/service/defaultWasteMaterialValueAssessmentService.js",
      "src/service/defaultWasteMaterialValueSettlementService.js",
      "src/router/routers.js",
      "llm/contracts/material-value.md",
      "test/wasteMaterialValue.test.js"
    ]
  }
};
