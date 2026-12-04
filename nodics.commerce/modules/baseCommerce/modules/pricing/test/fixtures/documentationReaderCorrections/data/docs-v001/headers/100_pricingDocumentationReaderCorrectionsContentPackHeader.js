/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module pricing/data/docs-v001/headers/100_pricingDocumentationReaderCorrectionsContentPackHeader
 * @description Selects the source-reviewed reader-correction content pack for governed Staged installation.
 * @owner pricing
 * @layer data
 * @override Author successor records in this owner and submit the content pack for governed review.
 */
module.exports = {
  "cms": {
    "pricingDocumentationNodeData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationNode",
        "operation": "saveAll",
        "dataFilePrefix": "pricingDocumentationNodeData"
      },
      "query": {
        "code": "$code"
      }
    },
    "pricingDocumentationReaderCorrectionsPageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "pricingDocumentationReaderCorrectionsPageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "pricingDocumentationReaderCorrectionsPublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "pricingDocumentationReaderCorrectionsPublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "pricingDocumentationReaderCorrectionsSearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "pricingDocumentationReaderCorrectionsSearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "pricingDocumentationReaderCorrectionsComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "pricingDocumentationReaderCorrectionsComponentData"
      },
      "query": {
        "code": "$code"
      }
    },
    "pricingDocumentationPageData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPage",
        "operation": "saveAll",
        "dataFilePrefix": "pricingDocumentationPageData"
      },
      "query": {
        "code": "$code"
      }
    },
    "pricingDocumentationRouteData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageRoute",
        "operation": "saveAll",
        "dataFilePrefix": "pricingDocumentationRouteData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
