/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.loyalty/test/loyaltyGeneratedRuntimeContract.test
 * @description Checks generated Loyalty reads and writes against the actual registered schemas.
 * @layer test
 * @owner nodics.loyalty
 * @override Extend the nodics.loyalty test fixtures and expectations when this owner contract changes.
 */
'use strict';
const test = require('node:test');
const verify = require('../../nodics.foundation/modules/nTooling/test/helpers/generatedRuntime.cjs');

test('Loyalty schemas materialize governed generated get/save services independently', () => {
    const approvalSchema = require('../../nodics.foundation/modules/nAuth/src/schemas/schemas').default.runtimeReceiverApprovalRecord;
    verify({ moduleRoots: ['nodics.loyalty'], activeModules: ['nodics.loyalty'], role: 'LOYALTY',
        schemas: {
            loyaltyCore: { loyaltyOperationPolicy: true }, loyaltyProgram: { loyaltyProgram: true },
            loyaltyRewardType: { loyaltyRewardType: true }, loyaltyWallet: { loyaltyWallet: true, loyaltyWalletRewardBalance: true, loyaltyWalletRuntimeReceiverApproval: false, loyaltySampleCreditApprovalRecord: false },
            loyaltyLedger: { rewardLedgerEntry: true }, loyaltyReservation: { rewardReservation: true, rewardReservationDecision: false },
            loyaltyRedemption: { rewardRedemption: true },
        },
        scopedJournalSchemas: ['loyaltyWallet.loyaltySampleCreditApprovalRecord'],
        expectedDefinitions: { loyaltyWallet: { loyaltyWalletRuntimeReceiverApproval: approvalSchema.definition } },
        entities: { SERVICE: ['DefaultLoyaltyAmountService', 'DefaultLoyaltyWalletOwnerService',
            'DefaultLoyaltyLedgerPostingService', 'DefaultLoyaltyRewardOperationService', 'DefaultLoyaltyReservationDecisionService'],
        FACADE: ['DefaultLoyaltyInternalFacade'], CONTROLLER: ['DefaultLoyaltyInternalController'] },
    });
});
