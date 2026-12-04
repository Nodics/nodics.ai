/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module redisCache/data/docs-v001/headers/100_redisCacheDocumentationRelease003ContentPackHeader
 * @owner redisCache
 * @layer data
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
 *  @description Imports module-owned documentation Media followed by CMS records. */
module.exports = {
  "cms": {
    "redisCacheDocumentationNodeData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationNode",
        "operation": "saveAll",
        "dataFilePrefix": "redisCacheDocumentationNodeData"
      },
      "query": {
        "code": "$code"
      }
    },
    "redisCacheDocumentationRelease003PageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "redisCacheDocumentationRelease003PageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "redisCacheDocumentationRelease003PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "redisCacheDocumentationRelease003PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "redisCacheDocumentationRelease003SearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "redisCacheDocumentationRelease003SearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "redisCacheDocumentationRelease003ComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "redisCacheDocumentationRelease003ComponentData"
      },
      "query": {
        "code": "$code"
      }
    },
    "redisCacheDocumentationPageData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPage",
        "operation": "saveAll",
        "dataFilePrefix": "redisCacheDocumentationPageData"
      },
      "query": {
        "code": "$code"
      }
    },
    "redisCacheDocumentationRelease003RouteData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageRoute",
        "operation": "saveAll",
        "dataFilePrefix": "redisCacheDocumentationRelease003RouteData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
