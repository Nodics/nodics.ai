/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
"use strict";
/**
 * @module bidding/data/init-v001/records/identity/biddingParticipantTransactionGroupData
 * @description Exact parent-free Enterprise participant definition; assigns nobody.
 * @owner bidding
 * @layer data
 * @override A separately reviewed owner release can supply replacement records for this selection and its original destination.
 */
module.exports = {
  "commerceBidParticipantUserGroup": {
    "code": "commerceBidParticipantUserGroup",
    "name": "bidding Enterprise participant",
    "active": true,
    "parentGroups": [],
    "permissions": [
      "commerce.bid.participate"
    ]
  }
};
