/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module nodics.docs/test/fixtures/historicalOwnerReleases/nodics.docs/predecessor/docs-v001/records/documentation/nodicsDocumentationTemplateData
 * @layer test
 * @owner nodics.docs
 * @override Add new reviewed data in a successor fixture and retain this historical source for exact replay.
 *  @description Nodics framework documentation template. */
module.exports = {
  "record0": {
    "code": "nodicsDocumentationArticleTemplate",
    "name": "Nodics Documentation Article",
    "renderer": "documentation.template.article",
    "contractVersion": 0,
    "slots": [
      "nodicsDocumentationNavigationSlot",
      "nodicsDocumentationArticleSlot"
    ],
    "active": true
  }
};
