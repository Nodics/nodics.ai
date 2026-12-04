/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module paymentCore/data/docs-v001/headers/100_paymentCoreDocumentationRelease002ContentPackHeader
 * @owner paymentCore
 * @layer data
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
 *  @description Imports module-owned documentation Media followed by CMS records. */
module.exports = {
  "cms": {
    "paymentCoreDocumentationRelease002NodeData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationNode",
        "operation": "saveAll",
        "dataFilePrefix": "paymentCoreDocumentationRelease002NodeData"
      },
      "query": {
        "code": "$code"
      }
    },
    "paymentCoreDocumentationRelease002PageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "paymentCoreDocumentationRelease002PageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "paymentCoreDocumentationRelease002PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "paymentCoreDocumentationRelease002PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "paymentCoreDocumentationRelease002SearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "paymentCoreDocumentationRelease002SearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "paymentCoreDocumentationRelease002ComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "paymentCoreDocumentationRelease002ComponentData"
      },
      "query": {
        "code": "$code"
      }
    },
    "paymentCoreDocumentationRelease002PageData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPage",
        "operation": "saveAll",
        "dataFilePrefix": "paymentCoreDocumentationRelease002PageData"
      },
      "query": {
        "code": "$code"
      }
    },
    "paymentCoreDocumentationRelease002RouteData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageRoute",
        "operation": "saveAll",
        "dataFilePrefix": "paymentCoreDocumentationRelease002RouteData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
