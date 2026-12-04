/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module installer/test/fixtures/installerDocumentationSearchFrozen007/docs-v001/headers/100_installerDocumentationRelease007ContentPackHeader
 * @description Maps owner CMS record files to schema import operations and scopes in the archived content-pack header.
 * @owner installer
 * @layer test
 * @override Use a successor fixture to review changed content. Preserve the exact historical member for checksum replay.
 */
/** @description Imports module-owned documentation Media followed by CMS records. */
module.exports = {
  "cms": {
    "installerDocumentationNodeData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationNode",
        "operation": "saveAll",
        "dataFilePrefix": "installerDocumentationNodeData"
      },
      "query": {
        "code": "$code"
      }
    },
    "installerDocumentationRelease007PageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "installerDocumentationRelease007PageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "installerDocumentationRelease007PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "installerDocumentationRelease007PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "installerDocumentationRelease007SearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "installerDocumentationRelease007SearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "installerDocumentationRelease007ComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "installerDocumentationRelease007ComponentData"
      },
      "query": {
        "code": "$code"
      }
    },
    "installerDocumentationPageData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPage",
        "operation": "saveAll",
        "dataFilePrefix": "installerDocumentationPageData"
      },
      "query": {
        "code": "$code"
      }
    },
    "installerDocumentationRouteData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageRoute",
        "operation": "saveAll",
        "dataFilePrefix": "installerDocumentationRouteData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
