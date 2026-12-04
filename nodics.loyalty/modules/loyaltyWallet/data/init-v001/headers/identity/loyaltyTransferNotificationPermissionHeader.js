/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module loyaltyWallet/data/init-v001/headers/identity/loyaltyTransferNotificationPermissionHeader
 * @description Explicit private source permission definition only, without runtime grants.
 * @owner loyaltyWallet
 * @layer data
 * @override Extend the Transfer notification source permission dataset through its owner’s Init release and keep its PLATFORM destination.
 */
module.exports = { profile: { loyaltyTransferNotificationPermission: { options: {
  enabled: true, schemaName: "permission", operation: "ensureReferenceAll",
  dataFilePrefix: "loyaltyTransferNotificationPermissionData", userGroups: ["adminGroup"],
  ...(typeof CONFIG !== "undefined" ? { tenants: [CONFIG.get("defaultTenant")] } : {})
}, query: { code: "$code" } } } };
