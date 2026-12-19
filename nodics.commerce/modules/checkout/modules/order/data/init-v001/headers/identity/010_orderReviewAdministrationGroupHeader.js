/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";

/** @module order/data/init-v001/orderReviewAdministrationGroupHeader @description Selects Profile's insert-only group seed operation. @layer data @owner order
 * @override Select a separately reviewed order release to change the destination or import operation.
 */
module.exports = {
  profile: {
    orderReviewAdministrationGroup: {
      options: {
        enabled: true,
        schemaName: "userGroup",
        operation: "ensureReferenceAll",
        dataFilePrefix: "orderReviewAdministrationGroupData",
        userGroups: ["adminGroup"],
      },
      query: { code: "$code" },
    },
  },
};
