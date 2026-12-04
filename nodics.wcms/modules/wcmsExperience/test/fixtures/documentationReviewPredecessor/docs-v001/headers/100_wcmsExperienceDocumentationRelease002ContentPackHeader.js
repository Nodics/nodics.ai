/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module wcmsExperience/test/fixtures/documentationReviewPredecessor/docs-v001/headers/100_wcmsExperienceDocumentationRelease002ContentPackHeader
 * @description Maps owner CMS record files to schema import operations and scopes in the archived content-pack header.
 * @owner wcmsExperience
 * @layer test
 * @override Use a successor fixture to review changed content. Preserve the exact historical member for checksum replay.
 */
/** @description Imports module-owned documentation Media followed by CMS records. */
module.exports = {
  "cms": {
    "wcmsExperienceDocumentationNodeData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationNode",
        "operation": "saveAll",
        "dataFilePrefix": "wcmsExperienceDocumentationNodeData"
      },
      "query": {
        "code": "$code"
      }
    },
    "wcmsExperienceDocumentationRelease002PageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "wcmsExperienceDocumentationRelease002PageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "wcmsExperienceDocumentationRelease002PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "wcmsExperienceDocumentationRelease002PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "wcmsExperienceDocumentationRelease002SearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "wcmsExperienceDocumentationRelease002SearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "wcmsExperienceDocumentationRelease002ComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "wcmsExperienceDocumentationRelease002ComponentData"
      },
      "query": {
        "code": "$code"
      }
    },
    "wcmsExperienceDocumentationPageData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPage",
        "operation": "saveAll",
        "dataFilePrefix": "wcmsExperienceDocumentationPageData"
      },
      "query": {
        "code": "$code"
      }
    },
    "wcmsExperienceDocumentationRouteData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageRoute",
        "operation": "saveAll",
        "dataFilePrefix": "wcmsExperienceDocumentationRouteData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
