/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module otp/data/documentation/100_otpDocumentationRelease002ContentPackHeader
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
    "otpDocumentationRelease002PageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "otpDocumentationRelease002PageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "otpDocumentationRelease002PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "otpDocumentationRelease002PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "otpDocumentationRelease002SearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "otpDocumentationRelease002SearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "otpDocumentationRelease002ComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "otpDocumentationRelease002ComponentData"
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
