/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module import/data/docs-v001/records/documentation/importDocumentationPageData
 * @owner import
 * @layer data
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
 *  @description Generated Nodics framework documentation pages. */
module.exports = {
  "record0": {
    "code": "nodicsDocsPagedataImportExportMigration",
    "name": "Data Import, Export, and Migration",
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
        "target": "nodicsDocsComponentdataImportExportMigration",
        "slot": "article",
        "index": 10,
        "active": true
      }
    ],
    "active": true
  },
  "record1": {
    "code": "nodicsDocsPagedataImportExportProviderGuides",
    "name": "Import and Export Provider Guides",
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
        "target": "nodicsDocsComponentdataImportExportProviderGuides",
        "slot": "article",
        "index": 10,
        "active": true
      }
    ],
    "active": true
  }
};
