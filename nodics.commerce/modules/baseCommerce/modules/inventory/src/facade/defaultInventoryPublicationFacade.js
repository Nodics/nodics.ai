/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';
/**
 * @module inventory/src/facade/defaultInventoryPublicationFacade
 * @description Enforces tenant context before Inventory publication ingestion.
 * @layer facade
 * @owner inventory
 * @override A later active module can extend DefaultInventoryPublicationFacade through the facade loader using the same artifact name.
 */
module.exports = {
    /** Captures policy through the fixed owner using authenticated operator scope only. */
    createGoverned: async function (request) {
        const auth = request.authData || {};
        const enterpriseCode = auth.entCode || auth.enterpriseCode;
        const actorId = auth.principalId || auth.loginId || auth.code;
        if (auth.tokenType !== 'access' || !auth.tenant || !enterpriseCode || !actorId ||
            request.tenant && request.tenant !== auth.tenant ||
            auth.entCode && auth.enterpriseCode && auth.entCode !== auth.enterpriseCode) {
            throw new Error('Authenticated publication operator scope is required');
        }
        return SERVICE.DefaultInventoryPublicationService.createGoverned({
            ...request, tenant: auth.tenant, enterpriseCode, entCode: enterpriseCode, actorId
        }, request.httpRequest && request.httpRequest.body || request.payload || {});
    },
    /**
     * Executes `init` as a loader-visible operation owned by this module.
     * @returns {*} Result defined by the owning module contract.
     * @override Later-loaded modules may replace this member through the standard merge contract.
     */
    init: function () { return Promise.resolve(true); },
    /**
     * Executes `postInit` as a loader-visible operation owned by this module.
     * @returns {*} Result defined by the owning module contract.
     * @override Later-loaded modules may replace this member through the standard merge contract.
     */
    postInit: function () { return Promise.resolve(true); },
    /**
     * Executes `restoreOperational` as a loader-visible operation owned by this module.
     * @param {*} request Value defined by the owning module contract.
     * @returns {*} Result defined by the owning module contract.
     * @override Later-loaded modules may replace this member through the standard merge contract.
     */
    restoreOperational: function (request) {
        let auth = request.authData || {};
        request.tenant = auth.tenant || request.tenant;
        request.actorId = auth.principalId || auth.loginId || auth.serviceId || auth.code || request.actorId;
        if (!request.tenant || !request.actorId) return Promise.reject(new Error('Authenticated tenant and operator are required'));
        return Promise.resolve().then(() => SERVICE.DefaultInventoryPublicationService.restoreOperational(request, request.payload || {}));
    }
};
