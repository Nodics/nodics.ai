/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cart/utils/utils
 * @description Validates Cart decision evidence before calculation or non-mutating validation.
 * @layer module
 * @owner cart
 * @override Later modules may contribute definitions through the standard module hierarchy.
 */
module.exports = {
    /**
     * Checks Profile's signed physical purchase restriction against the buyer namespace and the owner's Store.
     * @param {Object} request Admitted participant request before or after merchant resolution.
     * @param {string} storeCode Canonical Store from placement or retained owner evidence.
     * @returns {boolean} Whether the Store is available to this restricted shopper.
     */
    matchesPhysicalPurchaseScope: function (request, storeCode) {
        const { tenant, participantEnterpriseCode, authData } = request;
        const restriction = authData?.accessRestriction;
        if (authData?.principalType !== 'customer' || restriction?.purpose !== 'PHYSICAL_PURCHASE' ||
            ![tenant, participantEnterpriseCode, storeCode].every(value =>
                typeof value === 'string' && value.length && value === value.trim())) return false;
        return restriction.scope === require('node:crypto').createHash('sha256')
            .update(JSON.stringify([tenant, participantEnterpriseCode, storeCode])).digest('hex').slice(0, 32);
    },

    /** Confirms a decision from a Cart owner port and any partition or currency it reported. */
    cartOwnerDecisionMatches: function (cart, decision) {
        return Boolean(decision && typeof decision === 'object' && !Array.isArray(decision) &&
            !decision.error && decision.failed !== true && decision.success !== false && decision.acknowledged !== false &&
            !(typeof decision.code === 'string' && decision.code.startsWith('ERR_')) &&
            (decision.errors === undefined || Array.isArray(decision.errors) && !decision.errors.length) &&
            (decision.tenant === undefined || decision.tenant === cart.tenant) &&
            (decision.currency === undefined || decision.currency === cart.currency));
    },
};
