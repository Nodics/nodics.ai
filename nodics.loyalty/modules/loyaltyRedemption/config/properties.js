/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module loyaltyRedemption/config/properties
 * @description Defines loyaltyRedemption schema access policy.
 * @layer config
 * @owner loyaltyRedemption
 * @override Extend the required settings in the customer module or deployment layer that consumes them. The loyaltyRedemption defaults remain the base.
 */
module.exports = {
  schemaPolicies: {
    loyaltyRedemption: {
      operational: {
        accessGroups: {
          adminGroup: 10,
          serviceAccountUserGroup: 10,
          employeeUserGroup: 10,
        },
      },
    },
  },
  dataResetProvider: {
    contributions: {
      loyaltyRedemption: {
        serviceNames: {
          DefaultRewardRedemptionService: true,
        },
      },
    },
  },
};
