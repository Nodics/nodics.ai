/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module loyaltyRewardType/config/properties
 * @description Defines loyaltyRewardType schema access policy.
 * @layer config
 * @owner loyaltyRewardType
 * @override Extend the required settings in the customer module or deployment layer that consumes them. The loyaltyRewardType defaults remain the base.
 * @property {Object} schemaPolicies Supplies named loyaltyRewardType policy fragments that nDatabase merges before schema inheritance.
 * @property {Object} dataResetProvider Lists loyaltyRewardType resources for an explicitly authorized reset. This inventory cannot enable reset.
 */
module.exports = {
  schemaPolicies: {
    loyaltyRewardType: {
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
      loyaltyRewardType: {
        serviceNames: {
          DefaultLoyaltyRewardTypeService: true,
        },
      },
    },
  },
};
