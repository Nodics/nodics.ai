/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";

/** @module order/data/init-v001/orderReviewAdministrationRoleData @description Defines the responsibility used by Profile's reviewed operator assignment. @layer data @owner order
 * @override Select a separately reviewed order release to change the authored values while preserving previous installation receipts.
 */
module.exports = {
  record0: {
    code: "ORDER_REVIEW_ADMINISTRATION",
    name: "Order Review Administrator",
    label: "Order Review Administrator",
    active: true,
    description: "Reviews Store disputes and refunds with an existing signed administrator.",
    groupCodes: ["orderReviewAdministrationUserGroup"],
    scopeType: "ENTERPRISE",
    delegable: true,
    assignmentPermissions: ["identity.migration.apply"],
    ownerModule: "order",
  },
};
