/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module checkoutCore/data/documentation/100_checkoutCoreDocumentationRelease002ContentPackHeader
 * @description Defines checkoutCore documentation import header for the selected CMS release.
 * @layer data
 * @owner checkoutCore
 * @override Author a reviewed successor through the owning documentation content pack.
 */
module.exports = {
  "cms": {
    "checkoutCoreDocumentationNodeData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationNode",
        "operation": "saveAll",
        "dataFilePrefix": "checkoutCoreDocumentationNodeData"
      },
      "query": {
        "code": "$code"
      }
    },
    "checkoutCoreDocumentationPageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "checkoutCoreDocumentationPageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "checkoutCoreDocumentationRelease002PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "checkoutCoreDocumentationRelease002PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "checkoutCoreDocumentationRelease002SearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "checkoutCoreDocumentationRelease002SearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "checkoutCoreDocumentationComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "checkoutCoreDocumentationComponentData"
      },
      "query": {
        "code": "$code"
      }
    },
    "checkoutCoreDocumentationPageData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPage",
        "operation": "saveAll",
        "dataFilePrefix": "checkoutCoreDocumentationPageData"
      },
      "query": {
        "code": "$code"
      }
    },
    "checkoutCoreDocumentationRouteData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageRoute",
        "operation": "saveAll",
        "dataFilePrefix": "checkoutCoreDocumentationRouteData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
