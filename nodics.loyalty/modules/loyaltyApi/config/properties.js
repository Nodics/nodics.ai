/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module loyaltyApi/config/properties
 * @description Reserves Loyalty API configuration.
 * @layer config
 * @owner loyaltyApi
 * @override Extend the required settings in the customer module or deployment layer that consumes them. The loyaltyApi defaults remain the base.
 * @property {Object} apiExposure Defines route categories for loyaltyApi. The router checks exposure separately from caller permissions.
 */
module.exports = {
  apiExposure: {
    categories: {
      loyaltyAdministration: { enabled: true },
      loyaltyAuction: { enabled: true },
      loyaltyParticipation: { enabled: true },
      loyaltyInternal: {
        enabled: true,
      },
    },
  },
};
