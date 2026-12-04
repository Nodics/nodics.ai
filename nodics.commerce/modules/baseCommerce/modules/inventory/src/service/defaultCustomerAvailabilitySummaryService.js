/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';
const exact = require('../../../../../../../nodics.foundation/modules/nCommon/src/utils/exactAmount');

/**
 * @module inventory/src/service/defaultCustomerAvailabilitySummaryService
 * @description Produces customer-safe availability summaries without exposing SKU, warehouse, or stock quantities.
 * @layer service
 * @owner inventory
 * @override Later inventory modules may add sourcing zones, ATP, or reservation-aware availability while preserving Inventory authority.
 */
module.exports = {
    /** Initializes the service lifecycle. @returns {Promise<boolean>} Initialization result. */
    init: function () { return Promise.resolve(true); },
    /** Completes the service lifecycle. @returns {Promise<boolean>} Initialization result. */
    postInit: function () { return Promise.resolve(true); },

    /** Returns the effective customer summary policy. @returns {Object} Policy. */
    policy: function (tenant) { return (((CONFIG.get('inventory', tenant) || {}).customerSummary) || {}); },

    /** Extracts generated-service records. @param {*} response Service response. @returns {Array} Records. */
    records: function (response) {
        return UTILS.confirmedGeneratedFindRows(response);
    },

    /** Returns service account auth data for internal Inventory reads. @param {Object} request Request. @returns {Object} Auth data. */
    serviceAuthData: function (request) {
        return Object.assign({}, request.authData || {}, {
            tenant: request.tenant,
            enterpriseCode: request.enterpriseCode,
            loginId: 'productSearchPublication',
            principalType: 'service',
            userGroups: ['serviceAccountUserGroup'],
            groups: ['serviceAccountUserGroup']
        });
    },

    /** Returns bounded Product inputs with unique SKUs. @param {Array} products Products. @returns {Array} Normalized inputs. */
    products: function (products, tenant) {
        const maximum = this.policy(tenant).maximumProductsPerRequest;
        if (!Number.isSafeInteger(maximum) || maximum < 1) throw new Error('Invalid inventory customer summary product limit');
        return (products || []).filter(item => item && item.productCode).slice(0, maximum).map(item => ({
            productCode: String(item.productCode),
            skus: Array.from(new Set((item.skus || []).filter(Boolean).map(String)))
        }));
    },

    /** Loads inventory balances for SKUs. @param {Object} request Request. @param {Array} skus SKUs. @returns {Promise<Array>} Balances. */
    loadBalances: async function (request, skus) {
        if (!SERVICE.DefaultInventoryBalanceService || typeof SERVICE.DefaultInventoryBalanceService.get !== 'function' || skus.length === 0) return [];
        const query = { tenant: request.tenant, sku: { $in: skus } };
        if (request.enterpriseCode) query.enterpriseCode = request.enterpriseCode;
        return this.records(await SERVICE.DefaultInventoryBalanceService.get({
            tenant: request.tenant,
            authData: this.serviceAuthData(request),
            query,
            searchOptions: { pageSize: skus.length * 10, pageNumber: 1 }
        }));
    },

    /** Summarizes customer-safe availability keyed by Product code. @param {Object} request Request. @returns {Promise<Object>} Summary by Product code. */
    summarize: async function (request) {
        const policy = this.policy(request?.tenant);
        if (policy.enabled !== true) return {};
        if (!request || !request.tenant) throw new Error('Tenant is required for customer availability summary');
        let products = this.products(request.products, request.tenant);
        if (products.length === 0) return {};
        const owner = SERVICE.DefaultInventoryPublicationService;
        if (typeof owner?.deliveryEnabled !== 'function' && SERVICE.DefaultModuleService?.isLocalModuleActive?.('publish') === true)
            throw new Error('Inventory publication owner is unavailable');
        const admission = { ...request, authData: structuredClone(request.authData || {}) };
        const activated = (await owner?.deliveryEnabled?.(admission)) === true;
        if (!SERVICE.DefaultInventorySourcingService || !SERVICE.DefaultInventoryBalanceService) {
            if (activated) throw new Error('Activated Inventory dependencies unavailable');
            return {};
        }

        let skus = Array.from(new Set(products.flatMap(item => item.skus)));
        const context = activated ? { ...admission, ...owner.scope(admission) } : request;
        let balances = await this.loadBalances(context, skus);
        if (activated) {
            const records = await owner.readConfigured(context);
            const warehouses = new Map(records.filter(item => item.schema === 'warehouse' && item.policy.status === 'ACTIVE')
                .map(item => [item.policy.code, item.policy]));
            balances = balances.filter(item => warehouses.has(item.warehouseCode)).map(item =>
                ({ ...item, priority: warehouses.get(item.warehouseCode).priority }));
        }
        let result = {};
        for (let product of products) {
            let candidates = product.skus.flatMap(sku => SERVICE.DefaultInventorySourcingService.source({
                tenant: context.tenant,
                enterpriseCode: context.enterpriseCode,
                sku: sku
            }, balances));
            let available = candidates.length > 0;
            const status = available ? policy.inStockStatus : policy.outOfStockStatus;
            if (typeof status !== 'string' || !status.trim()) throw new Error('Invalid inventory customer summary status');
            let summary = { available, status };
            if (policy.includeQuantity === true) {
                summary.availableQuantity = candidates.reduce((sum, item) => exact.add(sum, String(item.available)), '0');
            }
            result[product.productCode] = summary;
        }
        return result;
    }
};
