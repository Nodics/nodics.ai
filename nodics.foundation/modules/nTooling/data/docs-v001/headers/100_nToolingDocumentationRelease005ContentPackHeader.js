/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module nTooling/data/docs-v001/headers/100_nToolingDocumentationRelease005ContentPackHeader
 * @owner nTooling
 * @layer data
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
 *  @description Imports module-owned documentation Media followed by CMS records. */
module.exports = {
  "cms": {
    "nToolingDocumentationRelease004NodeData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationNode",
        "operation": "saveAll",
        "dataFilePrefix": "nToolingDocumentationRelease004NodeData"
      },
      "query": {
        "code": "$code"
      }
    },
    "nToolingDocumentationRelease005PageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "nToolingDocumentationRelease005PageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "nToolingDocumentationRelease005PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "nToolingDocumentationRelease005PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "nToolingDocumentationRelease005SearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "nToolingDocumentationRelease005SearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "nToolingDocumentationRelease005ComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "nToolingDocumentationRelease005ComponentData"
      },
      "query": {
        "code": "$code"
      }
    },
    "nToolingDocumentationPageData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPage",
        "operation": "saveAll",
        "dataFilePrefix": "nToolingDocumentationPageData"
      },
      "query": {
        "code": "$code"
      }
    },
    "nToolingDocumentationRouteData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageRoute",
        "operation": "saveAll",
        "dataFilePrefix": "nToolingDocumentationRouteData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
