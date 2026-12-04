/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const { isDeepStrictEqual } = require('node:util');
const productPolicy = require('../utils/utils');

/**
 * @module product/service/defaultProductSearchPublicationService
 * @description Coordinates Product completeness, staged evidence, persistence, and nSearch indexing for every ready locale.
 * @layer service
 * @owner product
 * @override Later modules may replace orchestration while retaining Product ownership and nSearch provider-neutral pipelines.
 */
module.exports = {
    /** Returns bounded Product search configuration selected through layered properties. */
    policy: function (tenant) {
        return SERVICE.DefaultProductLocalizationPolicyService.policy(tenant);
    },

    /** Requires an owner index before changing projections or asking nSearch to dispatch an operation. */
    indexName: function (tenant) { return productPolicy.productRequiredText(this.policy(tenant).searchIndexName, 'localization.searchIndexName'); },

    /** Prepares a mutable persistence model with required base metadata for generated Mongo validators. */
    persistenceModel: function (request, projection) {
        let now = request.now ? new Date(request.now) : new Date();
        return Object.assign({}, projection, {
            active: projection.active !== undefined ? projection.active : true,
            created: projection.created instanceof Date ? projection.created : now,
            updated: now
        });
    },

    /** Requires one affirmative receipt from the selected index adapter before reporting a projection as published. */
    assertSearchSaveSucceeded: function (response, model) {
        const receipt = UTILS.searchSingleSaveReceipt(response);
        const searchModel = receipt && NODICS.getSearchModel('product', model.tenant, this.indexName(model.tenant));
        if (receipt && UTILS.searchDocumentChangeConfirmed({ tenant: model.tenant, searchModel },
            { success: { result: receipt, success: receipt.acknowledged } }, 'save', true, model.code)) return;
        const error = new Error('Product search projection indexing was unconfirmed');
        error.code = 'ERR_PRODUCT_SEARCH_INDEX_0001';
        throw error;
    },

    /** Resolves the active nSearch model for a provider-neutral operation. */
    searchModel: function (request, operation) {
        let indexName = request.indexName || this.indexName(request.tenant);
        let searchModel = NODICS.getSearchModel(request.moduleName || 'product', request.tenant, indexName);
        if (!searchModel || typeof searchModel[operation] !== 'function') {
            throw new Error('Product search publication requires an nSearch ' + operation + ' model for ' + indexName);
        }
        request.indexName = indexName;
        request.searchModel = searchModel;
        return searchModel;
    },

    /** Returns a minimal nSearch operation service backed by the active search model registry. */
    searchOperationService: function () {
        let self = this;
        return {
            /** Refreshes publication visibility through the active provider-neutral nSearch pipeline. */
            doRefresh: function (request) {
                self.searchModel(request, 'doRefresh');
                return SERVICE.DefaultPipelineService.start('doRefreshIndexInitializerPipeline', request, {});
            },
            /** Saves one Product projection through the active nSearch model pipeline. */
            doSave: function (request) {
                self.searchModel(request, 'doSave');
                return SERVICE.DefaultPipelineService.start('doSaveModelsInitializerPipeline', request, {});
            },
            /** Removes Product projections through the active nSearch model pipeline. */
            doRemoveByQuery: function (request) {
                self.searchModel(request, 'doRemoveByQuery');
                return SERVICE.DefaultPipelineService.start('doRemoveModelsByQueryInitializerPipeline', request, {});
            }
        };
    },

    /** Makes publication visible before releasing its acknowledgement and invalidates the search read cache. */
    refreshPublishedIndex: async function (request) {
        const service = this.searchService(), indexName = this.indexName(request.tenant);
        const scope = { tenant: request.tenant, authData: request.authData, moduleName: 'product', indexName };
        if (typeof service.doRefresh !== 'function' || !UTILS.searchIndexOperationConfirmed({
            ...scope, searchModel: NODICS.getSearchModel('product', scope.tenant, indexName)
        }, await service.doRefresh(scope), 'refresh')) throw new Error('Product index refresh was unconfirmed');
        if (SERVICE.DefaultCacheService && typeof SERVICE.DefaultCacheService.invalidateResource === 'function') {
            await SERVICE.DefaultCacheService.invalidateResource({ tenant: request.tenant, authData: request.authData,
                moduleName: 'product', cacheType: 'search', resourceName: indexName });
        }
    },

    /** Returns the active nSearch service boundary for provider-neutral indexing operations. */
    searchService: function () {
        if (SERVICE.DefaultSearchService && typeof SERVICE.DefaultSearchService.doSave === 'function' &&
            typeof SERVICE.DefaultSearchService.doRemoveByQuery === 'function') return SERVICE.DefaultSearchService;
        if (SERVICE.DefaultProductSearchProjectionService && typeof SERVICE.DefaultProductSearchProjectionService.doSave === 'function') {
            return SERVICE.DefaultProductSearchProjectionService;
        }
        return this.searchOperationService();
    },

    /** Publishes one Product into deterministic locale-specific persistence and nSearch projections. */
    publish: async function (request, input, resolveCategoryCodes) {
        if (!input || !input.product || !input.storeCode) throw new Error('Product and Store are required for localized search publication');
        const indexName = this.indexName(request.tenant);
        let staged = SERVICE.DefaultProductPublicationPolicyService.stageLocalized(request, input.product, input.localizations);
        let locales = [...new Set(staged.localization.readyLocales)];
        const owner = this.restorationStore();
        let projections = [];
        try {
            let customerSummaries = SERVICE.DefaultProductSearchEnrichmentService && typeof SERVICE.DefaultProductSearchEnrichmentService.enrich === 'function'
                ? await SERVICE.DefaultProductSearchEnrichmentService.enrich(request, input) : {};
            for (let locale of locales) {
                let projection = SERVICE.DefaultProductLocalizedProjectionBuilderService.build(request, Object.assign({}, input, {
                    locale: locale,
                    customerSummaries: customerSummaries
                }), resolveCategoryCodes);
                let model = this.persistenceModel(request, projection);
                await this.persistAndIndex(request, owner, indexName, model);
                projections.push(model);
            }
        } catch (error) {
            try { await this.withdraw(request, { productCode: input.product.code, storeCode: input.storeCode }); } catch (compensationError) {
                error.compensationError = compensationError;
            }
            throw error;
        }
        await this.refreshPublishedIndex(request);
        return { publication: staged, projections: projections };
    },

    /** Checks every legacy snapshot against its partition and natural key before the first write. */
    prepareRestore: function (request, input) {
        if (!request?.tenant || !input?.productCode || !input.storeCode || !Array.isArray(input.projections) || !input.projections.length) {
            throw new Error('Tenant, Product, Store, and projections are required for search restoration');
        }
        const codes = new Set();
        for (const row of input.projections) {
            if (row?.publicationVersion) throw new Error('Version-qualified Product projections require governed target preparation');
            if (row?.tenant !== request.tenant || row.productCode !== input.productCode || row.storeCode !== input.storeCode ||
                typeof row.locale !== 'string' || !row.locale.trim() || row.code !== [row.productCode, row.storeCode, row.locale].join('|') ||
                row.payload?.code !== row.productCode || codes.has(row.code)) {
                throw new Error('Search restoration requires unique projections within their tenant, Product and Store');
            }
            codes.add(row.code);
        }
        return structuredClone(input.projections);
    },

    /** Resolves the generated projection owner before restoration or withdrawing the Store it will replace. */
    restorationStore: function () {
        const owner = SERVICE.DefaultProductSearchProjectionService;
        if (typeof owner?.get !== 'function' || typeof owner.save !== 'function')
            throw new Error('Product publication persistence readback is required');
        return owner;
    },

    /** Confirms each current persisted projection before forwarding its original actor to the index owner. */
    persistAndIndex: async function (request, owner, indexName, model) {
        const scope = { tenant: request.tenant, authData: request.authData };
        const query = { code: model.code, tenant: scope.tenant, productCode: model.productCode,
            storeCode: model.storeCode, locale: model.locale, status: 'CURRENT' };
        await owner.save({ ...scope, model: structuredClone(model) });
        const read = await owner.get({ ...scope, query: { ...query }, options: { recursive: false, skipItemCache: true },
            searchOptions: { pageSize: 2, pageNumber: 1 } });
        const row = read?.result?.[0];
        if (!UTILS.isCompleteGeneratedFind(read, 1) || !row || Object.entries(query).some(([key, value]) => row[key] !== value) ||
            row.sourceHash !== model.sourceHash || row.enterpriseCode !== model.enterpriseCode ||
            !isDeepStrictEqual(row.payload, model.payload)) throw new Error('Product publication persistence needs reconciliation');
        this.assertSearchSaveSucceeded(await this.searchService().doSave({ ...scope, moduleName: 'product', indexName,
            model: structuredClone(model), searchOptions: { analyzer: (this.policy(scope.tenant).analyzerByLocale || {})[model.locale] } }), model);
    },

    /** Restores a previously evidenced set of projections through the same persistence and nSearch boundary. */
    restore: async function (request, input) {
        const snapshots = this.prepareRestore(request, input);
        const indexName = this.indexName(request.tenant);
        const owner = this.restorationStore();
        let restored = [];
        for (const snapshot of snapshots) {
            const model = this.persistenceModel(request, { ...snapshot, status: 'CURRENT',
                projectedAt: request.now ? new Date(request.now) : new Date() });
            await this.persistAndIndex(request, owner, indexName, model);
            restored.push(model);
        }
        await this.refreshPublishedIndex(request);
        return restored;
    },

    /** Requires both persistence and index withdrawal receipts, including genuine empty idempotent matches. */
    withdrawCurrent: async function (request, query, requireRestoration = false) {
        const indexName = this.indexName(request.tenant), tenant = request.tenant;
        const owner = requireRestoration ? this.restorationStore() : SERVICE.DefaultProductSearchProjectionService;
        const search = this.searchService();
        const searchModel = NODICS.getSearchModel('product', tenant, indexName);
        if (typeof owner?.update !== 'function' || typeof search?.doRemoveByQuery !== 'function' ||
            typeof searchModel?.indexOperationConfirmed !== 'function') throw new Error('Product withdrawal owners unavailable');
        const changed = await owner.update({ tenant, authData: request.authData, query: { ...query },
            options: { upsert: false }, model: { status: 'WITHDRAWN' } });
        const result = changed?.result;
        if (!productPolicy.productPublicationResponseConfirmed(changed) || changed.code !== 'SUC_UPD_00000' ||
            !productPolicy.productPublicationResponseConfirmed(result) || result.acknowledged !== true ||
            !Number.isSafeInteger(result.matchedCount) || result.matchedCount < 0 ||
            result.modifiedCount !== result.matchedCount) throw new Error('Product projection withdrawal was unconfirmed');
        const scope = { tenant, authData: request.authData, moduleName: 'product', indexName };
        const removed = await search.doRemoveByQuery({ ...scope, query: { ...query } });
        if (!UTILS.searchIndexOperationConfirmed({ ...scope, searchModel }, removed, 'removeByQuery'))
            throw new Error('Product search withdrawal was unconfirmed');
    },

    /** Withdraws all current projections for one tenant and Store when a full replacement was approved. */
    replaceStore: async function (request, input) {
        if (!request || !request.tenant || !input || !input.storeCode) {
            throw new Error('Tenant and Store are required for search store replacement');
        }
        await this.withdrawCurrent(request, { tenant: request.tenant, storeCode: input.storeCode, status: 'CURRENT' }, true);
        return { status: 'WITHDRAWN', storeCode: input.storeCode };
    },

    /** Withdraws persisted and indexed projections for one tenant-scoped Product and Store. */
    withdraw: async function (request, input) {
        if (!request || !request.tenant || !input || !input.productCode || !input.storeCode) {
            throw new Error('Tenant, Product, and Store are required for search withdrawal');
        }
        await this.withdrawCurrent(request, { tenant: request.tenant, productCode: input.productCode,
            storeCode: input.storeCode, status: 'CURRENT' });
        return { status: 'WITHDRAWN', productCode: input.productCode, storeCode: input.storeCode };
    }
};
