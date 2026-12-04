/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module bpm/data/documentation/100_bpmDocumentationRelease007ContentPackHeader
 * @description Defines nbpm documentation import header for the selected CMS release.
 * @layer data
 * @owner bpm
 * @override Author a reviewed successor through the owning documentation content pack.
 */
module.exports = {
  "cms": {
    "bpmDocumentationRelease005NodeData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationNode",
        "operation": "saveAll",
        "dataFilePrefix": "bpmDocumentationRelease005NodeData"
      },
      "query": {
        "code": "$code"
      }
    },
    "bpmDocumentationRelease007PageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "bpmDocumentationRelease007PageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "bpmDocumentationRelease007PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "bpmDocumentationRelease007PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "bpmDocumentationRelease007SearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "bpmDocumentationRelease007SearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "bpmDocumentationRelease007ComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "bpmDocumentationRelease007ComponentData"
      },
      "query": {
        "code": "$code"
      }
    },
    "bpmDocumentationPageData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPage",
        "operation": "saveAll",
        "dataFilePrefix": "bpmDocumentationPageData"
      },
      "query": {
        "code": "$code"
      }
    },
    "bpmDocumentationRelease005RouteData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageRoute",
        "operation": "saveAll",
        "dataFilePrefix": "bpmDocumentationRelease005RouteData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
