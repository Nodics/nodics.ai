/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module loyaltyApi/controller/DefaultLoyaltyWalletDelegationController
 * @description Review one signed owner delegation without accepting receiver or service coordinates.
 * @owner loyaltyApi
 * @layer controller
 * @override Preserve current operator and owner checks for preview, change and withdrawal.
 */
module.exports = {
    /** Dispatch only this owner's operations and complete the HTTP callback once. */
    review: function (request, callback) {
        const result = SERVICE.DefaultRuntimeDelegationService.review(request, 'loyaltyWallet').then(data => ({ data }));
        return callback ? result.then(value => callback(null, value), callback) : result;
    },
};
