/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";
/**
 * @module circa.ewaste/data/sample-v001/network-operators/headers/circaNetworkOperatorHeader.js
 * @description Selects Profile private enrollment for the optional network operator persona.
 * @layer data
 * @owner circa.ewaste
 * @override Supply explicit operator personas through Profile import. Scope is assigned separately in Axis.
 */
module.exports = {
  "profile": {
    "circaNetworkOperatorData": {
      "options": {
        "enabled": true,
        "schemaName": "employee",
        "operation": "ensurePrivateSampleActors",
        "dataFilePrefix": "circaNetworkOperatorData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
