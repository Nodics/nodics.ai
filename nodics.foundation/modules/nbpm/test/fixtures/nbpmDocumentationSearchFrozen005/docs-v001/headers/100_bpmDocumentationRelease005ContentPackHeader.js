/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module nbpm/test/fixtures/nbpmDocumentationSearchFrozen005/docs-v001/headers/100_bpmDocumentationRelease005ContentPackHeader
 * @description Maps owner CMS record files to schema import operations and scopes in the archived content-pack header.
 * @owner nbpm
 * @layer test
 * @override Use a successor fixture to review changed content. Preserve the exact historical member for checksum replay.
 */
/** @description Selects the provenance successor including matching Staged search metadata. */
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
    "bpmDocumentationRelease005PageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "bpmDocumentationRelease005PageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "bpmDocumentationRelease005PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "bpmDocumentationRelease005PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "bpmDocumentationRelease005SearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "bpmDocumentationRelease005SearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "bpmDocumentationRelease005ComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "bpmDocumentationRelease005ComponentData"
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
