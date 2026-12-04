/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module loyaltyWallet/service/defaultLoyaltyLifecycleImportService
 * @description Contributes this owner’s existing release header and source rows for exact replay.
 * @layer service
 * @owner loyaltyWallet
 * @override Preserve owner source identity, exact replay and all receiver authorization gates.
 */
const owner = require('../../../loyaltyCore/src/service/defaultLoyaltyLifecycleImportService');

module.exports = {
    ...owner,
    lifecycleSamples: { loyaltyWallet: {
        loyaltyWalletLifecycleData: () => ({
            definition: require('../../data/sample-v001/headers/loyalty/loyaltyWalletLifecycleHeader').loyaltyWallet.loyaltyWalletLifecycleData,
            rows: require('../../data/sample-v001/records/loyalty/loyaltyWalletLifecycleData'),
        }),
        loyaltyWalletRewardBalanceLifecycleData: () => ({
            definition: require('../../data/sample-v001/headers/loyalty/loyaltyWalletLifecycleHeader').loyaltyWallet.loyaltyWalletRewardBalanceLifecycleData,
            rows: require('../../data/sample-v001/records/loyalty/loyaltyWalletRewardBalanceLifecycleData'),
        }),
    } },
};
