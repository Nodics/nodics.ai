/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module loyaltyWallet/data/core-v001/headers/workspace/loyaltyParticipationWorkspaceHeader
 * @description Explicit CMS import targets; no activation.
 * @owner loyaltyWallet
 * @layer data
 * @override Extend the Loyalty participation workspace presentation dataset through its owner’s Core release and keep its WCMS_STAGED destination.
 */
module.exports = {
  "cms": {
    "loyaltyParticipationCmsTypeData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsTypeCode",
        "operation": "saveAll",
        "dataFilePrefix": "loyaltyParticipationCmsTypeData"
      },
      "query": {
        "code": "$code"
      }
    },
    "loyaltyParticipationCmsRendererData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsTypeCode2Renderer",
        "operation": "saveAll",
        "dataFilePrefix": "loyaltyParticipationCmsRendererData"
      },
      "query": {
        "code": "$code"
      }
    },
    "loyaltyParticipationCmsComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "loyaltyParticipationCmsComponentData"
      },
      "query": {
        "code": "$code"
      }
    },
    "loyaltyParticipationCmsPageData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPage",
        "operation": "saveAll",
        "dataFilePrefix": "loyaltyParticipationCmsPageData"
      },
      "query": {
        "code": "$code"
      }
    },
    "loyaltyParticipationCmsRouteData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageRoute",
        "operation": "saveAll",
        "dataFilePrefix": "loyaltyParticipationCmsRouteData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
