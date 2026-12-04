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
 * @module digitalCore/data/init-v001/records/jobs/digitalGiftExpiryJobData
 * @description Governed inactive reference schedule for original gift expiry and interrupted-release recovery.
 * @owner digitalCore
 * @layer data
 * @override Extend the Inactive gift expiry schedule dataset through its owner’s Init release and keep its CRON destination.
 */
module.exports = { record1: {
  code: "digitalGiftExpiryJob", name: "Gift expiry and release recovery",
  active: false, runOnInit: false, runOnNode: "node0", logResult: true,
  jobDetail: { startNode: "DefaultDigitalGiftExpirySchedulerService.sweep" },
  trigger: { expression: "0 * * * * *" }, start: new Date("2026-01-01T00:00:00.000Z"),
  priority: 900, status: "NEW", state: "NEW",
} };
