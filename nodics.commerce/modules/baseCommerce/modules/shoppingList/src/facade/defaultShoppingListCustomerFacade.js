/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module shoppingList/src/facade/defaultShoppingListCustomerFacade
 * @description Enforces customer ownership context for wishlist and compare APIs.
 * @layer facade
 * @owner shoppingList
 * @override A later active module can extend DefaultShoppingListCustomerFacade through the facade loader using the same artifact name.
 */
module.exports = {
    /**
     * Executes `applyContext` as a loader-visible operation owned by this module.
     * @param {*} request Value defined by the owning module contract.
     * @returns {*} Result defined by the owning module contract.
     * @override Later-loaded modules may replace this member through the standard merge contract.
     */
    applyContext: function (request) {
        const auth = request.authData || {};
        const tenant = auth.tenant || auth.tenantCode;
        const ownerId = auth.principalId || auth.code || auth.loginId;
        if (typeof tenant !== 'string' || !tenant || typeof ownerId !== 'string' || !ownerId ||
            auth.tokenType !== 'access' || auth.principalType !== 'customer' || auth.isSystem === true ||
            [auth.tenant, auth.tenantCode, request.tenant, request.tenantCode].some(value => value !== undefined && value !== tenant) ||
            (request.ownerId !== undefined && request.ownerId !== ownerId))
            throw new Error('Authenticated tenant and customer are required');
        return { ...request, tenant, ownerId, authData: structuredClone(auth),
            payload: structuredClone(request.payload || {}), query: structuredClone(request.query || {}) };
    },
    /**
     * Executes `read` as a loader-visible operation owned by this module.
     * @param {*} request Value defined by the owning module contract.
     * @returns {*} Result defined by the owning module contract.
     * @override Later-loaded modules may replace this member through the standard merge contract.
     */
    read: function (request) { return Promise.resolve().then(() => SERVICE.DefaultShoppingListOperationService.read(this.applyContext(request))); },
    /**
     * Executes `addEntry` as a loader-visible operation owned by this module.
     * @param {*} request Value defined by the owning module contract.
     * @returns {*} Result defined by the owning module contract.
     * @override Later-loaded modules may replace this member through the standard merge contract.
     */
    addEntry: function (request) { return Promise.resolve().then(() => SERVICE.DefaultShoppingListOperationService.addEntry(this.applyContext(request))); },
    /**
     * Executes `removeEntry` as a loader-visible operation owned by this module.
     * @param {*} request Value defined by the owning module contract.
     * @returns {*} Result defined by the owning module contract.
     * @override Later-loaded modules may replace this member through the standard merge contract.
     */
    removeEntry: function (request) { return Promise.resolve().then(() => SERVICE.DefaultShoppingListOperationService.removeEntry(this.applyContext(request))); },
    /**
     * Executes `clear` as a loader-visible operation owned by this module.
     * @param {*} request Value defined by the owning module contract.
     * @returns {*} Result defined by the owning module contract.
     * @override Later-loaded modules may replace this member through the standard merge contract.
     */
    clear: function (request) { return Promise.resolve().then(() => SERVICE.DefaultShoppingListOperationService.clear(this.applyContext(request))); }
};
