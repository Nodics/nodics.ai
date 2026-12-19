/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module commsApi/controller/defaultCommsApiReviewSettingsController
 * @owner commsApi
 * @layer controller
 * @description Expose signed inspection and confirmation through the owner.
 * @override Keep existing actor, revision, owner and scope checks.
 */
module.exports = {
    /** Return only the reviewed selection, with caching disabled. */
    templates: function (request, callback) {
        request.httpResponse?.setHeader?.('Cache-Control', 'no-store');
        const result = SERVICE.DefaultCommunicationTemplateReviewService.templates(request).then(data => ({ data }));
        return callback ? result.then(value => callback(null, value), callback) : result;
    },
};
