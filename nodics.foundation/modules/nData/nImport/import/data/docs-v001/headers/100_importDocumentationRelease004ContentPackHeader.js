/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module import/data/docs-v001/headers/100_importDocumentationRelease004ContentPackHeader
 * @owner import
 * @layer data
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
 *  @description Selects the provenance successor including matching Staged search metadata. */
module.exports = {
  "cms": {
    "importDocumentationRelease004NodeData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationNode",
        "operation": "saveAll",
        "dataFilePrefix": "importDocumentationRelease004NodeData"
      },
      "query": {
        "code": "$code"
      }
    },
    "importDocumentationRelease004PageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "importDocumentationRelease004PageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "importDocumentationRelease004PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "importDocumentationRelease004PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "importDocumentationRelease004SearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "importDocumentationRelease004SearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "importDocumentationRelease004ComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "importDocumentationRelease004ComponentData"
      },
      "query": {
        "code": "$code"
      }
    },
    "importDocumentationPageData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPage",
        "operation": "saveAll",
        "dataFilePrefix": "importDocumentationPageData"
      },
      "query": {
        "code": "$code"
      }
    },
    "importDocumentationRelease004RouteData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageRoute",
        "operation": "saveAll",
        "dataFilePrefix": "importDocumentationRelease004RouteData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
