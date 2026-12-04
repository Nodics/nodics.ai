/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module digitalCore/test/fixtures/documentationProvenancePredecessor/docs-v001/headers/100_digitalCoreDocumentationRelease003ContentPackHeader
 * @description Maps owner CMS record files to schema import operations and scopes in the archived content-pack header.
 * @owner digitalCore
 * @layer test
 * @override Use a successor fixture to review changed content. Preserve the exact historical member for checksum replay.
 */
/** @description Canonical digitalCore documentation import header; shared foundation is selected by the content-pack manifest. */
module.exports = {
  "cms": {
    "digitalCoreDocumentationRelease003NodeData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationNode",
        "operation": "saveAll",
        "dataFilePrefix": "digitalCoreDocumentationRelease003NodeData"
      },
      "query": {
        "code": "$code"
      }
    },
    "digitalCoreDocumentationRelease003PageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "digitalCoreDocumentationRelease003PageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "digitalCoreDocumentationRelease003PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "digitalCoreDocumentationRelease003PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "digitalCoreDocumentationRelease003SearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "digitalCoreDocumentationRelease003SearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "digitalCoreDocumentationRelease003ComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "digitalCoreDocumentationRelease003ComponentData"
      },
      "query": {
        "code": "$code"
      }
    },
    "digitalCoreDocumentationRelease003PageData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPage",
        "operation": "saveAll",
        "dataFilePrefix": "digitalCoreDocumentationRelease003PageData"
      },
      "query": {
        "code": "$code"
      }
    },
    "digitalCoreDocumentationRelease003RouteData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageRoute",
        "operation": "saveAll",
        "dataFilePrefix": "digitalCoreDocumentationRelease003RouteData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
