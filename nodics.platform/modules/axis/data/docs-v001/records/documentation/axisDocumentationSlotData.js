/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";

/**
 * @module axis/data/docs-v001/records/documentation/axisDocumentationSlotData
 * @owner axis
 * @layer data
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
 *  @description Nodics Axis documentation template slots. */
module.exports = {
  "record0": {
    "code": "axisDocumentationNavigationSlot",
    "template": "axisDocumentationArticleTemplate",
    "name": "navigation",
    "minItems": 1,
    "maxItems": 1,
    "allowedComponentTypes": [
      "axisDocumentationNavigationComponentType"
    ],
    "active": true
  },
  "record1": {
    "code": "axisDocumentationArticleSlot",
    "template": "axisDocumentationArticleTemplate",
    "name": "article",
    "minItems": 1,
    "maxItems": 1,
    "allowedComponentTypes": [
      "axisDocumentationArticleComponentType",
      "cmsRichTextComponent"
    ],
    "active": true
  }
};
