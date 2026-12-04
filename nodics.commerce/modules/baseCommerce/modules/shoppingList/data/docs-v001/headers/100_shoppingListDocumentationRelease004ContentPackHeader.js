/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module shoppingList/data/100_shoppingListDocumentationRelease004ContentPackHeader
 * @description Current Shopping List CMS documentation release 100_shoppingListDocumentationRelease004ContentPackHeader.
 * @layer data
 * @owner shoppingList
 * @override Publish a reviewed documentation successor through the owner release.
 */
module.exports = {
  "cms": {
    "shoppingListDocumentationNodeData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationNode",
        "operation": "saveAll",
        "dataFilePrefix": "shoppingListDocumentationNodeData"
      },
      "query": {
        "code": "$code"
      }
    },
    "shoppingListDocumentationRelease004PageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "shoppingListDocumentationRelease004PageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "shoppingListDocumentationRelease004PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "shoppingListDocumentationRelease004PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "shoppingListDocumentationRelease004SearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "shoppingListDocumentationRelease004SearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "shoppingListDocumentationRelease004ComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "shoppingListDocumentationRelease004ComponentData"
      },
      "query": {
        "code": "$code"
      }
    },
    "shoppingListDocumentationPageData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPage",
        "operation": "saveAll",
        "dataFilePrefix": "shoppingListDocumentationPageData"
      },
      "query": {
        "code": "$code"
      }
    },
    "shoppingListDocumentationRouteData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageRoute",
        "operation": "saveAll",
        "dataFilePrefix": "shoppingListDocumentationRouteData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
