/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module digitalCore/test/fixtures/digitalDocumentationFrozen004/docs-v001/headers/100_digitalCoreDocumentationRelease004ContentPackHeader
 * @description Maps owner CMS record files to schema import operations and scopes in the archived content-pack header.
 * @owner digitalCore
 * @layer test
 * @override Use a successor fixture to review changed content. Preserve the exact historical member for checksum replay.
 */
/** @description Immutable documentation provenance correction 0.0.4; article bodies preserved, normal Staged review and Online publication required. */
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
    "digitalCoreDocumentationRelease004PageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "digitalCoreDocumentationRelease004PageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "digitalCoreDocumentationRelease004PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "digitalCoreDocumentationRelease004PublicationStateData"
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
    "digitalCoreDocumentationRelease004ComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "digitalCoreDocumentationRelease004ComponentData"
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
