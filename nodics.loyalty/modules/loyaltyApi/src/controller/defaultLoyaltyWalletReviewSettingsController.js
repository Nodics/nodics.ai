/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module loyaltyApi/controller/DefaultLoyaltyWalletReviewSettingsController
 * @description Review exact LoyaltyWallet choices with their owner and signed operator.
 * @owner loyaltyApi
 * @layer controller
 * @override Preserve native access, role, receiver, and the original operation permission.
 */
module.exports = {
    /** Review sample wallet credits on this receiver. */
    credit: function (request, callback) {
        SERVICE.DefaultLoggerService.assertSensitiveRequest(request);
        request.httpResponse?.setHeader?.('Cache-Control', 'no-store');
        const result = SERVICE.DefaultLoyaltySampleCreditApprovalService.reviewCredit(request, 'credit').then(data => ({ data }));
        return callback ? result.then(value => callback(null, value), callback) : result;
    },
};
