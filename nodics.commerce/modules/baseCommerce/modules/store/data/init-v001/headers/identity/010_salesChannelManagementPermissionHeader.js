/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
"use strict";

/**
 * @module store/data/init-v001/headers/identity/010_salesChannelManagementPermissionHeader
 * @description Ensures the Store-owned Sales Channel management permission.
 * @owner store
 * @layer data
 * @override Extend the Sales Channel management permission dataset through its owner’s Init release and keep its PLATFORM destination.
 */
const tenant = (typeof CONFIG !== "undefined" && CONFIG.get("defaultTenant")) || "default";
module.exports = { profile: { salesChannelManagementPermission: {
  options: { enabled: true, schemaName: "permission", operation: "ensureReferenceAll",
    dataFilePrefix: "salesChannelManagementPermissionData", userGroups: ["adminGroup"], tenants: [tenant] },
  query: { code: "$code" },
} } };
