/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';
/**
 * @module walletPayment/src/service/defaultWalletPaymentMethodService
 * @description Prepare the WALLET method’s scoped request with the original checkout amount and references.
 * @layer service
 * @owner walletPayment
 * @override A later active module can extend DefaultWalletPaymentMethodService through the service loader using the same artifact name.
 */
module.exports = {
    /**
     * Prepare the original WALLET payment request for its calling owner.
     * @param {Object} request Checkout method evidence and payment coordinates.
     * @param {string} request.tenant Tenant of the original request.
     * @param {string} request.providerToken Must be a string starting with wallet_.
     * @returns {Object} Frozen projection of tenant, method, provider reference, amount, currency, idempotency key and correlation ID.
     * @throws {Error} A missing tenant or invalid method evidence rejects preparation before provider dispatch.
     */
    prepare: function (request) {
        if (!request || !request.tenant || typeof request.providerToken !== 'string' || !request.providerToken.startsWith('wallet_')) throw new Error('Wallet requirements are not satisfied');
        return Object.freeze({ tenant: request.tenant, methodCode: 'WALLET', providerToken: request.providerToken, amount: request.amount, currency: request.currency, idempotencyKey: request.idempotencyKey, correlationId: request.correlationId });
    }
};
