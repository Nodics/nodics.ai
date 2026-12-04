/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module shoppingList/test/fixtures/documentationHistoricalSource/docs-v001/headers/100_shoppingListDocumentationRelease003ContentPackHeader
 * @description Maps owner CMS record files to schema import operations and scopes in the archived content-pack header.
 * @owner shoppingList
 * @layer test
 * @override Use a successor fixture to review changed content. Preserve the exact historical member for checksum replay.
 */
/** @description Immutable documentation provenance correction 0.0.3; article bodies preserved, normal Staged review and Online publication required. */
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
    "shoppingListDocumentationRelease003PageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "shoppingListDocumentationRelease003PageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "shoppingListDocumentationRelease003PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "shoppingListDocumentationRelease003PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "shoppingListDocumentationSearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "shoppingListDocumentationSearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "shoppingListDocumentationRelease003ComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "shoppingListDocumentationRelease003ComponentData"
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
