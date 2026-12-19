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
 * @module cart/src/service/defaultCommerceCalculationPortsService
 * @description Resolves Pricing, Promotion, Tax, and Inventory owner evidence for Cart.
 * @layer service
 * @owner cart
 * @override A later active module can extend DefaultCommerceCalculationPortsService through the service loader using the same artifact name.
 */
module.exports = {
    /** Resolves published delivery through the implementing owner's Store policy. */
    activatedDelivery: async function (domain, cart) {
        const owner = SERVICE['Default' + domain[0].toUpperCase() + domain.slice(1) + 'PublicationService'];
        if (typeof owner?.deliveryEnabled !== 'function') {
            if (owner || SERVICE.DefaultModuleService?.isLocalModuleActive?.(domain) === true)
                throw new Error('Scoped delivery owner unavailable');
            return false;
        }
        return (await owner.deliveryEnabled(cart)) === true;
    },
    /** Preserves persisted Cart scope while forwarding calculation inputs and existing internal auth. */
    ownerContext: function (request, cart, authData) {
        if ((cart.tenant && request.tenant && cart.tenant !== request.tenant) ||
            (cart.enterpriseCode && request.enterpriseCode && cart.enterpriseCode !== request.enterpriseCode)) throw new Error('Cart calculation scope mismatch');
        return { ...request, tenant: cart.tenant || request.tenant,
            enterpriseCode: cart.enterpriseCode || request.enterpriseCode, storeCode: cart.storeCode, authData };
    },
    /** Unwraps a standard result envelope while preserving raw provider values. */
    unwrap: function (response) { return response && Object.prototype.hasOwnProperty.call(response, 'result') ? response.result : response; },
    /** Builds service authentication for calculation owner reads. @param {Object} cart Cart context. @returns {Object} Internal service auth data. */
    serviceAuthData: function (cart) {
        return {
            tenant: cart && cart.tenant,
            enterpriseCode: cart && cart.enterpriseCode,
            loginId: 'cartCalculation',
            principalType: 'service',
            userGroups: ['serviceAccountUserGroup'],
            groups: ['serviceAccountUserGroup']
        };
    },
    /** Reads a bounded owner projection. @param {Object} service Generated owner service. @param {string} tenant Tenant code. @param {Object} query Owner query. @param {number} limit Result limit. @returns {Promise<Array>} Matching records. */
    list: function (service, tenant, query, limit, authData) {
        if (!tenant || (authData?.tenant !== undefined && authData.tenant !== tenant))
            return Promise.reject(new Error('A matching calculation tenant is required'));
        return UTILS.readScopedGeneratedRows(service, { tenant, authData, query: { ...query, tenant } }, limit, limit);
    },
    /** Adds enterprise business scope when available. @param {Object} cart Cart context. @param {Object} query Owner query. @returns {Object} Scoped query. */
    scopedQuery: function (cart, query) {
        const scoped = Object.assign({}, query);
        if (cart && cart.enterpriseCode) scoped.enterpriseCode = cart.enterpriseCode;
        return scoped;
    },
    /** Loads active Price Books through the Pricing owner boundary. @param {Object} request Pricing request. @param {Object} authData Internal auth data. @returns {Promise<Array>} Active Price Books. */
    loadPriceBooks: function (request, authData) {
        return this.list(SERVICE.DefaultPriceBookService, request.tenant, this.scopedQuery(request, { currency: request.currency, status: 'ACTIVE' }), 100, authData);
    },
    /** Loads candidate Price Rows through the Pricing owner boundary. @param {Object} request Pricing request. @param {Object} authData Internal auth data. @returns {Promise<Array>} Candidate Price Rows. */
    loadPriceRows: function (request, authData) {
        return this.list(SERVICE.DefaultPriceRowService, request.tenant, this.scopedQuery(request, { productCode: request.productCode, currency: request.currency }), 100, authData);
    },
    /** Selects a governed price row and returns replayable Pricing decision evidence. @param {Object} request Pricing request. @param {Object} cart Cart context. @param {Object} authData Internal auth data. @returns {Promise<Object>} Pricing decision. */
    price: async function (request, cart, authData) {
        request = this.ownerContext(request, cart, authData);
        if (request.priceQuoteCode) {
            if (!SERVICE.DefaultNegotiatedPriceService) throw new Error('Negotiated Pricing is unavailable');
            return SERVICE.DefaultNegotiatedPriceService.decide({...request, correlationId:cart.correlationId});
        }
        if (!SERVICE.DefaultPriceSelectionService) throw new Error('Price selection service is required');
        const exact = SERVICE.DefaultExactAmountService;
        let books, rows;
        if ((await this.activatedDelivery('pricing', cart))) {
            const publication = SERVICE.DefaultPricingPublicationService;
            if (typeof publication.rowProductCodes !== 'function') throw new Error('Pricing row selection owner unavailable');
            request = { ...request, productReferences: undefined };
            const needed = await publication.rowProductCodes(structuredClone(request));
            if (!Array.isArray(needed) || needed.some(code => code !== request.productCode)) throw new Error('Pricing row selection mismatch');
            if (needed.length) {
                const product = SERVICE.DefaultProductDiscoveryService;
                if (typeof product?.consumerReferences !== 'function') throw new Error('Consumed Product publication owner unavailable');
                request = { ...request, locale: cart.locale,
                    productReferences: await product.consumerReferences({ ...request, locale: cart.locale },
                        [{ productCode: request.productCode, sku: request.sku, variantCode: request.variantCode }]) };
            }
            const records = await publication.readConfigured(request);
            books = records.filter(item => item.schema === 'priceBook').map(item => item.policy);
            rows = records.filter(item => item.schema === 'priceRow').map(item => item.policy);
        } else {
            books = await this.loadPriceBooks(request, authData);
            rows = await this.loadPriceRows(request, authData);
        }
        const selection = SERVICE.DefaultPriceSelectionService.select(request, books, rows, exact);
        if (selection.conflicts?.length) throw new Error('Ambiguous eligible price rows');
        if (!selection.selected) throw new Error('No eligible price row');
        return SERVICE.DefaultPricingDecisionService.decide(Object.assign({}, request, { calculationVersion: '1', correlationId: cart.correlationId }), selection.selected, exact);
    },
    /** Creates Cart calculation ports backed by domain owners. @param {Object} cart Cart context. @returns {Object} Pricing, Inventory, Promotion and Tax ports. */
    create: function (cart, originalRequest) {
        const self = this; const exact = SERVICE.DefaultExactAmountService;
        const authData = this.serviceAuthData(cart);
        const original = originalRequest ? { tenant: originalRequest.tenant, enterpriseCode: originalRequest.enterpriseCode,
            storeCode: cart.storeCode, locale: cart.locale || originalRequest.locale, ownerId: cart.ownerId,
            ownerRef: structuredClone(cart.ownerRef),
            authData: structuredClone(originalRequest.authData || {}) } : undefined;
        return {
            exact,
            pricing: async request => {
                return self.price(request, cart, authData);
            },
            inventory: async request => {
                request = self.ownerContext(request, cart, authData);
                const digital = SERVICE.DefaultDigitalCommerceCheckoutService;
                if (digital) {
                    if (typeof digital.availability !== 'function') throw new Error('Digital availability owner unavailable');
                    const availability = await digital.availability({ ...request, locale: cart.locale, ownerRef: structuredClone(cart.ownerRef) },
                        original ? { ...original, productCode: request.productCode } : undefined);
                    if (availability !== undefined) return availability;
                }
                let warehouses;
                if ((await self.activatedDelivery('inventory', cart))) {
                    const records = await SERVICE.DefaultInventoryPublicationService.readConfigured(request);
                    warehouses = new Map(records.filter(item => item.schema === 'warehouse' && item.policy.status === 'ACTIVE')
                        .map(item => [item.policy.code, item.policy]));
                }
                const balances = await self.list(SERVICE.DefaultInventoryBalanceService, request.tenant, self.scopedQuery(request, { sku: request.sku }), 100, authData);
                const eligibleBalances = warehouses ? balances.filter(item => warehouses.has(item.warehouseCode))
                    .map(item => ({ ...item, priority: warehouses.get(item.warehouseCode).priority })) : balances;
                const candidates = SERVICE.DefaultInventorySourcingService.source(request, eligibleBalances);
                return { available: candidates.some(value => exact.compare(value.available, request.quantity) >= 0), strategy: 'PHYSICAL_STOCK', inventoryStrategy: 'PHYSICAL_STOCK', reservableAt: 'CHECKOUT_BEFORE_PAYMENT', guaranteed: false, candidates };
            },
            promotion: async request => {
                request = self.ownerContext(request, cart, authData);
                const activated = await self.activatedDelivery('promotion', cart);
                const owner = SERVICE.DefaultPromotionOperationService;
                if (activated && original && typeof owner?.trustedQuote === 'function') {
                    return owner.trustedQuote(structuredClone(original), {
                        tenant: request.tenant,
                        enterpriseCode: request.enterpriseCode || cart.enterpriseCode,
                        storeCode: cart.storeCode,
                        locale: cart.locale,
                        ownerId: request.ownerId || cart.ownerId,
                        ownerRef: structuredClone(request.ownerRef || cart.ownerRef),
                        cartCode: request.cartCode || cart.code,
                        couponCode: request.couponCode || cart.couponCode,
                        pricedEntries: request.pricedEntries,
                        subtotal: request.subtotal,
                        productCodes: request.productCodes || [],
                        customerGroup: request.customerGroup || cart.customerGroup,
                        currency: request.currency,
                        targetType: 'CART',
                        correlationId: cart.correlationId,
                        idempotencyKey: request.idempotencyKey || cart.idempotencyKey,
                        authData: structuredClone(authData)
                    });
                }
                if (activated) throw new Error('Activated Promotion owner is unavailable');
                if (owner && owner.quote) return owner.quote({
                    tenant: request.tenant, enterpriseCode: request.enterpriseCode || cart.enterpriseCode,
                    storeCode: cart.storeCode, ownerId: request.ownerId || cart.ownerId,
                    cartCode: request.cartCode || cart.code, couponCode: request.couponCode || cart.couponCode,
                    pricedEntries: request.pricedEntries,
                    subtotal: request.subtotal, productCodes: request.productCodes || [],
                    customerGroup: request.customerGroup || cart.customerGroup, currency: request.currency,
                    targetType: 'CART', correlationId: cart.correlationId,
                    idempotencyKey: request.idempotencyKey || cart.idempotencyKey, authData
                });
                const values = await self.list(SERVICE.DefaultPromotionService, request.tenant, self.scopedQuery(request, { status: 'ACTIVE' }), 100, authData);
                const selected = values.find(value => value.actions && value.actions.discountAmount && (!value.conditions || value.conditions.couponRequired !== true) && (!value.conditions || !value.conditions.minimumSubtotal || exact.compare(request.subtotal, value.conditions.minimumSubtotal) >= 0));
                if (!selected) return { discountAmount: '0', reasonCode: 'NO_APPLICABLE_PROMOTION', sourceHash: 'none' };
                return SERVICE.DefaultPromotionDecisionService.decide(Object.assign({}, request, { promotionCode: selected.code, targetType: 'CART', targetCode: cart.code, discountAmount: selected.actions.discountAmount, reasonCode: selected.actions.reasonCode || 'APPLIED', correlationId: cart.correlationId }), selected, exact);
            },
            tax: async request => {
                request = self.ownerContext(request, cart, authData);
                if ((await self.activatedDelivery('tax', cart))) {
                    return await SERVICE.DefaultTaxDecisionEngineService.decide({ ...request,
                        jurisdiction: cart.jurisdiction, correlationId: cart.correlationId }, undefined, exact);
                }
                const values = await self.list(SERVICE.DefaultTaxPolicyService, request.tenant, self.scopedQuery(cart, { jurisdiction: cart.jurisdiction, status: 'ACTIVE' }), 10, authData);
                if (!values[0]) throw new Error('No active tax policy');
                return SERVICE.DefaultTaxDecisionEngineService.decide(Object.assign({}, request, {
                    storeCode: cart.storeCode, correlationId: cart.correlationId }), values[0], exact);
            }
        };
    }
};
