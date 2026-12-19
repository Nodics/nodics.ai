/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";
/**
 * @module circa.ewaste/data/sample-v001/network-operators/records/circaNetworkOperatorData.js
 * @description Provides a collection network employee without passwords or automatic authority.
 * @layer data
 * @owner circa.ewaste
 * @override Supply explicit operator personas through Profile import. Scope is assigned separately in Axis.
 */
module.exports = {
  "record0": {
    "code": "circa-network-operator",
    "loginId": "network-operator@circa.local",
    "name": {
      "firstName": "Circa",
      "lastName": "Network operator"
    },
    "principalType": "human",
    "userGroups": [
      "wasteCentreOperatorUserGroup"
    ],
    "active": true,
    "metadata": {
      "sample": true,
      "applicationCode": "CIRCA_EWASTE"
    }
  }
};
