/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
'use strict';
/**
 * @module fulfillmentCore/src/service/defaultFulfillmentOperationService
 * @description Publishes the current tenant's governed customer delivery and return method catalogue.
 * @layer service
 * @owner fulfillmentCore
 * @override A later active module can extend DefaultFulfillmentOperationService through the service loader using the same artifact name.
 */
module.exports = {
    /** Reads a legacy partner policy while that tenant has no adopted record. @returns {Object} Compatibility policy. */
    policy: function (tenant) {
        const policy = CONFIG.get('fulfillmentCore', tenant)?.customerShipping || {};
        return { methods: this.publicMethods(policy.methods ?? [], true, true),
            returnMethods: this.publicMethods(policy.returnMethods ?? [], false, true) };
    },
    /** Rejects unavailable or inconsistent owner evidence without exposing persistence data. */
    unavailableMethods: function () {
        throw new CLASSES.NodicsError('ERR_FULFILLMENT_CUSTOMER_METHODS_UNAVAILABLE');
    },
    /** Resolves the adopted record in the routed tenant, with no fallback after an owner error or a foreign record. */
    record: async function (request, code) {
        const owner = SERVICE.DefaultFulfillmentCustomerMethodsService;
        const tenant = request.tenant;
        if (typeof owner?.get !== 'function') return this.unavailableMethods();
        if (typeof tenant !== 'string' || !tenant ||
            [request.authData?.tenant, request.authData?.tenantCode].some(value => value !== undefined && value !== tenant))
            return this.unavailableMethods();
        let response;
        try {
            response = await owner.get({ tenant, query: { tenant, code },
                authData: SERVICE.DefaultFulfillmentReturnExecutionService.serviceAuthData(request),
                searchOptions: { pageNumber: 1, pageSize: 2 }, options: { recursive: false, skipItemCache: true } });
        } catch {
            return this.unavailableMethods();
        }
        if (!/^SUC_/.test(response?.code || '') || response.error || response.success === false ||
            response.failed === true || response.acknowledged === false ||
            (response.errors !== undefined && (!Array.isArray(response.errors) || response.errors.length)) || !Object.hasOwn(response, 'result'))
            return this.unavailableMethods();
        if (!Array.isArray(response.result) && (!response.result || typeof response.result !== 'object'))
            return this.unavailableMethods();
        const rows = [].concat(response.result);
        if (response.count !== undefined && response.count !== rows.length) return this.unavailableMethods();
        if (!rows.length) return undefined;
        if (rows.length !== 1 || rows[0]?.tenant !== tenant || rows[0]?.code !== code)
            return this.unavailableMethods();
        return rows[0];
    },
    /** Prefer the purchase Store's exact record. Only confirmed absence allows a historical tenant catalogue. */
    customerMethods: async function (request) {
        const storeCode = request.storeCode ?? request.httpRequest?.query?.storeCode;
        let row;
        if (storeCode !== undefined) {
            if (typeof storeCode !== 'string' || !/^[A-Za-z0-9_.:-]{1,96}$/.test(storeCode)) return this.unavailableMethods();
            row = await this.record(request, 'customerMethods:' + storeCode);
            if (row) {
                const store = await SERVICE.DefaultFulfillmentMethodReviewService.store(request.tenant, storeCode);
                if (row.storeCode !== store.code || row.enterpriseCode !== store.enterpriseCode ||
                    request.merchantEnterprise !== undefined && request.merchantEnterprise !== store.enterpriseCode ||
                    row.active !== false && row.methods?.some(method => method.currency !== store.currency))
                    return this.unavailableMethods();
            }
        }
        if (!row) row = await this.record(request, 'customerMethods');
        if (!row) return this.policy(request.tenant);
        if (row.active === false) return { methods: [], returnMethods: [] };
        return { methods: this.publicMethods(row.methods, true), returnMethods: this.publicMethods(row.returnMethods, false) };
    },
    /** Bounds the adopted public list and exposes only the existing customer response fields. */
    publicMethods: function (rows, shipping, legacy = false) {
        if (!Array.isArray(rows) || rows.length > 100) return this.unavailableMethods();
        const codes = new Set();
        return rows.map(row => {
            if (!row || typeof row.code !== 'string' || !/^[A-Za-z0-9_-]{1,96}$/.test(row.code) || codes.has(row.code))
                return this.unavailableMethods();
            codes.add(row.code);
            const method = { code: row.code };
            const checks = {
                label: value => typeof value === 'string' && !!value.trim() && value.length <= 160,
                requiresAddress: value => typeof value === 'boolean'
            };
            if (shipping) Object.assign(checks, {
                price: value => typeof value === 'string' && /^\d{1,16}(?:\.\d{1,4})?$/.test(value),
                currency: value => typeof value === 'string' && /^[A-Z]{3}$/.test(value),
                promise: value => typeof value === 'string' && !!value.trim() && value.length <= 160,
                returnEligible: value => typeof value === 'boolean'
            });
            for (const [field, accepts] of Object.entries(checks)) {
                if (legacy && !Object.hasOwn(row, field)) continue;
                if (!accepts(row[field])) return this.unavailableMethods();
                method[field] = row[field];
            }
            return method;
        });
    },
    /** Lists customer-visible shipping methods against the routed tenant. */
    shippingMethods: async function (request) {
        return Object.freeze({ methods: Object.freeze([].concat((await this.customerMethods(request)).methods || [])) });
    },
    /** Lists customer-visible return methods against the routed tenant. */
    returnMethods: async function (request) {
        return Object.freeze({ methods: Object.freeze([].concat((await this.customerMethods(request)).returnMethods || [])) });
    },
};
