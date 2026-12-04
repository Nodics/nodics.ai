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
 * @module discoveryPublication/controller/defaultDiscoveryRetirementReceiptController
 * @description Fixed authenticated internal projection APIs.
 * @layer controller
 * @owner discoveryPublication
 * @override A later active module can extend DefaultDiscoveryRetirementReceiptController through the controller loader using the same artifact name.
 */
module.exports = {
    /** Adapts middleware identity without accepting payload credentials or executable dispatch.
     * @param {Object} request Authenticated request.
     * @param {Function} callback Optional pipeline callback.
     * @param {string} operation Fixed controller operation.
     * @returns {Promise} Operation response.
     * @throws {Error} Rejected promise for invalid tenant or owner failure.
     */
    execute: function (request, callback, operation) {
        const promise = Promise.resolve().then(() => {
            const body = request.body || {};
            if (body.tenant !== undefined && body.tenant !== request.tenant) throw new Error('Discovery projection tenant mismatch');
            return SERVICE.DefaultDiscoveryRetirementReceiptOwnerService[operation]({...body, tenant: request.tenant, authData: request.authData});
        });
        if (callback) { return promise.then(value => callback(null, value), error => callback(error)); }
        return promise;
    },
    /** Handles fixed read. @param {Object} request Request. @param {Function} callback Callback. @returns {Promise} Response. */
    read:function(request,callback){return this.execute(request,callback,'read');},
    /** Handles fixed claim. @param {Object} request Request. @param {Function} callback Callback. @returns {Promise} Response. */
    claim:function(request,callback){return this.execute(request,callback,'claim');},
    /** Handles fixed complete. @param {Object} request Request. @param {Function} callback Callback. @returns {Promise} Response. */
    complete:function(request,callback){return this.execute(request,callback,'complete');},
    /** Handles fixed claimErasure. @param {Object} request Request. @param {Function} callback Callback. @returns {Promise} Response. */
    claimErasure:function(request,callback){return this.execute(request,callback,'claimErasure');},
    /** Handles fixed completeErasure. @param {Object} request Request. @param {Function} callback Callback. @returns {Promise} Response. */
    completeErasure:function(request,callback){return this.execute(request,callback,'completeErasure');},
};
