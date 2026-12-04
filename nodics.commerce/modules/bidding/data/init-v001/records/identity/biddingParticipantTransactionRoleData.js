/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
"use strict";
/**
 * @module bidding/data/init-v001/records/identity/biddingParticipantTransactionRoleData
 * @description Exact parent-free Enterprise participant definition; assigns nobody.
 * @owner bidding
 * @layer data
 * @override A separately reviewed owner release can supply replacement records for this selection and its original destination.
 */
module.exports = {
  "COMMERCE_BID_PARTICIPANT": {
    "code": "COMMERCE_BID_PARTICIPANT",
    "name": "bidding Enterprise participant",
    "label": "bidding Enterprise participant",
    "description": "Explicit participant authority with original signed Enterprise scope and owner admission.",
    "active": true,
    "groupCodes": [
      "commerceBidParticipantUserGroup"
    ],
    "scopeType": "ENTERPRISE",
    "delegable": true,
    "assignmentPermissions": [],
    "ownerModule": "bidding"
  }
};
