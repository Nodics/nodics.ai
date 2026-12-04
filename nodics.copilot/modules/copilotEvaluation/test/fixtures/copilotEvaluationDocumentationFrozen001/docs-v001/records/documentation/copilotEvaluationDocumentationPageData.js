/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module copilotEvaluation/test/fixtures/copilotEvaluationDocumentationFrozen001/docs-v001/records/documentation/copilotEvaluationDocumentationPageData
 * @description Preserves original CMS pages and their component relationships for exact historical replay.
 * @owner copilotEvaluation
 * @layer test
 * @override Use a successor fixture to review changed content. Preserve the exact historical member for checksum replay.
 */
/** @description Canonical module-owned documentation CMS component records. */
module.exports = {
  "nodicsDocsPagecopilotEvaluationReleaseGates": {
    "code": "nodicsDocsPagecopilotEvaluationReleaseGates",
    "name": "Copilot Evaluation and Release Gates",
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
        "target": "nodicsDocsComponentcopilotEvaluationReleaseGates",
        "slot": "article",
        "index": 10,
        "active": true
      }
    ],
    "active": true
  }
};
