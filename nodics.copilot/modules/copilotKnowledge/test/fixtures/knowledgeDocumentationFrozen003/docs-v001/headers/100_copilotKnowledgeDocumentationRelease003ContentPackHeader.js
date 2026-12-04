/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module copilotKnowledge/test/fixtures/knowledgeDocumentationFrozen003/docs-v001/headers/100_copilotKnowledgeDocumentationRelease003ContentPackHeader
 * @description Maps owner CMS record files to schema import operations and scopes in the archived content-pack header.
 * @owner copilotKnowledge
 * @layer test
 * @override Use a successor fixture to review changed content. Preserve the exact historical member for checksum replay.
 */
/** @description Imports module-owned documentation Media followed by CMS records. */
module.exports = {
  "media": {
    "copilotKnowledgeDocumentationMediaData": {
      "options": {
        "enabled": true,
        "schemaName": "media",
        "operation": "saveAll",
        "dataFilePrefix": "copilotKnowledgeDocumentationMediaData"
      },
      "query": {
        "code": "$code"
      }
    }
  },
  "cms": {
    "copilotKnowledgeDocumentationRelease003NodeData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationNode",
        "operation": "saveAll",
        "dataFilePrefix": "copilotKnowledgeDocumentationRelease003NodeData"
      },
      "query": {
        "code": "$code"
      }
    },
    "copilotKnowledgeDocumentationRelease003PageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "copilotKnowledgeDocumentationRelease003PageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "copilotKnowledgeDocumentationRelease003PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "copilotKnowledgeDocumentationRelease003PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "copilotKnowledgeDocumentationRelease003SearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "copilotKnowledgeDocumentationRelease003SearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "copilotKnowledgeDocumentationRelease003ComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "copilotKnowledgeDocumentationRelease003ComponentData"
      },
      "query": {
        "code": "$code"
      }
    },
    "copilotKnowledgeDocumentationPageData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPage",
        "operation": "saveAll",
        "dataFilePrefix": "copilotKnowledgeDocumentationPageData"
      },
      "query": {
        "code": "$code"
      }
    },
    "copilotKnowledgeDocumentationRelease003RouteData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageRoute",
        "operation": "saveAll",
        "dataFilePrefix": "copilotKnowledgeDocumentationRelease003RouteData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
