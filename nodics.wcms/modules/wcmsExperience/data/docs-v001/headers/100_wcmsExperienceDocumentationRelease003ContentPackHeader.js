/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module wcmsExperience/data/docs-v001/headers/100_wcmsExperienceDocumentationRelease003ContentPackHeader
 * @owner wcmsExperience
 * @layer data
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
 *  @description Imports module-owned documentation Media followed by CMS records. */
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
    "wcmsExperienceDocumentationRelease003PageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "wcmsExperienceDocumentationRelease003PageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "wcmsExperienceDocumentationRelease003PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "wcmsExperienceDocumentationRelease003PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "wcmsExperienceDocumentationRelease003SearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "wcmsExperienceDocumentationRelease003SearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "wcmsExperienceDocumentationRelease003ComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "wcmsExperienceDocumentationRelease003ComponentData"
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
