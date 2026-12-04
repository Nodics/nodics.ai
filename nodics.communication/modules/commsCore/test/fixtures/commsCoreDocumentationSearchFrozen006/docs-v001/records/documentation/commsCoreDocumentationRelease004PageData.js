/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
"use strict";
/**
 * @module commsCore/test/fixtures/commsCoreDocumentationSearchFrozen006/docs-v001/records/documentation/commsCoreDocumentationRelease004PageData
 * @description Preserves original CMS pages and their component relationships for exact historical replay.
 * @owner commsCore
 * @layer test
 * @override Use a successor fixture to review changed content. Preserve the exact historical member for checksum replay.
 */
/**
 * @module commsCore/data/docs-v001/records/documentation/commsCoreDocumentationPageData
 * @description Owns canonical commsCoreDocumentationPageData successor records; installation and publication remain governed.
 * @layer data
 * @owner commsCore
 */
module.exports = {
  "record0": {
    "code": "nodicsDocsPagecommunicationProviderRunbooks",
    "name": "Communication Provider Runbooks",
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
        "target": "nodicsDocsComponentcommunicationProviderRunbooks",
        "slot": "article",
        "index": 10,
        "active": true
      }
    ],
    "active": true
  },
  "record1": {
    "code": "nodicsDocsPagecommunicationOverview",
    "name": "Communication, delivery, and verification",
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
        "target": "nodicsDocsComponentcommunicationOverview",
        "slot": "article",
        "index": 10,
        "active": true
      }
    ],
    "active": true
  },
  "record2": {
    "code": "nodicsDocsPagecommunicationEmailSmsTemplates",
    "name": "Email and SMS Templates",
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
        "target": "nodicsDocsComponentcommunicationEmailSmsTemplates",
        "slot": "article",
        "index": 10,
        "active": true
      }
    ],
    "active": true
  }
};
