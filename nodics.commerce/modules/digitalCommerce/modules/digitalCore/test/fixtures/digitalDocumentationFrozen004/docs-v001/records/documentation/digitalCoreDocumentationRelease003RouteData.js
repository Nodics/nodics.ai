/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module digitalCore/test/fixtures/digitalDocumentationFrozen004/docs-v001/records/documentation/digitalCoreDocumentationRelease003RouteData
 * @description Preserves the canonical CMS route and page relationships used by the archived content pack.
 * @owner digitalCore
 * @layer test
 * @override Use a successor fixture to review changed content. Preserve the exact historical member for checksum replay.
 */
/** @description Canonical digitalCore documentation CMS records; business setup remains independently selectable. */
module.exports = {
  "bundleGuide0": {
    "code": "nodicsDocsRoutedigitalBundleHoldingsGifts",
    "site": "nodicsDocumentationSite",
    "path": "/docs/framework/digital-bundle-holdings-gifts",
    "locale": "en",
    "channel": "web",
    "page": "nodicsDocsPagedigitalBundleHoldingsGifts",
    "routeType": "PAGE",
    "deliveryState": "DRAFT",
    "accessMode": "PUBLIC",
    "active": false
  },
  "record0": {
    "code": "nodicsDocsRoutedigitalPurchaseDeliveryReveal",
    "site": "nodicsDocumentationSite",
    "path": "/docs/framework/digital-purchase-delivery-reveal",
    "locale": "en",
    "channel": "web",
    "page": "nodicsDocsPagedigitalPurchaseDeliveryReveal",
    "routeType": "PAGE",
    "deliveryState": "DRAFT",
    "accessMode": "PUBLIC",
    "active": true
  }
};
