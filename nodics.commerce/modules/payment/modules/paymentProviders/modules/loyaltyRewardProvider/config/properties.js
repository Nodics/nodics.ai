/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module loyaltyRewardProvider/config/properties
 * @description Defines Commerce payment-provider defaults for Loyalty reward payment integration.
 * @layer config
 * @owner loyaltyRewardProvider
 * @override Extend the required settings in the customer module or deployment layer that consumes them. The loyaltyRewardProvider defaults remain the base.
 * @property {Object} tooling Registers commands supplied by this module for the Nodics CLI.
 * @property {Object} commerce Contributes payment methods and provider selection for checkout.
 * @property {Object} loyaltyRewardProvider Routes reward reservations and auction decisions to the responsible Profile and Loyalty services.
 */
module.exports = {
    tooling: {
        commands: {
            'acceptance:loyalty-reward-checkout': {
                acceptanceContract: true,
                projectHome: true,
                handler: '@nTooling/node-script',
                script: 'src/service/acceptance/defaultLoyaltyRewardCheckoutAcceptanceService.mjs'
            }
        }
    },
    commerce: {
        payment: {
            providerBindings: {
                'loyalty-reward-points': {
                    serviceName: 'DefaultLoyaltyRewardPaymentProviderService',
                    methods: ['LOYALTY_REWARD'],
                    operations: ['AUTHORIZE', 'CAPTURE', 'VOID', 'REFUND']
                }
            }
        }
    },
    loyaltyRewardProvider: {
        reservationDecisionPaths: { cancel: '/reward-reservation-decisions/cancel', inspect: '/reward-reservation-decisions/inspect', reconcile: '/reward-reservation-decisions/reconcile' },
        auctionPaths: { inspect: '/auction-funds/inspect', capture: '/auction-funds/capture', release: '/auction-funds/release' },
        enabled: true,
        profileTarget: { moduleName: 'profile', apiVersion: 'v0', targetAuthority: { publication: 'OPERATIONAL' }, timeoutMs: 3000, maxAttempts: 1 },
        loyaltyTarget: {
            moduleName: 'loyaltyApi',
            connectionType: 'abstract',
            apiVersion: 'v0',
            targetAuthority: { publication: 'OPERATIONAL' },
            timeoutMs: 3000,
            maxAttempts: 2
        }
    }
};
