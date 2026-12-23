/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module loyaltyReservation/config/properties @description Defines default reservation policy for reward holds. @layer config @owner loyaltyReservation @override Project layers may shorten or lengthen holds.
 * @property {Object} schemaPolicies Supplies named loyaltyReservation policy fragments that nDatabase merges before schema inheritance.
 * @property {Object} loyalty Contributes reward amount, eligibility, reservation or wallet rules to loyalty operations.
 * @property {Object} dataResetProvider Lists loyaltyReservation resources for an explicitly authorized reset. This inventory cannot enable reset.
 */
module.exports = {
  schemaPolicies: {
    loyaltyReservation: {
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
    reservations: {
      ttlSeconds: 900,
    },
  },
  dataResetProvider: {
    contributions: {
      loyaltyReservation: {
        serviceNames: {
          DefaultRewardReservationService: true,
          DefaultRewardReservationDecisionService: true,
        },
      },
    },
  },
};
