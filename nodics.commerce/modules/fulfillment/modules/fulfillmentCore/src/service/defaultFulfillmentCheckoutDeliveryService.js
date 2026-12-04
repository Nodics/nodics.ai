/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
'use strict';

/**
 * @module fulfillmentCore/service/DefaultFulfillmentCheckoutDeliveryService
 * @description Retains the signed physical purchase's private destination and the shipping terms selected from Fulfillment.
 * @owner fulfillmentCore
 * @layer service
 * @override Keep the participant, Cart, Store and command binding, private storage and exact historical readback.
 */
const { createHash } = require('node:crypto');
const { isDeepStrictEqual } = require('node:util');
const { confirmedGeneratedInsertRow, isCompleteGeneratedFind } = require('../../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils');
const reads = new WeakMap();
const inserts = new WeakMap();

function refuse() {
    throw new CLASSES.NodicsError('ERR_FULFILLMENT_CHECKOUT_DELIVERY_UNCONFIRMED');
}

function address(value, required) {
    if (value === undefined && !required) return undefined;
    if (!value || typeof value !== 'object' || Array.isArray(value)) return refuse();
    const limits = { line1: 256, line2: 256, city: 128, region: 128, postalCode: 32, country: 128 };
    if (Object.keys(value).some(key => !Object.hasOwn(limits, key))) return refuse();
    const selected = {};
    for (const [key, maximum] of Object.entries(limits)) {
        const part = value[key];
        if (part === undefined || part === '') continue;
        if (typeof part !== 'string' || part.length > maximum || /[\u0000-\u001f\u007f]/u.test(part)) return refuse();
        if (part.trim()) selected[key] = part.trim();
    }
    if (!required) return Object.keys(selected).length ? refuse() : undefined;
    if (!selected.line1 || !selected.city || !selected.postalCode || !selected.country) return refuse();
    return selected;
}

/** Resolve original scope from the existing Cart participant and merchant authority. */
function pins(request, original) {
    const authority = SERVICE.DefaultCartMerchantScopeService;
    authority.participant(request);
    const merchant = authority.binding(request.merchantScope);
    const { tenant, enterpriseCode, ownerId, ownerRef, actorRef, participantEnterpriseCode, idempotencyKey } = request;
    const { storeCode, cartCode, orderCode } = original;
    if (![storeCode, cartCode, orderCode, idempotencyKey].every(value => authority.identifier(value)) ||
        merchant.storeCode !== storeCode || merchant.enterpriseCode !== enterpriseCode ||
        request.storeCode !== undefined && request.storeCode !== storeCode ||
        request.cartCode !== undefined && request.cartCode !== cartCode ||
        request.orderCode !== undefined && request.orderCode !== orderCode ||
        request.payload?.cartCode !== undefined && request.payload.cartCode !== cartCode ||
        request.payload?.orderCode !== undefined && request.payload.orderCode !== orderCode) return refuse();
    return { tenant, enterpriseCode, storeCode, cartCode, orderCode, idempotencyKey, ownerId, participantEnterpriseCode,
        merchantScope: merchant,
        ownerRef: { module: ownerRef.module, schema: ownerRef.schema, code: ownerRef.code },
        actorRef: { principalType: actorRef.principalType, code: actorRef.code, loginId: actorRef.loginId, enterpriseCode: actorRef.enterpriseCode } };
}

function reference(scope) {
    return 'fulfillment-delivery-' + createHash('sha256').update(JSON.stringify([scope.tenant, scope.orderCode])).digest('hex');
}

function storage(scope, authData) {
    return { tenant: scope.tenant, enterpriseCode: scope.enterpriseCode, authData };
}

async function read(scope, authData) {
    const code = reference(scope);
    const request = { ...storage(scope, authData), query: { tenant: scope.tenant, code },
        searchOptions: { pageNumber: 1, pageSize: 2 }, options: { skipItemCache: true, recursive: false } };
    reads.set(request, { query: { ...request.query }, authData: structuredClone(authData) });
    try {
        const response = await SERVICE.DefaultFulfillmentCheckoutDeliveryRecordService.get(request);
        if (!isCompleteGeneratedFind(response, 1) || response.count !== response.result.length) return refuse();
        const row = response.result[0];
        if (row && (row.code !== code || row.tenant !== scope.tenant || !isDeepStrictEqual(row.purchase, scope))) return refuse();
        return row;
    } catch {
        return refuse();
    } finally {
        reads.delete(request);
    }
}

/** Select the exact public code and an opaque purchase reference; keep all shipping details private. */
function project(row, scope, submitted) {
    if (!row || row.active !== true || row.code !== reference(scope) || !isDeepStrictEqual(row.purchase, scope) ||
        !row.method || typeof row.method.requiresAddress !== 'boolean' ||
        typeof row.method.code !== 'string' || !/^[A-Za-z0-9_-]{1,96}$/.test(row.method.code) ||
        submitted.shippingMethod !== undefined && submitted.shippingMethod !== row.method.code) return refuse();
    const [terms] = SERVICE.DefaultFulfillmentOperationService.publicMethods([row.method], true);
    if (!isDeepStrictEqual(terms, row.method)) return refuse();
    const saved = address(row.destination, row.method.requiresAddress);
    if (submitted.shippingAddress !== undefined && !isDeepStrictEqual(address(submitted.shippingAddress, row.method.requiresAddress), saved)) return refuse();
    return { shippingMethod: row.method.code, deliveryReference: row.code };
}

module.exports = {
    /** Refuses generic reads of a private shipping destination. */
    guardRead: function (request) {
        const expected = reads.get(request);
        if (!expected || request.tenant !== expected.query.tenant || !isDeepStrictEqual(request.query, expected.query) ||
            !isDeepStrictEqual(request.authData, expected.authData)) return refuse();
        return true;
    },
    /** Admits only the fixed owner's insert-only save. */
    guardSave: function (request) {
        const expected = inserts.get(request);
        if (!expected || request.options?.insertOnly !== true || request.tenant !== expected.model.tenant ||
            !isDeepStrictEqual(request.authData, expected.authData) || !request.model ||
            !Object.entries(expected.model).every(([key, value]) => isDeepStrictEqual(request.model[key], value)) ||
            request.model.destination !== undefined && !expected.model.destination) return refuse();
        expected.check();
        return true;
    },
    /** A saved order's shipping selection is immutable. */
    denyMutation: function () { return refuse(); },

    /**
     * Select or recover the shipping terms for the original authorized Checkout command.
     * @param {object} request Signed request with the participant already resolved by Cart.
     * @param {object} cart Persisted Cart returned by the purchasing owner.
     * @returns {Promise<object>} Original shipping method and opaque delivery reference.
     */
    select: async function (request, cart) {
        SERVICE.DefaultLoggerService.assertSensitiveRequest(request.httpRequest || request);
        const payload = request.payload || {};
        const original = { cartCode: payload.cartCode ?? request.cartCode, orderCode: payload.orderCode ?? request.orderCode, storeCode: cart?.storeCode };
        const scope = pins(request, original);
        function checkCart() {
            if (!cart || cart.code !== original.cartCode || cart.tenant !== scope.tenant || cart.storeCode !== scope.storeCode ||
                cart.enterpriseCode !== scope.enterpriseCode || cart.ownerId !== scope.ownerId ||
                cart.participantEnterpriseCode !== undefined && cart.participantEnterpriseCode !== scope.participantEnterpriseCode ||
                cart.ownerRef !== undefined && !isDeepStrictEqual(cart.ownerRef, scope.ownerRef) ||
                cart.merchantScope !== undefined && !isDeepStrictEqual(cart.merchantScope, scope.merchantScope) ||
                !isDeepStrictEqual(pins(request, original), scope)) return refuse();
        }
        checkCart();
        const submitted = structuredClone({ shippingMethod: payload.shippingMethod, shippingAddress: payload.shippingAddress });
        const authData = SERVICE.DefaultFulfillmentReturnExecutionService.serviceAuthData(request);
        const existing = await read(scope, authData);
        if (existing) {
            checkCart();
            return project(existing, scope, submitted);
        }
        if (typeof submitted.shippingMethod !== 'string') return refuse();
        const catalogue = await SERVICE.DefaultFulfillmentOperationService.shippingMethods(request);
        const matches = catalogue.methods.filter(method => method.code === submitted.shippingMethod);
        if (matches.length !== 1) return refuse();
        const [method] = SERVICE.DefaultFulfillmentOperationService.publicMethods(matches, true);
        // Checkout currently has no governed charge line for a delivery fee.
        if (method.currency !== cart.currency || !/^0+(?:\.0+)?$/.test(method.price)) return refuse();
        const destination = address(submitted.shippingAddress, method.requiresAddress);
        checkCart();
        const model = { code: reference(scope), tenant: scope.tenant, active: true, purchase: scope, method,
            ...(destination ? { destination } : {}) };
        const input = { ...storage(scope, authData), model, options: { insertOnly: true, recursive: false, returnModified: false } };
        inserts.set(input, { model: structuredClone(model), authData: structuredClone(authData), check: () => {
            checkCart();
            if (cart.currency !== method.currency) return refuse();
        } });
        let result;
        try {
            result = await SERVICE.DefaultFulfillmentCheckoutDeliveryRecordService.save(input);
        } catch {
            // Concurrent inserts and lost acknowledgements require exact owner readback.
        } finally {
            inserts.delete(input);
        }
        const inserted = confirmedGeneratedInsertRow(result);
        if (inserted && (inserted.code !== model.code || !isDeepStrictEqual(inserted.purchase, scope) ||
            !isDeepStrictEqual(inserted.method, method) || !isDeepStrictEqual(inserted.destination, destination))) return refuse();
        const saved = await read(scope, authData);
        checkCart();
        if (!isDeepStrictEqual(saved?.method, method)) return refuse();
        return project(saved, scope, submitted);
    },

    /**
     * Verify the privately retained snapshot without reselecting today's shipping terms or acquiring missing historical evidence.
     * @param {object} request Current signed Checkout request with the original command.
     * @param {object} original Original Cart, Order and Store identifiers from saved Checkout evidence.
     * @param {object} selection Previously retained customer-safe method and reference.
     * @returns {Promise<object>} The same method and opaque delivery reference.
     */
    retained: async function (request, original, selection) {
        SERVICE.DefaultLoggerService.assertSensitiveRequest(request.httpRequest || request);
        const scope = pins(request, original);
        if (!selection || selection.deliveryReference !== reference(scope) || typeof selection.shippingMethod !== 'string') return refuse();
        const authData = SERVICE.DefaultFulfillmentReturnExecutionService.serviceAuthData(request);
        const row = await read(scope, authData);
        if (!isDeepStrictEqual(pins(request, original), scope)) return refuse();
        const result = project(row, scope, request.payload || {});
        if (result.shippingMethod !== selection.shippingMethod) return refuse();
        return result;
    },
};
