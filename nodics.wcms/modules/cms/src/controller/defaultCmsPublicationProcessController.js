/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cms/controller/DefaultCmsPublicationProcessController
 * @description Maps the authenticated Process decision callback to the Staged CMS publication authority.
 * @layer controller
 * @owner cms
 * @override A later active module can extend DefaultCmsPublicationProcessController through the controller loader using the same artifact name.
 */
module.exports = {
    /** Returns a private review projection without running a decision or authoring command. */
    review: function (request, callback) {
        request.httpResponse?.setHeader('Cache-Control', 'no-store');
        let promise = SERVICE.DefaultCmsPublicationReviewService.inspect(request);
        if (!callback) return promise;
        return promise.then(result => callback(null, { code: 'SUC_CMS_00000', result }), callback);
    },
    /** Executes the documented bounded module operation. */
    applyDecision: function (request, callback) {
        request.publicationDecision = request.httpRequest && request.httpRequest.body || request.publicationDecision || {};
        request.correlationId = request.publicationDecision.correlationId || request.correlationId || request.requestId;
        let promise = SERVICE.DefaultCmsPublicationWorkflowCallbackService.applyDecision(request);
        if (!callback) return promise;
        return promise.then(result => callback(null, { code: 'SUC_CMS_00000', result: result }), callback);
    }
};
