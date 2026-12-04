/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";
/**
 * @module loyaltyWallet/data/init-v001/records/identity/loyaltyWalletParticipantReadRoleData
 * @description Defines an Enterprise-scoped reader role; installation assigns nobody.
 * @owner loyaltyWallet
 * @layer data
 * @override A separately reviewed owner release can supply replacement records for this selection and its original destination.
 */
module.exports = {
  LOYALTY_WALLET_READER: {
    code: "LOYALTY_WALLET_READER",
    name: "Enterprise wallet reader",
    label: "Enterprise wallet reader",
    description:
      "Reads only the currently authorized Enterprise owner's evidence; no mutation or provisioning authority.",
    active: true,
    groupCodes: ["loyaltyWalletReaderUserGroup"],
    scopeType: "ENTERPRISE",
    delegable: true,
    assignmentPermissions: [],
    ownerModule: "loyaltyWallet",
  },
};
