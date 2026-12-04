/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module copilotEvaluation/test/fixtures/copilotEvaluationDocumentationFrozen002/docs-v001/headers/100_copilotEvaluationDocumentationRelease002ContentPackHeader
 * @description Maps owner CMS record files to schema import operations and scopes in the archived content-pack header.
 * @owner copilotEvaluation
 * @layer test
 * @override Use a successor fixture to review changed content. Preserve the exact historical member for checksum replay.
 */
/** @description Imports module-owned documentation Media followed by CMS records. */
module.exports = {
  "cms": {
    "copilotEvaluationDocumentationNodeData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationNode",
        "operation": "saveAll",
        "dataFilePrefix": "copilotEvaluationDocumentationNodeData"
      },
      "query": {
        "code": "$code"
      }
    },
    "copilotEvaluationDocumentationRelease002PageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "copilotEvaluationDocumentationRelease002PageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "copilotEvaluationDocumentationRelease002PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "copilotEvaluationDocumentationRelease002PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "copilotEvaluationDocumentationRelease002SearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "copilotEvaluationDocumentationRelease002SearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "copilotEvaluationDocumentationRelease002ComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "copilotEvaluationDocumentationRelease002ComponentData"
      },
      "query": {
        "code": "$code"
      }
    },
    "copilotEvaluationDocumentationPageData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPage",
        "operation": "saveAll",
        "dataFilePrefix": "copilotEvaluationDocumentationPageData"
      },
      "query": {
        "code": "$code"
      }
    },
    "copilotEvaluationDocumentationRelease002RouteData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageRoute",
        "operation": "saveAll",
        "dataFilePrefix": "copilotEvaluationDocumentationRelease002RouteData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
