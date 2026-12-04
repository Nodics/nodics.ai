/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

const productPolicy = require('../utils/utils');

/**
 * @module product/service/defaultProductCatalogPublicationOrchestrationService
 * @description Loads persisted Product records and coordinates Product-owned search publication for one Store.
 * @layer service
 * @owner product
 * @override Later modules may add approval, batching, or category enrichment while preserving Product-owned publication and nSearch boundaries.
 */
module.exports = {
    /** Initializes the service lifecycle. @returns {Promise<boolean>} Initialization result. */
    init: function () { return Promise.resolve(true); },
    /** Completes the service lifecycle. @returns {Promise<boolean>} Initialization result. */
    postInit: function () { return Promise.resolve(true); },

    /** Returns effective Product publication policy. @returns {Object} Policy. */
    policy: function (tenant) { return ((CONFIG.get('product', tenant) || {}).publication) || {}; },

    /** Extracts records from generated service responses. @param {*} response Service response. @returns {Array} Records. */
    records: function (response) {
        return UTILS.confirmedGeneratedFindRows(response);
    },

    /** Builds a bounded query for persisted Products. @param {Object} request Nodics request. @param {Object} input Publication input. @returns {Object} Product query. */
    productQuery: function (request, input) {
        let query = { tenant: request.tenant, status: 'ACTIVE' };
        if (input.catalogVersion !== undefined) query.catalogVersion = productPolicy.productRequiredText(input.catalogVersion, 'catalogVersion');
        if (input.productCodes !== undefined) {
            if (!Array.isArray(input.productCodes) || input.productCodes.some(code => typeof code !== 'string' || !code.trim()))
                throw new Error('Product publication requires explicit Product codes');
            query.code = { $in: [...new Set(input.productCodes)] };
        }
        return query;
    },

    /** Loads persisted Product records. @param {Object} request Nodics request. @param {Object} input Publication input. @returns {Promise<Array>} Products. */
    loadProducts: async function (request, input) {
        let limit = productPolicy.productPositiveLimit(this.policy(request.tenant).maximumBatchSize, 'publication.maximumBatchSize');
        if (!Number.isSafeInteger(limit + 1)) throw new Error('Product publication batch exceeds the supported range');
        const query = this.productQuery(request, input);
        let response = await SERVICE.DefaultProductService.get({
            tenant: request.tenant, authData: request.authData, query: structuredClone(query),
            searchOptions: { pageSize: limit + 1, pageNumber: 1 }
        });
        let products = this.records(response);
        if (products.length > limit) throw new Error('Product publication batch exceeds configured limit');
        const page = response?.data ?? response;
        if ([page?.count, page?.total].some(total => total !== undefined && total !== products.length) ||
            new Set(products.map(row => row?.code)).size !== products.length ||
            products.some(row => typeof row?.code !== 'string' || !row.code || row.tenant !== query.tenant ||
                row.status !== query.status || query.catalogVersion !== undefined && row.catalogVersion !== query.catalogVersion ||
                query.code && !query.code.$in.includes(row.code))) throw new Error('Product publication batch was incomplete or outside its selection');
        return products;
    },

    /** Collects every matching generated page without assuming a number of localizations or variants per Product. */
    loadRelated: async function (request, products, owner, status) {
        if (!products.length) return [];
        const codes = new Set(products.map(product => product.code));
        const query = { tenant: request.tenant, productCode: { $in: [...codes] }, status };
        const pageSize = productPolicy.productPositiveLimit(CONFIG.get('defaultPageSize', request.tenant), 'defaultPageSize');
        const seen = new Set(), result = [];
        let expected;
        for (let pageNumber = 1; ; pageNumber++) {
            const response = await owner.get({ tenant: request.tenant, authData: request.authData, query,
                searchOptions: { pageSize, pageNumber, sort: { code: 1 } } });
            const page = response?.data ?? response;
            const rows = Array.isArray(page) ? page : page?.result;
            const count = page?.count;
            if ([response, page].some(value => value?.error || value?.failed === true || value?.success === false ||
                value?.acknowledged === false || value?.errors?.length || value?.code && value.code !== 'SUC_FIND_00000') ||
                !Array.isArray(rows) || rows.length > pageSize || (count !== undefined && (!Number.isSafeInteger(count) || count < 0)) ||
                (expected !== undefined && expected !== count)) throw new Error('Product catalogue dependency page was not confirmed');
            expected = count;
            for (const row of rows) {
                if (row?.tenant !== request.tenant || row.status !== status || !codes.has(row.productCode) ||
                    typeof row.code !== 'string' || !row.code || seen.has(row.code)) throw new Error('Product catalogue dependency escaped its selection');
                seen.add(row.code);
                result.push(row);
            }
            if (expected === undefined) {
                if (rows.length === pageSize) throw new Error('Product catalogue dependency count is required');
                return result;
            }
            if (expected === result.length) return result;
            if (result.length > expected || rows.length !== pageSize) throw new Error('Product catalogue dependency page is incomplete');
        }
    },

    /** Loads every READY localization for the selected Products. */
    loadLocalizations: function (request, products) {
        return this.loadRelated(request, products, SERVICE.DefaultProductLocalizationService, 'READY');
    },

    /** Loads every ACTIVE variant for the selected Products. */
    loadVariants: function (request, products) {
        return this.loadRelated(request, products, SERVICE.DefaultProductVariantService, 'ACTIVE');
    },

    /** Resolves category codes from the selected localizations. Catalogue publication supplies the resolved locale only. */
    categoryCodes: function (localizations) {
        let first = localizations.find(item => item.classificationValues && Array.isArray(item.classificationValues.categoryCodes));
        return first ? first.classificationValues.categoryCodes : [];
    },

    /** Publishes one Product through Product-owned search publication. @param {Object} request Nodics request. @param {Object} product Product. @param {Array} localizations Localizations. @param {Array} variants Variants. @param {string} storeCode Store code. @returns {Promise<Object>} Publication result. */
    publishOne: function (request, product, localizations, variants, storeCode, store) {
        return SERVICE.DefaultProductSearchPublicationService.publish(request, {
            product: product,
            localizations: localizations,
            storeCode: storeCode,
            currency: store && store.defaultCurrency,
            variantCodes: variants.map(variant => variant.code),
            variants: variants
        }, this.categoryCodes.bind(this));
    },

    /** Publishes persisted Products into Product search projections. @param {Object} request Nodics request. @param {Object} input Publication input. @returns {Promise<Object>} Publication summary. */
    publishSearch: async function (request, input) {
        let policy = this.policy(request.tenant), storeCode = input.storeCode || policy.defaultStoreCode;
        if (!storeCode) throw new Error('Store code is required for Product search publication');
        let store;
        if (SERVICE.DefaultStoreService && typeof SERVICE.DefaultStoreService.get === 'function') {
            store = this.records(await SERVICE.DefaultStoreService.get({tenant:request.tenant,authData:request.authData,
                query:{code:storeCode,status:'ACTIVE'},searchOptions:{pageSize:1,pageNumber:1}}))[0];
        }
        let products = await this.loadProducts(request, input || {});
        let localizations = await this.loadLocalizations(request, products);
        let variants = await this.loadVariants(request, products);
        let results = [];
        for (let product of products) {
            let productLocalizations = localizations.filter(item => item.productCode === product.code);
            let productVariants = variants.filter(item => item.productCode === product.code);
            results.push(await this.publishOne(request, product, productLocalizations, productVariants, storeCode, store));
        }
        let summary = {
            tenant: request.tenant, storeCode: storeCode,
            requested: products.length,
            published: results.length,
            projectionCount: results.reduce((sum, item) => sum + ((item.projections || []).length), 0),
            products: results.map(item => ({
                productCode: item.publication.productCode,
                status: item.publication.status,
                projectionCodes: (item.projections || []).map(projection => projection.code)
            }))
        };
        if (input.includeProjectionSnapshots === true) {
            summary.projectionSnapshots = results.map(item => ({
                productCode: item.publication.productCode,
                storeCode: storeCode,
                projections: (item.projections || []).map(projection => Object.assign({}, projection))
            }));
        }
        return summary;
    },

    /** Restores evidenced Product search projections into the current runtime. @param {Object} request Nodics request. @param {Object} input Restoration input. @returns {Promise<Object>} Restoration summary. */
    restoreSearch: async function (request, input) {
        let policy = this.policy(request.tenant), storeCode = input.storeCode || policy.defaultStoreCode;
        let snapshots = Array.isArray(input.projectionSnapshots) ? input.projectionSnapshots : [];
        if (!storeCode) throw new Error('Store code is required for Product search restoration');
        if (snapshots.length === 0) throw new Error('Projection snapshots are required for Product search restoration');
        const owner = SERVICE.DefaultProductSearchPublicationService;
        const products = new Set();
        const groups = snapshots.map(snapshot => {
            if (!snapshot || (snapshot.storeCode !== undefined && snapshot.storeCode !== storeCode) || products.has(snapshot.productCode)) {
                throw new Error('Product search restoration requires a single Store and distinct Product groups');
            }
            const group = { productCode: snapshot.productCode, storeCode, projections: snapshot.projections };
            group.projections = owner.prepareRestore(request, group);
            products.add(group.productCode);
            return group;
        });
        if (input.replaceStore === true) await owner.replaceStore(request, { storeCode });
        let results = [];
        for (const group of groups) {
            const restored = await owner.restore(request, group);
            results.push({ productCode: group.productCode, restored });
        }
        return {
            tenant: request.tenant,
            storeCode: storeCode,
            restored: results.length,
            projectionCount: results.reduce((sum, item) => sum + item.restored.length, 0),
            products: results.map(item => ({
                productCode: item.productCode,
                projectionCodes: item.restored.map(projection => projection.code)
            }))
        };
    }
};
