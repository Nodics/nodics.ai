/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";
/**
 * @module bidding/data/init-v001/headers/jobs/biddingAuctionCloseJobHeader
 * @description Contributes an inactive definition to the existing Cron owner only on explicit installation.
 * @owner bidding
 * @layer data
 * @override Extend the Inactive auction close schedule dataset through its owner’s Init release and keep its CRON destination.
 */
module.exports = { cronjob: { biddingAuctionCloseJob: {
  options: { enabled: true, schemaName: 'cronJob', operation: 'saveAll', dataFilePrefix: 'biddingAuctionCloseJobData' },
  query: { code: '$code' },
} } };
