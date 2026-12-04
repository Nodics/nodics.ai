/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module locationMap/data/documentation/100_locationMapDocumentationRelease003ContentPackHeader
 * @description Defines locationMap documentation import header for this CMS release.
 * @layer data
 * @owner locationMap
 * @override Author a reviewed successor through the locationMap documentation pack.
 */
module.exports = {
  "cms": {
    "locationMapDocumentationNodeData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationNode",
        "operation": "saveAll",
        "dataFilePrefix": "locationMapDocumentationNodeData"
      },
      "query": {
        "code": "$code"
      }
    },
    "locationMapDocumentationRelease003PageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "locationMapDocumentationRelease003PageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "locationMapDocumentationRelease003PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "locationMapDocumentationRelease003PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "locationMapDocumentationRelease003SearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "locationMapDocumentationRelease003SearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "locationMapDocumentationRelease003ComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "locationMapDocumentationRelease003ComponentData"
      },
      "query": {
        "code": "$code"
      }
    },
    "locationMapDocumentationPageData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPage",
        "operation": "saveAll",
        "dataFilePrefix": "locationMapDocumentationPageData"
      },
      "query": {
        "code": "$code"
      }
    },
    "locationMapDocumentationRelease003RouteData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageRoute",
        "operation": "saveAll",
        "dataFilePrefix": "locationMapDocumentationRelease003RouteData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
