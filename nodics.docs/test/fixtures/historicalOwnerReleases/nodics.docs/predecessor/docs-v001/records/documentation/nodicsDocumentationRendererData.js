/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module nodics.docs/test/fixtures/historicalOwnerReleases/nodics.docs/predecessor/docs-v001/records/documentation/nodicsDocumentationRendererData
 * @layer test
 * @owner nodics.docs
 * @override Add new reviewed data in a successor fixture and retain this historical source for exact replay.
 *  @description Nodics framework documentation renderer mappings owned by Axis. */
module.exports = {
  "record0": {
    "code": "nodicsDocumentationArticlePageType",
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
    "code": "nodicsDocumentationArticleComponentType",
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
    "code": "nodicsDocumentationNavigationComponentType",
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
