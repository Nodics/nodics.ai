/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module commercialAgreement/data/docs-v001/headers/100_commercialAgreementDocumentationRelease003ContentPackHeader
 * @owner commercialAgreement
 * @layer data
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
 *  @description Imports module-owned documentation Media followed by CMS records. */
module.exports = {
  "cms": {
    "commercialAgreementDocumentationRelease003NodeData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationNode",
        "operation": "saveAll",
        "dataFilePrefix": "commercialAgreementDocumentationRelease003NodeData"
      },
      "query": {
        "code": "$code"
      }
    },
    "commercialAgreementDocumentationRelease003PageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "commercialAgreementDocumentationRelease003PageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "commercialAgreementDocumentationRelease003PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "commercialAgreementDocumentationRelease003PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "commercialAgreementDocumentationRelease003SearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "commercialAgreementDocumentationRelease003SearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "commercialAgreementDocumentationRelease003ComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "commercialAgreementDocumentationRelease003ComponentData"
      },
      "query": {
        "code": "$code"
      }
    },
    "commercialAgreementDocumentationPageData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPage",
        "operation": "saveAll",
        "dataFilePrefix": "commercialAgreementDocumentationPageData"
      },
      "query": {
        "code": "$code"
      }
    },
    "commercialAgreementDocumentationRouteData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageRoute",
        "operation": "saveAll",
        "dataFilePrefix": "commercialAgreementDocumentationRouteData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
