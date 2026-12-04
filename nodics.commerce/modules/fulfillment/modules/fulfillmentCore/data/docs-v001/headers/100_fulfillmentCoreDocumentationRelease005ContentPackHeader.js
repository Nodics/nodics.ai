/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module fulfillmentCore/data/documentation/100_fulfillmentCoreDocumentationRelease005ContentPackHeader
 * @description Defines fulfillmentCore documentation import header for the selected CMS release.
 * @layer data
 * @owner fulfillmentCore
 * @override Author a reviewed successor through the owning documentation content pack.
 */
module.exports = {
  "cms": {
    "fulfillmentCoreDocumentationRelease002NodeData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationNode",
        "operation": "saveAll",
        "dataFilePrefix": "fulfillmentCoreDocumentationRelease002NodeData"
      },
      "query": {
        "code": "$code"
      }
    },
    "fulfillmentCoreDocumentationRelease004PageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "fulfillmentCoreDocumentationRelease004PageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "fulfillmentCoreDocumentationRelease005PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "fulfillmentCoreDocumentationRelease005PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "fulfillmentCoreDocumentationRelease005SearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "fulfillmentCoreDocumentationRelease005SearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "fulfillmentCoreDocumentationRelease004ComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "fulfillmentCoreDocumentationRelease004ComponentData"
      },
      "query": {
        "code": "$code"
      }
    },
    "fulfillmentCoreDocumentationRelease002PageData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPage",
        "operation": "saveAll",
        "dataFilePrefix": "fulfillmentCoreDocumentationRelease002PageData"
      },
      "query": {
        "code": "$code"
      }
    },
    "fulfillmentCoreDocumentationRelease002RouteData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageRoute",
        "operation": "saveAll",
        "dataFilePrefix": "fulfillmentCoreDocumentationRelease002RouteData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
