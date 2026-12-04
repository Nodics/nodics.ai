/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module loyaltyLedger/data/sample-v001/headers/loyalty/loyaltyLedgerLifecycleHeader
 * @description Imports local sample reward ledger entries.
 * @owner loyaltyLedger
 * @layer data
 * @override Extend the Loyalty Ledger Lifecycle Sample dataset through its owner’s Sample release and keep its LOYALTY destination.
 */
const entry = (schemaName, dataFilePrefix) => ({
    options: { enabled: true, schemaName, operation: 'saveAll', dataFilePrefix },
    query: { code: '$code' }
});

module.exports = {
    loyaltyLedger: {
        loyaltyLedgerLifecycleData: entry('rewardLedgerEntry', 'loyaltyLedgerLifecycleData')
    }
};
