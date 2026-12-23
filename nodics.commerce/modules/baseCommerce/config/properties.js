/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module baseCommerce/config/properties
 * @description Selects the standard Base Commerce Staged publication receivers.
 * @layer config
 * @owner baseCommerce
 * @override Extend the required settings in the customer module or deployment layer that consumes them. The baseCommerce defaults remain the base.
 * @property {Object} apiExposure Defines route categories for baseCommerce. The router checks exposure separately from caller permissions.
 */
module.exports = {
  apiExposure: {
    categories: {
      $config: "context",
      name: "publication",
      cases: {
        STAGED: {
          productPublicationSource: { receiverSelected: true },
          pricingPublicationAuthoring: { receiverSelected: true },
          taxPublicationAuthoring: { receiverSelected: true },
          inventoryPublicationAuthoring: { receiverSelected: true },
          promotionPublicationAuthoring: { receiverSelected: true },
        },
        ONLINE: {},
        OPERATIONAL: {},
      },
    },
  },
};
