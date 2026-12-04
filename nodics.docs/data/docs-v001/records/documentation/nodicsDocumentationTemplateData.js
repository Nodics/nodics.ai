/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module nodics.docs/data/docs-v001/records/documentation/nodicsDocumentationTemplateData
 * @owner nodics.docs
 * @layer data
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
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
