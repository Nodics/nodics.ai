/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module fulfillmentCore/test/fixtures/fulfillmentCoreDocumentationSearchFrozen004/docs-v001/records/documentation/fulfillmentCoreDocumentationRelease002PageData
 * @description Preserves original CMS pages and their component relationships for exact historical replay.
 * @owner fulfillmentCore
 * @layer test
 * @override Use a successor fixture to review changed content. Preserve the exact historical member for checksum replay.
 */
/** @description Generated Nodics framework documentation pages. */
module.exports = {
  "record0": {
    "code": "nodicsDocsPagefulfillmentShippingManagement",
    "name": "Shipping and Fulfillment Management",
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
        "target": "nodicsDocsComponentfulfillmentShippingManagement",
        "slot": "article",
        "index": 10,
        "active": true
      }
    ],
    "active": true
  },
  "record1": {
    "code": "nodicsDocsPagecommerceFulfillmentCoreSourceMap",
    "name": "Fulfillment Core Source Map",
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
        "target": "nodicsDocsComponentcommerceFulfillmentCoreSourceMap",
        "slot": "article",
        "index": 10,
        "active": true
      }
    ],
    "active": true
  }
};
