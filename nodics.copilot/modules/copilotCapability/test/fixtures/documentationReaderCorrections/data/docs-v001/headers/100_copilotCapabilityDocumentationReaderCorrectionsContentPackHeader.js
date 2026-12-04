/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module copilotCapability/data/docs-v001/headers/100_copilotCapabilityDocumentationReaderCorrectionsContentPackHeader
 * @description Selects the source-reviewed reader-correction content pack for governed Staged installation.
 * @owner copilotCapability
 * @layer data
 * @override Author successor records in this owner and submit the content pack for governed review.
 */
module.exports = {
  "media": {
    "copilotCapabilityDocumentationMediaData": {
      "options": {
        "enabled": true,
        "schemaName": "media",
        "operation": "saveAll",
        "dataFilePrefix": "copilotCapabilityDocumentationMediaData"
      },
      "query": {
        "code": "$code"
      }
    }
  },
  "cms": {
    "copilotCapabilityDocumentationNodeData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationNode",
        "operation": "saveAll",
        "dataFilePrefix": "copilotCapabilityDocumentationNodeData"
      },
      "query": {
        "code": "$code"
      }
    },
    "copilotCapabilityDocumentationReaderCorrectionsPageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "copilotCapabilityDocumentationReaderCorrectionsPageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "copilotCapabilityDocumentationReaderCorrectionsPublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "copilotCapabilityDocumentationReaderCorrectionsPublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "copilotCapabilityDocumentationReaderCorrectionsSearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "copilotCapabilityDocumentationReaderCorrectionsSearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "copilotCapabilityDocumentationReaderCorrectionsComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "copilotCapabilityDocumentationReaderCorrectionsComponentData"
      },
      "query": {
        "code": "$code"
      }
    },
    "copilotCapabilityDocumentationPageData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPage",
        "operation": "saveAll",
        "dataFilePrefix": "copilotCapabilityDocumentationPageData"
      },
      "query": {
        "code": "$code"
      }
    },
    "copilotCapabilityDocumentationRouteData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageRoute",
        "operation": "saveAll",
        "dataFilePrefix": "copilotCapabilityDocumentationRouteData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
