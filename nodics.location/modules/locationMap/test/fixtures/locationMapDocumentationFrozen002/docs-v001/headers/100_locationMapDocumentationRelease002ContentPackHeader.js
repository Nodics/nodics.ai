/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module locationMap/test/fixtures/locationMapDocumentationFrozen002/docs-v001/headers/100_locationMapDocumentationRelease002ContentPackHeader
 * @description Maps owner CMS record files to schema import operations and scopes in the archived content-pack header.
 * @owner locationMap
 * @layer test
 * @override Use a successor fixture to review changed content. Preserve the exact historical member for checksum replay.
 */
/** @description Immutable documentation provenance correction 0.0.2; article bodies preserved, normal Staged review and Online publication required. */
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
    "locationMapDocumentationRelease002PageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "locationMapDocumentationRelease002PageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "locationMapDocumentationRelease002PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "locationMapDocumentationRelease002PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "locationMapDocumentationSearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "locationMapDocumentationSearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "locationMapDocumentationRelease002ComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "locationMapDocumentationRelease002ComponentData"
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
    "locationMapDocumentationRouteData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageRoute",
        "operation": "saveAll",
        "dataFilePrefix": "locationMapDocumentationRouteData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
