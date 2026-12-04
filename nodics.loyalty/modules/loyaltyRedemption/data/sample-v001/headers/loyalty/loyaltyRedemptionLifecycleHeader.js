/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module loyaltyRedemption/data/sample-v001/headers/loyalty/loyaltyRedemptionLifecycleHeader
 * @description Imports local sample reward redemption evidence.
 * @owner loyaltyRedemption
 * @layer data
 * @override Extend the Loyalty Redemption Lifecycle Sample dataset through its owner’s Sample release and keep its LOYALTY destination.
 */
const entry = (schemaName, dataFilePrefix) => ({
    options: { enabled: true, schemaName, operation: 'saveAll', dataFilePrefix },
    query: { code: '$code' }
});

module.exports = {
    loyaltyRedemption: {
        loyaltyRedemptionLifecycleData: entry('rewardRedemption', 'loyaltyRedemptionLifecycleData')
    }
};
