/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';
/**
 * @module bankTransferPayment/src/service/defaultBankTransferPaymentMethodService
 * @description Prepare the BANK_TRANSFER method’s scoped request with the original checkout amount and references.
 * @layer service
 * @owner bankTransferPayment
 * @override A later active module can extend DefaultBankTransferPaymentMethodService through the service loader using the same artifact name.
 */
module.exports = {
    /**
     * Prepare the original BANK_TRANSFER payment request for its calling owner.
     * @param {Object} request Checkout method evidence and payment coordinates.
     * @param {string} request.tenant Tenant of the original request.
     * @param {string} request.bankReference Must be a string starting with bank_.
     * @returns {Object} Frozen projection of tenant, method, provider reference, amount, currency, idempotency key and correlation ID.
     * @throws {Error} A missing tenant or invalid method evidence rejects preparation before provider dispatch.
     */
    prepare: function (request) {
        if (!request || !request.tenant || typeof request.bankReference !== 'string' || !request.bankReference.startsWith('bank_')) throw new Error('Bank transfer requirements are not satisfied');
        return Object.freeze({ tenant: request.tenant, methodCode: 'BANK_TRANSFER', providerToken: request.bankReference, amount: request.amount, currency: request.currency, idempotencyKey: request.idempotencyKey, correlationId: request.correlationId });
    }
};
