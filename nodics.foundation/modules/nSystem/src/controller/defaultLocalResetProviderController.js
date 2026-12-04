/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nSystem/controller/DefaultLocalResetProviderController
 * @description Accepts exact reset pins while preserving router-authenticated tenant and principal.
 * @owner system
 * @layer controller
 * @override A later active module can extend DefaultLocalResetProviderController through the controller loader using the same artifact name.
 */
module.exports = {
    /** Maps only the provider operation fields from the HTTP body.
     * @param {Object} request Router-authenticated service request.
     * @returns {Object} Independent provider input.
     */
    input: function (request) {
        const body = request.httpRequest?.body || {};
        return {
            tenant: request.tenant, authData: request.authData,
            confirmation: body.confirmation, resetScope: body.resetScope, reason: body.reason,
            target: body.target, executionDigest: body.executionDigest,
            correlationId: request.correlationId || request.requestId || body.correlationId,
        };
    },

    /** Reads all required storage scope evidence without resetting records. */
    preflight: function (request, callback) {
        return SERVICE.DefaultLocalResetProviderService.preflight(this.input(request))
            .then(result => callback(null, { code: "SUC_SYS_00000", result }), callback);
    },

    /** Runs the owner reset only after exact destination and scope revalidation. */
    execute: function (request, callback) {
        return SERVICE.DefaultLocalResetProviderService.executeTarget(this.input(request))
            .then(result => callback(null, { code: "SUC_SYS_00000", result }), callback);
    },
};
