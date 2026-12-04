/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module nodics.docs/test/fixtures/historicalOwnerReleases/nodics.docs/predecessor/docs-v001/records/documentation/nodicsDocumentationSlotData
 * @layer test
 * @owner nodics.docs
 * @override Add new reviewed data in a successor fixture and retain this historical source for exact replay.
 *  @description Nodics framework documentation template slots. */
module.exports = {
  "record0": {
    "code": "nodicsDocumentationNavigationSlot",
    "template": "nodicsDocumentationArticleTemplate",
    "name": "navigation",
    "minItems": 1,
    "maxItems": 1,
    "allowedComponentTypes": [
      "nodicsDocumentationNavigationComponentType"
    ],
    "active": true
  },
  "record1": {
    "code": "nodicsDocumentationArticleSlot",
    "template": "nodicsDocumentationArticleTemplate",
    "name": "article",
    "minItems": 1,
    "maxItems": 1,
    "allowedComponentTypes": [
      "nodicsDocumentationArticleComponentType",
      "cmsRichTextComponent"
    ],
    "active": true
  }
};
