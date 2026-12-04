/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';
/**
 * @module cashOnDeliveryPayment/src/service/defaultCashOnDeliveryPaymentMethodService
 * @description Prepare the CASH_ON_DELIVERY method’s scoped request with the original checkout amount and references.
 * @layer service
 * @owner cashOnDeliveryPayment
 * @override A later active module can extend DefaultCashOnDeliveryPaymentMethodService through the service loader using the same artifact name.
 */
module.exports = {
    /**
     * Prepare the original CASH_ON_DELIVERY payment request for its calling owner.
     * @param {Object} request Checkout method evidence and payment coordinates.
     * @param {string} request.tenant Tenant of the original request.
     * @param {boolean} request.acceptTerms Must be the Boolean true.
     * @returns {Object} Frozen projection of tenant, method, provider reference, amount, currency, idempotency key and correlation ID.
     * @throws {Error} A missing tenant or invalid method evidence rejects preparation before provider dispatch.
     */
    prepare: function (request) {
        if (!request || !request.tenant || request.acceptTerms !== true) throw new Error('Cash on delivery requirements are not satisfied');
        return Object.freeze({ tenant: request.tenant, methodCode: 'CASH_ON_DELIVERY', providerToken: undefined, amount: request.amount, currency: request.currency, idempotencyKey: request.idempotencyKey, correlationId: request.correlationId });
    }
};
