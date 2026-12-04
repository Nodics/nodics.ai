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
    "apparelProductDocumentationNodeData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationNode",
        "operation": "saveAll",
        "dataFilePrefix": "apparelProductDocumentationNodeData"
      },
      "query": {
        "code": "$code"
      }
    },
    "apparelProductDocumentationPageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "apparelProductDocumentationPageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "apparelProductDocumentationRelease002PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "apparelProductDocumentationRelease002PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "apparelProductDocumentationRelease002SearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "apparelProductDocumentationRelease002SearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "apparelProductDocumentationComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "apparelProductDocumentationComponentData"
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
    "apparelProductDocumentationRouteData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageRoute",
        "operation": "saveAll",
        "dataFilePrefix": "apparelProductDocumentationRouteData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
