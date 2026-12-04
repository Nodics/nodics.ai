/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";
/**
 * @module digitalCore/data/init-v001/headers/identity/020_digitalCoreParticipantReadRoleHeader
 * @description Inserts missing Profile definitions while preserving existing governed records.
 * @owner digitalCore
 * @layer data
 * @override A separately reviewed import header may vary these bindings under the owning release and its original destination.
 */
const authorityTenant =
  (typeof CONFIG !== "undefined" && CONFIG.get("defaultTenant")) || "default";
module.exports = {
  profile: {
    digitalCoreParticipantReadRole: {
      options: {
        enabled: true,
        schemaName: "enterpriseRole",
        operation: "ensureReferenceAll",
        dataFilePrefix: "digitalCoreParticipantReadRoleData",
        userGroups: ["adminGroup"],
        tenants: [authorityTenant],
      },
      query: { code: "$code" },
    },
  },
};
