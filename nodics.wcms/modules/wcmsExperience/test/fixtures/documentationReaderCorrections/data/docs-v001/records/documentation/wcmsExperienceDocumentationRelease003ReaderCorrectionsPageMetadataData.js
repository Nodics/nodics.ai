/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module wcmsExperience/data/docs-v001/records/documentation/wcmsExperienceDocumentationRelease003ReaderCorrectionsPageMetadataData
 * @description Provides the Staged reader-correction records with preserved business identities.
 * @owner wcmsExperience
 * @layer data
 * @override Author successor records in this owner and submit the content pack for governed review.
 */
module.exports = {
  "nodicsDocsMetadatawcmsExperiencePlacementDelivery": {
    "code": "nodicsDocsMetadatawcmsExperiencePlacementDelivery",
    "product": "nodicsDocumentationProduct",
    "documentId": "wcms.experience-placement-delivery",
    "title": "WCMS Experience Placement and Delivery",
    "summary": "WCMS Experience Placement and Delivery: source-backed behavior, ownership, extension, failure handling and acceptance boundaries.",
    "businessSummary": "WCMS Experience Placement and Delivery: source-backed behavior, ownership, extension, failure handling and acceptance boundaries.",
    "technicalSummary": "WCMS Experience Placement and Delivery: source-backed behavior, ownership, extension, failure handling and acceptance boundaries.",
    "ownerFunctionalModule": "nodics.wcms",
    "technicalModule": "wcmsExperience",
    "targetPage": "nodicsDocsPagewcmsExperiencePlacementDelivery",
    "targetRoute": "nodicsDocsRoutewcmsExperiencePlacementDelivery",
    "articleComponent": "nodicsDocsComponentwcmsExperiencePlacementDelivery",
    "template": "nodicsDocumentationArticleTemplate",
    "searchMetadata": "nodicsDocsSearchpagenodicsdocsmetadatawcmsexperienceplacementdelivery",
    "headings": [
      {
        "text": "WCMS Experience Placement and Delivery",
        "anchor": "wcms-experience-placement-delivery",
        "level": 1
      },
      {
        "text": "Placement versus renderable content",
        "anchor": "wcmsExperiencePlacementDelivery-1-placement-versus-renderable-content",
        "level": 2
      },
      {
        "text": "Selection and fallback semantics",
        "anchor": "wcmsExperiencePlacementDelivery-2-selection-and-fallback-semantics",
        "level": 2
      },
      {
        "text": "Projection indexing and deployment qualification",
        "anchor": "wcmsExperiencePlacementDelivery-3-projection-indexing-and-deployment-qualification",
        "level": 2
      },
      {
        "text": "Verification and failure investigation",
        "anchor": "wcmsExperiencePlacementDelivery-4-verification-and-failure-investigation",
        "level": 2
      },
      {
        "text": "Customize and extend safely",
        "anchor": "wcms-experience-placement-delivery-customize-and-extend-safely",
        "level": 2
      },
      {
        "text": "Documentation selection assets and acceptance",
        "anchor": "wcmsExperiencePlacementDelivery-5-documentation-selection-assets-and-acceptance",
        "level": 2
      },
      {
        "text": "Common mistakes",
        "anchor": "wcms-experience-placement-delivery-common-mistakes",
        "level": 2
      },
      {
        "text": "Frozen targeting and recoverable Online generations",
        "anchor": "wcms-experience-placement-delivery-frozen-document-review",
        "level": 2
      },
      {
        "text": "Guided placement editing and nested content",
        "anchor": "wcms-experience-placement-delivery-guided-placement-editing-and-nested-content",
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
        "title": "Layer, Implemented seam, Qualification requirement"
      }
    ],
    "visualRequirements": [
      "diagram",
      "table"
    ],
    "relatedPages": [
      "wcms.cms-source-map-authoring-contract",
      "wcms.publishing-lifecycle",
      "discovery.search-indexing",
      "commerce.search-guide"
    ],
    "sourceRepository": "nodics.ai",
    "sourcePath": "data/docs-v001/records/documentation/wcmsExperienceDocumentationRelease003ReaderCorrectionsComponentData.js",
    "sourceChecksum": "8a9b4106c862f183a2d40015ac881e2031b44fca1ef0f02b977f3a22c209d67c",
    "sourceWordCount": 2062,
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
    "maturityState": "REFERENCE",
    "active": true,
    "wordCount": 2062,
    "sourceEvidence": [
      "src/service/defaultWcmsExperienceResolverService.js",
      "src/service/defaultWcmsExperienceProjectionService.js",
      "src/service/defaultWcmsExperiencePublicationIndexingService.js",
      "test/wcmsExperienceResolverContract.test.js",
      "test/wcmsExperiencePublicationIndexingContract.test.js",
      "llm/contracts/experience-governance-contract.md",
      "src/router/routers.js",
      "src/controller/defaultWcmsExperienceDeliveryController.js",
      "src/controller/defaultWcmsExperienceAuthoringController.js",
      "src/schemas/schemas.js",
      "config/properties.js",
      "llm/contracts/developer-implementation-contract.md"
    ],
    "sourceCoverage": [
      {
        "modulePath": ".",
        "implementationState": "IMPLEMENTED",
        "anchors": [
          "wcmsExperiencePlacementDelivery-1-placement-versus-renderable-content",
          "wcmsExperiencePlacementDelivery-2-selection-and-fallback-semantics",
          "wcmsExperiencePlacementDelivery-3-projection-indexing-and-deployment-qualification",
          "wcmsExperiencePlacementDelivery-4-verification-and-failure-investigation",
          "wcms-experience-placement-delivery-customize-and-extend-safely",
          "wcmsExperiencePlacementDelivery-5-documentation-selection-assets-and-acceptance"
        ],
        "evidence": [
          "src/service/defaultWcmsExperienceResolverService.js",
          "src/service/defaultWcmsExperienceProjectionService.js",
          "src/service/defaultWcmsExperiencePublicationIndexingService.js",
          "test/wcmsExperienceResolverContract.test.js",
          "test/wcmsExperiencePublicationIndexingContract.test.js",
          "llm/contracts/experience-governance-contract.md",
          "src/router/routers.js",
          "src/controller/defaultWcmsExperienceDeliveryController.js",
          "src/controller/defaultWcmsExperienceAuthoringController.js",
          "src/schemas/schemas.js",
          "config/properties.js",
          "llm/contracts/developer-implementation-contract.md"
        ]
      }
    ],
    "businessAudience": [
      "business user",
      "implementation partner",
      "wcmsExperience capability owner"
    ]
  }
};
