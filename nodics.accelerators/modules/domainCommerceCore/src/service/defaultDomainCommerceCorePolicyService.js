/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module domainCommerceCore/service/defaultDomainCommerceCorePolicyService
 * @description Governs reusable physical-product order composition.
 * @layer service
 * @owner domainCommerceCore
 * @override A later active module can extend DefaultDomainCommerceCorePolicyService through the service loader using the same artifact name.
 */
module.exports = {
    /** Initializes the Domain Commerce Core policy service. @returns {Promise<boolean>} Initialization result. */
    init: function () { return Promise.resolve(true); },
    /** Completes Domain Commerce Core policy service startup. @returns {Promise<boolean>} Startup result. */
    postInit: function () { return Promise.resolve(true); },
    /**
     * Executes `validateMoney` as a loader-visible operation owned by this module.
     * @param {*} money Value defined by the owning module contract.
     * @returns {*} Result defined by the owning module contract.
     * @override Later-loaded modules may replace this member through the standard merge contract.
     */
    validateMoney: function (money) { return !!money && typeof money.currency === 'string' && /^[A-Z]{3}$/.test(money.currency) && Number.isSafeInteger(money.minorUnits) && money.minorUnits >= 0; },
    /**
     * Executes `validateRecurringCharge` as a loader-visible operation owned by this module.
     * @param {*} charge Value defined by the owning module contract.
     * @returns {*} Result defined by the owning module contract.
     * @override Later-loaded modules may replace this member through the standard merge contract.
     */
    validateRecurringCharge: function (charge) { return this.validateMoney(charge) && Number.isSafeInteger(charge.intervalCount) && charge.intervalCount > 0 && ['DAY', 'WEEK', 'MONTH', 'YEAR'].includes(charge.cycle); },
    /**
     * Executes `compose` as a loader-visible operation owned by this module.
     * @param {*} request Value defined by the owning module contract.
     * @returns {*} Result defined by the owning module contract.
     * @override Later-loaded modules may replace this member through the standard merge contract.
     */
    compose: function (request) {
        if (!request || !request.tenant || !request.correlationId || !request.idempotencyKey) throw new Error('DOMAIN_COMMERCE_CONTEXT_REQUIRED');
        const entries = request.entries || [];
        const partitions = entries.length
            ? [{ type: 'PHYSICAL_ORDER', entries: entries.map(item => item.productCode) }]
            : [];
        return {
            accepted: true, policy: 'SINGLE_DOMAIN', partitions,
            idempotencyKey: request.idempotencyKey, correlationId: request.correlationId
        };
    }
};
