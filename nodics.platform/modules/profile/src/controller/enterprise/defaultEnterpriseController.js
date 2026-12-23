/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.platform/modules/profile/src/controller/enterprise/defaultEnterpriseController
 * @description Exposes request handlers for profile default enterprise controller operations.
 * @layer controller
 * @owner profile
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = {
    /** Delegates exact protected runtime placement; the caller cannot supply tenant binding or persistence authorization. */
    resolveRuntimeEnterprise: function (request, callback) {
        const promise = FACADE.DefaultEnterpriseFacade.resolveRuntimeEnterprise({ ...request,
            payload: request.httpRequest?.body || request.payload || {} });
        if (!callback) return promise;
        return promise.then(value => callback(null, value), callback);
    },

    /**
     * Loads the signed runtime's own Enterprise through Profile's scoped lookup.
     * @param {Object} request Authenticated runtime request.
     * @param {Function} [callback] Receives the scoped result or rejection.
     * @returns {Promise} Profile response or callback completion.
     */
    getEnterprise: function (request, callback) {
        const result = FACADE.DefaultEnterpriseFacade.getRuntimeEnterprise(request);
        return callback ? result.then(value => callback(null, value), callback) : result;
    }
};
