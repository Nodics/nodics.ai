/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module cms/test/fixtures/documentationReviewPredecessor/docs-v001/headers/100_cmsDocumentationRelease003ContentPackHeader
 * @description Defines the import header mapping CMS schema names to the original records selected for this historical publication review.
 * @owner cms
 * @layer test
 * @override Record changed inputs in a successor fixture. Preserve the exact archived source for historical comparisons.
 */
/** @description Selects the provenance successor including matching Staged search metadata. */
module.exports = {
  "cms": {
    "cmsDocumentationNodeData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationNode",
        "operation": "saveAll",
        "dataFilePrefix": "cmsDocumentationNodeData"
      },
      "query": {
        "code": "$code"
      }
    },
    "cmsDocumentationRelease003PageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "cmsDocumentationRelease003PageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "cmsDocumentationRelease003PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "cmsDocumentationRelease003PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "cmsDocumentationRelease003SearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "cmsDocumentationRelease003SearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "cmsDocumentationRelease003ComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "cmsDocumentationRelease003ComponentData"
      },
      "query": {
        "code": "$code"
      }
    },
    "cmsDocumentationPageData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPage",
        "operation": "saveAll",
        "dataFilePrefix": "cmsDocumentationPageData"
      },
      "query": {
        "code": "$code"
      }
    },
    "cmsDocumentationRouteData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageRoute",
        "operation": "saveAll",
        "dataFilePrefix": "cmsDocumentationRouteData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
