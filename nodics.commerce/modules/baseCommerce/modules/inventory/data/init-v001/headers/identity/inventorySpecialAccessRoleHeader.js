/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module inventory/data/init-v001/headers/identity/inventorySpecialAccessRoleHeader
 * @description Defines advanced owner responsibilities; Profile retains authority and existing records on replay.
 * @owner inventory
 * @layer data
 * @override A separately reviewed import header may vary these bindings under the owning release and its original destination.
 */
const authorityTenant = (typeof CONFIG !== "undefined" && CONFIG.get("defaultTenant")) || "default";
module.exports = {
  "profile": {
    "inventorySpecialAccessRole": {
      "options": {
        "enabled": true,
        "schemaName": "enterpriseRole",
        "operation": "ensureReferenceAll",
        "dataFilePrefix": "inventorySpecialAccessRoleData",
        "userGroups": [
          "adminGroup"
        ]
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
module.exports.profile.inventorySpecialAccessRole.options.tenants = [authorityTenant];
