/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module axis/data/docs-v001/records/documentation/axisDocumentationTemplateData
 * @owner axis
 * @layer data
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
 *  @description Nodics Axis documentation template. */
module.exports = {
  "record0": {
    "code": "axisDocumentationArticleTemplate",
    "name": "Nodics Axis Documentation Article",
    "renderer": "documentation.template.article",
    "contractVersion": 0,
    "slots": [
      "axisDocumentationNavigationSlot",
      "axisDocumentationArticleSlot"
    ],
    "active": true
  }
};
