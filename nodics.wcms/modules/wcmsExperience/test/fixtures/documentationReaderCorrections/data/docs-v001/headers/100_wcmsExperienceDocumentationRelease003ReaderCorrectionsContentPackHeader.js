/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module wcmsExperience/data/docs-v001/headers/100_wcmsExperienceDocumentationRelease003ReaderCorrectionsContentPackHeader
 * @description Selects the source-reviewed reader-correction content pack for governed Staged installation.
 * @owner wcmsExperience
 * @layer data
 * @override Author successor records in this owner and submit the content pack for governed review.
 */
module.exports = {
  "cms": {
    "wcmsExperienceDocumentationNodeData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationNode",
        "operation": "saveAll",
        "dataFilePrefix": "wcmsExperienceDocumentationNodeData"
      },
      "query": {
        "code": "$code"
      }
    },
    "wcmsExperienceDocumentationRelease003ReaderCorrectionsPageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "wcmsExperienceDocumentationRelease003ReaderCorrectionsPageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "wcmsExperienceDocumentationRelease003ReaderCorrectionsPublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "wcmsExperienceDocumentationRelease003ReaderCorrectionsPublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "wcmsExperienceDocumentationRelease003ReaderCorrectionsSearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "wcmsExperienceDocumentationRelease003ReaderCorrectionsSearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "wcmsExperienceDocumentationRelease003ReaderCorrectionsComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "wcmsExperienceDocumentationRelease003ReaderCorrectionsComponentData"
      },
      "query": {
        "code": "$code"
      }
    },
    "wcmsExperienceDocumentationPageData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPage",
        "operation": "saveAll",
        "dataFilePrefix": "wcmsExperienceDocumentationPageData"
      },
      "query": {
        "code": "$code"
      }
    },
    "wcmsExperienceDocumentationRouteData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageRoute",
        "operation": "saveAll",
        "dataFilePrefix": "wcmsExperienceDocumentationRouteData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
