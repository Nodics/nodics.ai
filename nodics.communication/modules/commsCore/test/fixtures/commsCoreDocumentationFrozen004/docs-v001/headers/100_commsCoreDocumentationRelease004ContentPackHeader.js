/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module commsCore/test/fixtures/commsCoreDocumentationFrozen004/docs-v001/headers/100_commsCoreDocumentationRelease004ContentPackHeader
 * @description Maps owner CMS record files to schema import operations and scopes in the archived content-pack header.
 * @owner commsCore
 * @layer test
 * @override Use a successor fixture to review changed content. Preserve the exact historical member for checksum replay.
 */
/** @description Imports module-owned documentation Media followed by CMS records. */
module.exports = {
  "cms": {
    "commsCoreDocumentationRelease004NodeData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationNode",
        "operation": "saveAll",
        "dataFilePrefix": "commsCoreDocumentationRelease004NodeData"
      },
      "query": {
        "code": "$code"
      }
    },
    "commsCoreDocumentationRelease004PageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "commsCoreDocumentationRelease004PageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "commsCoreDocumentationRelease004PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "commsCoreDocumentationRelease004PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "commsCoreDocumentationRelease004SearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "commsCoreDocumentationRelease004SearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "commsCoreDocumentationRelease004ComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "commsCoreDocumentationRelease004ComponentData"
      },
      "query": {
        "code": "$code"
      }
    },
    "commsCoreDocumentationRelease004PageData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPage",
        "operation": "saveAll",
        "dataFilePrefix": "commsCoreDocumentationRelease004PageData"
      },
      "query": {
        "code": "$code"
      }
    },
    "commsCoreDocumentationRelease004RouteData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageRoute",
        "operation": "saveAll",
        "dataFilePrefix": "commsCoreDocumentationRelease004RouteData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
