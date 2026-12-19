/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module bidding/controller/DefaultBiddingReviewSettingsController
 * @description Review exact Bidding choices with their owner and signed operator.
 * @owner bidding
 * @layer controller
 * @override Preserve native access, role, receiver, and the original operation permission.
 */
module.exports = {
    /** Review store bidding terms on this receiver. */
    bids: function (request, callback) {
        SERVICE.DefaultLoggerService.assertSensitiveRequest(request);
        request.httpResponse?.setHeader?.('Cache-Control', 'no-store');
        const result = SERVICE.DefaultBiddingStorePolicyService.reviewStore(request, 'bids').then(data => ({ data }));
        return callback ? result.then(value => callback(null, value), callback) : result;
    },
};
