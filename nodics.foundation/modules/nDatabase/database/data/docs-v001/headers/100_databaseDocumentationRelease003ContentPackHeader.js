/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module database/data/docs-v001/headers/100_databaseDocumentationRelease003ContentPackHeader
 * @owner database
 * @layer data
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
 *  @description Selects the provenance successor including matching Staged search metadata. */
module.exports = {
  "cms": {
    "databaseDocumentationRelease003NodeData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationNode",
        "operation": "saveAll",
        "dataFilePrefix": "databaseDocumentationRelease003NodeData"
      },
      "query": {
        "code": "$code"
      }
    },
    "databaseDocumentationRelease003PageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "databaseDocumentationRelease003PageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "databaseDocumentationRelease003PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "databaseDocumentationRelease003PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "databaseDocumentationRelease003SearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "databaseDocumentationRelease003SearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "databaseDocumentationRelease003ComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "databaseDocumentationRelease003ComponentData"
      },
      "query": {
        "code": "$code"
      }
    },
    "databaseDocumentationPageData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPage",
        "operation": "saveAll",
        "dataFilePrefix": "databaseDocumentationPageData"
      },
      "query": {
        "code": "$code"
      }
    },
    "databaseDocumentationRelease003RouteData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageRoute",
        "operation": "saveAll",
        "dataFilePrefix": "databaseDocumentationRelease003RouteData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
