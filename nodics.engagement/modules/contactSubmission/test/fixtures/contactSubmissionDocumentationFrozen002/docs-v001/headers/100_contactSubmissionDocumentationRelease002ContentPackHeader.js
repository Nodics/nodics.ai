/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module contactSubmission/test/fixtures/contactSubmissionDocumentationFrozen002/docs-v001/headers/100_contactSubmissionDocumentationRelease002ContentPackHeader
 * @description Maps owner CMS record files to schema import operations and scopes in the archived content-pack header.
 * @owner contactSubmission
 * @layer test
 * @override Use a successor fixture to review changed content. Preserve the exact historical member for checksum replay.
 */
/** @description Imports module-owned documentation Media followed by CMS records. */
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
    "contactSubmissionDocumentationRelease002PageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "contactSubmissionDocumentationRelease002PageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "contactSubmissionDocumentationRelease002PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "contactSubmissionDocumentationRelease002PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "contactSubmissionDocumentationRelease002SearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "contactSubmissionDocumentationRelease002SearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "contactSubmissionDocumentationRelease002ComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "contactSubmissionDocumentationRelease002ComponentData"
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
