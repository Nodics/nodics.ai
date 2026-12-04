/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module media/data/docs-v001/headers/100_mediaDocumentationRelease005ContentPackHeader
 * @owner media
 * @layer data
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
 *  @description Selects the provenance successor including matching Staged search metadata. */
module.exports = {
  "cms": {
    "mediaDocumentationRelease004NodeData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationNode",
        "operation": "saveAll",
        "dataFilePrefix": "mediaDocumentationRelease004NodeData"
      },
      "query": {
        "code": "$code"
      }
    },
    "mediaDocumentationRelease005PageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "mediaDocumentationRelease005PageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "mediaDocumentationRelease005PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "mediaDocumentationRelease005PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "mediaDocumentationRelease005SearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "mediaDocumentationRelease005SearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "mediaDocumentationRelease005ComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "mediaDocumentationRelease005ComponentData"
      },
      "query": {
        "code": "$code"
      }
    },
    "mediaDocumentationPageData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPage",
        "operation": "saveAll",
        "dataFilePrefix": "mediaDocumentationPageData"
      },
      "query": {
        "code": "$code"
      }
    },
    "mediaDocumentationRelease004RouteData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageRoute",
        "operation": "saveAll",
        "dataFilePrefix": "mediaDocumentationRelease004RouteData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
