/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module loyaltyCore/config/properties @description Provides shared Loyalty defaults. @layer config @owner loyaltyCore @override Later active modules may refine defaults through configuration layering.
 * @property {Object} schemaPolicies Supplies named loyaltyCore policy fragments that nDatabase merges before schema inheritance.
 * @property {Object} loyalty Contributes reward amount, eligibility, reservation or wallet rules to loyalty operations.
 * @property {Object} dataResetProvider Lists loyaltyCore resources for an explicitly authorized reset. This inventory cannot enable reset.
 */
module.exports = {
  schemaPolicies: {
    loyaltyCore: {
      operational: {
        accessGroups: {
          adminGroup: 10,
          serviceAccountUserGroup: 10,
          employeeUserGroup: 10,
        },
      },
    },
  },
  loyalty: {
    amount: {
      scale: 2,
    },
  },
  dataResetProvider: {
    contributions: {
      loyaltyCore: {
        serviceNames: {
          DefaultLoyaltyOperationPolicyService: true,
        },
      },
    },
  },
};
