/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";
/** @module paymentCore/service/DefaultPaymentProviderSelectionService @description Admits a new configured payment and resolves previously retained provider identities. @layer service @owner paymentCore @override Preserve adapter qualification and exact original receipt identity. */
module.exports = {
    /** Reads effective owner bindings and deliberate deployment provider selection. */
    configuration: function () { return CONFIG.get('commerce')?.payment || {}; },
    /** Resolves the exact installed adapter and checks its method and operation declaration. */
    binding: function (methodCode, providerCode, operation, settings) {
        const binding = typeof providerCode === 'string' && Object.hasOwn(settings.providerBindings || {}, providerCode)
            ? settings.providerBindings[providerCode] : null;
        if (!binding || !Array.isArray(binding.methods) || !binding.methods.includes(methodCode) ||
            (binding.operations !== undefined && (!Array.isArray(binding.operations) || !binding.operations.includes(operation))) ||
            !['AUTHORIZE', 'CAPTURE', 'VOID', 'REFUND'].includes(operation) ||
            typeof binding.serviceName !== 'string' || !/^Default[A-Za-z0-9]+Service$/.test(binding.serviceName))
            throw new Error('Payment provider selection is unavailable for this method and operation');
        const adapter = SERVICE[binding.serviceName];
        if (!adapter || adapter.code !== providerCode || typeof adapter.execute !== 'function')
            throw new Error('The selected payment provider is not available');
        return adapter;
    },
    /** Resolves the current selection and retains the exact admitted provider-owned mode. */
    newIntent: function (methodCode, operation = 'AUTHORIZE') {
        const settings = this.configuration();
        const providerCode = Object.hasOwn(settings.providerSelection || {}, methodCode)
            ? settings.providerSelection[methodCode] : undefined;
        const adapter = this.binding(methodCode, providerCode, operation, settings);
        const paymentMode = adapter.paymentMode;
        if (paymentMode !== undefined && (typeof paymentMode !== 'string' || !/^[A-Z][A-Z0-9_]{0,63}$/.test(paymentMode)))
            throw new Error('The selected payment provider mode is invalid');
        if (typeof adapter.admitNew !== 'function' || adapter.admitNew({ methodCode, operation, paymentMode }) !== true)
            throw new Error('The selected payment provider is not available for new payments');
        return { adapter, providerCode, ...(paymentMode !== undefined ? { paymentMode } : {}) };
    },
    /** Resolves the current admitted adapter for a new operation. */
    resolveNew: function (methodCode, operation = 'AUTHORIZE') {
        return this.newIntent(methodCode, operation).adapter;
    },
    /** Resolves the retained provider and checks supplied original evidence without reapplying new-payment admission. */
    resolveOriginal: function (methodCode, providerCode, operation, original) {
        const adapter = this.binding(methodCode, providerCode, operation, this.configuration());
        if (original !== undefined && (!original || original.methodCode !== methodCode ||
            original.providerCode !== providerCode ||
            (operation === 'CAPTURE' && adapter.paymentMode !== undefined && original.paymentMode !== adapter.paymentMode)))
            throw new Error('Original payment receipt lacks the required method, provider or mode');
        return adapter;
    },
    /** Preserves legacy callers while new execution paths supply an explicit original operation. */
    resolve: function (methodCode, originalProviderCode, operation = 'AUTHORIZE') {
        return originalProviderCode === undefined
            ? this.resolveNew(methodCode, operation)
            : this.resolveOriginal(methodCode, originalProviderCode, operation);
    },
    /** Reads exact original operation coordinates and response reference from protected Payment evidence. */
    originalIntent: function (record) {
        const evidence = record?.evidence;
        const retained = evidence?.paymentIntent;
        if (retained !== undefined && (!retained || typeof retained !== 'object' || Array.isArray(retained)))
            throw new Error('Original payment receipt has invalid retained intent');
        const receipt = evidence?.operation === 'CAPTURE' ? evidence.originalCaptureReceipt : undefined;
        if (receipt !== undefined && (receipt?.contract !== 'ORIGINAL_CAPTURE_V1' || evidence.sandbox !== true ||
            evidence.maturity !== 'OFFLINE_CONFORMANCE' || receipt.maturity !== evidence.maturity ||
            receipt.mode !== 'LOCAL_SANDBOX_DEMO' || receipt.mode !== evidence.sandboxMode))
            throw new Error('Original payment receipt has invalid offline capture evidence');
        const original = {};
        for (const name of ['tenant', 'enterpriseCode', 'ownerId', 'orderCode', 'cartCode', 'idempotencyKey',
            'operation', 'methodCode', 'providerCode', 'providerReference', 'amount', 'currency']) {
            // The request reference is the preceding provider phase. Recovery uses this phase's response reference.
            const receiptName = { idempotencyKey: 'captureIdempotencyKey', providerReference: 'reference' }[name] || name;
            const values = [name === 'providerReference' ? undefined : retained?.[name], evidence?.[name], record?.[name],
                name === 'amount' ? record?.totalAmount : undefined, receipt?.[receiptName]].filter(value => value !== undefined && value !== null);
            if (values.some(value => typeof value !== 'string' || !value || value !== values[0]))
                throw new Error('Original payment receipt has conflicting identity');
            original[name] = values[0];
        }
        if (!['AUTHORIZE', 'CAPTURE', 'VOID', 'REFUND'].includes(original.operation) ||
            !original.methodCode || !original.providerCode)
            throw new Error('Original payment receipt is missing provider identity');
        if (retained?.mode !== undefined && receipt?.mode !== undefined && retained.mode !== receipt.mode)
            throw new Error('Original payment receipt has conflicting mode');
        original.paymentMode = retained?.mode ?? receipt?.mode;
        if (original.paymentMode !== undefined &&
            (typeof original.paymentMode !== 'string' || !/^[A-Z][A-Z0-9_]{0,63}$/.test(original.paymentMode)))
            throw new Error('Original payment receipt has invalid mode');
        return Object.freeze(original);
    }
};
