/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module copilotProvider/data/100_copilotProviderDocumentationRelease003ContentPackHeader
 * @description Imports module-owned documentation Media followed by CMS records.
 * @layer data
 * @owner copilotProvider
 * @override Publish a reviewed documentation successor through the owning content-pack release.
 */
module.exports = {
  "cms": {
    "copilotProviderDocumentationNodeData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationNode",
        "operation": "saveAll",
        "dataFilePrefix": "copilotProviderDocumentationNodeData"
      },
      "query": {
        "code": "$code"
      }
    },
    "copilotProviderDocumentationRelease003PageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "copilotProviderDocumentationRelease003PageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "copilotProviderDocumentationRelease003PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "copilotProviderDocumentationRelease003PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "copilotProviderDocumentationRelease003SearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "copilotProviderDocumentationRelease003SearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "copilotProviderDocumentationRelease003ComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "copilotProviderDocumentationRelease003ComponentData"
      },
      "query": {
        "code": "$code"
      }
    },
    "copilotProviderDocumentationPageData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPage",
        "operation": "saveAll",
        "dataFilePrefix": "copilotProviderDocumentationPageData"
      },
      "query": {
        "code": "$code"
      }
    },
    "copilotProviderDocumentationRelease002RouteData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageRoute",
        "operation": "saveAll",
        "dataFilePrefix": "copilotProviderDocumentationRelease002RouteData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
