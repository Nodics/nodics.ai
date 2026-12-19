/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module locationMap/controller/DefaultLocationMapReviewSettingsController
 * @description Review exact LocationMap choices with their owner and signed operator.
 * @owner locationMap
 * @layer controller
 * @override Preserve native access, role, receiver, and the original operation permission.
 */
module.exports = {
    /** Review public maps on this receiver. */
    surface: function (request, callback) {
        SERVICE.DefaultLoggerService.assertSensitiveRequest(request);
        request.httpResponse?.setHeader?.('Cache-Control', 'no-store');
        const result = SERVICE.DefaultLocationMapConfigurationOperationService.reviewSurface(request, 'surface').then(data => ({ data }));
        return callback ? result.then(value => callback(null, value), callback) : result;
    },
};
