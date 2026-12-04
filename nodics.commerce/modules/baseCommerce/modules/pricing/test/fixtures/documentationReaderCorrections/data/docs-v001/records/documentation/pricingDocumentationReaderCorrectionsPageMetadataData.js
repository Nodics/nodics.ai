/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module pricing/data/docs-v001/records/documentation/pricingDocumentationReaderCorrectionsPageMetadataData
 * @description Provides the Staged reader-correction records with preserved business identities.
 * @owner pricing
 * @layer data
 * @override Author successor records in this owner and submit the content pack for governed review.
 */
module.exports = {
  "record0": {
    "code": "nodicsDocsMetadatapricingPromotionsTaxManagement",
    "product": "nodicsDocumentationProduct",
    "documentId": "pricing.promotions-tax-management",
    "title": "Pricing, Promotions, and Tax Management",
    "summary": "Price books, price rows, promotion decisions, coupon behavior, tax policies, calculation evidence, and extension boundaries.",
    "businessSummary": "Pricing, Promotions, and Tax Management explains the business purpose, supported decisions, operational impact, and controls for the Commercial Decisioning journey.",
    "technicalSummary": "Pricing, Promotions, and Tax Management has canonical documentation records in pricing at data/docs-v001/records/documentation/pricingDocumentationComponentData.js, with functional visibility under nodics.commerce. Referenced capability modules retain their own implementation and validation authority.",
    "ownerFunctionalModule": "nodics.commerce",
    "technicalModule": "pricing",
    "targetPage": "nodicsDocsPagepricingPromotionsTaxManagement",
    "targetRoute": "nodicsDocsRoutepricingPromotionsTaxManagement",
    "articleComponent": "nodicsDocsComponentpricingPromotionsTaxManagement",
    "template": "nodicsDocumentationArticleTemplate",
    "searchMetadata": "nodicsDocsSearchpagenodicsdocsmetadatapricingpromotionstaxmanagement",
    "headings": [
      {
        "text": "Business context",
        "anchor": "pricingPromotionsTaxManagement-1-business-context",
        "level": 2
      },
      {
        "text": "Journey and ownership",
        "anchor": "pricingPromotionsTaxManagement-2-journey-and-ownership",
        "level": 2
      },
      {
        "text": "Data and configuration detail",
        "anchor": "pricingPromotionsTaxManagement-3-data-and-configuration-detail",
        "level": 2
      },
      {
        "text": "Customization and extension",
        "anchor": "pricingPromotionsTaxManagement-4-customization-and-extension",
        "level": 2
      },
      {
        "text": "Operations and governance",
        "anchor": "pricingPromotionsTaxManagement-5-operations-and-governance",
        "level": 2
      },
      {
        "text": "Common mistakes",
        "anchor": "pricingPromotionsTaxManagement-6-common-mistakes",
        "level": 2
      },
      {
        "text": "Verification",
        "anchor": "pricingPromotionsTaxManagement-7-verification",
        "level": 2
      },
      {
        "text": "Current implementation coverage",
        "anchor": "pricingPromotionsTaxManagement-8-current-implementation-coverage",
        "level": 2
      },
      {
        "text": "Source authoring APIs",
        "anchor": "pricingPromotionsTaxManagement-9-source-authoring-apis",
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
        "title": "Capability, Source records, Runtime question"
      }
    ],
    "visualRequirements": [
      "diagram",
      "configuration-table",
      "code-example",
      "troubleshooting-matrix"
    ],
    "relatedPages": [
      "commerce.cart-order",
      "inventory.stock-management",
      "commerce.base-foundations"
    ],
    "sourceRepository": "nodics.ai",
    "sourcePath": "data/docs-v001/records/documentation/pricingDocumentationReaderCorrectionsComponentData.js",
    "sourceChecksum": "3fcd49360f6bbfddacde85f6f8239c4494fd0177ca3abb9fe5bd687dd940922a",
    "sourceWordCount": 1427,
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
    "wordCount": 1427,
    "sourceEvidence": [
      "../../../../../nodics.docs/data/manifest.json",
      "../../../../../nodics.docs/data/docs-v001/records/documentation/nodicsDocumentationComponentData.js",
      "package.json",
      "src/schemas",
      "src/service"
    ]
  }
};
