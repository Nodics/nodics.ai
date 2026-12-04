/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module profile/data/init-v001/headers/identity/profileTransferNotificationPermissionHeader
 * @description Explicit private source permission definition only, without runtime grants.
 * @owner profile
 * @layer data
 * @override Extend the Transfer notification source permission dataset through its owner’s Init release and keep its PLATFORM destination.
 */
module.exports = { profile: { profileTransferNotificationPermission: { options: {
  enabled: true, schemaName: "permission", operation: "ensureReferenceAll",
  dataFilePrefix: "profileTransferNotificationPermissionData", userGroups: ["adminGroup"],
  ...(typeof CONFIG !== "undefined" ? { tenants: [CONFIG.get("defaultTenant")] } : {})
}, query: { code: "$code" } } } };
