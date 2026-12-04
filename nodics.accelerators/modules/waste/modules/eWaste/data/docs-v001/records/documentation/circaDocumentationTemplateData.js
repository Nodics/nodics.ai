/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module eWaste/data/docs-v001/records/documentation/circaDocumentationTemplateData
 * @owner eWaste
 * @layer data
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
 *  @description Circa documentation template. */
module.exports = {
  "record0": {
    "code": "circaDocumentationArticleTemplate",
    "name": "Circa Documentation Article",
    "renderer": "documentation.template.article",
    "contractVersion": 0,
    "slots": [
      "circaDocumentationNavigationSlot",
      "circaDocumentationArticleSlot"
    ],
    "active": true
  }
};
