/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module loyaltyRewardPayment/config/properties
 * @description Defines Commerce payment-method defaults for paying with Loyalty reward balances.
 * @layer config
 * @owner loyaltyRewardPayment
 * @override Extend the required settings in the customer module or deployment layer that consumes them. The loyaltyRewardPayment defaults remain the base.
 * @property {Object} loyaltyRewardPayment Sets the reward program and reward type used for loyalty payments.
 */
module.exports = { loyaltyRewardPayment: { enabled: true, defaultProgramCode: 'default', defaultRewardTypeCode: 'points' } };
