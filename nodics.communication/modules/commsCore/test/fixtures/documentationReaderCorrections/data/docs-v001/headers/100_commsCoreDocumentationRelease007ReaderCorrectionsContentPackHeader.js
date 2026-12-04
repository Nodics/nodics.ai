/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module commsCore/data/docs-v001/headers/100_commsCoreDocumentationRelease007ReaderCorrectionsContentPackHeader
 * @description Selects the source-reviewed reader-correction content pack for governed Staged installation.
 * @owner commsCore
 * @layer data
 * @override Author successor records in this owner and submit the content pack for governed review.
 */
module.exports = {
  "cms": {
    "commsCoreDocumentationRelease004NodeData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationNode",
        "operation": "saveAll",
        "dataFilePrefix": "commsCoreDocumentationRelease004NodeData"
      },
      "query": {
        "code": "$code"
      }
    },
    "commsCoreDocumentationRelease007ReaderCorrectionsPageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "commsCoreDocumentationRelease007ReaderCorrectionsPageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "commsCoreDocumentationRelease007ReaderCorrectionsPublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "commsCoreDocumentationRelease007ReaderCorrectionsPublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "commsCoreDocumentationRelease007ReaderCorrectionsSearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "commsCoreDocumentationRelease007ReaderCorrectionsSearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "commsCoreDocumentationRelease007ReaderCorrectionsComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "commsCoreDocumentationRelease007ReaderCorrectionsComponentData"
      },
      "query": {
        "code": "$code"
      }
    },
    "commsCoreDocumentationRelease004PageData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPage",
        "operation": "saveAll",
        "dataFilePrefix": "commsCoreDocumentationRelease004PageData"
      },
      "query": {
        "code": "$code"
      }
    },
    "commsCoreDocumentationRelease004RouteData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageRoute",
        "operation": "saveAll",
        "dataFilePrefix": "commsCoreDocumentationRelease004RouteData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
