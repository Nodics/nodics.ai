/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module database/test/fixtures/databaseDocumentationFrozen002/docs-v001/headers/100_databaseDocumentationRelease002ContentPackHeader
 * @description Maps owner CMS record files to schema import operations and scopes in the archived content-pack header.
 * @owner database
 * @layer test
 * @override Use a successor fixture to review changed content. Preserve the exact historical member for checksum replay.
 */
/** @description Selects the provenance successor including matching Staged search metadata. */
module.exports = {
  "cms": {
    "databaseDocumentationNodeData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationNode",
        "operation": "saveAll",
        "dataFilePrefix": "databaseDocumentationNodeData"
      },
      "query": {
        "code": "$code"
      }
    },
    "databaseDocumentationRelease002PageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "databaseDocumentationRelease002PageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "databaseDocumentationRelease002PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "databaseDocumentationRelease002PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "databaseDocumentationRelease002SearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "databaseDocumentationRelease002SearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "databaseDocumentationRelease002ComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "databaseDocumentationRelease002ComponentData"
      },
      "query": {
        "code": "$code"
      }
    },
    "databaseDocumentationPageData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPage",
        "operation": "saveAll",
        "dataFilePrefix": "databaseDocumentationPageData"
      },
      "query": {
        "code": "$code"
      }
    },
    "databaseDocumentationRouteData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageRoute",
        "operation": "saveAll",
        "dataFilePrefix": "databaseDocumentationRouteData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
