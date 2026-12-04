/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module locationProjection/data/docs-v001/records/documentation/locationProjectionDocumentationPageData
 * @owner locationProjection
 * @layer data
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
 *  @description Canonical module-owned documentation CMS component records. */
module.exports = {
  "nodicsDocsPagelocationMarkerProjectionBoundary": {
    "code": "nodicsDocsPagelocationMarkerProjectionBoundary",
    "name": "Location Marker Projection Boundary",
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
        "target": "nodicsDocsComponentlocationMarkerProjectionBoundary",
        "slot": "article",
        "index": 10,
        "active": true
      }
    ],
    "active": true
  }
};
