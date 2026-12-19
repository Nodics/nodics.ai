/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";

/** @module order/data/init-v001/orderReviewAdministrationRoleHeader @description Seeds the reviewed role only in Profile's existing authority tenant. @layer data @owner order
 * @override Select a separately reviewed order release to change the destination or import operation.
 */
const authorityTenant = (typeof CONFIG !== "undefined" && CONFIG.get("defaultTenant")) || "default";

module.exports = {
  profile: {
    orderReviewAdministrationRole: {
      options: {
        enabled: true,
        schemaName: "enterpriseRole",
        operation: "ensureReferenceAll",
        dataFilePrefix: "orderReviewAdministrationRoleData",
        userGroups: ["adminGroup"],
        tenants: [authorityTenant],
      },
      query: { code: "$code" },
    },
  },
};
