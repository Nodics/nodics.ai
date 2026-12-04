/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module loyaltyWallet/data/init-v001/records/identity/loyaltyParticipantUserGroupData
 * @description Owns the customer group for reward transfers and partner conversions.
 * @owner loyaltyWallet
 * @layer data
 * @override A separately reviewed owner release can supply replacement records for this selection and its original destination.
 */
module.exports = {
  loyaltyParticipantCustomerUserGroup: {
    code: "loyaltyParticipantCustomerUserGroup",
    name: "Loyalty participant customer",
    active: true,
    parentGroups: ["customerUserGroup"],
    permissions: [
      "loyalty.rewards.transfer",
      "loyalty.partnerConversion.read",
      "loyalty.partnerConversion.execute",
    ],
  },
};
