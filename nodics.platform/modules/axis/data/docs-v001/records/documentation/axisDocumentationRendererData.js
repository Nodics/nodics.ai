/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";

/**
 * @module axis/data/docs-v001/records/documentation/axisDocumentationRendererData
 * @owner axis
 * @layer data
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
 *  @description Nodics Axis documentation renderer mappings owned by the Axis client. */
module.exports = {
  "record0": {
    "code": "axisDocumentationArticlePageType",
    "renderer": "documentation.page.article",
    "contractVersion": 0,
    "channels": [
      "web",
      "mobile-webview"
    ],
    "deprecated": false,
    "active": true
  },
  "record1": {
    "code": "axisDocumentationArticleComponentType",
    "renderer": "documentation.component.article",
    "contractVersion": 0,
    "channels": [
      "web",
      "mobile-webview"
    ],
    "deprecated": false,
    "active": true
  },
  "record2": {
    "code": "axisDocumentationNavigationComponentType",
    "renderer": "documentation.component.navigation",
    "contractVersion": 0,
    "channels": [
      "web",
      "mobile-webview"
    ],
    "deprecated": false,
    "active": true
  },
  "record3": {
    "code": "cmsRichTextComponent",
    "renderer": "cms.component.rich-text",
    "contractVersion": 0,
    "channels": [
      "web",
      "mobile-webview"
    ],
    "deprecated": false,
    "active": true
  }
};
