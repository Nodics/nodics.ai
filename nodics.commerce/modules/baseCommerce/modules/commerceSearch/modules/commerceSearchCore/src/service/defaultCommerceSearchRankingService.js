/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module commerceSearchCore/service/defaultCommerceSearchRankingService
 * @description Applies published Commerce Search PIN, BOOST, and BURY rules to Product discovery results.
 * @layer service
 * @owner commerceSearchCore
 * @override Later modules may push these rules into provider-specific query composition while preserving customer-safe output.
 */
const { confirmedGeneratedFindRows } = require('../../../../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils');
const { commerceSearchIndexResult } = require('../utils/utils');
const { placeAtPositions } = require('../../../../../../../../../nodics.foundation/modules/nCommon/src/utils/utils');
module.exports = {
    /**
     * Initializes the Commerce Search ranking service.
     *
     * @returns {Promise<boolean>} Resolves when initialization completes.
     */
    init: function () { return Promise.resolve(true); },
    /**
     * Runs post-initialization for the Commerce Search ranking service.
     *
     * @returns {Promise<boolean>} Resolves when post-initialization completes.
     */
    postInit: function () { return Promise.resolve(true); },

    /**
     * Returns Commerce Search ranking policy from effective configuration.
     *
     * @returns {Object} Ranking policy.
     */
    policy: function (tenant) { return SERVICE.DefaultCommerceSearchPolicyService.policy(tenant); },

    /**
     * Builds service-account authorization context for internal rule projection lookup.
     *
     * @param {Object} request Discovery request.
     * @returns {Object} Service authorization data.
     */
    serviceAuthData: function (request) {
        return {
            enterpriseCode: request.enterpriseCode ?? request.authData?.entCode,
            entCode: request.enterpriseCode ?? request.authData?.entCode,
            tenant: request.tenant,
            loginId: 'commerceSearchRanking',
            principalType: 'service',
            userGroups: ['serviceAccountUserGroup'],
            groups: ['serviceAccountUserGroup']
        };
    },

    /**
     * Normalizes generated service or search-engine responses into projection records.
     *
     * @param {*} response Search or model-service response.
     * @returns {Object[]} Projection records.
     */
    records: function (response, method, scan) {
        const page = response?.result === undefined && response?.data !== undefined ? response.data : response;
        const indexed = method === 'doSearch' || method === undefined && !Array.isArray(page) && !Array.isArray(page?.result);
        const receipt = indexed ? commerceSearchIndexResult(response) : page;
        if (!receipt) throw new Error('Commerce Search projection response is invalid');
        const hits = indexed && !Array.isArray(receipt) ? this.findHits(receipt, 0) : undefined;
        const rows = !indexed ? confirmedGeneratedFindRows(response) : Array.isArray(receipt) ? receipt :
            hits?.hits.map(hit => hit._source || hit.source || hit);
        if (!Array.isArray(rows)) throw new Error('Commerce Search projection response is invalid');
        if (scan) {
            let total = indexed ? hits?.total : page.count ?? page.total ?? page.totalCount;
            const lowerBound = indexed && total?.relation === 'gte';
            if (indexed && total && typeof total === 'object') {
                if (!['eq', 'gte'].includes(total.relation)) throw new Error('Commerce Search rule paging is incomplete');
                total = total.value;
            }
            if (total !== undefined && (!Number.isSafeInteger(total) || total < 0 ||
                !indexed && [page.count, page.total, page.totalCount].some(value => value !== undefined && value !== total) ||
                !lowerBound && (scan.offset + rows.length > total || scan.total !== undefined && scan.total !== total) ||
                rows.length < scan.pageSize && scan.offset + rows.length < total))
                throw new Error('Commerce Search rule paging is incomplete');
            if (!lowerBound && total !== undefined) scan.total = total;
        }
        return rows;
    },

    /** Finds a complete provider hit page through the same admitted envelopes used for publication. */
    findHits: function (value, depth = 0) {
        const receipt = commerceSearchIndexResult(value, depth);
        return Array.isArray(receipt?.hits?.hits) ? receipt.hits : undefined;
    },

    /**
     * Determines whether a rule is active for the request time.
     *
     * @param {Object} record Rule projection.
     * @param {Date|string|number} now Request time.
     * @returns {boolean} True when effective.
     */
    effective: function (record, now) {
        let time = now === undefined ? Date.now() : new Date(now).getTime();
        if (!Number.isFinite(time)) throw new Error('Commerce Search ranking time is invalid');
        return (!record.validFrom || new Date(record.validFrom).getTime() <= time) && (!record.validTo || new Date(record.validTo).getTime() > time);
    },

    /**
     * Builds the rule projection lookup query for a discovery request.
     *
     * @param {Object} request Discovery request.
     * @returns {Object} Query object.
     */
    query: function (request) {
        let query = { tenant: request.tenant, storeCode: request.storeCode, status: 'CURRENT' };
        if (request.locale) query.$or = [{ locale: request.locale }, { locale: { $exists: false } }, { locale: null }];
        return query;
    },

    /**
     * Builds the nSearch query using supported search DSL rather than model-query operators.
     * @param {Object} request Discovery tenant, Store and optional locale.
     * @returns {Object} Exact scope filters including locale-neutral projections.
     */
    searchQuery: function (request) {
        const filter = ['tenant', 'storeCode'].map(key => ({ term: { [key]: request[key] } }));
        filter.push({ term: { status: 'CURRENT' } });
        if (request.locale) filter.push({ bool: {
            should: [
                { term: { locale: request.locale } },
                { bool: { must_not: [{ exists: { field: 'locale' } }] } }
            ],
            minimum_should_match: 1
        } });
        return { bool: { filter } };
    },

    /**
     * Loads applicable current rule projections for a discovery request.
     *
     * @param {Object} request Discovery request.
     * @returns {Promise<Object[]>} Applicable rule projections.
     */
    loadRules: async function (request) {
        const tenant = request.tenant, storeCode = request.storeCode;
        const current = () => request.tenant === tenant && request.storeCode === storeCode &&
            [request.authData?.tenant, request.authData?.tenantCode].every(value => value === undefined || value === tenant);
        if (!current()) throw new Error('Commerce Search ranking tenant is invalid');
        if (this.policy(tenant).enabled === false) return [];
        if (!SERVICE.DefaultCommerceSearchRuleProjectionService) return [];
        let policy = this.policy(request.tenant);
        let maximum = policy.maximumRulesPerRequest;
        let searchRequest = {
            tenant: request.tenant,
            authData: this.serviceAuthData(request),
            moduleName: 'commerceSearchCore',
            indexName: policy.searchIndexName,
            query: this.query(request),
            searchOptions: { pageSize: policy.rulePageSize, limit: policy.rulePageSize, pageNumber: 1, sort: { code: 1 } }
        };
        const service = SERVICE.DefaultCommerceSearchRuleProjectionService;
        const method = typeof service.doSearch === 'function' ? 'doSearch' : 'get';
        if (typeof service[method] !== 'function') throw new Error('Commerce Search projection reader is unavailable');
        if (method === 'doSearch') {
            searchRequest.query = this.searchQuery(request);
            // nSearch maps searchOptions paging only. Provider options carry the
            // stable sort; sourceHash is already an explicitly mapped keyword
            // and binds the rule identity, Store and locale in the owner builder.
            searchRequest.options = { sort: [{ sourceHash: 'asc' }] };
        }
        const applicable = [], seen = new Set(), scan = { offset: 0, pageSize: policy.rulePageSize };
        for (let scanned = 0; scanned < policy.maximumRuleScan;) {
            searchRequest.searchOptions.pageNumber = Math.floor(scanned / policy.rulePageSize) + 1;
            searchRequest.searchOptions.skip = scanned;
            const response = await service[method](searchRequest);
            if (!current()) throw new Error('Commerce Search ranking scope changed');
            scan.offset = scanned;
            const rows = this.records(response, method, scan);
            if (rows.length > policy.rulePageSize) throw new Error('Commerce Search provider exceeded the requested bound');
            if (scanned + rows.length > policy.maximumRuleScan) throw new Error('Commerce Search complete rule scan exceeds configured limit');
            for (const rule of rows) {
                if (!rule.code || seen.has(rule.code)) throw new Error('Commerce Search rule paging is incomplete');
                seen.add(rule.code);
                if (this.applies(request, rule)) applicable.push(rule);
                if (applicable.length > maximum) throw new Error('Commerce Search applicable rule limit exceeded');
            }
            scanned += rows.length;
            if (scan.total !== undefined && (scanned > scan.total || rows.length < policy.rulePageSize && scanned !== scan.total))
                throw new Error('Commerce Search rule paging is incomplete');
            if (scanned === scan.total || rows.length < policy.rulePageSize) return applicable;
        }
        throw new Error('Commerce Search complete rule scan exceeds configured limit');
    },

    /**
     * Checks if a published rule applies to the current discovery scope.
     *
     * @param {Object} request Discovery request.
     * @param {Object} rule Rule projection.
     * @returns {boolean} True when the rule applies.
     */
    applies: function (request, rule) {
        if (!rule || rule.tenant !== request.tenant || rule.storeCode !== request.storeCode || rule.status !== 'CURRENT') return false;
        if (rule.locale && rule.locale !== request.locale) return false;
        if (!this.effective(rule, request.now)) return false;
        if (rule.scopeType === 'GLOBAL') return true;
        if (rule.scopeType === 'CATEGORY') return !!request.query && rule.categoryCode === request.query.categoryCode;
        if (rule.scopeType === 'SEARCH_TERM') return !!request.query && String(rule.searchTerm || '').toLowerCase() === String(request.query.q || '').toLowerCase();
        return false;
    },

    /**
     * Converts BOOST and BURY actions into a sortable ranking score.
     *
     * @param {Object} action Rule action.
     * @returns {number} Score delta.
     */
    actionScore: function (action, tenant) {
        let weights = this.policy(tenant).actionWeights;
        if (action.actionType === 'BOOST') return action.weight === undefined ? weights.BOOST : action.weight;
        if (action.actionType === 'BURY') return action.weight === undefined ? weights.BURY : action.weight;
        return 0;
    },

    /**
     * Applies PIN, BOOST, and BURY actions while preserving stable ordering fallback.
     *
     * @param {Object[]} products Product cards.
     * @param {Object[]} rules Applicable rule projections.
     * @returns {Object[]} Ranked product cards.
     */
    ranked: function (products, rules, tenant) {
        const actions = [], pinned = new Set();
        const priorityRules = (rules || []).slice().sort((left, right) =>
            SERVICE.DefaultCommerceSearchPolicyService.priority(right, tenant) - SERVICE.DefaultCommerceSearchPolicyService.priority(left, tenant) ||
            String(left.code).localeCompare(String(right.code)));
        for (const rule of priorityRules) {
            SERVICE.DefaultCommerceSearchPolicyService.validate(rule, tenant);
            for (const action of rule.actions || []) {
                if (action.actionType === 'PIN') {
                    if (pinned.has(action.productCode)) continue;
                    pinned.add(action.productCode);
                }
                const score = this.actionScore(action, tenant);
                // Discovery's legacy zero fallback must not change an explicit no-op weight.
                if (action.actionType !== 'PIN' && score === 0) continue;
                actions.push({ ...action, targetCode: action.productCode, score });
            }
        }
        if (SERVICE.DefaultDiscoveryRankingEngineService && typeof SERVICE.DefaultDiscoveryRankingEngineService.apply === 'function') {
            return SERVICE.DefaultDiscoveryRankingEngineService.apply(products || [], actions, { codeProperty: 'productCode', tenant });
        }
        let original = new Map((products || []).map((product, index) => [product.productCode, index]));
        let scores = new Map();
        let pins = new Map();
        for (let action of actions) {
                if (!original.has(action.productCode)) continue;
                if (action.actionType === 'PIN' && Number.isInteger(Number(action.position)) && !pins.has(action.productCode)) {
                    pins.set(action.productCode, Math.max(1, Number(action.position)));
                }
                scores.set(action.productCode, (scores.get(action.productCode) || 0) + this.actionScore(action, tenant));
        }
        let sorted = (products || []).slice().sort((left, right) => {
            let score = (scores.get(right.productCode) || 0) - (scores.get(left.productCode) || 0);
            if (score !== 0) return score;
            return (original.get(left.productCode) || 0) - (original.get(right.productCode) || 0);
        });
        const placements = [...pins].map(([key, position]) => ({ key, position }));
        return placeAtPositions(sorted, placements, product => product.productCode);
    },

    /**
     * Ranks customer-safe product cards for Product discovery.
     *
     * @param {Object} request Discovery request.
     * @param {Object[]} products Product cards.
     * @returns {Promise<Object[]>} Ranked product cards.
     */
    rank: async function (request, products) {
        if (!Array.isArray(products) || products.length < 2) return products || [];
        if (request.query?.sort && !['recommended', 'relevance'].includes(request.query.sort)) return products;
        if (products.length > this.policy(request.tenant).maximumCandidateProducts) throw new Error('Commerce Search candidate bound exceeded');
        if (products.some(product => typeof product?.productCode !== 'string' || !product.productCode) ||
            new Set(products.map(product => product.productCode)).size !== products.length)
            throw new Error('Commerce Search candidates must have unique Product identities');
        request = { ...request, now: request.now === undefined ? new Date().toISOString() : request.now };
        let rules = await this.loadRules(request);
        if (rules.length === 0) return products;
        if (rules.some(rule => rule.benefitRef)) {
            if (!SERVICE.DefaultCommerceSearchBenefitService) throw new Error('Commercial benefit owner is unavailable');
            rules = await SERVICE.DefaultCommerceSearchBenefitService.expand(request, products, rules);
        }
        return this.ranked(products, rules, request.tenant);
    }
};
