/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
'use strict';
const { matchesPhysicalPurchaseScope } = require('../utils/utils');
const crypto = require('node:crypto');
/**
 * @module cart/src/service/defaultCartOperationService
 * @description Owns Cart domain operations and authoritative calculation evidence across caller
 * contexts.
 * @layer service
 * @owner cart
 * @remarks Cart storage follows typed participant admission while retaining original employee claims.
 * Private generated persistence remains owner-controlled and is never returned as a client credential.
 * Inputs and outputs are specified on each exported member below.
 * Effects and failures remain in the existing owner flow; missing evidence is never synthetic success.
 * Exported members: unwrap, redactCustomerCalculation, policy, storeCode, accessDeniedError,
 * serviceAuthData, persistenceAuthData, assertOwner, cartCode, cartModel, resolveSku,
 * resolveSkuFromSearchProjection, entryModel, findCart, loadCart, loadEntries, response, cartSnapshot,
 * calculationPayload, responseWithValidationAndCalculation, create, read, addEntry, updateEntry,
 * removeEntry, calculate, validateDirect, calculateDirect.
 * @override Customize through the existing loader-visible module members, preserving private
 * authority.
 */
module.exports = {
    /** Unwraps generated service responses. @param {*} response Service response. @returns {*} Unwrapped value. */
    unwrap: function (response) { return response && Object.prototype.hasOwnProperty.call(response, 'result') ? response.result : response; },
    /** Removes backend-only evidence from public customer calculation responses. @param {*} value Calculation value. @returns {*} Customer-safe clone. */
    redactCustomerCalculation: function redactCustomerCalculation(value) {
        if (Array.isArray(value)) return value.map(item => redactCustomerCalculation(item));
        if (!value || typeof value !== 'object') return value;
        const forbidden = { priceRowCode: true, warehouseCode: true, supplierCost: true, internalOnly: true, candidates: true, allocation: true };
        return Object.keys(value).reduce((target, key) => {
            if (!forbidden[key]) target[key] = redactCustomerCalculation(value[key]);
            return target;
        }, {});
    },

    /** Returns effective Cart defaults. @returns {Object} Cart operation policy. */
    policy: function (tenant) {
        return ((CONFIG.get('cart', tenant) || {}).customerApi) || {};
    },

    /** Delegates explicit store reference validation to its existing Store owner. @param {Object} request Caller context. @param {string} [persistedStoreCode] Owned cart store. @returns {string} Store code. */
    storeCode: function (request, persistedStoreCode) {
        const service = SERVICE.DefaultStoreContextService;
        if (!service || typeof service.resolveStoreCode !== 'function') throw new Error('Store context service is unavailable');
        return service.resolveStoreCode(request, persistedStoreCode);
    },

    /** Builds a customer-safe access denial without leaking cart ownership. @returns {Error} Access denial. */
    accessDeniedError: function () {
        return typeof CLASSES !== 'undefined' && CLASSES.NodicsError ?
            new CLASSES.NodicsError('ERR_AUTH_00003', 'current user do not have access to this resource') :
            new Error('Customer Cart not found');
    },

    /** Builds service-account authorization context for internal Product variant SKU lookup. @param {Object} request Request. @returns {Object} Service authorization data. */
    serviceAuthData: function (request) {
        return Object.assign({}, request.authData || {}, {
            tenant: request.tenant,
            enterpriseCode: request.enterpriseCode,
            entCode: request.enterpriseCode,
            loginId: 'cartSkuResolution',
            principalType: 'service',
            userGroups: ['serviceAccountUserGroup'],
            groups: ['serviceAccountUserGroup']
        });
    },
    /**
     * Keeps employee bearer claims intact while admitting scoped generated Cart persistence behind
     * participant commands.
     * @param {Object} request Original owner request with tenant, authData and operation selectors;
     * payload is not authority.
     * @returns {Object} Authentication context appropriate to already admitted scoped persistence.
     * @remarks Effects: Derives an internal context or preserves the original; does not mutate signed
     * claims.
     * Failure behavior: Propagates invalid original participant or private persistence admission.
     * @override Override through the effective module member; retain the original owner, scope and
     * evidence checks described above.
     */
    persistenceAuthData: function (request) {
        if ((request.auctionFunds || request.merchantScope) && request.ownerRef?.schema === 'customer') {
            const auth = request.authData || {};
            if (auth.principalType !== 'customer' || auth.tokenType !== 'access' || auth.tenant !== request.tenant ||
                request.ownerRef.module !== 'profile' || request.ownerRef.code !== request.ownerId ||
                request.actorRef?.code !== (auth.principalId || auth.code || auth.loginId) ||
                request.actorRef?.loginId !== auth.loginId) throw this.accessDeniedError();
            return this.serviceAuthData(request);
        }
        if (request.ownerRef?.schema !== 'enterprise') return request.authData;
        const auth = request.authData || {}, enterprise = auth.enterpriseCode || auth.entCode;
        const security = SERVICE.DefaultSecuredRequestPipelineService;
        if (auth.principalType !== 'human' || auth.tokenType !== 'access' || auth.tenant !== request.tenant || auth.isSystem ||
            request.ownerRef.module !== 'profile' || request.ownerRef.code !== enterprise || request.ownerId !== enterprise ||
            request.actorRef?.loginId !== auth.loginId || !security ||
            !['commerce.cart.own', 'commerce.checkout.place'].some(permission => security.isPermissionGranted(permission, security.getGrantedPermissions(request), {})))
            throw this.accessDeniedError();
        return this.serviceAuthData(request);
    },
    /**
     * Typed owners cannot access records belonging to another owner kind even when their textual IDs
     * match.
     * @param {Object} request Original owner request with tenant, authData and operation selectors;
     * payload is not authority.
     * @param {Object} cart Persisted Cart including retained typed owner and participant evidence.
     * @returns {Object} The unchanged Cart after typed owner continuity is established.
     * @remarks Effects: Read-only comparison; no Cart rebinding or migration.
     * Failure behavior: Rejects foreign owner kind/code or mismatched retained participant evidence.
     * @override Override through the effective module member; retain the original owner, scope and
     * evidence checks described above.
     */
    assertOwner: function (request, cart) {
        if (cart && (request.ownerRef?.schema === 'enterprise' || cart.ownerRef) &&
            !require('node:util').isDeepStrictEqual(request.ownerRef, cart.ownerRef)) throw this.accessDeniedError();
        if (cart && request.merchantScope && (!require('node:util').isDeepStrictEqual(request.merchantScope, cart.merchantScope) ||
            cart.participantEnterpriseCode !== request.participantEnterpriseCode)) throw this.accessDeniedError();
        return cart;
    },

    /** Creates a stable cart code. @param {Object} request Request. @returns {string} Cart code. */
    cartCode: function (request) {
        const storeCode = this.storeCode(request);
        return (request.payload || {}).cartCode || 'cart_' + crypto.createHash('sha1').update([request.tenant, request.ownerId, storeCode].join('|')).digest('hex').slice(0, 16);
    },

    /** Builds a Cart model from a caller-scoped request. @param {Object} request Request. @returns {Object} Cart model. */
    cartModel: function (request) {
        const defaults = require('../../config/properties').cart.customerApi;
        const policy = this.policy(request.tenant), payload = request.payload || {}, storeCode = this.storeCode(request);
        return {
            code: this.cartCode(request),
            tenant: request.tenant,
            enterpriseCode: request.enterpriseCode || payload.enterpriseCode,
            ownerId: request.ownerId,
            ownerRef: request.ownerRef,
            actorRef: request.actorRef,
            participantEnterpriseCode: request.participantEnterpriseCode,
            merchantScope: request.merchantScope,
            storeCode: storeCode,
            channelCode: payload.channelCode || policy.defaultChannelCode || defaults.defaultChannelCode,
            locale: payload.locale || request.locale || policy.defaultLocale || defaults.defaultLocale,
            jurisdiction: payload.jurisdiction || policy.defaultJurisdiction || defaults.defaultJurisdiction,
            currency: payload.currency || policy.defaultCurrency || defaults.defaultCurrency,
            status: 'ACTIVE',
            active: true,
            revision: 0,
            correlationId: request.correlationId || request.requestId || this.cartCode(request)
        };
    },

    /** Resolves an internal SKU from a customer-safe Product variant code when the customer request does not expose a raw SKU. @param {Object} request Request. @returns {Promise<string|undefined>} Resolved SKU. */
    resolveSku: async function (request) {
        let payload = request.payload || {};
        const reader = SERVICE.DefaultProductDiscoveryService;
        if ((payload.variantCode || payload.sku) && reader && typeof reader.resolveVariantSku === 'function') {
            const scopeRequest = { ...request, query: {}, entCode: request.enterpriseCode, authData: this.serviceAuthData(request),
                productCode: payload.productCode, variantCode: payload.variantCode, sku: payload.sku };
            if (await reader.activeSelection(scopeRequest) !== undefined) {
                const sku = await reader.resolveVariantSku(scopeRequest);
                if (payload.sku && payload.sku !== sku) throw new CLASSES.NodicsError('ERR_CART_PRODUCT_UNAVAILABLE');
                return sku;
            }
        }
        if (payload.sku) return payload.sku;
        if (!payload.variantCode) return undefined;
        let service = SERVICE.DefaultProductVariantService;
        if (service && typeof service.get === 'function') {
            let query = {
                tenant: request.tenant,
                code: payload.variantCode,
                productCode: payload.productCode,
                status: 'ACTIVE'
            };
            if (request.enterpriseCode) query.enterpriseCode = request.enterpriseCode;
            let response = await service.get({
                tenant: request.tenant,
                authData: this.serviceAuthData(request),
                query,
                searchOptions: { pageSize: 1, pageNumber: 1 }
            });
            let result = this.unwrap(response);
            let variant = Array.isArray(result) ? result[0] : result;
            if (variant && variant.sku) return variant.sku;
        }
        return this.resolveSkuFromSearchProjection(request);
    },

    /** Resolves SKU from an internal Online Product search projection field that is not exposed by public PDP/PLP. @param {Object} request Request. @returns {Promise<string|undefined>} Resolved SKU. */
    resolveSkuFromSearchProjection: async function (request) {
        let payload = request.payload || {}, service = SERVICE.DefaultProductSearchProjectionService;
        if (!payload.productCode || !payload.variantCode) return undefined;
        if (typeof service?.get !== 'function') {
            if (typeof SERVICE.DefaultProductVariantService?.get !== 'function') throw new Error('Product variant lookup is unavailable');
            return undefined;
        }
        let query = { tenant: request.tenant, productCode: payload.productCode, status: 'CURRENT' };
        if (request.enterpriseCode) query.enterpriseCode = request.enterpriseCode;
        if (request.storeCode) query.storeCode = request.storeCode;
        if (request.locale) query.locale = request.locale;
        let response = await service.get({
            tenant: request.tenant,
            authData: this.serviceAuthData(request),
            query,
            searchOptions: { pageSize: 5, pageNumber: 1 }
        });
        let result = this.unwrap(response);
        let projections = Array.isArray(result) ? result : result ? [result] : [];
        for (let projection of projections) {
            let sku = projection && projection.payload && projection.payload.variantSkuMap && projection.payload.variantSkuMap[payload.variantCode];
            if (sku) return sku;
        }
        return undefined;
    },

    /** Keeps numeric API inputs compatible with the Cart decimal-string schema and rejects containers before coercion. */
    entryQuantity: function (quantity) {
        if (typeof quantity !== 'string' && typeof quantity !== 'number') throw new CLASSES.NodicsError('ERR_CART_VALIDATION_FAILED');
        return String(quantity);
    },

    /** Builds a Cart Entry model from a caller-scoped request. @param {Object} request Request. @returns {Promise<Object>} Entry model. */
    entryModel: async function (request) {
        let payload = request.payload || {};
        if (!payload.productCode || !(payload.variantCode || payload.sku) || !payload.quantity) throw new Error('Product, SKU or variant, and quantity are required for Cart entry');
        let sku = await this.resolveSku(request);
        if (!sku) throw new CLASSES.NodicsError('ERR_CART_PRODUCT_UNAVAILABLE');
        return {
            code: payload.entryCode || [request.cartCode, payload.productCode, sku].join('|'),
            tenant: request.tenant,
            enterpriseCode: request.enterpriseCode || payload.enterpriseCode,
            ownerId: request.ownerId,
            ownerRef: request.ownerRef,
            actorRef: request.actorRef,
            participantEnterpriseCode: request.participantEnterpriseCode,
            cartCode: request.cartCode,
            productCode: payload.productCode,
            variantCode: payload.variantCode,
            priceQuoteCode: payload.priceQuoteCode,
            sku: sku,
            quantity: this.entryQuantity(payload.quantity),
            status: 'ACTIVE',
            active: true,
            revision: 0,
            correlationId: request.correlationId || request.requestId || request.cartCode
        };
    },

    /** Finds an owned Cart without inventing or migrating its identity. @param {Object} request Request. @returns {Promise<Object|undefined>} Cart when present. */
    findCart: async function (request) {
        let query = { tenant: request.tenant, code: request.cartCode, ownerId: request.ownerId };
        if (request.enterpriseCode) query.enterpriseCode = request.enterpriseCode;
        const rows = await UTILS.readScopedGeneratedRows(SERVICE.DefaultCartService,
            { tenant: request.tenant, authData: this.persistenceAuthData(request), query }, 2, 1);
        return this.assertOwner(request, rows[0]);
    },

    /** Loads an owned Cart and rejects conflicting store references before operations. @param {Object} request Request. @returns {Promise<Object>} Cart. */
    loadCart: async function (request) {
        let cart = await this.findCart(request);
        if (!cart) throw this.accessDeniedError();
        this.storeCode({ storeCode: cart.storeCode });
        request.storeCode = this.storeCode(request, cart.storeCode);
        return cart;
    },

    /** Resolves the positive entry limit used by this tenant's calculation and read pages. */
    entryLimit: function (tenant) {
        const defaults = require('../../config/properties').cart.limits;
        const configured = CONFIG.get('cart', tenant)?.limits?.maximumCartEntries;
        const value = configured === undefined ? defaults.maximumCartEntries : configured;
        const maximum = typeof value === 'string' && value.trim() ? Number(value) : value;
        if (!Number.isSafeInteger(maximum) || maximum < 1) throw new Error('Invalid Cart entry limit');
        return maximum;
    },

    /** Reads all active owned entries, retaining access to older baskets after a deployment lowers its limit. */
    loadEntries: async function (request, enforceLimit = false) {
        const maximum = this.entryLimit(request.tenant);
        const query = { tenant: request.tenant, cartCode: request.cartCode, ownerId: request.ownerId, status: 'ACTIVE' };
        if (request.enterpriseCode) query.enterpriseCode = request.enterpriseCode;
        return UTILS.readScopedGeneratedRows(SERVICE.DefaultCartEntryService,
            { tenant: request.tenant, authData: this.persistenceAuthData(request), query }, maximum,
            enforceLimit ? maximum : undefined);
    },

    /** Builds a customer-safe Cart response. @param {Object} request Request. @param {Object} cart Cart. @returns {Promise<Object>} Response. */
    response: async function (request, cart) {
        request.cartCode = cart.code;
        return { cart: cart, entries: await this.loadEntries(request) };
    },
    /** Loads a complete Cart snapshot for validation and calculation. @param {Object} request Request. @returns {Promise<Object>} Cart with entries. */
    cartSnapshot: async function (request) {
        const cart = await this.loadCart(request);
        request.cartCode = cart.code;
        return Object.assign({}, cart, {
            entries: await this.loadEntries(request),
            correlationId: request.correlationId || request.requestId || cart.correlationId
        });
    },
    /** Builds a calculation/validation payload from caller context and current cart revision. @param {Object} request Request. @param {Object} cart Cart. @returns {Object} Payload. */
    calculationPayload: function (request, cart) {
        return Object.assign({}, request.payload || {}, {
            expectedRevision: cart.revision,
            idempotencyKey: request.idempotencyKey || request.payload && request.payload.idempotencyKey
        });
    },
    /** Returns Cart, entries, validation, and calculation evidence after a customer-visible mutation. @param {Object} request Request. @returns {Promise<Object>} Mutation response. */
    responseWithValidationAndCalculation: async function (request) {
        const cart = await this.cartSnapshot(request);
        const payload = this.calculationPayload(request, cart);
        const operationRequest = Object.assign({}, request, { cartCode: cart.code, payload });
        const validation = await this.validateDirect(operationRequest);
        if (validation.status === 'BLOCKED') {
            const reasons = validation.blockingReasons || [];
            const code = reasons.length && reasons.every(reason => reason.code === 'STOCK_UNAVAILABLE')
                ? 'ERR_CART_INVENTORY_UNAVAILABLE' : 'ERR_CART_VALIDATION_FAILED';
            const error = new CLASSES.NodicsError(code);
            error.validation = validation;
            throw error;
        }
        const calculation = await this.calculateDirect(operationRequest);
        return { cart, entries: cart.entries, validation, calculation };
    },

    /** Returns the caller's selected Cart or the first open successor of its original default Store basket. */
    shoppingCart: async function (request, originalCode) {
        const read = async index => {
            const code = index ? originalCode + '_' + index : originalCode;
            const row = await this.findCart({ ...request, cartCode: code });
            if (row) {
                this.storeCode({ storeCode: row.storeCode });
                this.storeCode(request, row.storeCode);
                if (!(row.status === 'ACTIVE' && row.active === true || row.status === 'PLACED' && row.active === false))
                    throw new CLASSES.NodicsError('ERR_CART_CLOSED');
            }
            return { code, row };
        };
        const first = await read(0);
        if (first.row?.status !== 'PLACED') return first;
        if (request.payload?.cartCode) throw new CLASSES.NodicsError('ERR_CART_CLOSED');
        // Completed numbered baskets form a contiguous prefix. Exact indexed probes keep long purchase histories logarithmic.
        let low = 0, high = 1, candidate = await read(high);
        while (candidate.row?.status === 'PLACED') {
            low = high;
            high *= 2;
            if (!Number.isSafeInteger(high)) throw new Error('Cart sequence cannot be resolved');
            candidate = await read(high);
        }
        while (!candidate.row && low + 1 < high) {
            const middle = low + Math.floor((high - low) / 2);
            const earlier = await read(middle);
            if (earlier.row?.status === 'PLACED') low = middle;
            else { high = middle; candidate = earlier; }
        }
        return candidate;
    },

    /** Preserves historical Carts, restores an active one or atomically inserts its owner-scoped successor. */
    create: async function (request) {
        if (request.auctionFunds) throw new Error('Selected auction Cart is immutable');
        const model = this.cartModel(request);
        const { code, row } = await this.shoppingCart(request, model.code);
        if (request.authData?.accessRestriction !== undefined &&
            (!matchesPhysicalPurchaseScope(request, model.storeCode) || request.payload?.cartCode || model.code !== code))
            throw new CLASSES.NodicsError('ERR_CART_CLOSED');
        const lookup = { ...request, cartCode: code };
        if (!row) {
            model.code = code;
            try {
                await SERVICE.DefaultCartService.save({ tenant: request.tenant, authData: this.persistenceAuthData(request), model,
                    options: { insertOnly: true, recursive: false } });
            } catch (error) {
                // Concurrent first use is successful only if the same owned Cart was actually inserted.
                if (!await this.findCart(lookup)) throw error;
            }
        } else if (request.payload?.cartCode) {
            const changes = Object.fromEntries(['currency','jurisdiction','locale','channelCode']
                .filter(key => request.payload[key] !== undefined).map(key => [key, model[key]]));
            if (Object.keys(changes).length) {
                await SERVICE.DefaultCartWriteClaimService.edit(lookup, 'REPLACE', code, changes);
            }
        }
        const saved = await this.findCart(lookup);
        if (!saved || saved.storeCode !== model.storeCode || saved.active !== true || saved.status !== 'ACTIVE')
            throw new CLASSES.NodicsError('ERR_CART_CLOSED');
        return this.response(lookup, saved);
    },

    /**
     * Acquires the private Cart fence for an independently admitted original Checkout order and command.
     */
    acquireCheckoutClaim: function (request, orderCode) { return SERVICE.DefaultCartWriteClaimService.acquireCheckout(request, orderCode); },
    /** Reads the exact original Checkout claim without creating a record. */
    retainedCheckoutClaim: function (request, orderCode) { return SERVICE.DefaultCartWriteClaimService.retainedCheckout(request, orderCode); },
    /** Fences retirement only after Checkout proves its original retained Order and entries. */
    adoptPlacedCheckoutClaim: function (request, orderCode, expectedEntryCodes) {
        return SERVICE.DefaultCartWriteClaimService.adoptClosure(request, orderCode, expectedEntryCodes);
    },
    /** Admits the one original effects dispatcher after Checkout preflight. */
    startCheckoutEffects: function (request, claim) { return SERVICE.DefaultCartWriteClaimService.startEffects(request, claim); },
    /** Releases exact Checkout preparation after positive evidence that no effects were dispatched. */
    releaseCheckoutClaim: function (request, claim) { return SERVICE.DefaultCartWriteClaimService.releaseCheckout(request, claim); },
    /** Retires original entries and Cart while retaining the matching terminal fence. */
    finishCheckoutClaim: function (request, claim) { return SERVICE.DefaultCartWriteClaimService.finishCheckout(request, claim); },
    /** Releases this original operation only when Checkout has proven terminal compensation before closure. */
    releaseCompensatedCheckoutClaim: function (request, orderCode) {
        return SERVICE.DefaultCartWriteClaimService.releaseCompensated(request, orderCode);
    },

    /** Requires the original Cart to be open before accepting a customer entry change. */
    editableCart: async function (request) {
        const row = await this.loadCart(request);
        if (row.status !== 'ACTIVE' || row.active !== true) throw new CLASSES.NodicsError('ERR_CART_CLOSED');
        return row;
    },

    /** Reads an owned Cart. @param {Object} request Request. @returns {Promise<Object>} Cart response. */
    read: async function (request) {
        return this.response(request, await this.loadCart(request));
    },

    /** Adds an active entry to an owned Cart. @param {Object} request Request. @returns {Promise<Object>} Cart response. */
    addEntry: async function (request) {
        if (request.auctionFunds) throw new Error('Selected auction Cart is immutable');
        let cart = await this.editableCart(request);
        request.storeCode = request.storeCode || cart.storeCode;
        request.locale = request.locale || cart.locale;
        let entry = await this.entryModel(request);
        await SERVICE.DefaultCartWriteClaimService.edit(request, 'ADD', entry.code, entry);
        return this.responseWithValidationAndCalculation(request);
    },

    /** Updates quantity for an active owned Cart entry. @param {Object} request Request. @returns {Promise<Object>} Cart response. */
    updateEntry: async function (request) {
        if (request.auctionFunds) throw new Error('Selected auction Cart is immutable');
        let payload = request.payload || {};
        if (!request.entryCode || !payload.quantity) throw new Error('Entry code and quantity are required');
        await this.editableCart(request);
        await SERVICE.DefaultCartWriteClaimService.edit(request, 'UPDATE', request.entryCode, { quantity: this.entryQuantity(payload.quantity) });
        return this.responseWithValidationAndCalculation(request);
    },

    /** Marks an owned Cart entry removed. @param {Object} request Request. @returns {Promise<Object>} Cart response. */
    removeEntry: async function (request) {
        if (request.auctionFunds) throw new Error('Selected auction Cart is immutable');
        if (!request.entryCode) throw new Error('Entry code is required');
        await this.editableCart(request);
        await SERVICE.DefaultCartWriteClaimService.edit(request, 'REMOVE', request.entryCode, { status: 'REMOVED', active: true });
        return this.responseWithValidationAndCalculation(request);
    },

    /** Starts the governed Cart calculation pipeline. @param {Object} request Tenant-scoped calculation request. @returns {Promise<Object>} Calculation response. */
    calculate: function (request) {
        return SERVICE.DefaultPipelineService.start('commerceCartCalculationPipeline', request, {}).then(result => request.internalUse === true ? result : this.redactCustomerCalculation(result));
    },
    /** Loads an owned Cart and performs non-mutating validation through owner read ports. @param {Object} request Tenant and customer request. @returns {Promise<Object>} Validation result. */
    validateDirect: async function (request) {
        const cart = await this.cartSnapshot(request);
        const validationCart = Object.assign({}, cart, {
            couponCode: request.payload && request.payload.couponCode,
            customerGroup: request.payload && request.payload.customerGroup,
            idempotencyKey: request.payload && request.payload.idempotencyKey || request.idempotencyKey
        });
        const result = await SERVICE.DefaultCartValidationService.validate(validationCart, SERVICE.DefaultCommerceCalculationPortsService.create(validationCart, request));
        return request.internalUse === true ? result : this.redactCustomerCalculation(result);
    },
    /** Loads an owned Cart and persists an exact calculation snapshot. @param {Object} request Tenant and customer request. @returns {Promise<Object>} Stored calculation. */
    calculateDirect: async function (request) {
        const cart = await this.loadCart(request);
        if (request.payload.expectedRevision !== undefined && Number(request.payload.expectedRevision) !== Number(cart.revision)) throw new Error('Cart revision conflict');
        const entries = await this.loadEntries(request, true);
        const calculationCart = Object.assign({}, cart, {
            entries,
            correlationId: request.correlationId || request.requestId,
            enterpriseCode: request.enterpriseCode || cart.enterpriseCode,
            couponCode: request.payload && request.payload.couponCode,
            customerGroup: request.payload && request.payload.customerGroup,
            idempotencyKey: request.payload && request.payload.idempotencyKey || request.idempotencyKey
        });
        const result = await SERVICE.DefaultCartCalculationEngineService.calculate(calculationCart, SERVICE.DefaultCommerceCalculationPortsService.create(calculationCart, request));
        const sourceHash = crypto.createHash('sha256').update(JSON.stringify(result)).digest('hex');
        const calculationCode = request.payload.calculationCode || ['calc', cart.code, cart.revision].join('-');
        const model = Object.assign({}, result, { code: calculationCode, ownerId: request.ownerId, cartRevision: cart.revision, status: 'CURRENT', active: true, revision: 0, sourceHash, calculatedAt: new Date() });
        const saved = await SERVICE.DefaultCartCalculationService.save({ tenant: request.tenant, authData: this.persistenceAuthData(request), model }).then(this.unwrap);
        return request.internalUse === true ? saved : this.redactCustomerCalculation(saved);
    }
};
