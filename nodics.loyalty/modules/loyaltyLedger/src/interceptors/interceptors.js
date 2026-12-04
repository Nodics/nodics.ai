/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module loyaltyLedger/interceptors/interceptors
 * @description Enforces append-only reward ledger history in generated persistence operations.
 * @layer interceptor
 * @owner loyaltyLedger
 * @override Preserve immutable posting and the privately admitted nSystem reset.
 */
module.exports = Object.fromEntries([
    ['preSave', 'guardSave'], ['preUpdate', 'guardUpdate'], ['preRemove', 'guardRemove'],
].map(([trigger, guard]) => ['rewardLedgerEntry_' + trigger, {
    type: 'schema', item: 'rewardLedgerEntry', trigger, active: true, index: -80,
    handler: 'DefaultLoyaltyLedgerPostingService.' + guard,
}]));
