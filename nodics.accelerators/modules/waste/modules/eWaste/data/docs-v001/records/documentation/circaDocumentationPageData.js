/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module eWaste/data/docs-v001/records/documentation/circaDocumentationPageData
 * @owner eWaste
 * @layer data
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
 *  @description Generated Circa documentation pages. */
module.exports = {
  "record0": {
    "code": "circaDocsPagecircaCatalogue",
    "name": "Circa Shop and Coupons",
    "cmsSite": [
      "circaDocumentationSite"
    ],
    "typeCode": "circaDocumentationArticlePageType",
    "template": "circaDocumentationArticleTemplate",
    "renderer": "documentation.page.article",
    "cmsComponents": [
      {
        "target": "circaDocumentationNavigation",
        "slot": "navigation",
        "index": 5,
        "active": true
      },
      {
        "target": "circaDocsComponentcircaCatalogue",
        "slot": "article",
        "index": 10,
        "active": true
      }
    ],
    "active": true
  },
  "record1": {
    "code": "circaDocsPagecircaCustomerJourney",
    "name": "Circa customer journey",
    "cmsSite": [
      "circaDocumentationSite"
    ],
    "typeCode": "circaDocumentationArticlePageType",
    "template": "circaDocumentationArticleTemplate",
    "renderer": "documentation.page.article",
    "cmsComponents": [
      {
        "target": "circaDocumentationNavigation",
        "slot": "navigation",
        "index": 5,
        "active": true
      },
      {
        "target": "circaDocsComponentcircaCustomerJourney",
        "slot": "article",
        "index": 10,
        "active": true
      }
    ],
    "active": true
  },
  "record2": {
    "code": "circaDocsPagecircaDemoData",
    "name": "Circa demonstration dataset",
    "cmsSite": [
      "circaDocumentationSite"
    ],
    "typeCode": "circaDocumentationArticlePageType",
    "template": "circaDocumentationArticleTemplate",
    "renderer": "documentation.page.article",
    "cmsComponents": [
      {
        "target": "circaDocumentationNavigation",
        "slot": "navigation",
        "index": 5,
        "active": true
      },
      {
        "target": "circaDocsComponentcircaDemoData",
        "slot": "article",
        "index": 10,
        "active": true
      }
    ],
    "active": true
  },
  "record3": {
    "code": "circaDocsPagecircaCustomerKnowledge",
    "name": "Circa customer knowledge",
    "cmsSite": [
      "circaDocumentationSite"
    ],
    "typeCode": "circaDocumentationArticlePageType",
    "template": "circaDocumentationArticleTemplate",
    "renderer": "documentation.page.article",
    "cmsComponents": [
      {
        "target": "circaDocumentationNavigation",
        "slot": "navigation",
        "index": 5,
        "active": true
      },
      {
        "target": "circaDocsComponentcircaCustomerKnowledge",
        "slot": "article",
        "index": 10,
        "active": true
      }
    ],
    "active": true
  }
};
