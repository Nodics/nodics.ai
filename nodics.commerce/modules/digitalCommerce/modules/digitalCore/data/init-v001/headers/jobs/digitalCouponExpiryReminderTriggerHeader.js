/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
"use strict";
/**
 * @module digitalCore/data/init-v001/headers/jobs/digitalCouponExpiryReminderTriggerHeader
 * @description Routes selected reminder data to its runtime owner.
 * @owner digitalCore
 * @layer data
 * @override Extend the Coupon expiry reminder trigger dataset through its owner’s Init release and keep its PROCESS destination.
 */
module.exports = {
  "workflow": {
    "digitalCouponExpiryReminderTrigger": {
      "options": {
        "enabled": true,
        "schemaName": "processTrigger",
        "operation": "saveAll",
        "insertOnly": true,
        "dataFilePrefix": "digitalCouponExpiryReminderTriggerData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
