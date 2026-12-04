/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module nms/data/docs-v001/headers/100_nmsDocumentationRelease006ContentPackHeader
 * @owner nms
 * @layer data
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
 *  @description Imports module-owned documentation Media followed by CMS records. */
module.exports = {
  "cms": {
    "nmsDocumentationRelease002NodeData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationNode",
        "operation": "saveAll",
        "dataFilePrefix": "nmsDocumentationRelease002NodeData"
      },
      "query": {
        "code": "$code"
      }
    },
    "nmsDocumentationRelease006PageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "nmsDocumentationRelease006PageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "nmsDocumentationRelease006PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "nmsDocumentationRelease006PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "nmsDocumentationRelease006SearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "nmsDocumentationRelease006SearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "nmsDocumentationRelease006ComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "nmsDocumentationRelease006ComponentData"
      },
      "query": {
        "code": "$code"
      }
    },
    "nmsDocumentationRelease002PageData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPage",
        "operation": "saveAll",
        "dataFilePrefix": "nmsDocumentationRelease002PageData"
      },
      "query": {
        "code": "$code"
      }
    },
    "nmsDocumentationRelease002RouteData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageRoute",
        "operation": "saveAll",
        "dataFilePrefix": "nmsDocumentationRelease002RouteData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
