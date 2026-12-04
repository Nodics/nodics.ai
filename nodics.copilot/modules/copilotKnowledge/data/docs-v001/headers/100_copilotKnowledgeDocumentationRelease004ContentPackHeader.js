/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module copilotKnowledge/data/docs-v001/headers/100_copilotKnowledgeDocumentationRelease004ContentPackHeader
 * @owner copilotKnowledge
 * @layer data
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
 *  @description Imports module-owned documentation Media followed by CMS records. */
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
    "copilotKnowledgeDocumentationRelease004PageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "copilotKnowledgeDocumentationRelease004PageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "copilotKnowledgeDocumentationRelease004PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "copilotKnowledgeDocumentationRelease004PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "copilotKnowledgeDocumentationRelease004SearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "copilotKnowledgeDocumentationRelease004SearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "copilotKnowledgeDocumentationRelease004ComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "copilotKnowledgeDocumentationRelease004ComponentData"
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
