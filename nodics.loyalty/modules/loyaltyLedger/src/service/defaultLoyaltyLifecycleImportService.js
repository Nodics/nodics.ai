/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module loyaltyLedger/service/defaultLoyaltyLifecycleImportService
 * @description Contributes this owner’s existing release header and source rows for exact replay.
 * @layer service
 * @owner loyaltyLedger
 * @override Preserve owner source identity, exact replay and all receiver authorization gates.
 */
const owner = require('../../../loyaltyCore/src/service/defaultLoyaltyLifecycleImportService');

module.exports = {
    ...owner,
    lifecycleSamples: { loyaltyLedger: {
        loyaltyLedgerLifecycleData: () => ({
            definition: require('../../data/sample-v001/headers/loyalty/loyaltyLedgerLifecycleHeader').loyaltyLedger.loyaltyLedgerLifecycleData,
            rows: require('../../data/sample-v001/records/loyalty/loyaltyLedgerLifecycleData'),
        }),
    } },
};
