/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module promotion/test/fixtures/promotionDocumentationFrozen005/docs-v001/records/documentation/promotionDocumentationRelease003PageData
 * @description Preserves original CMS pages and their component relationships for exact historical replay.
 * @owner promotion
 * @layer test
 * @override Use a successor fixture to review changed content. Preserve the exact historical member for checksum replay.
 */
/** @description Canonical promotion documentation CMS records; business setup remains independently selectable. */
module.exports = {
  "record0": {
    "code": "nodicsDocsPagepromotionCampaignsCouponIssuance",
    "name": "Promotion Campaigns and Secure Coupon Issuance",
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
        "target": "nodicsDocsComponentpromotionCampaignsCouponIssuance",
        "slot": "article",
        "index": 10,
        "active": true
      }
    ],
    "active": true
  }
};
