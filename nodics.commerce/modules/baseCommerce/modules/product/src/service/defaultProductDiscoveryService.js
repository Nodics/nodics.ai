/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";

const { isDeepStrictEqual } = require('node:util');

const productPolicy = require('../utils/utils');

/**
 * @module product/service/defaultProductDiscoveryService
 * @description Projects Product search projections into discovery Home, PLP/Search, and PDP responses
 * across caller contexts.
 * @layer service
 * @owner product
 * @override Later modules may alter card/detail projection fields through configuration or service
 * override while preserving Product-only data ownership.
 * @remarks Discovery keeps public enrichment separate from internal identity reads. Product/search
 * truth is unchanged; effective Pricing and availability owners supply consumer summaries.
 * Inputs and outputs are specified on each exported member below.
 * Effects and failures remain in the existing owner flow; missing evidence is never synthetic success.
 * Exported members: init, postInit, policy, serviceAuthData, boundedInteger, indexConfiguration,
 * discoveryMetadata, query, searchOptions, sort, activeSelection, searchPinned, search,
 * consumerReferences, resolveVariantSku, searchSelected, completePartialPageFromProjectionStore,
 * textSearchFallbackOptions, paginateRecords, searchIndexRecords, textMatches, collectTextValues,
 * filterByText, projectionStoreQuery, projectionStoreRecords, readProjectionStoreModelRecords,
 * readProjectionCursor, projectionStoreModel, rawProjectionStoreModel, records, findHits, price,
 * availability, mediaDeliveryBaseUrl, mediaDeliveryUrl, mediaDescriptor, media, image, gallery, card,
 * detailProjection, facets, rank, list, detail.
 * @override Customize through the existing loader-visible module members, preserving private
 * authority.
 */
module.exports = {
  /** Initializes the service lifecycle. @returns {Promise<boolean>} Initialization result. */
  init: function () {
    return Promise.resolve(true);
  },
  /** Completes the service lifecycle. @returns {Promise<boolean>} Initialization result. */
  postInit: function () {
    return Promise.resolve(true);
  },

  /** Returns the effective Product discovery policy. @returns {Object} Policy. */
  policy: function (tenant) {
    return productPolicy.productDiscoveryPolicy(CONFIG.get("product", tenant));
  },

  /** Builds service-account authorization context for internal Discovery configuration lookup. @param {Object} request Request. @returns {Object} Service authorization data. */
  serviceAuthData: function (request) {
    const enterprise = request.enterpriseCode ?? request.entCode ?? request.enterprise?.code ??
      request.authData?.entCode ?? request.authData?.enterpriseCode;
    if ([request.entCode, request.enterprise?.code, request.authData?.entCode, request.authData?.enterpriseCode]
      .some(code => code !== undefined && code !== enterprise)) throw new Error("Conflicting Product discovery Enterprise");
    return {
      enterpriseCode: enterprise,
      entCode: enterprise,
      tenant: request.tenant,
      loginId: "productDiscovery",
      principalType: "service",
      userGroups: ["serviceAccountUserGroup"],
      groups: ["serviceAccountUserGroup"],
    };
  },

  /** Returns a bounded integer option. @param {*} value Candidate value. @param {number} fallback Fallback. @param {number} minimum Minimum. @param {number} maximum Maximum. @returns {number} Bounded number. */
  boundedInteger: function (value, fallback, minimum, maximum) {
    let next = Number(value || fallback);
    if (!Number.isInteger(next) || next < minimum) return fallback;
    return Math.min(next, maximum);
  },

  /** Resolves the Discovery index configuration requested by the storefront or layered defaults. @param {Object} request Request. @returns {Promise<Object|undefined>} Index configuration. */
  indexConfiguration: async function (request) {
    if (request.indexConfiguration) return request.indexConfiguration;
    if (
      !SERVICE.DefaultDiscoveryConfigurationResolverService ||
      typeof SERVICE.DefaultDiscoveryConfigurationResolverService
        .resolveIndexConfiguration !== "function"
    )
      return undefined;
    try {
      return await SERVICE.DefaultDiscoveryConfigurationResolverService.resolveIndexConfiguration(
        {
          tenant: request.tenant,
          ownerType: "PRODUCT",
          indexCode:
            request.query &&
            (request.query.indexCode || request.query.indexConfigurationCode),
          storeCode: request.storeCode,
          locale: request.locale,
          authData: this.serviceAuthData(request),
        },
      );
    } catch (error) {
      if (this.policy(request.tenant).configurationFailureBehavior === "error") throw error;
      return undefined;
    }
  },

  /** Builds response metadata proving Product discovery is served from governed Discovery/search configuration. @param {Object} request Request. @param {Object|undefined} configuration Index configuration. @returns {Object} Metadata. */
  discoveryMetadata: function (request, configuration) {
    let policy = this.policy(request.tenant);
    return {
      source: request.discoveryServedFrom || "SEARCH_INDEX",
      flow: [
        "DATA_FOLDER",
        "COMMERCE_STAGED",
        "COMMERCE_ONLINE",
        "SEARCH_INDEX",
        "STOREFRONT_API",
      ],
      indexConfigurationCode:
        (configuration && configuration.code) ||
        (request.query &&
          (request.query.indexCode || request.query.indexConfigurationCode)),
      sourceMixCode: configuration && configuration.sourceMixCode,
      fieldMappingCode: configuration && configuration.fieldMappingCode,
      queryProfileCode: configuration && configuration.queryProfileCode,
      facetProfileCode: configuration && configuration.facetProfileCode,
      rankingProfileCode:
        (configuration && configuration.rankingProfileCode) ||
        (request.query && request.query.rankingProfileCode),
      indexName:
        (configuration && configuration.indexName) ||
        productPolicy.productRequiredText(policy.searchIndexName, "discovery.searchIndexName"),
      storeCode: request.storeCode,
      locale: request.locale,
    };
  },

  /** Builds the tenant, Store, locale, category, text, and status filter for projection search. @param {Object} request Nodics request. @returns {Object} Provider-neutral query. */
  query: function (request) {
    let input = request.query || {},
      query = {
        tenant: request.tenant,
        storeCode: request.storeCode,
        locale: request.locale,
        status: "CURRENT",
      };
    if (input.categoryCode || input.collectionCode)
      query["payload.categoryCodes"] =
        input.categoryCode || input.collectionCode;
    if (input.domainCode)
      query["payload.classificationValues.domain"] = input.domainCode;
    if (request.productCode) query.productCode = request.productCode;
    if (input.q) query.text = String(input.q).trim();
    return query;
  },

  /** Builds bounded search options. @param {Object} request Nodics request. @returns {Object} Search options. */
  searchOptions: function (request) {
    let policy = this.policy(request.tenant),
      input = request.query || {},
      limits = productPolicy.productPageLimits(policy);
    if (
      SERVICE.DefaultDiscoveryQueryBuilderService &&
      typeof SERVICE.DefaultDiscoveryQueryBuilderService.options === "function"
    ) {
      return SERVICE.DefaultDiscoveryQueryBuilderService.options(request, {
        pageSizeLimit: limits.maximum,
        defaultPageSize: limits.initial,
        sorts: [
          { code: "name-asc", sort: { "payload.name": 1 } },
          { code: "name-desc", sort: { "payload.name": -1 } },
        ],
      });
    }
    return {
      pageSize: this.boundedInteger(
        input.pageSize || input.limit,
        limits.initial,
        1,
        limits.maximum,
      ),
      pageNumber: this.boundedInteger(input.page, 1, 1, 10000),
      sort: this.sort(input.sort),
    };
  },

  /** Maps public sort aliases to provider-neutral sort instructions. @param {string} requested Requested sort. @returns {Object|undefined} Sort. */
  sort: function (requested) {
    if (requested === "name-asc") return { "payload.name": 1 };
    if (requested === "name-desc") return { "payload.name": -1 };
    return undefined;
  },

  /** Pins owner activation evidence once per request, including catalogue pagination. Explicit broken bindings fail closed. */
  activeSelection: async function (request) {
    const policy = this.policy(request.tenant), name = policy.activationService, scopes = policy.activationScopes;
    const resolver = SERVICE.DefaultPublicationDeliverySelectionService;
    const role = CONFIG.get('runtimeRole')?.publication;
    if (resolver && name && ['OPERATIONAL', 'ONLINE'].includes(role)) {
      const selection = await resolver.resolve(request, 'product');
      if (selection.adopted) {
        if (!selection.selected) return undefined;
        const versions = await this.activatedVersions(request, name, selection.revision);
        const current = await resolver.resolve(request, 'product');
        if (!current.adopted || !current.selected || current.revision !== selection.revision)
          throw new Error('Approved Product delivery policy changed');
        return versions;
      }
      if (scopes == null) throw new Error('Approved Product delivery policy is unavailable');
    }
    if (scopes !== undefined && scopes !== null) {
      if (!Array.isArray(scopes) || scopes.length > 100 || scopes.some(scope =>
        !scope || Object.keys(scope).sort().join(',') !== 'storeCode,tenant' ||
        ['tenant', 'storeCode'].some(key => typeof scope[key] !== 'string' || !scope[key].trim() || scope[key] !== scope[key].trim() || scope[key].length > 128 || scope[key].includes('*'))) ||
        new Set(scopes.map(scope => JSON.stringify([scope.tenant, scope.storeCode]))).size !== scopes.length) {
        throw new Error('Product activation scopes must be bounded exact tenant/store pairs');
      }
      if (!scopes.some(scope => scope.tenant === request.tenant && scope.storeCode === request.storeCode)) return Promise.resolve(undefined);
      if (!name) throw new Error('Product activation reader is unavailable for selected store');
    }
    if (!name) return undefined;
    return this.activatedVersions(request, name);
  },

  /** Reads a pinned owner activation after independent delivery admission. @param {Object} request Exact tenant and Store. @param {string} name Registered activation service. @param {number} [revision] Approved delivery policy revision. @returns {Promise<Array<string>>} Retained active version identifiers. */
  activatedVersions: function (request, name, revision) {
    if (!SERVICE[name] || typeof SERVICE[name].activeVersions !== 'function') throw new Error('Product activation reader is unavailable');
    if (!this.publicationSelections) this.publicationSelections = new WeakMap();
    const pin = JSON.stringify([request.tenant, request.storeCode, name, revision ?? null]);
    const selection = this.publicationSelections.get(request);
    if (selection) {
      if (selection.pin !== pin) throw new Error('Product activation selection changed');
      return selection.versions;
    }
    const versions = SERVICE[name].activeVersions({ ...request, authData: this.serviceAuthData(request) });
    this.publicationSelections.set(request, { pin, versions });
    return versions;
  },

  /** Restricts every search and fallback to the pinned activated versions; request parameters cannot select prepared content. */
  searchPinned: async function (request, query, searchOptions) {
    const versions = await this.activeSelection(request);
    if (versions === undefined) return this.searchSelected(request, query, searchOptions);
    if (!Array.isArray(versions) || versions.some(version => !/^[a-f0-9]{64}$/.test(version))) throw new Error('Invalid Product activation evidence');
    if (!versions.length) return [];
    const selected = Object.assign({}, query, { status: 'STALE', publicationVersion: versions });
    const rows = await this.searchSelected(request, selected, searchOptions);
    if (rows.some(row => !versions.includes(row.publicationVersion) || row.tenant !== request.tenant ||
        row.storeCode !== request.storeCode || row.locale !== request.locale || (request.productCode && row.productCode !== request.productCode))) {
      throw new Error('Product search escaped activated catalogue scope');
    }
    return rows;
  },

  /**
   * Adds live summaries only for consumer delivery, leaving internal identity reads catalogue-only.
   * @param {Object} request Original owner request with tenant, authData and operation selectors;
   * payload is not authority.
   * @param {Object} query Owner-scoped lookup selectors; never permission authority.
   * @param {Object} searchOptions Bounded pagination and consumer/internal delivery options.
   * @returns {Promise<Object[]>} Scoped search rows with consumer-safe live summaries when requested.
   * @remarks Effects: Performs existing search and bounded enrichment reads; does not write projections.
   * Failure behavior: Propagates discovery/enrichment failure rather than inventing price or
   * availability.
   * @override Override through the effective module member; retain the original owner, scope and
   * evidence checks described above.
   */
  search: async function (request, query, searchOptions) {
    const { tenant, storeCode, locale } = request;
    const authority = () => ({ tenantCode: request.tenantCode, enterpriseCode: request.enterpriseCode,
      entCode: request.entCode, enterprise: request.enterprise?.code, authData: request.authData });
    const originalAuthority = structuredClone(authority());
    const rows = await this.searchPinned(request, query, searchOptions);
    if (await this.activeSelection(request) === undefined) {
      if (request.query?.view === 'AVAILABLE_SHOP') throw new Error('Available Shop requires qualified Product activation and owner summaries');
      return rows;
    }
    const enrichment = SERVICE.DefaultProductSearchEnrichmentService;
    if (!enrichment || typeof enrichment.consumerSummaries !== 'function') {
      if (!rows.length) return rows;
      if (request.query?.view === 'AVAILABLE_SHOP') throw new Error('Available Shop requires qualified Product activation and owner summaries');
      const assertScope = () => {
        if (request.tenant !== tenant || request.storeCode !== storeCode || request.locale !== locale ||
            !isDeepStrictEqual(authority(), originalAuthority) || request.query?.view === 'AVAILABLE_SHOP')
          throw new Error('Activated Product enrichment scope changed');
      };
      assertScope();
      for (const [moduleName, serviceName] of [
        ['pricing', 'DefaultPricingPublicationService'],
        ['inventory', 'DefaultInventoryPublicationService'],
      ]) {
        const owner = SERVICE[serviceName];
        if (!owner && SERVICE.DefaultModuleService?.isLocalModuleActive?.(moduleName) !== true) continue;
        if (typeof owner?.deliveryEnabled !== 'function')
          throw new Error('Activated Product customer enrichment provider is unavailable');
        const selected = await owner.deliveryEnabled({ tenant, storeCode });
        assertScope();
        if (selected !== false) throw new Error('Activated Product customer enrichment provider is unavailable');
      }
      return rows.map(row => ({ ...row, payload: { ...row.payload, price: undefined, availability: undefined } }));
    }
    const summaries = await enrichment.consumerSummaries(request, rows);
    return rows.map(row => ({ ...row, payload: { ...row.payload,
      price: summaries.prices[row.productCode], availability: summaries.availability[row.productCode] } }));
  },

  /** Resolves bounded transaction Product pins through activated search and retained identity, never CURRENT/latest fallback. @param {Object} request Original owner scope. @param {Array} items Product and optional SKU/variant selectors. @returns {Promise<Array>} Exact consumed Product references. */
  consumerReferences: async function (request, items) {
    const fail = () => { throw new Error('Consumed Product publication is unavailable'); };
    const snapshot = structuredClone(request), selected = structuredClone(items);
    const identifier = value => typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9_.:@|\-]{0,255}$/.test(value);
    const auth = snapshot.authData || {};
    if (!['tenant', 'enterpriseCode', 'storeCode', 'locale'].every(key => identifier(snapshot[key])) || auth.isSystem === true ||
        [auth.tenant, auth.tenantCode].some(value => value !== undefined && value !== snapshot.tenant) ||
        [snapshot.entCode, auth.entCode, auth.enterpriseCode].some(value => value !== undefined && value !== snapshot.enterpriseCode) ||
        !Array.isArray(selected) || !selected.length || selected.length > 100 ||
        selected.some(item => !item || !identifier(item.productCode) ||
          ['sku', 'variantCode'].some(key => item[key] !== undefined && !identifier(item[key])))) fail();
    const references = [];
    for (const productCode of [...new Set(selected.map(item => item.productCode))]) {
      const scope = { ...snapshot, query: {}, productCode };
      if (await this.activeSelection(scope) === undefined) fail();
      const indexed = await this.searchPinned(scope, this.query(scope), { pageSize: 2, limit: 2, pageNumber: 1 });
      const owner = SERVICE.DefaultProductSearchEnrichmentService;
      if (typeof owner?.retainedProjections !== 'function') fail();
      const rows = await owner.retainedProjections(scope, indexed), row = rows?.[0];
      if (!Array.isArray(rows) || rows.length !== 1 || row.status !== 'STALE' ||
          !/^[a-f0-9]{64}$/.test(row.publicationVersion || '') ||
          ['tenant', 'enterpriseCode', 'storeCode', 'locale', 'productCode'].some(key => row[key] !== scope[key])) fail();
      const payload = row.payload || {}, map = payload.variantSkuMap || {};
      if (selected.filter(item => item.productCode === productCode).some(item =>
          item.variantCode !== undefined ? !(payload.variantCodes || []).includes(item.variantCode) ||
            !Object.hasOwn(map, item.variantCode) || (item.sku !== undefined && map[item.variantCode] !== item.sku)
            : item.sku !== undefined && !Object.values(map).includes(item.sku))) fail();
      references.push({ productCode, storeCode: row.storeCode, targetVersion: row.publicationVersion });
    }
    if (!isDeepStrictEqual(request, snapshot) || !isDeepStrictEqual(items, selected)) fail();
    return references;
  },

  /** Resolves internal variant identity through the same pinned owner reader as public delivery. */
  resolveVariantSku: async function (request) {
    if (!request.tenant || !request.storeCode || !request.locale || !request.productCode || (!request.variantCode && !request.sku)) return undefined;
    const rows = await this.searchPinned(request, this.query(request), { pageSize: 2, pageNumber: 1, limit: 2 });
    if (rows.length !== 1) return undefined;
    const payload = rows[0].payload || {};
    if (!request.variantCode) {
      const map = payload.variantSkuMap || {};
      return typeof request.sku === 'string' && request.sku.trim() &&
        (payload.variantCodes || []).some(code => Object.hasOwn(map, code) && map[code] === request.sku)
        ? request.sku : undefined;
    }
    if (!(payload.variantCodes || []).includes(request.variantCode)) return undefined;
    const sku = payload.variantSkuMap && Object.hasOwn(payload.variantSkuMap, request.variantCode) && payload.variantSkuMap[request.variantCode];
    return typeof sku === 'string' && sku.trim() ? sku : undefined;
  },

  /** Executes the Product search projection query through generated nSearch behavior when available. @param {Object} request Nodics request. @param {Object} query Query. @param {Object} searchOptions Search options. @returns {Promise<Array>} Projection records. */
  searchSelected: async function (request, query, searchOptions) {
    let service = SERVICE.DefaultProductSearchProjectionService;
    if (!service)
      throw new Error("Product search projection service is unavailable");
    let policy = this.policy(request.tenant);
    let searchRequest = {
      tenant: request.tenant,
      authData: this.serviceAuthData(request),
      moduleName: "product",
      indexName:
        (request.indexConfiguration && request.indexConfiguration.indexName) ||
        productPolicy.productRequiredText(policy.searchIndexName, "discovery.searchIndexName"),
      query: query,
      searchOptions: searchOptions,
      options: {},
    };
    if (typeof service.doSearch === "function") {
      let records = this.records(await service.doSearch(searchRequest));
      records = await this.completePartialPageFromProjectionStore(
        request,
        searchRequest,
        query,
        records,
        searchOptions,
      );
      if (records.length > 0 || policy.projectionStoreFallback === false)
        return records;
    }
    let searchIndexRecords = await this.searchIndexRecords(searchRequest);
    if (
      searchIndexRecords.length > 0 ||
      policy.projectionStoreFallback === false
    )
      return searchIndexRecords;
    request.discoveryServedFrom = "PROJECTION_STORE_FALLBACK";
    let records = await this.projectionStoreRecords(
      Object.assign({}, searchRequest, {
        query: this.projectionStoreQuery(query),
        searchOptions: query.text
          ? this.textSearchFallbackOptions(searchOptions, request.tenant)
          : searchOptions,
      }),
    );
    return query.text
      ? this.paginateRecords(
          this.filterByText(records, query.text),
          searchOptions, request.tenant,
        )
      : records;
  },

  /** Uses the projection store when the search adapter returns a shorter page than requested. @param {Object} request Nodics request. @param {Object} searchRequest Search request. @param {Object} query Search query. @param {Array} records Search records. @param {Object} searchOptions Search options. @returns {Promise<Array>} Complete page candidates. */
  completePartialPageFromProjectionStore: async function (
    request,
    searchRequest,
    query,
    records,
    searchOptions,
  ) {
    let requestedPageSize = Number(
      (searchOptions && searchOptions.pageSize) ||
        (searchOptions && searchOptions.limit) ||
        0,
    );
    if (
      !Array.isArray(records) ||
      records.length === 0 ||
      !requestedPageSize ||
      records.length >= requestedPageSize
    )
      return records;
    if (
      ((CONFIG.get("product", request.tenant) || {}).discovery || {})
        .projectionStoreFallback === false
    )
      return records;
    let fallbackRecords = await this.projectionStoreRecords(
      Object.assign({}, searchRequest, {
        query: this.projectionStoreQuery(query),
        searchOptions: query.text
          ? this.textSearchFallbackOptions(searchOptions, request.tenant)
          : searchOptions,
      }),
    );
    if (query.text)
      fallbackRecords = this.paginateRecords(
        this.filterByText(fallbackRecords, query.text),
        searchOptions, request.tenant,
      );
    if (fallbackRecords.length <= records.length) return records;
    request.discoveryServedFrom = "PROJECTION_STORE_FALLBACK";
    return fallbackRecords;
  },

  /** Expands only fallback text-search candidates before in-memory public text filtering. @param {Object} options Original page options. @returns {Object} Candidate options. */
  textSearchFallbackOptions: function (options, tenant) {
    const policy = this.policy(tenant);
    const maximum = productPolicy.productPositiveLimit(policy.textSearchFallbackCandidateLimit ?? policy.maximumPageSize, 'discovery.textSearchFallbackCandidateLimit');
    return Object.assign({}, options || {}, {
      pageSize: maximum,
      limit: maximum,
      pageNumber: 1,
      page: 1,
    });
  },

  /** Applies the original public page window after fallback text filtering. @param {Array} records Candidate records. @param {Object} options Original page options. @returns {Array} Paged records. */
  paginateRecords: function (records, options, tenant) {
    const limits = productPolicy.productPageLimits(this.policy(tenant));
    let pageSize = this.boundedInteger(
      options && (options.pageSize || options.limit),
      limits.initial,
      1,
      limits.maximum,
    );
    let pageNumber = this.boundedInteger(
      options && (options.pageNumber || options.page),
      1,
      1,
      10000,
    );
    let start = (pageNumber - 1) * pageSize;
    return (records || []).slice(start, start + pageSize);
  },

  /** Reads Product projections through the active nSearch model registry when generated service search is unavailable or empty. @param {Object} request Search request. @returns {Promise<Array>} Records. */
  searchIndexRecords: async function (request) {
    let searchModel =
      global.NODICS && typeof NODICS.getSearchModel === "function"
        ? NODICS.getSearchModel(
            request.moduleName || "product",
            request.tenant,
            request.indexName || productPolicy.productRequiredText(this.policy(request.tenant).searchIndexName, "discovery.searchIndexName"),
          )
        : undefined;
    if (!searchModel || typeof searchModel.doSearch !== "function") return [];
    let searchRequest = Object.assign({}, request, {
      searchModel: searchModel,
    });
    if (
      SERVICE.DefaultPipelineService &&
      typeof SERVICE.DefaultPipelineService.start === "function"
    ) {
      return this.records(
        await SERVICE.DefaultPipelineService.start(
          "doSearchModelInitializerPipeline",
          searchRequest,
          {},
        ),
      );
    }
    return this.records(await searchModel.doSearch(searchRequest));
  },

  /** Returns whether a projection contains a public text-search term. @param {Object} projection Product projection. @param {string} term Search term. @returns {boolean} Match result. */
  textMatches: function (projection, term) {
    let payload = (projection && projection.payload) || {},
      localizedAttributes = payload.localizedAttributes || {};
    let values = [
      projection && projection.productCode,
      payload.code,
      payload.name,
      payload.description,
      payload.slug,
      payload.seo && payload.seo.title,
      payload.seo && payload.seo.description,
    ].concat(
      payload.categoryCodes || [],
      payload.collectionCodes || [],
      payload.variantCodes || [],
      Object.keys(localizedAttributes).map((key) => localizedAttributes[key]),
      this.collectTextValues(payload.classificationValues),
      this.collectTextValues(payload.fulfillment),
      this.collectTextValues(payload.availability),
    );
    let normalized = String(term || "")
      .trim()
      .toLowerCase();
    return (
      !!normalized &&
      values
        .filter((value) => value !== undefined && value !== null)
        .some((value) => String(value).toLowerCase().includes(normalized))
    );
  },
  /** Recursively collects public scalar search values from projected metadata. @param {*} value Candidate value. @returns {Array} Text values. */
  collectTextValues: function (value) {
    if (value === undefined || value === null) return [];
    if (["string", "number", "boolean"].includes(typeof value)) return [value];
    if (Array.isArray(value))
      return value.flatMap((item) => this.collectTextValues(item));
    if (typeof value === "object")
      return Object.keys(value).flatMap((key) =>
        this.collectTextValues(value[key]),
      );
    return [];
  },

  /** Filters projection-store fallback records by public product text. @param {Array} records Projection records. @param {string} term Search term. @returns {Array} Filtered records. */
  filterByText: function (records, term) {
    return (records || []).filter((record) => this.textMatches(record, term));
  },

  /** Converts exact nSearch keyword filters back to persisted projection fields for fallback reads. @param {Object} query nSearch query. @returns {Object} Mongo projection query. */
  projectionStoreQuery: function (query) {
    let mapped = {};
    Object.keys(query || {}).forEach((key) => {
      if (key === "text") return;
      let target = key.endsWith(".keyword") ? key.slice(0, -8) : key;
      mapped[target] = target === 'publicationVersion' && Array.isArray(query[key]) ? { $in: query[key] } : query[key];
    });
    return mapped;
  },

  /** Reads published Product search projections from the owned projection store as a bounded fallback when nSearch is empty. @param {Object} request Read request. @returns {Promise<Array>} Projection records. */
  projectionStoreRecords: async function (request) {
    const limits = productPolicy.productPageLimits(this.policy(request.tenant));
    let options = request.searchOptions || {},
      pageSize = this.boundedInteger(
        options.pageSize || options.limit,
        limits.initial,
        1,
        limits.maximum,
      );
    let pageNumber = this.boundedInteger(
      options.pageNumber || options.page,
      1,
      1,
      10000,
    );
    let pagedRequest = Object.assign({}, request, {
      pageSize: pageSize,
      pageNumber: pageNumber,
      searchOptions: Object.assign({}, options, {
        pageSize: pageSize,
        pageNumber: pageNumber,
      }),
    });
    let generatedRecords = [];
    let bestRecords = [];
    if (
      SERVICE.DefaultProductSearchProjectionService &&
      typeof SERVICE.DefaultProductSearchProjectionService.get === "function"
    ) {
      let response =
        await SERVICE.DefaultProductSearchProjectionService.get(pagedRequest);
      generatedRecords = this.records(response);
      bestRecords = generatedRecords;
      if (generatedRecords.length > 0 && generatedRecords.length >= pageSize)
        return generatedRecords;
    }
    let models = [
      request.schemaModel,
      this.projectionStoreModel(request),
      this.rawProjectionStoreModel(request),
    ].filter(Boolean);
    for (let model of models) {
      let records = await this.readProjectionStoreModelRecords(
        model,
        request.query || {},
        options,
        pageNumber,
        pageSize,
      );
      if (records.length >= pageSize) return records;
      if (records.length > bestRecords.length) bestRecords = records;
    }
    return bestRecords;
  },

  /** Reads one Product projection-store model or collection using common pagination semantics. @param {Object|Array} model Model or collection handle. @param {Object} query Projection query. @param {Object} options Search options. @param {number} pageNumber Page number. @param {number} pageSize Page size. @returns {Promise<Array>} Records. */
  readProjectionStoreModelRecords: async function (
    model,
    query,
    options,
    pageNumber,
    pageSize,
  ) {
    let bestRecords = [];
    if (!model) return bestRecords;
    if (Array.isArray(model)) return model;
    if (typeof model.find === "function") {
      let cursor = model.find(query);
      let records = await this.readProjectionCursor(
        cursor,
        options,
        pageNumber,
        pageSize,
      );
      if (records.length > bestRecords.length) bestRecords = records;
    }
    if (model.collection && typeof model.collection.find === "function") {
      let cursor = model.collection.find(query);
      let records = await this.readProjectionCursor(
        cursor,
        options,
        pageNumber,
        pageSize,
      );
      if (records.length > bestRecords.length) bestRecords = records;
    }
    return bestRecords;
  },

  /** Applies sorting and pagination to a Mongoose or native Mongo cursor and resolves records. @param {*} cursor Cursor. @param {Object} options Search options. @param {number} pageNumber Page number. @param {number} pageSize Page size. @returns {Promise<Array>} Records. */
  readProjectionCursor: async function (cursor, options, pageNumber, pageSize) {
    if (!cursor) return [];
    if (options.sort && typeof cursor.sort === "function")
      cursor = cursor.sort(options.sort);
    if (typeof cursor.skip === "function")
      cursor = cursor.skip((pageNumber - 1) * pageSize);
    if (typeof cursor.limit === "function") cursor = cursor.limit(pageSize);
    if (typeof cursor.lean === "function") cursor = cursor.lean();
    if (typeof cursor.exec === "function") {
      let records = await cursor.exec();
      if (Array.isArray(records)) return records;
    }
    if (cursor && typeof cursor.then === "function") {
      let records = await cursor;
      if (Array.isArray(records)) return records;
    }
    if (cursor && typeof cursor.toArray === "function") {
      let records = await cursor.toArray();
      if (Array.isArray(records)) return records;
    }
    return Array.isArray(cursor) ? cursor : [];
  },

  /** Resolves the Product search projection model from runtime model registry or database handle. @param {Object} request Read request. @returns {Object|undefined} Model or collection handle. */
  projectionStoreModel: function (request) {
    let moduleName = request.moduleName || "product",
      tenant = request.tenant;
    if (global.NODICS && typeof NODICS.getModels === "function") {
      let models = NODICS.getModels(moduleName, tenant) || {};
      if (models.ProductSearchProjectionModel)
        return models.ProductSearchProjectionModel;
    }
    if (
      !SERVICE.DefaultDatabaseConfigurationService ||
      typeof SERVICE.DefaultDatabaseConfigurationService.getTenantDatabase !==
        "function"
    )
      return undefined;
    let database =
      SERVICE.DefaultDatabaseConfigurationService.getTenantDatabase(
        moduleName,
        tenant,
      );
    let master = database && (database.master || database.default || database);
    let connection =
      master && typeof master.getConnection === "function"
        ? master.getConnection()
        : undefined;
    return connection && typeof connection.collection === "function"
      ? connection.collection("ProductSearchProjectionModel")
      : undefined;
  },

  /** Resolves the native Product projection-store collection so generated model caps cannot truncate customer browse pages. @param {Object} request Read request. @returns {Object|undefined} Collection handle. */
  rawProjectionStoreModel: function (request) {
    if (
      !SERVICE.DefaultDatabaseConfigurationService ||
      typeof SERVICE.DefaultDatabaseConfigurationService.getTenantDatabase !==
        "function"
    )
      return undefined;
    let moduleName = request.moduleName || "product",
      tenant = request.tenant;
    let database =
      SERVICE.DefaultDatabaseConfigurationService.getTenantDatabase(
        moduleName,
        tenant,
      );
    let master = database && (database.master || database.default || database);
    let connection =
      master && typeof master.getConnection === "function"
        ? master.getConnection()
        : undefined;
    return connection && typeof connection.collection === "function"
      ? connection.collection("ProductSearchProjectionModel")
      : undefined;
  },

  /** Extracts records from generated service, nSearch, or adapter result shapes. @param {*} response Service response. @returns {Array} Records. */
  records: function (response) {
    if (Array.isArray(response)) return response;
    if (response && Array.isArray(response.result)) return response.result;
    if (response && response.data && Array.isArray(response.data))
      return response.data;
    if (response && response.data && Array.isArray(response.data.result))
      return response.data.result;
    let hits = this.findHits(response, 0);
    if (hits) {
      return hits.hits.map((hit) => hit._source || hit.source || hit);
    }
    return [];
  },

  /** Finds an Elasticsearch-compatible hits envelope within wrapped nSearch pipeline responses. @param {*} value Candidate value. @param {number} depth Current recursion depth. @returns {Object|undefined} Hits envelope. */
  findHits: function (value, depth) {
    if (!value || depth > 6 || typeof value !== "object") return undefined;
    if (value.hits && Array.isArray(value.hits.hits)) return value.hits;
    for (let key of ["result", "data", "body", "response", "payload"]) {
      let found = this.findHits(value[key], depth + 1);
      if (found) return found;
    }
    return undefined;
  },

  /** Whitelists customer-safe price fields. @param {Object} price Indexed price summary. @returns {Object|undefined} Price summary. */
  price: function (price) {
    if (!price) return undefined;
    return { currency: price.currency, unitAmount: price.unitAmount };
  },

  /** Whitelists customer-safe availability fields. @param {Object} availability Indexed availability summary. @returns {Object|undefined} Availability summary. */
  availability: function (availability, tenant) {
    if (!availability) return undefined;
    return {
      available: availability.available === true,
      status: availability.status,
      ...(Object.hasOwn(availability, 'expiry') ? { expiry: availability.expiry === null ? null :
        SERVICE.DefaultCouponOfferService.expiry(availability.expiry) } : {}),
      ...(Object.hasOwn(availability, 'acquisitionRequirements') ? { acquisitionRequirements:
        availability.acquisitionRequirements === null ? null :
          SERVICE.DefaultCouponOfferService.acquisitionRequirements(availability.acquisitionRequirements, tenant) } : {}),
    };
  },

  /** Resolves the configured media delivery authority exposed to browser clients. @returns {string} Delivery base URL. */
  mediaDeliveryBaseUrl: function (tenant) {
    let value =
      productPolicy.productRequiredText(this.policy(tenant).mediaDeliveryBaseUrl, "discovery.mediaDeliveryBaseUrl");
    return String(value).replace(/\/+$/g, "");
  },

  /** Builds a public/session-scoped media delivery URL without exposing provider storage coordinates. @param {string} mediaCode Media code. @returns {string|undefined} Delivery URL. */
  mediaDeliveryUrl: function (mediaCode, tenant) {
    return mediaCode
      ? this.mediaDeliveryBaseUrl(tenant) + "/" + encodeURIComponent(mediaCode)
      : undefined;
  },

  /** Resolves a client-safe product media descriptor. @param {*} candidate Media code or descriptor. @param {string} role Role. @param {string|undefined} altText Alternate text. @returns {Object|undefined} Media descriptor. */
  mediaDescriptor: function (candidate, role, altText, tenant) {
    if (!candidate) return undefined;
    if (typeof candidate === "string") {
      if (/^https?:\/\//.test(candidate) || candidate.charAt(0) === "/") {
        return {
          role: role,
          url: candidate,
          deliveryUrl: candidate,
          publicUrl: candidate,
          altText: altText,
        };
      }
      return {
        code: candidate,
        mediaCode: candidate,
        role: role,
        deliveryUrl: this.mediaDeliveryUrl(candidate, tenant),
        publicUrl: this.mediaDeliveryUrl(candidate, tenant),
        altText: altText,
      };
    }
    if (typeof candidate !== "object") return undefined;
    let code = candidate.mediaCode || candidate.code;
    let directUrl = code ? undefined :
      candidate.deliveryUrl || candidate.publicUrl || candidate.url || candidate.image;
    let deliveryUrl = this.mediaDeliveryUrl(code, tenant) || directUrl;
    let descriptor = {
      code: code,
      mediaCode: code,
      role: candidate.role || role,
      name: candidate.name,
      description: candidate.description,
      formatCode: candidate.formatCode,
      mimeType: candidate.mimeType,
      sizeBytes: candidate.sizeBytes,
      extension: candidate.extension,
      access: candidate.access,
      businessPurpose: candidate.businessPurpose,
      ownerType: candidate.ownerType,
      ownerReference: candidate.ownerReference,
      deliveryUrl: deliveryUrl,
      publicUrl: deliveryUrl,
      altText: candidate.altText || altText,
    };
    Object.keys(descriptor).forEach(
      (key) => descriptor[key] === undefined && delete descriptor[key],
    );
    return descriptor.deliveryUrl || descriptor.mediaCode
      ? descriptor
      : undefined;
  },

  /** Resolves customer-safe product media metadata and render URLs. @param {Object} payload Indexed product payload. @returns {Object} Media projection. */
  media: function (payload, tenant) {
    let productMedia = payload.media || {};
    let primary = this.mediaDescriptor(
      productMedia.primary || productMedia.primaryImage,
      "primary",
      productMedia.primaryAlt || payload.name, tenant,
    );
    let secondary = this.mediaDescriptor(
      productMedia.secondary || productMedia.secondaryImage,
      "secondary",
      productMedia.primaryAlt || payload.name, tenant,
    );
    let gallery = (productMedia.gallery || [])
      .map((item) =>
        this.mediaDescriptor(
          item,
          "gallery",
          productMedia.primaryAlt || payload.name, tenant,
        ),
      )
      .filter(Boolean);
    if (
      primary &&
      !gallery.some(
        (item) => item.mediaCode && item.mediaCode === primary.mediaCode,
      )
    )
      gallery.unshift(primary);
    if (
      secondary &&
      !gallery.some(
        (item) => item.mediaCode && item.mediaCode === secondary.mediaCode,
      )
    )
      gallery.push(secondary);
    return {
      primary: primary,
      secondary: secondary,
      gallery: gallery,
    };
  },

  /** Resolves the primary customer-safe product visual URL. @param {Object} payload Indexed product payload. @returns {string|undefined} Product visual URL. */
  image: function (payload, tenant) {
    let primary = this.media(payload, tenant).primary;
    return primary && primary.deliveryUrl;
  },

  /** Resolves the customer-safe product visual gallery URLs. @param {Object} payload Indexed product payload. @returns {Array} Product visual gallery. */
  gallery: function (payload, tenant) {
    return this.media(payload, tenant)
      .gallery.map((item) => item.deliveryUrl)
      .filter(Boolean);
  },

  /** Projects one search projection into a customer-safe card. @param {Object} projection Product search projection. @returns {Object} Card. */
  card: function (projection, tenant) {
    let payload = projection.payload || {};
    const { acquisitionRequirements: ignoredRequirements, ...localizedAttributes } = payload.localizedAttributes || {};
    if (localizedAttributes.kind === 'COUPON' || localizedAttributes.digitalDeliveryType === 'COUPON_CODE') {
      delete localizedAttributes.expiresAt;
      delete localizedAttributes.expiry;
    }
    const window = payload.localizedAttributes?.listingWindow;
    if (window && (!Object.hasOwn(window, 'startsAt') || !Object.hasOwn(window, 'endsAt') ||
        [window.startsAt, window.endsAt].some(value => value !== null &&
          (typeof value !== 'string' || !Number.isFinite(Date.parse(value)))) ||
        window.startsAt !== null && window.endsAt !== null && Date.parse(window.endsAt) <= Date.parse(window.startsAt)))
      throw new Error('Published listing window is invalid');
    return {
      productCode: projection.productCode || payload.code,
      version: projection.sourceHash,
      name: payload.name,
      slug: payload.slug,
      summary: payload.description,
      categoryCodes: payload.categoryCodes || [],
      variantCodes: payload.variantCodes || [],
      seo: payload.seo,
      localizedAttributes,
      ...(window ? { startDate: window.startsAt, endDate: window.endsAt } : {}),
      media: this.media(payload, tenant),
      price: this.price(payload.price),
      availability: this.availability(payload.availability, tenant),
      apparel: payload.catalogueDisplay?.apparel ?? payload.apparel,
    };
  },

  /** Projects one search projection into a customer-safe PDP detail. @param {Object} projection Product search projection. @returns {Object} Detail. */
  detailProjection: function (projection, tenant) {
    let card = this.card(projection, tenant),
      payload = projection.payload || {};
    return Object.assign({}, card, {
      description: payload.description,
      variants: payload.variants || [],
      relatedProductCodes: payload.relatedProductCodes || [],
    });
  },

  /** Builds customer-safe facet summaries from returned Product cards. @param {Array} products Product cards. @returns {Object} Facet summary. */
  facets: function (products) {
    let categories = new Map(),
      availability = new Map();
    (products || []).forEach((product) => {
      (product.categoryCodes || []).forEach((code) =>
        categories.set(code, (categories.get(code) || 0) + 1),
      );
      let status = product.availability && product.availability.status;
      if (status) availability.set(status, (availability.get(status) || 0) + 1);
    });
    return {
      categories: Array.from(categories.entries()).map((entry) => ({
        code: entry[0],
        count: entry[1],
      })),
      availability: Array.from(availability.entries()).map((entry) => ({
        code: entry[0],
        count: entry[1],
      })),
    };
  },

  /** Applies optional Commerce Search ranking without exposing rule internals. @param {Object} request Request. @param {Array} products Product cards. @returns {Promise<Array>} Ranked cards. */
  rank: async function (request, products) {
    let service = SERVICE.DefaultCommerceSearchRankingService;
    if (!service || typeof service.rank !== "function") return products;
    try {
      return await service.rank(request, products);
    } catch (error) {
      // Optional ranking must remain observable without logging request data,
      // provider messages, commercial terms or customer identities.
      const reason = typeof error?.code === "string" && /^ERR_[A-Z0-9_]+$/.test(error.code)
        ? error.code : "UNCLASSIFIED";
      if (this.LOG && typeof this.LOG.warn === "function")
        this.LOG.warn("Optional Product discovery ranking failed: " + reason);
      if (
        ((CONFIG.get("product", request.tenant) || {}).discovery || {})
          .rankingFailureBehavior === "error"
      )
        throw error;
      return products;
    }
  },

  /** Lists customer-safe Product cards. @param {Object} request Nodics request. @returns {Promise<Object>} Product card response. */
  list: async function (request) {
    request.indexConfiguration = await this.indexConfiguration(request);
    if (request.query?.view !== undefined || this.policy(request.tenant).catalogue && this.policy(request.tenant).catalogue.enabled === true) {
      return SERVICE.DefaultProductCatalogueQueryService.list(request);
    }
    let searchOptions = this.searchOptions(request),
      records = await this.search(request, this.query(request), searchOptions);
    let products = records.map(record => this.card(record, request.tenant));
    return {
      tenant: request.tenant,
      storeCode: request.storeCode,
      locale: request.locale,
      page: searchOptions.pageNumber,
      pageSize: searchOptions.pageSize,
      products: await this.rank(request, products),
      facets: this.facets(products),
      discovery: this.discoveryMetadata(request, request.indexConfiguration),
    };
  },

  /** Resolves one customer-safe Product detail. @param {Object} request Nodics request. @returns {Promise<Object>} Product detail response. */
  detail: async function (request) {
    if (
      !request.productCode ||
      !/^[A-Za-z][A-Za-z0-9._-]{0,127}$/.test(String(request.productCode))
    ) {
      throw new Error("Product code is invalid");
    }
    request.indexConfiguration = await this.indexConfiguration(request);
    let records = await this.search(request, this.query(request), {
      limit: 2,
      pageSize: 2,
      pageNumber: 1,
    });
    if (records.length === 0) {
      throw new CLASSES.NodicsError('ERR_FIND_00004', 'Product is unavailable');
    }
    if (records.length !== 1) {
      let error = new Error("Product is unavailable");
      error.statusCode = records.length === 0 ? 404 : 409;
      throw error;
    }
    let product = this.detailProjection(records[0], request.tenant);
    return {
      tenant: request.tenant,
      storeCode: request.storeCode,
      locale: request.locale,
      product: product,
      relatedProducts: [],
      discovery: this.discoveryMetadata(request, request.indexConfiguration),
    };
  },
};
