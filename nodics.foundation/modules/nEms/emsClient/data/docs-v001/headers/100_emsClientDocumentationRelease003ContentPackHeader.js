/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module emsClient/data/docs-v001/headers/100_emsClientDocumentationRelease003ContentPackHeader
 * @owner emsClient
 * @layer data
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
 *  @description Imports module-owned documentation Media followed by CMS records. */
module.exports = {
  "cms": {
    "emsClientDocumentationRelease002NodeData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationNode",
        "operation": "saveAll",
        "dataFilePrefix": "emsClientDocumentationRelease002NodeData"
      },
      "query": {
        "code": "$code"
      }
    },
    "emsClientDocumentationRelease003PageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "emsClientDocumentationRelease003PageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "emsClientDocumentationRelease003PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "emsClientDocumentationRelease003PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "emsClientDocumentationRelease003SearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "emsClientDocumentationRelease003SearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "emsClientDocumentationRelease003ComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "emsClientDocumentationRelease003ComponentData"
      },
      "query": {
        "code": "$code"
      }
    },
    "emsClientDocumentationRelease002PageData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPage",
        "operation": "saveAll",
        "dataFilePrefix": "emsClientDocumentationRelease002PageData"
      },
      "query": {
        "code": "$code"
      }
    },
    "emsClientDocumentationRelease002RouteData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageRoute",
        "operation": "saveAll",
        "dataFilePrefix": "emsClientDocumentationRelease002RouteData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
