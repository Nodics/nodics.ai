/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module fulfillmentCore/test/fixtures/fulfillmentDocumentationFrozen003/docs-v001/headers/100_fulfillmentCoreDocumentationRelease002ContentPackHeader
 * @description Maps owner CMS record files to schema import operations and scopes in the archived content-pack header.
 * @owner fulfillmentCore
 * @layer test
 * @override Use a successor fixture to review changed content. Preserve the exact historical member for checksum replay.
 */
/** @description Imports module-owned documentation Media followed by CMS records. */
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
    "fulfillmentCoreDocumentationRelease002PageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "fulfillmentCoreDocumentationRelease002PageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "fulfillmentCoreDocumentationRelease002PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "fulfillmentCoreDocumentationRelease002PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "fulfillmentCoreDocumentationRelease002SearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "fulfillmentCoreDocumentationRelease002SearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "fulfillmentCoreDocumentationRelease002ComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "fulfillmentCoreDocumentationRelease002ComponentData"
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
