/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module contactSubmission/data/docs-v001/headers/100_contactSubmissionDocumentationRelease003ContentPackHeader
 * @owner contactSubmission
 * @layer data
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
 *  @description Imports module-owned documentation Media followed by CMS records. */
module.exports = {
  "cms": {
    "contactSubmissionDocumentationRelease002NodeData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationNode",
        "operation": "saveAll",
        "dataFilePrefix": "contactSubmissionDocumentationRelease002NodeData"
      },
      "query": {
        "code": "$code"
      }
    },
    "contactSubmissionDocumentationRelease003PageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "contactSubmissionDocumentationRelease003PageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "contactSubmissionDocumentationRelease003PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "contactSubmissionDocumentationRelease003PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "contactSubmissionDocumentationRelease003SearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "contactSubmissionDocumentationRelease003SearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "contactSubmissionDocumentationRelease003ComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "contactSubmissionDocumentationRelease003ComponentData"
      },
      "query": {
        "code": "$code"
      }
    },
    "contactSubmissionDocumentationPageData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPage",
        "operation": "saveAll",
        "dataFilePrefix": "contactSubmissionDocumentationPageData"
      },
      "query": {
        "code": "$code"
      }
    },
    "contactSubmissionDocumentationRelease002RouteData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageRoute",
        "operation": "saveAll",
        "dataFilePrefix": "contactSubmissionDocumentationRelease002RouteData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
