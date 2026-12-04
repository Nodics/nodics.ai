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
 * @module wasteReward/test/fixtures/preproductionDocumentationReview/docs-v001/headers/100_wasteRewardDocumentationContentPackHeader
 * @description Maps owner CMS record files to schema import operations and scopes in the archived content-pack header.
 * @owner wasteReward
 * @layer test
 * @override Use a successor fixture to review changed content. Preserve the exact historical member for checksum replay.
 */
/** @description Imports explicitly selected owner documentation records without business activation. */
module.exports = {
  "cms": {
    "wasteRewardDocumentationNodeData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationNode",
        "operation": "saveAll",
        "dataFilePrefix": "wasteRewardDocumentationNodeData"
      },
      "query": {
        "code": "$code"
      }
    },
    "wasteRewardDocumentationPageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "wasteRewardDocumentationPageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "wasteRewardDocumentationPublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "wasteRewardDocumentationPublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "wasteRewardDocumentationSearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "wasteRewardDocumentationSearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "wasteRewardDocumentationComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "wasteRewardDocumentationComponentData"
      },
      "query": {
        "code": "$code"
      }
    },
    "wasteRewardDocumentationPageData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPage",
        "operation": "saveAll",
        "dataFilePrefix": "wasteRewardDocumentationPageData"
      },
      "query": {
        "code": "$code"
      }
    },
    "wasteRewardDocumentationRouteData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageRoute",
        "operation": "saveAll",
        "dataFilePrefix": "wasteRewardDocumentationRouteData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
