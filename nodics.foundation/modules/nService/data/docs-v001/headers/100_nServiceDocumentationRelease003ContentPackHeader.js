/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module nService/data/documentation/100_nServiceDocumentationRelease003ContentPackHeader
 * @description Defines nService documentation import header for this CMS release.
 * @layer data
 * @owner nService
 * @override Author a reviewed successor through the nService documentation pack.
 */
module.exports = {
  "cms": {
    "nServiceDocumentationRelease003NodeData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationNode",
        "operation": "saveAll",
        "dataFilePrefix": "nServiceDocumentationRelease003NodeData"
      },
      "query": {
        "code": "$code"
      }
    },
    "nServiceDocumentationRelease003PageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "nServiceDocumentationRelease003PageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "nServiceDocumentationRelease003PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "nServiceDocumentationRelease003PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "nServiceDocumentationRelease003SearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "nServiceDocumentationRelease003SearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "nServiceDocumentationRelease003ComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "nServiceDocumentationRelease003ComponentData"
      },
      "query": {
        "code": "$code"
      }
    },
    "nServiceDocumentationPageData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPage",
        "operation": "saveAll",
        "dataFilePrefix": "nServiceDocumentationPageData"
      },
      "query": {
        "code": "$code"
      }
    },
    "nServiceDocumentationRelease003RouteData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageRoute",
        "operation": "saveAll",
        "dataFilePrefix": "nServiceDocumentationRelease003RouteData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
