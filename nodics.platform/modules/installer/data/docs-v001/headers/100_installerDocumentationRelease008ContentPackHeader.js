/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module installer/data/documentation/100_installerDocumentationRelease008ContentPackHeader
 * @description Defines installer documentation import header for the selected CMS release.
 * @layer data
 * @owner installer
 * @override Author a reviewed successor through the owning documentation content pack.
 */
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
    "installerDocumentationRelease008PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "installerDocumentationRelease008PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "installerDocumentationRelease008SearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "installerDocumentationRelease008SearchMetadataData"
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
