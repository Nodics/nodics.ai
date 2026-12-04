/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module backoffice/test/fixtures/backofficeDocumentationFrozen005/docs-v001/headers/102_backofficeDocumentationRelease005ContentPackHeader
 * @description Maps owner CMS record files to schema import operations and scopes in the archived content-pack header.
 * @owner backoffice
 * @layer test
 * @override Use a successor fixture to review changed content. Preserve the exact historical member for checksum replay.
 */
/** @description Selects BackOffice 0.0.3 corrected metadata with unchanged article/composition bytes through existing CMS import dispatch. */
module.exports = {
  "cms": {
    "backofficeDocumentationRelease002NodeData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationNode",
        "operation": "saveAll",
        "dataFilePrefix": "backofficeDocumentationRelease002NodeData"
      },
      "query": {
        "code": "$code"
      }
    },
    "backofficeDocumentationRelease005PageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "backofficeDocumentationRelease005PageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "backofficeDocumentationRelease005PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "backofficeDocumentationRelease005PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "backofficeDocumentationRelease005SearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "backofficeDocumentationRelease005SearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "backofficeDocumentationRelease005ComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "backofficeDocumentationRelease005ComponentData"
      },
      "query": {
        "code": "$code"
      }
    },
    "backofficeDocumentationPageData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPage",
        "operation": "saveAll",
        "dataFilePrefix": "backofficeDocumentationPageData"
      },
      "query": {
        "code": "$code"
      }
    },
    "backofficeDocumentationRouteData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageRoute",
        "operation": "saveAll",
        "dataFilePrefix": "backofficeDocumentationRouteData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
