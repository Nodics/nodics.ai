/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module promotion/data/docs-v001/headers/100_promotionDocumentationRelease006ContentPackHeader
 * @owner promotion
 * @layer data
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
 *  @description Canonical promotion documentation import header; shared foundation is selected by the content-pack manifest. */
module.exports = {
  "cms": {
    "promotionDocumentationRelease003NodeData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationNode",
        "operation": "saveAll",
        "dataFilePrefix": "promotionDocumentationRelease003NodeData"
      },
      "query": {
        "code": "$code"
      }
    },
    "promotionDocumentationRelease006PageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "promotionDocumentationRelease006PageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "promotionDocumentationRelease006PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "promotionDocumentationRelease006PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "promotionDocumentationRelease006SearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "promotionDocumentationRelease006SearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "promotionDocumentationRelease006ComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "promotionDocumentationRelease006ComponentData"
      },
      "query": {
        "code": "$code"
      }
    },
    "promotionDocumentationRelease003PageData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPage",
        "operation": "saveAll",
        "dataFilePrefix": "promotionDocumentationRelease003PageData"
      },
      "query": {
        "code": "$code"
      }
    },
    "promotionDocumentationRelease003RouteData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageRoute",
        "operation": "saveAll",
        "dataFilePrefix": "promotionDocumentationRelease003RouteData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
