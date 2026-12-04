/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module order/data/init-v001/headers/identity/orderRefundExceptionApprovalPermissionHeader
 * @description Creates the Order-owned approval permission without assigning it.
 * @owner order
 * @layer data
 * @override Extend the Order refund exception approval permission dataset through its owner’s Init release and keep its PLATFORM destination.
 */
const authorityTenant = (typeof CONFIG !== "undefined" && CONFIG.get("defaultTenant")) || "default";
module.exports = {
  profile: {
    orderRefundExceptionApprovalPermission: {
      options: {
        enabled: true,
        schemaName: "permission",
        operation: "ensureReferenceAll",
        dataFilePrefix: "orderRefundExceptionApprovalPermissionData",
        userGroups: ["adminGroup"],
        tenants: [authorityTenant],
      },
      query: { code: "$code" },
    },
  },
};
