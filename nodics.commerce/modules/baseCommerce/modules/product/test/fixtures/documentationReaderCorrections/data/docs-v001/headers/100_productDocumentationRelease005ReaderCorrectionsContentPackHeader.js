/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module product/data/docs-v001/headers/100_productDocumentationRelease005ReaderCorrectionsContentPackHeader
 * @description Selects the source-reviewed reader-correction content pack for governed Staged installation.
 * @owner product
 * @layer data
 * @override Author successor records in this owner and submit the content pack for governed review.
 */
module.exports = {
  "cms": {
    "productDocumentationNodeData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationNode",
        "operation": "saveAll",
        "dataFilePrefix": "productDocumentationNodeData"
      },
      "query": {
        "code": "$code"
      }
    },
    "productDocumentationRelease004ReaderCorrectionsPageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "productDocumentationRelease004ReaderCorrectionsPageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "productDocumentationRelease005ReaderCorrectionsPublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "productDocumentationRelease005ReaderCorrectionsPublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "productDocumentationRelease005ReaderCorrectionsSearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "productDocumentationRelease005ReaderCorrectionsSearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "productDocumentationRelease004ReaderCorrectionsComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "productDocumentationRelease004ReaderCorrectionsComponentData"
      },
      "query": {
        "code": "$code"
      }
    },
    "productDocumentationPageData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPage",
        "operation": "saveAll",
        "dataFilePrefix": "productDocumentationPageData"
      },
      "query": {
        "code": "$code"
      }
    },
    "productDocumentationRouteData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageRoute",
        "operation": "saveAll",
        "dataFilePrefix": "productDocumentationRouteData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
