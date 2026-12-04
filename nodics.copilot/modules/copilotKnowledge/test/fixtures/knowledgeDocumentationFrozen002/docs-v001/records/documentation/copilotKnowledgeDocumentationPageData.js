/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module copilotKnowledge/test/fixtures/knowledgeDocumentationFrozen002/docs-v001/records/documentation/copilotKnowledgeDocumentationPageData
 * @description Preserves original CMS pages and their component relationships for exact historical replay.
 * @owner copilotKnowledge
 * @layer test
 * @override Use a successor fixture to review changed content. Preserve the exact historical member for checksum replay.
 */
/** @description Generated Nodics framework documentation pages. */
module.exports = {
  "record0": {
    "code": "nodicsDocsPagecopilotCollectionInspection",
    "name": "Collection Inspection In Conversation",
    "cmsSite": [
      "nodicsDocumentationSite"
    ],
    "typeCode": "nodicsDocumentationArticlePageType",
    "template": "nodicsDocumentationArticleTemplate",
    "renderer": "documentation.page.article",
    "cmsComponents": [
      {
        "target": "nodicsDocumentationNavigation",
        "slot": "navigation",
        "index": 5,
        "active": true
      },
      {
        "target": "nodicsDocsComponentcopilotCollectionInspection",
        "slot": "article",
        "index": 10,
        "active": true
      }
    ],
    "active": true
  },
  "record1": {
    "code": "nodicsDocsPagecopilotRecordedManualRefresh",
    "name": "Recorded Manual Knowledge Refresh",
    "cmsSite": [
      "nodicsDocumentationSite"
    ],
    "typeCode": "nodicsDocumentationArticlePageType",
    "template": "nodicsDocumentationArticleTemplate",
    "renderer": "documentation.page.article",
    "cmsComponents": [
      {
        "target": "nodicsDocumentationNavigation",
        "slot": "navigation",
        "index": 5,
        "active": true
      },
      {
        "target": "nodicsDocsComponentcopilotRecordedManualRefresh",
        "slot": "article",
        "index": 10,
        "active": true
      }
    ],
    "active": true
  },
  "record2": {
    "code": "nodicsDocsPagecopilotKnowledgeGenerationRecovery",
    "name": "Copilot Knowledge Progress and Recovery",
    "cmsSite": [
      "nodicsDocumentationSite"
    ],
    "typeCode": "nodicsDocumentationArticlePageType",
    "template": "nodicsDocumentationArticleTemplate",
    "renderer": "documentation.page.article",
    "cmsComponents": [
      {
        "target": "nodicsDocumentationNavigation",
        "slot": "navigation",
        "index": 5,
        "active": true
      },
      {
        "target": "nodicsDocsComponentcopilotKnowledgeGenerationRecovery",
        "slot": "article",
        "index": 10,
        "active": true
      }
    ],
    "active": true
  }
};
