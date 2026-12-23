/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';
const { isDeepStrictEqual } = require('node:util');
const { isAcknowledgedGeneratedFind, isCompleteGeneratedFind } = require('../../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils');
const { confirmedModuleResponsePayload } = require('../../../../../../../nodics.foundation/modules/nService/src/utils/utils');

/**
 * @module product/service/defaultProductSearchEnrichmentService
 * @description Orchestrates customer-safe Pricing, Inventory and DigitalCore summaries for Product search projections.
 * @layer service
 * @owner product
 * @override Later projects may override enrichment orchestration while Pricing, Inventory and Promotion retain source-of-truth ownership.
 */
module.exports = {
    /** Initializes the service lifecycle. @returns {Promise<boolean>} Initialization result. */
    init: function () { return Promise.resolve(true); },
    /** Completes the service lifecycle. @returns {Promise<boolean>} Initialization result. */
    postInit: function () { return Promise.resolve(true); },

    /** Reads complete, active accelerator records using the original tenant, actor, fixed schema and scalar filters. */
    readDomainRecords: async function (request, options) {
        const { moduleName, serviceName, schemaName } = options;
        const query = { ...options.query, tenant: request.tenant };
        if (typeof request.tenant !== 'string' || !request.tenant ||
            [request.tenantCode, request.authData?.tenant, request.authData?.tenantCode].some(tenant => tenant !== undefined && tenant !== request.tenant) ||
            Object.values(query).some(value => typeof value !== 'string' || !value))
            throw new Error('Product enrichment scope is incomplete');
        const service = SERVICE[serviceName];
        const modelName = schemaName.charAt(0).toUpperCase() + schemaName.slice(1) + 'Model';
        const model = service?.get ? undefined : global.NODICS?.getModels?.(moduleName, request.tenant)?.[modelName];
        if (!(typeof service?.get === 'function' || typeof model?.getItems === 'function'))
            throw new Error('Product enrichment reader is unavailable');
        const pageSize = options.unique ? 2 : CONFIG.get('defaultPageSize', request.tenant);
        if (!Number.isSafeInteger(pageSize) || pageSize < 1) throw new Error('Product enrichment page size is invalid');
        const records = [], seen = new Set();
        const authority = structuredClone({ tenant: request.tenant, auth: request.authData });
        let expected;
        for (let pageNumber = 1; ; pageNumber++) {
            const scoped = { tenant: request.tenant, authData: request.authData, query: { ...query } };
            const sort = { code: 1 };
            const input = model
                ? { ...scoped, searchOptions: { limit: pageSize, skip: records.length, sort } }
                : { ...scoped, searchOptions: { pageSize, pageNumber, sort }, options: { recursive: false, skipItemCache: true } };
            const response = await (model ? model.getItems(input) : service.get(input));
            if (request.tenant !== authority.tenant || input.tenant !== authority.tenant ||
                !isDeepStrictEqual(request.authData, authority.auth) || !isDeepStrictEqual(input.query, query) ||
                !isAcknowledgedGeneratedFind(response)) throw new Error('Product enrichment read was not confirmed');
            const page = !model && Object.hasOwn(response, 'data') ? response.data : response;
            const rows = Array.isArray(page) ? page : page?.result;
            const count = Array.isArray(page) ? undefined : page?.count;
            if (!isAcknowledgedGeneratedFind(page) || !Array.isArray(rows) ||
                (!model && (page.code !== 'SUC_FIND_00000' || !Number.isSafeInteger(count))) ||
                [page.total, page.totalCount].some(total => total !== undefined && total !== count) ||
                (count !== undefined && (!Number.isSafeInteger(count) || count < 0)) ||
                (expected !== undefined && count !== expected) || rows.length > pageSize ||
                (options.unique && (rows.length > 1 || count > 1)))
                throw new Error('Product enrichment read was not confirmed');
            expected = count;
            for (const row of rows) {
                if (!row || typeof row.code !== 'string' || !row.code || seen.has(row.code) ||
                    Object.entries(query).some(([key, value]) => row[key] !== value))
                    throw new Error('Product enrichment row does not match its scope');
                seen.add(row.code);
                records.push(row);
            }
            if (expected === undefined) {
                if (!options.unique && rows.length === pageSize) throw new Error('Product enrichment count is required');
                return records;
            }
            if (records.length === expected) return records;
            if (records.length > expected || rows.length !== pageSize) throw new Error('Product enrichment page is incomplete');
        }
    },

    /** Returns Product publication policy. @returns {Object} Policy. */
    policy: function (tenant) { return ((CONFIG.get('product', tenant) || {}).publication) || {}; },

    /** Returns one enrichment policy. @param {string} kind Enrichment kind. @returns {Object} Policy. */
    enrichmentPolicy: function (kind, tenant) { return (((this.policy(tenant).searchEnrichment || {})[kind]) || {}); },

    /** Returns service account auth data for cross-domain summary calls. @param {Object} request Request. @returns {Object} Auth data. */
    serviceAuthData: function (request) {
        return {
            enterpriseCode: request.enterpriseCode ?? request.authData?.entCode,
            entCode: request.enterpriseCode ?? request.authData?.entCode,
            tenant: request.tenant,
            loginId: 'productSearchPublication',
            principalType: 'service',
            userGroups: ['serviceAccountUserGroup'],
            groups: ['serviceAccountUserGroup']
        };
    },

    /** Returns Product variant SKUs for internal summary calls. @param {Array} variants Product variants. @returns {Array} SKUs. */
    variantSkus: function (variants) {
        return Array.from(new Set((variants || []).map(variant => variant && variant.sku).filter(Boolean).map(String)));
    },

    /** Checks approved delivery through its owner while preserving optional enrichment. */
    assertConsumerProvider: async function (domain, ownerName, request, input, policy, service) {
        const owner = SERVICE[ownerName];
        if (typeof owner?.deliveryEnabled !== 'function') {
            if (owner || SERVICE.DefaultModuleService?.isLocalModuleActive?.(domain) === true)
                throw new Error('Activated ' + domain + ' owner is unavailable');
            return;
        }
        if ((await owner.deliveryEnabled({ ...request, storeCode: input.storeCode })) &&
            (policy.enabled === false || !service || typeof service.summarize !== 'function')) {
            throw new Error('Activated ' + domain + ' customer summary provider is unavailable');
        }
    },

    /** Checks the owner's successful exact-size generated read before using retained publication or Store facts. */
    confirmedRetainedRows: function (response, expected) {
        return isCompleteGeneratedFind(response, expected) && response.count === expected && response.result.length === expected;
    },

    /** Resolves indexed identities to retained catalogue records without trusting incomplete indexed scope or payload. */
    retainedProjections: async function (request, rows) {
        if (!rows.length) return [];
        const codes = [...new Set(rows.map(row => row.code))];
        if (codes.some(code => typeof code !== 'string' || !code) || !SERVICE.DefaultProductSearchProjectionService) {
            throw new Error('Retained Product projection authority is unavailable');
        }
        const authority = structuredClone({ tenant: request.tenant, storeCode: request.storeCode, auth: request.authData });
        if ([request.authData?.tenant, request.authData?.tenantCode, request.tenantCode].some(tenant =>
            tenant !== undefined && tenant !== request.tenant)) throw new Error('Retained Product projection scope mismatch');
        const response = await SERVICE.DefaultProductSearchProjectionService.get({
            tenant: request.tenant, authData: this.serviceAuthData(request),
            query: { tenant: request.tenant, storeCode: request.storeCode, code: { $in: codes } },
            options: { recursive: false, skipItemCache: true },
            searchOptions: { pageSize: codes.length + 1, limit: codes.length + 1, pageNumber: 1 }
        });
        const retained = response && response.result;
        if (!isDeepStrictEqual(authority, { tenant: request.tenant, storeCode: request.storeCode, auth: request.authData }) ||
            !this.confirmedRetainedRows(response, codes.length)) {
            throw new Error('Retained Product projection authority is incomplete');
        }
        const byCode = new Map(retained.map(row => [row.code, row]));
        return rows.map(row => {
            const stored = byCode.get(row.code);
            if (!stored || ['tenant', 'storeCode', 'productCode', 'locale', 'publicationVersion', 'sourceHash'].some(key => stored[key] !== row[key]) ||
                !['CURRENT', 'STALE'].includes(stored.status) || stored.status !== row.status ||
                (row.enterpriseCode !== undefined && row.enterpriseCode !== stored.enterpriseCode)) {
                throw new Error('Retained Product projection scope mismatch');
            }
            return stored;
        });
    },

    /** Batches live consumer summaries once per owner/result set; retained projections are never mutated. */
    consumerSummaries: async function (request, rows) {
        if (!rows.length) return { prices: {}, availability: {} };
        rows = await this.retainedProjections(request, rows);
        if (rows.some(row => row.status !== 'STALE')) throw new Error('Retained Product projection scope mismatch');
        const enterprises = new Set(rows.map(row => row.enterpriseCode));
        const enterpriseCode = rows[0].enterpriseCode;
        const auth = request.authData || {};
        if (enterprises.size !== 1 || typeof enterpriseCode !== 'string' || !enterpriseCode.trim() ||
            enterpriseCode !== enterpriseCode.trim() ||
            rows.some(row => row.tenant !== request.tenant || row.storeCode !== request.storeCode) ||
            [auth.enterpriseCode, auth.entCode].some(value => value !== undefined && value !== enterpriseCode)) {
            throw new Error('Activated Product enterprise scope is invalid');
        }
        request = { ...request, enterpriseCode, entCode: enterpriseCode,
            authData: { ...auth, enterpriseCode, entCode: enterpriseCode } };
        const pricing = this.enrichmentPolicy('pricing', request.tenant);
        const priceService = SERVICE[pricing.serviceName];
        (await this.assertConsumerProvider('pricing', 'DefaultPricingPublicationService', request, request, pricing, priceService));
        const products = new Map(), references = new Map();
        for (const row of rows) {
            if (typeof row.publicationVersion !== 'string' || !/^[a-f0-9]{64}$/.test(row.publicationVersion) ||
                references.has(row.productCode) && references.get(row.productCode).targetVersion !== row.publicationVersion) {
                throw new Error('Conflicting retained Product version');
            }
            references.set(row.productCode, { productCode: row.productCode, storeCode: row.storeCode,
                targetVersion: row.publicationVersion });
            const skus = products.get(row.productCode) || new Set();
            Object.values((row.payload || {}).variantSkuMap || {}).filter(sku => typeof sku === 'string' && sku)
                .forEach(sku => skus.add(sku));
            products.set(row.productCode, skus);
        }
        const context = { tenant: request.tenant, enterpriseCode: request.enterpriseCode,
            storeCode: request.storeCode, authData: this.serviceAuthData(request),
            now: request.now, correlationId: request.correlationId };
        let currency;
        if (pricing.enabled !== false && priceService && typeof priceService.summarize === 'function') {
            if (!SERVICE.DefaultStoreService || typeof SERVICE.DefaultStoreService.get !== 'function') {
                throw new Error('Activated Product selling currency owner is unavailable');
            }
            const response = await SERVICE.DefaultStoreService.get({
                tenant: request.tenant, authData: context.authData,
                query: { tenant: request.tenant, code: request.storeCode },
                options: { recursive: false, skipItemCache: true },
                searchOptions: { pageSize: 2, pageNumber: 1 }
            });
            const stores = response && response.result;
            const store = this.confirmedRetainedRows(response, 1) ? stores[0] : undefined;
            const owner = store && store.enterpriseRef;
            if (!store || store.tenant !== request.tenant || store.code !== request.storeCode ||
                (owner !== undefined && owner?.code !== enterpriseCode) ||
                store.status !== 'ACTIVE' || store.active === false ||
                typeof store.defaultCurrency !== 'string' || !/^[A-Z][A-Z0-9_]{2,15}$/.test(store.defaultCurrency)) {
                throw new Error('Activated Product selling currency is unavailable');
            }
            currency = store.defaultCurrency;
        }
        const [prices, availability] = await Promise.all([
            pricing.enabled !== false && priceService && typeof priceService.summarize === 'function'
                ? priceService.summarize({ ...context, productCodes: [...products.keys()], productReferences: [...references.values()],
                    currency, quantity: pricing.defaultQuantity }) : {},
            this.consumerAvailability({ ...request, authData: auth }, rows)
        ]);
        return { prices, availability };
    },

    /** Partitions already retained consumer projections by availability owner. @param {Object} request Retained enterprise and selected Store/locale context. @param {Array} rows Product-verified STALE projections. @returns {Promise<Object>} Customer-safe summaries by Product; no catalogue or stock writes. @throws Owner faults reject without indexed/physical fallback for digital offers. @override Preserve one physical batch, distinct Product pool reads and customer redaction. */
    consumerAvailability: async function (request, rows) {
        const policy = this.enrichmentPolicy('inventory', request.tenant);
        const service = SERVICE[policy.serviceName];
        const physical = new Map(), digital = new Map();
        for (const row of rows) {
            const attributes = row.payload?.localizedAttributes || {};
            if (attributes.productType === 'DIGITAL' || attributes.inventoryStrategy === 'COUPON_CODE_POOL') {
                if (physical.has(row.productCode)) throw new Error('Conflicting Product availability classification');
                digital.set(row.productCode, row);
            } else {
                if (digital.has(row.productCode)) throw new Error('Conflicting Product availability classification');
                const skus = physical.get(row.productCode) || new Set();
                Object.values(row.payload?.variantSkuMap || {}).filter(sku => typeof sku === 'string' && sku)
                    .forEach(sku => skus.add(sku));
                physical.set(row.productCode, skus);
            }
        }
        const physicalRequest = { ...request, authData: { ...request.authData,
            enterpriseCode: request.enterpriseCode, entCode: request.enterpriseCode } };
        if (physical.size) (await this.assertConsumerProvider('inventory', 'DefaultInventoryPublicationService', physicalRequest, physicalRequest, policy, service));
        if (policy.enabled === false) return {};
        const digitalService = SERVICE.DefaultDigitalCommerceCheckoutService;
        if (digital.size && typeof digitalService?.availabilityFromProjection !== 'function')
            throw new Error('Digital Product availability owner is unavailable');
        const context = { tenant: request.tenant, enterpriseCode: request.enterpriseCode,
            storeCode: request.storeCode, locale: request.locale, authData: this.serviceAuthData(physicalRequest),
            now: request.now, correlationId: request.correlationId };
        const result = physical.size && service && typeof service.summarize === 'function'
            ? await service.summarize({ ...context, products: [...physical].map(([productCode, skus]) =>
                ({ productCode, skus: [...skus] })) }) : {};
        const summaries = { ...result };
        const authority = request.authData || {}, admission = SERVICE.DefaultPromotionDistributionAdmissionService;
        const reads = new Map(), publicProducts = [], publishedCoupons = new Set();
        for (const [productCode, row] of digital) {
            const read = { ...context, authData: structuredClone(authority), productCode, quantity: '1' };
            reads.set(productCode, read);
            if (row.payload?.localizedAttributes?.digitalDeliveryType === 'COUPON_CODE' && await admission?.selected(read))
                publishedCoupons.add(productCode);
            const publicRead = row.payload?.localizedAttributes?.digitalDeliveryType === 'COUPON_CODE' &&
                authority.isSystem !== true &&
                (authority.principalType === undefined || authority.principalType === 'anonymous' ||
                    ['human', 'customer'].includes(authority.principalType) && !authority.enterpriseCode && !authority.entCode);
            if (publicRead && publishedCoupons.has(productCode)) publicProducts.push(productCode);
        }
        const publicSummaries = new Map();
        if (publicProducts.length) {
            if (typeof admission.publicAvailabilityBatch !== 'function') throw new Error('Promotion browsing batch owner is unavailable');
            const batch = await admission.publicAvailabilityBatch({ ...context, authData: structuredClone(authority), quantity: '1' }, publicProducts);
            if (!(batch instanceof Map) || batch.size !== publicProducts.length ||
                publicProducts.some(code => !batch.has(code))) throw new Error('Promotion browsing batch is incomplete');
            for (const code of publicProducts) {
                const summary = batch.get(code);
                if (!summary || typeof summary !== 'object' || Array.isArray(summary) ||
                    ![Object.prototype, null].includes(Object.getPrototypeOf(summary)) ||
                    Reflect.ownKeys(summary).length !== 4 ||
                    !Object.hasOwn(Object.getOwnPropertyDescriptor(summary, 'expiry') || {}, 'value') ||
                    !Object.hasOwn(Object.getOwnPropertyDescriptor(summary, 'acquisitionRequirements') || {}, 'value') ||
                    typeof Object.getOwnPropertyDescriptor(summary, 'available')?.value !== 'boolean' ||
                    Object.getOwnPropertyDescriptor(summary, 'status')?.value !== (summary.available ? 'IN_STOCK' : 'OUT_OF_STOCK'))
                    throw new Error('Promotion browsing batch summary is invalid');
                const acquisitionRequirements = summary.acquisitionRequirements === null ? null :
                    SERVICE.DefaultCouponOfferService.acquisitionRequirements(summary.acquisitionRequirements, request.tenant);
                const expiry = summary.expiry === null ? null : SERVICE.DefaultCouponOfferService.expiry(summary.expiry);
                if ((acquisitionRequirements === null || expiry === null) && summary.available)
                    throw new Error('Promotion browsing batch summary is invalid');
                publicSummaries.set(code, { available: summary.available, status: summary.status, acquisitionRequirements, expiry });
            }
        }
        for (const [productCode, row] of digital) {
            // Retained catalogue scope must not manufacture access-token enterprise authority for a digital owner.
            const read = reads.get(productCode), admitted = publicSummaries.get(productCode);
            let availability = admitted;
            if (!publicSummaries.has(productCode)) {
                try {
                    availability = await digitalService.availabilityFromProjection(read, row);
                } catch (error) {
                    if (error?.code !== 'ERR_DIGITAL_AVAILABILITY_METADATA') throw error;
                    // A malformed offer is unavailable to customers, not a fallback or a checkout classification.
                    availability = { available: false };
                }
            }
            // Digital returns a domain summary directly. A transport receipt does not establish availability.
            if (!availability || confirmedModuleResponsePayload(availability, 0) !== availability ||
                Object.hasOwn(availability, 'code') || typeof availability.available !== 'boolean')
                throw new Error('Digital Product availability is unavailable');
            if (row.payload?.localizedAttributes?.digitalDeliveryType === 'COUPON_CODE') {
                if (publishedCoupons.has(productCode) && !(await admission.selected(read)))
                    throw new Error('Promotion publication selection changed');
                summaries[productCode] = admitted || SERVICE.DefaultCouponOfferService.publicSupply(
                    publishedCoupons.has(productCode) ? availability : { available: false }, read.tenant);
            } else summaries[productCode] = { available: availability.available,
                status: availability.available ? 'IN_STOCK' : 'OUT_OF_STOCK' };
        }
        return summaries;
    },

    /** Carries the same Enterprise as the localized projection into Pricing and Inventory reads. */
    summaryScope: function (request, product) {
        const enterpriseCode = request.enterpriseCode || product?.enterpriseCode;
        const auth = request.authData || {};
        if (typeof enterpriseCode !== 'string' || !enterpriseCode.trim() ||
            [request.tenantCode, auth.tenant, auth.tenantCode].some(tenant => tenant !== undefined && tenant !== request.tenant) ||
            [request.entCode, product?.enterpriseCode, auth.entCode, auth.enterpriseCode].some(code =>
                code !== undefined && code !== enterpriseCode)) throw new Error('Product customer summary scope is invalid');
        return { ...request, enterpriseCode };
    },

    /** Resolves one Product customer price summary. @param {Object} request Request. @param {Object} input Publication input. @returns {Promise<Object|undefined>} Price. */
    price: async function (request, input) {
        let policy = this.enrichmentPolicy('pricing', request.tenant);
        let service = SERVICE[policy.serviceName];
        request = this.summaryScope(request, input.product);
        (await this.assertConsumerProvider('pricing', 'DefaultPricingPublicationService', request, input, policy, service));
        if (policy.enabled === false) return undefined;
        if (!service || typeof service.summarize !== 'function') return undefined;
        let result = await service.summarize({
            tenant: request.tenant,
            enterpriseCode: request.enterpriseCode,
            authData: this.serviceAuthData(request),
            productCodes: [input.product.code],
            storeCode: input.storeCode,
            currency: input.currency || policy.defaultCurrency,
            quantity: input.quantity || policy.defaultQuantity,
            now: request.now,
            correlationId: request.correlationId
        });
        return result[input.product.code];
    },

    /** Resolves one Product customer availability summary. @param {Object} request Request. @param {Object} input Publication input. @returns {Promise<Object|undefined>} Availability. */
    availability: async function (request, input) {
        let policy = this.enrichmentPolicy('inventory', request.tenant);
        let service = SERVICE[policy.serviceName];
        request = this.summaryScope(request, input.product);
        (await this.assertConsumerProvider('inventory', 'DefaultInventoryPublicationService', request, input, policy, service));
        if (policy.enabled === false) return undefined;
        if (!service || typeof service.summarize !== 'function') return undefined;
        let skus = this.variantSkus(input.variants);
        if (skus.length === 0) return undefined;
        let result = await service.summarize({
            tenant: request.tenant,
            enterpriseCode: request.enterpriseCode,
            authData: this.serviceAuthData(request),
            products: [{ productCode: input.product.code, skus: skus }],
            storeCode: input.storeCode,
            now: request.now,
            correlationId: request.correlationId
        });
        return result[input.product.code];
    },

    /** Captures the opted-in catalogue owner's public display at the Staged root seal. Only the signed source reader runs contributors. Online replays the captured value within the original Product graph hash. */
    captureCatalogueDisplay: async function (request, input) {
        const policy = this.enrichmentPolicy('domains', request.tenant), display = {};
        if (policy.enabled === false) return display;
        for (const [name, contribution] of Object.entries(policy.contributors || {})) {
            const owner = SERVICE[contribution.serviceName];
            if (!owner && contribution.required === true) throw new Error('Required Product catalogue contributor is unavailable');
            if (typeof owner?.catalogueDisplay !== 'function') continue;
            if (!/^[A-Za-z][A-Za-z0-9]{0,63}$/.test(name) || name in Object.prototype)
                throw new Error('Invalid Product catalogue contributor');
            const value = await owner.catalogueDisplay(request, input);
            if (value !== undefined) display[name] = structuredClone(value);
        }
        return display;
    },
    /** Resolves active module-contributed domain projection enrichments without Product depending on any accelerator. */
    domains: async function (request, input) {
        let policy = this.enrichmentPolicy('domains', request.tenant);
        if (policy.enabled === false) return {};
        let result = {};
        for (let code of Object.keys(policy.contributors || {}).sort()) {
            let contribution = policy.contributors[code] || {}, service = SERVICE[contribution.serviceName];
            if (!service || typeof service.enrich !== 'function') {
                if (contribution.required === true) throw new Error('Missing Product domain enrichment service: ' + contribution.serviceName);
                continue;
            }
            Object.assign(result, await service.enrich(request, input));
        }
        return result;
    },

    /** Returns customer-safe summaries for search projection payload. @param {Object} request Request. @param {Object} input Publication input. @returns {Promise<Object>} Enrichment. */
    enrich: async function (request, input) {
        let result = {};
        try {
            let price = await this.price(request, input);
            if (price) result.price = price;
        } catch (error) {
            if (this.enrichmentPolicy('pricing', request.tenant).missingBehavior === 'error') throw error;
        }
        try {
            let availability = await this.availability(request, input);
            if (availability) result.availability = availability;
        } catch (error) {
            if (this.enrichmentPolicy('inventory', request.tenant).missingBehavior === 'error') throw error;
        }
        try { Object.assign(result, await this.domains(request, input)); } catch (error) {
            if (this.enrichmentPolicy('domains', request.tenant).missingBehavior === 'error') throw error;
        }
        return result;
    }
};
