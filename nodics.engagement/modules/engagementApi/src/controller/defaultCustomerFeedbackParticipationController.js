/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';
/**
 * @module engagementApi/controller/DefaultCustomerFeedbackParticipationController
 * @description Delegate only the authenticated operation to its local domain owner.
 * @owner engagementApi
 * @layer controller
 * @override Keep read and write separate and require the expected receiver revision.
 */
module.exports = {
    /** Dispatch the route's fixed read or change intent to its local owner. */
    handle: function (request, change, callback) {
        const result = SERVICE.DefaultEngagementCapabilityActivationService.manageParticipation(request, 'customerFeedback', change).then(data => ({ data }));
        return callback ? result.then(value => callback(null, value), callback) : result;
    },
    /** Inspect the current setting. */
    read: function (request, callback) { return this.handle(request, false, callback); },
    /** Apply the reviewed change. */
    change: function (request, callback) { return this.handle(request, true, callback); },
};
