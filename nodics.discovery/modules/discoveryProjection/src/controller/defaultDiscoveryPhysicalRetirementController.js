/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
'use strict';
/**
 * @module discoveryProjection/controller/defaultDiscoveryPhysicalRetirementController
 * @description Fixed authenticated internal projection APIs.
 * @layer controller
 * @owner discoveryProjection
 * @override A later active module can extend DefaultDiscoveryPhysicalRetirementController through the controller loader using the same artifact name.
 */
module.exports = {
    /** Adapts middleware identity without accepting payload credentials or executable dispatch.
     * @param {Object} request Authenticated request.
     * @param {Function} callback Optional pipeline callback.
     * @param {string} operation Fixed controller operation.
     * @returns {Promise} Operation response.
     * @throws {Error} Rejected promise for invalid tenant or owner failure.
     */
    dispatch: function (request, callback, operation) {
        const promise = Promise.resolve().then(() => {
            const logger = SERVICE.DefaultLoggerService;
            logger.assertSensitiveRequest(request);
            const body = request.body || {};
            if (body.tenant !== undefined && body.tenant !== request.tenant) throw new Error('Discovery projection tenant mismatch');
            const input = { ...body, tenant: request.tenant, authData: request.authData };
            logger.inheritRequestPrivacy(input, request);
            return SERVICE.DefaultDiscoveryPhysicalRetirementBoundaryService[operation](input);
        });
        if (callback) { return promise.then(value => callback(null, value), error => callback(error)); }
        return promise;
    },
    /** Handles fixed preview. @param {Object} request Request. @param {Function} callback Callback. @returns {Promise} Response. */
    preview:function(request,callback){return this.dispatch(request,callback,'preview');},
    /** Handles fixed execute. @param {Object} request Request. @param {Function} callback Callback. @returns {Promise} Response. */
    execute:function(request,callback){return this.dispatch(request,callback,'execute');},
    /** Handles fixed inspect. @param {Object} request Request. @param {Function} callback Callback. @returns {Promise} Response. */
    inspect:function(request,callback){return this.dispatch(request,callback,'inspect');},
    /** Handles fixed previewErasure. @param {Object} request Request. @param {Function} callback Callback. @returns {Promise} Response. */
    previewErasure:function(request,callback){return this.dispatch(request,callback,'previewErasure');},
    /** Handles fixed erase. @param {Object} request Request. @param {Function} callback Callback. @returns {Promise} Response. */
    erase:function(request,callback){return this.dispatch(request,callback,'erase');},
    /** Handles fixed inspectErasure. @param {Object} request Request. @param {Function} callback Callback. @returns {Promise} Response. */
    inspectErasure:function(request,callback){return this.dispatch(request,callback,'inspectErasure');},
};
