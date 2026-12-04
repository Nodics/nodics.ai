/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
"use strict";

/**
 * @module store/data/init-v001/records/identity/salesChannelManagementPermissionData
 * @description Registers the unassigned Sales Channel management permission.
 * @owner store
 * @layer data
 * @override Extend the Sales Channel management permission dataset through its owner’s Init release and keep its PLATFORM destination.
 */
module.exports = { record0: {
  code: "commerce.salesChannel.manage", name: "commerce.salesChannel.manage",
  active: true, ownerModule: "store",
} };
