/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module apparelProduct/data/documentation/100_apparelProductDocumentationRelease002ContentPackHeader
 * @description Defines apparelProduct documentation import header for the selected CMS release.
 * @layer data
 * @owner apparelProduct
 * @override Author a reviewed successor through the owning documentation content pack.
 */
module.exports = {
  "cms": {
    "apparelProductDocumentationRelease003NodeData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationNode",
        "operation": "saveAll",
        "dataFilePrefix": "apparelProductDocumentationRelease003NodeData"
      },
      "query": {
        "code": "$code"
      }
    },
    "apparelProductDocumentationRelease003PageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "apparelProductDocumentationRelease003PageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "apparelProductDocumentationRelease003PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "apparelProductDocumentationRelease003PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "apparelProductDocumentationRelease003SearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "apparelProductDocumentationRelease003SearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "apparelProductDocumentationRelease003ComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "apparelProductDocumentationRelease003ComponentData"
      },
      "query": {
        "code": "$code"
      }
    },
    "apparelProductDocumentationPageData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPage",
        "operation": "saveAll",
        "dataFilePrefix": "apparelProductDocumentationPageData"
      },
      "query": {
        "code": "$code"
      }
    },
    "apparelProductDocumentationRelease003RouteData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageRoute",
        "operation": "saveAll",
        "dataFilePrefix": "apparelProductDocumentationRelease003RouteData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
