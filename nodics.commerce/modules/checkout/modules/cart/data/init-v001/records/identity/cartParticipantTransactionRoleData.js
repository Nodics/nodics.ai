/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
"use strict";
/**
 * @module cart/data/init-v001/records/identity/cartParticipantTransactionRoleData
 * @description Exact parent-free Enterprise participant definition; assigns nobody.
 * @owner cart
 * @layer data
 * @override A separately reviewed owner release can supply replacement records for this selection and its original destination.
 */
module.exports = {
  "COMMERCE_OWN_CART_PARTICIPANT": {
    "code": "COMMERCE_OWN_CART_PARTICIPANT",
    "name": "cart Enterprise participant",
    "label": "cart Enterprise participant",
    "description": "Explicit participant authority with original signed Enterprise scope and owner admission.",
    "active": true,
    "groupCodes": [
      "commerceOwnCartParticipantUserGroup"
    ],
    "scopeType": "ENTERPRISE",
    "delegable": true,
    "assignmentPermissions": [],
    "ownerModule": "cart"
  }
};
