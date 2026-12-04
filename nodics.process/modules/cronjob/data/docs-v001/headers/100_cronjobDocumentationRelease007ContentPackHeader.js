/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module cronjob/data/documentation/100_cronjobDocumentationRelease007ContentPackHeader
 * @description Defines cronjob documentation import header for the selected CMS release.
 * @layer data
 * @owner cronjob
 * @override Author a reviewed successor through the owning documentation content pack.
 */
module.exports = {
  "media": {
    "cronjobDocumentationMediaData": {
      "options": {
        "enabled": true,
        "schemaName": "media",
        "operation": "saveAll",
        "dataFilePrefix": "cronjobDocumentationMediaData"
      },
      "query": {
        "code": "$code"
      }
    }
  },
  "cms": {
    "cronjobDocumentationNodeData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationNode",
        "operation": "saveAll",
        "dataFilePrefix": "cronjobDocumentationNodeData"
      },
      "query": {
        "code": "$code"
      }
    },
    "cronjobDocumentationRelease005PageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "cronjobDocumentationRelease005PageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "cronjobDocumentationRelease007PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "cronjobDocumentationRelease007PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "cronjobDocumentationRelease007SearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "cronjobDocumentationRelease007SearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "cronjobDocumentationRelease005ComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "cronjobDocumentationRelease005ComponentData"
      },
      "query": {
        "code": "$code"
      }
    },
    "cronjobDocumentationPageData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPage",
        "operation": "saveAll",
        "dataFilePrefix": "cronjobDocumentationPageData"
      },
      "query": {
        "code": "$code"
      }
    },
    "cronjobDocumentationRouteData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageRoute",
        "operation": "saveAll",
        "dataFilePrefix": "cronjobDocumentationRouteData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
