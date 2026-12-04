/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module cms/data/docs-v001/headers/100_cmsDocumentationRelease006ReaderCorrectionsContentPackHeader
 * @description Selects the source-reviewed reader-correction content pack for governed Staged installation.
 * @owner cms
 * @layer data
 * @override Author successor records in this owner and submit the content pack for governed review.
 */
module.exports = {
  "cms": {
    "cmsDocumentationRelease006NodeData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationNode",
        "operation": "saveAll",
        "dataFilePrefix": "cmsDocumentationRelease006NodeData"
      },
      "query": {
        "code": "$code"
      }
    },
    "cmsDocumentationRelease006ReaderCorrectionsPageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "cmsDocumentationRelease006ReaderCorrectionsPageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "cmsDocumentationRelease006ReaderCorrectionsPublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "cmsDocumentationRelease006ReaderCorrectionsPublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "cmsDocumentationRelease006ReaderCorrectionsSearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "cmsDocumentationRelease006ReaderCorrectionsSearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "cmsDocumentationRelease006ReaderCorrectionsComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "cmsDocumentationRelease006ReaderCorrectionsComponentData"
      },
      "query": {
        "code": "$code"
      }
    },
    "cmsDocumentationRelease006PageData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPage",
        "operation": "saveAll",
        "dataFilePrefix": "cmsDocumentationRelease006PageData"
      },
      "query": {
        "code": "$code"
      }
    },
    "cmsDocumentationRelease006RouteData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageRoute",
        "operation": "saveAll",
        "dataFilePrefix": "cmsDocumentationRelease006RouteData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
