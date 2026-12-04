/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module order/data/specialAccessGroups @description Defines advanced owner responsibilities; Profile retains authority and existing records on replay. @owner order @layer data
 * @override Select a separately reviewed order release to change the destination or import operation.
 */
module.exports = {
  "profile": {
    "orderSpecialAccessGroup": {
      "options": {
        "enabled": true,
        "schemaName": "userGroup",
        "operation": "ensureReferenceAll",
        "dataFilePrefix": "orderSpecialAccessGroupData",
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
