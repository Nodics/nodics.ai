/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module backoffice/data/documentation/102_backofficeDocumentationRelease007ContentPackHeader
 * @description Defines backoffice documentation import header for the selected CMS release.
 * @layer data
 * @owner backoffice
 * @override Author a reviewed successor through the owning documentation content pack.
 */
module.exports = {
  "cms": {
    "backofficeDocumentationRelease006NodeData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationNode",
        "operation": "saveAll",
        "dataFilePrefix": "backofficeDocumentationRelease006NodeData"
      },
      "query": {
        "code": "$code"
      }
    },
    "backofficeDocumentationRelease006PageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "backofficeDocumentationRelease006PageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "backofficeDocumentationRelease007PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "backofficeDocumentationRelease007PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "backofficeDocumentationRelease007SearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "backofficeDocumentationRelease007SearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "backofficeDocumentationRelease006ComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "backofficeDocumentationRelease006ComponentData"
      },
      "query": {
        "code": "$code"
      }
    },
    "backofficeDocumentationPageData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPage",
        "operation": "saveAll",
        "dataFilePrefix": "backofficeDocumentationPageData"
      },
      "query": {
        "code": "$code"
      }
    },
    "backofficeDocumentationRelease006RouteData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageRoute",
        "operation": "saveAll",
        "dataFilePrefix": "backofficeDocumentationRelease006RouteData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
