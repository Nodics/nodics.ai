/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";

/** @module order/data/init-v001/orderReviewAdministrationGroupData @description Defines the exact Order review operator permissions. @layer data @owner order
 * @override Select a separately reviewed order release to change the authored values while preserving previous installation receipts.
 */
module.exports = {
  record0: {
    code: "orderReviewAdministrationUserGroup",
    name: "Order Review Administrator",
    active: true,
    permissions: ["commerce.dispute.review", "commerce.refund.execute", "import.sample.run"],
  },
};
