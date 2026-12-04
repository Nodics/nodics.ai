/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module nodics.docs/test/fixtures/historicalOwnerReleases/nodics.commerce/modules/baseCommerce/modules/promotion/data/docs-v002/records/documentation/promotionDocumentationRelease003PageData
 * @layer test
 * @owner nodics.docs
 * @override Add new reviewed data in a successor fixture and retain this historical source for exact replay.
 *  @description Canonical promotion documentation CMS records; business setup remains independently selectable. */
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
