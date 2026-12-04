/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module promotion/test/fixtures/promotionDocumentationFrozen004/docs-v001/headers/100_promotionDocumentationRelease003ContentPackHeader
 * @description Maps owner CMS record files to schema import operations and scopes in the archived content-pack header.
 * @owner promotion
 * @layer test
 * @override Use a successor fixture to review changed content. Preserve the exact historical member for checksum replay.
 */
/** @description Canonical promotion documentation import header; shared foundation is selected by the content-pack manifest. */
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
    "promotionDocumentationRelease003PageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "promotionDocumentationRelease003PageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "promotionDocumentationRelease003PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "promotionDocumentationRelease003PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "promotionDocumentationRelease003SearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "promotionDocumentationRelease003SearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "promotionDocumentationRelease003ComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "promotionDocumentationRelease003ComponentData"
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
