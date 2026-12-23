/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
'use strict';
const { matchesPhysicalPurchaseScope } = require('../../../cart/src/utils/utils');
const { isCompleteGeneratedFind, isConfirmedGeneratedRevisionUpdate } = require("../../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils");
const emptyCheckoutProofs = new WeakSet();
const { isDeepStrictEqual } = require('node:util');
/**
 * @module order/src/service/defaultOrderOperationService
 * @description Builds Order detail and history projections from Order-owned generated services across caller contexts.
 * @layer service
 * @owner order
 * @override A later active module can extend DefaultOrderOperationService through the service loader using the same artifact name.
 */
module.exports = {
    /** Unwraps generated service responses. @param {*} response Generated response. @returns {*} Unwrapped result. */
    unwrap: function (response) { return response && Object.prototype.hasOwnProperty.call(response, 'result') ? response.result : response; },
    /** Normalizes generated read result to an array. @param {*} result Generated result. @returns {Array} Array result. */
    array: function (result) { return Array.isArray(result) ? result : result ? [result] : []; },
    /** Returns a bounded page size. @param {*} value Input value. @returns {number} Safe page size. */
    pageSize: function (value) {
        if (value === undefined || value === null || value === '' || value === 0) return 20;
        const number = typeof value === 'string' && /^-?\d+$/u.test(value) ? Number(value) : value;
        if (!Number.isSafeInteger(number)) throw new Error('A bounded Order page size is required');
        return Math.min(Math.max(number, 1), 100);
    },
    /** Builds a customer-safe access denial without revealing whether another customer's order exists. @returns {Error} Access denial. */
    accessDeniedError: function () {
        return typeof CLASSES !== 'undefined' && CLASSES.NodicsError ?
            new CLASSES.NodicsError('ERR_AUTH_00003', 'current user do not have access to this resource') :
            new Error('Customer Order not found');
    },
    /** Builds service credentials for owner-bounded operational order reads. @param {Object} request Request. @returns {Object} Service auth data. */
    serviceAuthData: function (request) {
        return {
            tenant: request.tenant ?? request.authData?.tenant,
            enterpriseCode: request.enterpriseCode,
            entCode: request.enterpriseCode,
            principalId: 'commerceOrderOperationService',
            code: 'commerceOrderOperationService',
            loginId: 'commerceOrderOperationService',
            principalType: 'service',
            userGroups: ['serviceAccountUserGroup'],
            groups: ['serviceAccountUserGroup']
        };
    },
    /** Reads an exact bounded first page, or every confirmed page when downstream decisions require the full set. */
    scopedRows: async function (request, reader, query, pageSize, complete, checkOwnerRef) {
        if (typeof request.tenant !== 'string' || !request.tenant || typeof request.ownerId !== 'string' || !request.ownerId || (request.authData?.tenant !== undefined && request.authData.tenant !== request.tenant)) {
            throw this.accessDeniedError();
        }
        const seen = new Set(), result = [];
        let expected;
        for (let pageNumber = 1; ; pageNumber++) {
            const searchOptions = { pageSize, pageNumber };
            if (complete) searchOptions.sort = { code: 1 };
            const response = await reader.get({ tenant: request.tenant, authData: this.serviceAuthData(request), query, searchOptions });
            const payload = this.unwrap(response);
            const rows = Array.isArray(payload) || (payload && typeof payload.code === 'string' && payload.tenant === request.tenant)
                ? this.array(payload) : undefined;
            const count = response?.count;
            if (!Array.isArray(rows) || response.error || response.success === false || response.failed === true || response.acknowledged === false ||
                (response !== payload && response.code !== undefined && !/^SUC_/u.test(response.code)) ||
                (response.errors !== undefined && (!Array.isArray(response.errors) || response.errors.length)) ||
                rows.length > pageSize || (count !== undefined && (!Number.isSafeInteger(count) || count < 0)) ||
                (expected !== undefined && count !== expected) ||
                [response.total, response.totalCount].some(value => value !== undefined && value !== count)) throw this.accessDeniedError();
            expected = count;
            const offset = result.length;
            for (const row of rows) {
                if (typeof row?.code !== 'string' || !row.code || seen.has(row.code) || Object.entries(query).some(([key, value]) =>
                    key === 'evidence.ownerRef' ? !isDeepStrictEqual(row.evidence?.ownerRef, value) : row[key] !== value) ||
                    checkOwnerRef && (row.evidence?.ownerRef || request.ownerRef?.schema === 'enterprise') &&
                        !isDeepStrictEqual(row.evidence?.ownerRef, request.ownerRef)) throw this.accessDeniedError();
                seen.add(row.code);
                result.push(row);
            }
            if (expected !== undefined && (result.length > expected || rows.length !== Math.min(pageSize, expected - offset))) {
                throw this.accessDeniedError();
            }
            if (!complete || expected === result.length || (count === undefined && rows.length < pageSize)) return result;
            if (expected === undefined) throw this.accessDeniedError();
        }
    },
    /** Verifies the private, Order-produced original placement scope before Payment may act. */
    confirmsEmptyCheckout: function (scope, proof) {
        return emptyCheckoutProofs.has(proof) && ['tenant','enterpriseCode','ownerId','cartCode','orderCode','commandCode']
            .every(key => proof[key] === scope[key]);
    },
    /** Reads the retained original Order and excludes every entry, consignment and lifecycle request for its exact order code. */
    emptyCheckout: async function (scope, checkpoint) {
        const failure = () => { throw this.accessDeniedError(); };
        const read = async (service, query, limit) => {
            if (typeof service?.get !== 'function') failure();
            const selected = { tenant: scope.tenant, ...query };
            const data = await service.get({ tenant: scope.tenant, authData: this.serviceAuthData(scope), query: structuredClone(selected),
                options: { recursive: false, skipItemCache: true }, searchOptions: { pageNumber: 1, pageSize: 2 } });
            if (!isCompleteGeneratedFind(data, limit) || data.count !== data.result.length ||
                data.totalCount !== undefined && data.totalCount !== data.count ||
                data.result.some(row => Object.entries(selected).some(([key,value]) => !isDeepStrictEqual(row[key],value)))) failure();
            return data.result;
        };
        const [order] = await read(SERVICE.DefaultCommerceOrderService, { code: scope.orderCode }, 1);
        const original = checkpoint.evidence, payment = original.paymentCaptureIntent, e = order?.evidence;
        if (!order || order.active !== true || order.enterpriseCode !== scope.enterpriseCode || order.cartCode !== scope.cartCode ||
            order.ownerId !== scope.ownerId || order.idempotencyKey !== scope.commandCode || scope.ownerRef?.schema !== 'customer' ||
            !isDeepStrictEqual(e?.ownerRef, scope.ownerRef) || !isDeepStrictEqual(e?.actorRef, scope.actorRef) ||
            e.participantEnterpriseCode !== scope.participantEnterpriseCode || !isDeepStrictEqual(e.merchantScope, scope.merchantScope) ||
            Object.keys(e).some(key => !['ownerRef','actorRef','participantEnterpriseCode','merchantScope','storeCode','calculationCode',
                'reservationCodes','digitalReservationCodes','paymentReference','paymentMethod','paymentProvider','emptyCheckoutCancellation'].includes(key)) ||
            e.storeCode !== scope.merchantScope?.storeCode || !e.storeCode || !e.calculationCode ||
            ['applicationCode','channelCode','salesChannelCode'].some(k => !order[k] || order[k] !== original.placementOrigin?.[k]) ||
            !isDeepStrictEqual(e.reservationCodes, []) || !isDeepStrictEqual(e.digitalReservationCodes, []) || e.deliveryReference || e.shippingMethod ||
            ['subtotalAmount','promotionDiscountAmount','taxAmount','totalAmount'].some(k => order[k] !== '0') ||
            order.currency !== payment.currency || e.paymentReference !== payment.providerReference || e.paymentProvider !== payment.providerCode ||
            e.paymentMethod !== payment.methodCode ||
            !(order.status === 'PLACED' && order.revision === 0 && e.emptyCheckoutCancellation === undefined ||
              order.status === 'CANCELLED' && order.revision === 1 && e.emptyCheckoutCancellation)) failure();
        for (const reader of [SERVICE.DefaultCommerceOrderEntryService, SERVICE.DefaultConsignmentService, SERVICE.DefaultOrderLifecycleRequestService]) {
            if ((await read(reader, { orderCode: scope.orderCode }, 1)).length) failure();
        }
        const proof = Object.freeze({ tenant: scope.tenant, enterpriseCode: scope.enterpriseCode, ownerId: scope.ownerId,
            cartCode: scope.cartCode, orderCode: scope.orderCode, commandCode: scope.commandCode, currency: order.currency,
            authorizationCode: payment.authorizationCode, authorizationReference: e.paymentReference, methodCode: e.paymentMethod,
            providerCode: e.paymentProvider, order });
        emptyCheckoutProofs.add(proof);
        return proof;
    },
    /** Cancels exactly the original empty Order after confirmed original Payment void, preserving the original record and all provenance. */
    cancelEmptyCheckout: async function (scope, checkpoint, paymentProof) {
        if (!SERVICE.DefaultPaymentExecutionService.confirmsEmptyCheckoutVoid(scope, paymentProof)) throw this.accessDeniedError();
        const proof = await this.emptyCheckout(scope, checkpoint), row = proof.order;
        const terminal = { contractVersion: 1, authorizationCode: paymentProof.authorizationCode,
            voidCode: paymentProof.voidCode, providerReference: paymentProof.providerReference };
        if (row.status === 'PLACED') {
            const result = await SERVICE.DefaultCommerceOrderService.update({ tenant: scope.tenant, authData: this.serviceAuthData(scope),
                query: { tenant: scope.tenant, code: row.code, enterpriseCode: row.enterpriseCode, ownerId: row.ownerId, idempotencyKey: row.idempotencyKey,
                    cartCode: row.cartCode, status: row.status, revision: row.revision, totalAmount: '0', currency: row.currency, evidence: structuredClone(row.evidence) },
                model: { status: 'CANCELLED', revision: 1, evidence: { ...row.evidence, emptyCheckoutCancellation: terminal } },
                options: { recursive: false, upsert: false, returnModified: false } });
            const leaf = result?.result;
            if (!leaf || leaf.code !== undefined && (typeof leaf.code !== 'string' || !/^SUC_/.test(leaf.code))) throw this.accessDeniedError();
            const { code: status, ...counts } = leaf;
            if (!isConfirmedGeneratedRevisionUpdate({ ...result, result: counts })) throw this.accessDeniedError();
        }
        const confirmed = (await this.emptyCheckout(scope, checkpoint)).order;
        if (confirmed.status !== 'CANCELLED' || !isDeepStrictEqual(confirmed.evidence.emptyCheckoutCancellation, terminal))
            throw this.accessDeniedError();
        return { status: confirmed.status, revision: confirmed.revision, code: confirmed.code };
    },

    /** Reads owner-bounded orders with a bounded list or an exact, unambiguous detail selection. */
    orders: async function (request) {
        const query = { tenant: request.tenant, ownerId: request.ownerId };
        if (request.ownerRef?.schema === 'enterprise') query['evidence.ownerRef'] = request.ownerRef;
        if (request.orderCode) query.code = request.orderCode;
        const size = request.orderCode ? 2 : this.pageSize(request.query?.limit);
        const rows = await this.scopedRows(request, SERVICE.DefaultCommerceOrderService, query, size, false, true);
        if (request.orderCode && rows.length > 1) throw this.accessDeniedError();
        if (request.authData?.accessRestriction === undefined) return rows;
        // A list can contain purchases from other Stores. Never expand their entries or review eligibility.
        return rows.filter(order => {
            const evidence = order.evidence;
            return matchesPhysicalPurchaseScope(request, evidence?.storeCode) &&
                evidence.participantEnterpriseCode === request.participantEnterpriseCode &&
                isDeepStrictEqual(evidence.ownerRef, request.ownerRef) && request.ownerRef?.schema === 'customer' &&
                evidence.merchantScope?.storeCode === evidence.storeCode &&
                evidence.merchantScope.enterpriseCode === order.enterpriseCode &&
                Boolean(order.shippingMethod && order.deliveryReference);
        });
    },
    /** Reads every entry for one retained Order, including later pages used by refund and physical reversal. */
    entries: function (request, orderCode) {
        if (typeof orderCode !== 'string' || !orderCode) throw this.accessDeniedError();
        const query = { tenant: request.tenant, ownerId: request.ownerId, orderCode,
            ...(request.enterpriseCode ? { enterpriseCode: request.enterpriseCode } : {}) };
        return this.scopedRows(request, SERVICE.DefaultCommerceOrderEntryService, query, 500, true, true);
    },
    /** Reads every owner-visible lifecycle record for the scoped Order when the lifecycle owner is active. */
    lifecycle: async function (request, orderCode) {
        if (!SERVICE.DefaultOrderLifecycleRequestService || typeof SERVICE.DefaultOrderLifecycleRequestService.get !== 'function') return [];
        if (typeof orderCode !== 'string' || !orderCode) throw this.accessDeniedError();
        const query = { tenant: request.tenant, ownerId: request.ownerId, orderCode,
            ...(request.enterpriseCode ? { enterpriseCode: request.enterpriseCode } : {}) };
        return this.scopedRows(request, SERVICE.DefaultOrderLifecycleRequestService, query, 100, true, false);
    },
    /** Builds one owner-bounded Order detail response. @param {Object} request Request. @returns {Promise<Object>} Order detail. */
    read: async function (request) {
        if (!request.orderCode) throw new Error('Order code is required');
        const order = (await this.orders(request))[0];
        if (!order) throw this.accessDeniedError();
        const scope = { ...request, enterpriseCode: order.enterpriseCode };
        return Object.freeze({ order, entries: await this.entries(scope, order.code), lifecycle: await this.lifecycle(scope, order.code) });
    },
    /** Lists owner-bounded Order summaries. @param {Object} request Request. @returns {Promise<Array>} Orders. */
    listOwn: async function (request) {
        const rows = await this.orders(request);
        const result = [];
        for (const order of rows) result.push({ ...order,
            reviewEligibility: await SERVICE.DefaultOrderDisputeService.eligibility(request, order) });
        return result;
    }
};
