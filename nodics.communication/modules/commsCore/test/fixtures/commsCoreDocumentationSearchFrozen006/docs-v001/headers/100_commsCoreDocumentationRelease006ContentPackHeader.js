/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module commsCore/data/100_commsCoreDocumentationRelease006ContentPackHeader
 * @description Imports module-owned documentation Media followed by CMS records.
 * @layer data
 * @owner commsCore
 * @override Publish a reviewed documentation successor through the owning content-pack release.
 */
module.exports = {
  "cms": {
    "commsCoreDocumentationRelease004NodeData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationNode",
        "operation": "saveAll",
        "dataFilePrefix": "commsCoreDocumentationRelease004NodeData"
      },
      "query": {
        "code": "$code"
      }
    },
    "commsCoreDocumentationRelease006PageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "commsCoreDocumentationRelease006PageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "commsCoreDocumentationRelease006PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "commsCoreDocumentationRelease006PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "commsCoreDocumentationRelease006SearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "commsCoreDocumentationRelease006SearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "commsCoreDocumentationRelease006ComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "commsCoreDocumentationRelease006ComponentData"
      },
      "query": {
        "code": "$code"
      }
    },
    "commsCoreDocumentationRelease004PageData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPage",
        "operation": "saveAll",
        "dataFilePrefix": "commsCoreDocumentationRelease004PageData"
      },
      "query": {
        "code": "$code"
      }
    },
    "commsCoreDocumentationRelease004RouteData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageRoute",
        "operation": "saveAll",
        "dataFilePrefix": "commsCoreDocumentationRelease004RouteData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
