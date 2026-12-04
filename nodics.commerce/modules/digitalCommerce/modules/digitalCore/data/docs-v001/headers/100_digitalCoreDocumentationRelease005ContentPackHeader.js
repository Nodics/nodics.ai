/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module digitalCore/data/docs-v001/headers/100_digitalCoreDocumentationRelease005ContentPackHeader
 * @owner digitalCore
 * @layer data
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
 *  @description Immutable documentation provenance correction 0.0.4; article bodies preserved, normal Staged review and Online publication required. */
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
    "digitalCoreDocumentationRelease005PageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "digitalCoreDocumentationRelease005PageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "digitalCoreDocumentationRelease005PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "digitalCoreDocumentationRelease005PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "digitalCoreDocumentationRelease005SearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "digitalCoreDocumentationRelease005SearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "digitalCoreDocumentationRelease005ComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "digitalCoreDocumentationRelease005ComponentData"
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
