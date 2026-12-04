/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module domainCommerceCore/data/docs-v001/headers/100_domainCommerceCoreDocumentationRelease003ContentPackHeader
 * @owner domainCommerceCore
 * @layer data
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
 *  @description Imports module-owned documentation Media followed by CMS records. */
module.exports = {
  "cms": {
    "domainCommerceCoreDocumentationRelease002NodeData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationNode",
        "operation": "saveAll",
        "dataFilePrefix": "domainCommerceCoreDocumentationRelease002NodeData"
      },
      "query": {
        "code": "$code"
      }
    },
    "domainCommerceCoreDocumentationRelease003PageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "domainCommerceCoreDocumentationRelease003PageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "domainCommerceCoreDocumentationRelease003PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "domainCommerceCoreDocumentationRelease003PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "domainCommerceCoreDocumentationRelease003SearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "domainCommerceCoreDocumentationRelease003SearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "domainCommerceCoreDocumentationRelease003ComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "domainCommerceCoreDocumentationRelease003ComponentData"
      },
      "query": {
        "code": "$code"
      }
    },
    "domainCommerceCoreDocumentationPageData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPage",
        "operation": "saveAll",
        "dataFilePrefix": "domainCommerceCoreDocumentationPageData"
      },
      "query": {
        "code": "$code"
      }
    },
    "domainCommerceCoreDocumentationRelease002RouteData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageRoute",
        "operation": "saveAll",
        "dataFilePrefix": "domainCommerceCoreDocumentationRelease002RouteData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
