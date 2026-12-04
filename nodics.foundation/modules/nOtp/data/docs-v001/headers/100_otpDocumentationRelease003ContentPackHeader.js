/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module otp/data/documentation/100_otpDocumentationRelease003ContentPackHeader
 * @description Defines OTP documentation import header for this CMS release.
 * @layer data
 * @owner otp
 * @override Author a reviewed successor through the OTP documentation pack.
 */
module.exports = {
  "cms": {
    "otpDocumentationRelease002NodeData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationNode",
        "operation": "saveAll",
        "dataFilePrefix": "otpDocumentationRelease002NodeData"
      },
      "query": {
        "code": "$code"
      }
    },
    "otpDocumentationRelease003PageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "otpDocumentationRelease003PageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "otpDocumentationRelease003PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "otpDocumentationRelease003PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "otpDocumentationRelease003SearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "otpDocumentationRelease003SearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "otpDocumentationRelease003ComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "otpDocumentationRelease003ComponentData"
      },
      "query": {
        "code": "$code"
      }
    },
    "otpDocumentationPageData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPage",
        "operation": "saveAll",
        "dataFilePrefix": "otpDocumentationPageData"
      },
      "query": {
        "code": "$code"
      }
    },
    "otpDocumentationRelease002RouteData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageRoute",
        "operation": "saveAll",
        "dataFilePrefix": "otpDocumentationRelease002RouteData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
