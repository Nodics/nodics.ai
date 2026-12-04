/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';
const historyWrites = new WeakSet();
const { isDeepStrictEqual } = require('node:util');

/**
 * @module commerceSearchCore/service/defaultCommerceSearchPublicationService
 * @description Publishes approved Commerce Search rules into nSearch projections.
 * @layer service
 * @owner commerceSearchCore
 * @remarks Immutable Commerce Search history belongs to this owner. Only the exact in-flight insert
 * request is in the private WeakSet; overrides must not expose that identity or mutate prior history.
 * Inputs and outputs are specified on each exported member below.
 * Effects and failures remain in the existing owner flow; missing evidence is never synthetic success.
 * Exported members: protectHistory, protectHistoryMutation, assertSnapshotSource, snapshot, init,
 * postInit, policy, records, query, loadRules, publish.
 * @override Customize through the existing loader-visible module members, preserving private
 * authority.
 */
module.exports = {
    /**
     * Prevents generic schema/import writes from replacing retained publication evidence.
     * @param {Object} request Original owner request with tenant, authData and operation selectors;
     * payload is not authority.
     * @returns {boolean} True for the owner's exact currently admitted insert request.
     * @remarks Effects: Reads private request identity only; does not create a grant.
     * Failure behavior: Rejects generic, cloned or expired write requests.
     * @override Override through the effective module member; retain the original owner, scope and
     * evidence checks described above.
     */
    protectHistory: function (request) {
        if (!historyWrites.has(request)) throw new Error('Commerce Search history requires its publication owner');
        return true;
    },
    /**
     * Retains immutable historical versions.
     * @returns {never} Never returns: historical mutation is forbidden.
     * @remarks Effects: No persistence is performed.
     * Failure behavior: Always throws the immutable-history error.
     * @override Override through the effective module member; retain the original owner, scope and
     * evidence checks described above.
     */
    protectHistoryMutation: function () { throw new Error('Commerce Search publication history is immutable'); },
    /**
     * Validates retained history against the exact publication source.
     * @param {Object} request Original publication context containing tenant.
     * @param {Object} rule Approved rule containing its canonical code.
     * @param {string} sourceHash Projection identity retained by the version owner.
     * @param {Object[]} rows Complete bounded history read for that identity.
     * @returns {void} No result or effects when the single retained row matches.
     * @throws {Error} Missing, ambiguous, foreign or conflicting source evidence.
     * @override Preserve exact source binding; this predicate grants no history-write authority.
     */
    assertSnapshotSource: function (request, rule, sourceHash, rows, projection) {
        const row = rows[0];
        if (rows.length !== 1 || row.tenant !== request.tenant || row.ruleCode !== rule.code ||
            row.code !== sourceHash || row.sourceHash !== sourceHash || row.version !== sourceHash ||
            row.revision !== rule.revision || row.status !== 'APPROVED' || !this.matchesProjection(row.snapshot, projection))
            throw new Error('Commerce Search history conflicts with its source');
    },
    /**
     * Retains one immutable approved snapshot before online projection/index effects.
     * @param {Object} request Original signed publication context and tenant.
     * @param {Object} rule Approved rule code and revision.
     * @param {Object} projection Canonical projection with deterministic sourceHash.
     * @returns {Promise<void>} Existing matching evidence or a completed insert.
     * @throws {Error} Unavailable owner, conflicting history or unresolved insert failure.
     * @override Replay and lost-acknowledgement checks dispatch through assertSnapshotSource.
     * The private WeakSet authorizes only the exact insert request during this call.
     */
    snapshot: async function (request, rule, projection) {
        const owner = SERVICE.DefaultCommerceSearchRuleVersionService;
        if (!owner?.get || !owner?.save) throw new Error('Commerce Search history owner is unavailable');
        const code = projection.sourceHash;
        const lookup = () => this.readRecords(owner, request, { tenant: request.tenant, code }, 1);
        const existing = await lookup();
        if (existing.length) { this.assertSnapshotSource(request, rule, code, existing, projection); return; }
        const command = { tenant: request.tenant, authData: request.authData,
            options: { recursive: false, insertOnly: true },
            model: { code, tenant: request.tenant, ruleCode: rule.code, version: code, status: 'APPROVED',
                sourceHash: code, revision: rule.revision, snapshot: projection } };
        historyWrites.add(command);
        let failure;
        try { await owner.save(command); }
        catch (error) { failure = error; }
        finally { historyWrites.delete(command); }
        const stored = await lookup();
        if (failure && !stored.length) throw failure;
        this.assertSnapshotSource(request, rule, code, stored, projection);
    },
    /**
     * Initializes Commerce Search publication.
     *
     * @returns {Promise<boolean>} Resolves when initialization completes.
     */
    init: function () { return Promise.resolve(true); },
    /**
     * Runs post-initialization for Commerce Search publication.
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
     * Normalizes model service responses into Commerce Search rule records.
     *
     * @param {*} response Model service response.
     * @returns {Object[]} Rule records.
     */
    records: function (response) {
        if (Array.isArray(response)) return response;
        if (response && Array.isArray(response.result)) return response.result;
        if (response && response.data && Array.isArray(response.data.result)) return response.data.result;
        if (response && response.data && Array.isArray(response.data)) return response.data;
        return [];
    },

    /** Reads the complete bounded generated result before treating absence or a source record as evidence. */
    readRecords: async function (owner, request, query, maximum) {
        if (typeof owner?.get !== 'function') throw new Error('Commerce Search model reader is unavailable');
        const response = await owner.get({ tenant: request.tenant, authData: request.authData, query,
            options: { recursive: false, skipItemCache: true }, searchOptions: { pageSize: maximum + 1, pageNumber: 1 } });
        if (!UTILS.isCompleteGeneratedFind(response, maximum))
            throw new Error('Commerce Search model read is incomplete or exceeds the configured limit');
        return this.records(response);
    },
    /**
     * Builds the staged rule publication query.
     *
     * @param {Object} request Publication request.
     * @param {Object} input Operator payload.
     * @returns {Object} Query object.
     */
    query: function (request, input) {
        let query = { tenant: request.tenant, status: { $in: ['APPROVED', 'PUBLISHED'] } };
        for (const field of ['storeCode', 'locale']) {
            if (input[field] === undefined) continue;
            if (typeof input[field] !== 'string' || !input[field].trim()) throw new Error('Invalid Commerce Search publication selection');
            query[field] = input[field];
        }
        if (input.ruleCodes !== undefined) {
            if (!Array.isArray(input.ruleCodes) || input.ruleCodes.some(code => typeof code !== 'string' || !code.trim()))
                throw new Error('Invalid Commerce Search rule selection');
            query.code = { $in: input.ruleCodes };
        }
        return query;
    },

    /**
     * Loads approved staged rules for publication.
     *
     * @param {Object} request Publication request.
     * @param {Object} input Operator payload.
     * @returns {Promise<Object[]>} Approved rule records.
     */
    loadRules: async function (request, input) {
        const maximum = this.policy(request.tenant).maximumRulesPerRequest;
        const query = this.query(request, input || {});
        const rules = await this.readRecords(SERVICE.DefaultCommerceSearchRuleService, request, query, maximum);
        for (const rule of rules) {
            if (rule.tenant !== request.tenant || rule.active === false || !query.status.$in.includes(rule.status) ||
                (query.storeCode !== undefined && rule.storeCode !== query.storeCode) ||
                (query.locale !== undefined && rule.locale !== query.locale) ||
                (query.code && !query.code.$in.includes(rule.code))) {
                throw new Error('Commerce Search rule is outside the approved selection');
            }
        }
        return rules;
    },

    /**
     * Rejects unconfirmed index evidence with a registered static publisher diagnostic.
     * @param {string} stage Owner-selected stage, never provider text.
     * @returns {never} Throws without retaining provider payloads or causes.
     */
    indexFailure: function (stage) {
        throw new CLASSES.NodicsError('ERR_COMMERCE_SEARCH_' + stage);
    },

    /**
     * Unwraps known nSearch/provider envelopes while refusing negative evidence.
     * @param {*} value Index response.
     * @param {string} stage Owner-selected diagnostic stage.
     * @returns {*} Provider result after bounded envelope traversal.
     */
    indexResult: function (value, stage) {
        const receipt = require('../utils/utils').commerceSearchIndexResult(value);
        if (!receipt) this.indexFailure(stage);
        return receipt;
    },

    /**
     * Requires exact write acknowledgement and an independently read indexed projection.
     * @param {Object} request Original authorized publication request.
     * @param {Object} model Expected immutable projection content.
     * @returns {Promise<void>} Resolves only after the index confirms exact current content.
     * @remarks Uses existing nSearch owner methods; refresh wait_for makes the subsequent search
     * observe this write. Retained snapshots support ordinary retry after uncertain outcomes.
     */
    indexProjection: async function (request, model) {
        const owner = SERVICE.DefaultCommerceSearchRuleProjectionService;
        const input = { tenant: request.tenant, authData: request.authData,
            moduleName: 'commerceSearchCore', indexName: this.policy(request.tenant).searchIndexName };
        let response;
        try { response = await owner.doSave({ ...input, model: structuredClone(model), options: { refresh: 'wait_for' }, searchOptions: {} }); }
        catch (_) { this.indexFailure('INDEX_WRITE'); }
        const receipt = UTILS.searchSingleSaveReceipt(response);
        if (!receipt) this.indexFailure('INDEX_ACK');
        const ack = this.indexResult(receipt, 'INDEX_ACK');
        if (ack._id !== model.code || !['created', 'updated'].includes(ack.result) ||
            ack._shards?.failed !== 0) this.indexFailure('INDEX_ACK');
        try { response = await owner.doSearch({ ...input, query: { ids: { values: [model.code] } },
            searchOptions: { pageSize: 2, limit: 2, pageNumber: 1 } }); }
        catch (_) { this.indexFailure('INDEX_READ'); }
        const read = this.indexResult(response, 'INDEX_READ');
        const hits = read.hits?.hits, total = typeof read.hits?.total === 'number' ? read.hits.total : read.hits?.total?.value;
        if (read.timed_out === true || read._shards?.failed > 0 || !Array.isArray(hits) ||
            !Number.isSafeInteger(total) || read.hits.total?.relation && read.hits.total.relation !== 'eq') this.indexFailure('INDEX_READ');
        if (total === 0 && hits.length === 0) this.indexFailure('INDEX_MISSING');
        if (total !== 1 || hits.length !== 1 || hits[0]._id !== model.code) this.indexFailure('INDEX_BINDING');
        if (!this.matchesProjection(hits[0]._source, model)) this.indexFailure('INDEX_BINDING');
    },

    /** Compares governed decision fields independent of generated IDs, storage dates and publication time. */
    matchesProjection: function (stored, model) {
        if (!stored || !model) return false;
        const actual = JSON.parse(JSON.stringify(stored));
        const expected = JSON.parse(JSON.stringify(model));
        const fields = ['code', 'tenant', 'storeCode', 'locale', 'status', 'sourceHash', 'scopeType',
            'categoryCode', 'searchTerm', 'benefitRef', 'actions', 'priority', 'validFrom', 'validTo'];
        return fields.every(key => isDeepStrictEqual(actual[key], expected[key]));
    },

    /**
     * Publishes approved rules into online projections and the search index.
     *
     * @param {Object} request Publication request.
     * @param {Object} input Operator payload.
     * @returns {Promise<Object>} Publication summary.
     */
    publish: async function (request, input) {
        if (!request || !request.tenant) throw new Error('Tenant is required for Commerce Search publication');
        let rules = await this.loadRules(request, input || {});
        let projections = [];
        for (let rule of rules) {
            if (rule.benefitRef) {
                if (!SERVICE.DefaultCommerceSearchBenefitService) throw new Error('Commercial benefit owner is unavailable');
                await SERVICE.DefaultCommerceSearchBenefitService.validatePublication(request, rule);
            }
            let model = SERVICE.DefaultCommerceSearchProjectionBuilderService.build(request, rule);
            await this.snapshot(request, rule, model);
            const owner = SERVICE.DefaultCommerceSearchRuleProjectionService;
            const saved = await owner.save({ tenant: request.tenant, authData: request.authData, model: structuredClone(model) });
            if (saved?.error || saved?.success === false || saved?.acknowledged === false ||
                (typeof saved?.code === 'string' && saved.code.startsWith('ERR_'))) {
                throw new Error('Commerce Search projection save failed');
            }
            const stored = await this.readRecords(owner, request, { tenant: request.tenant, code: model.code }, 1);
            if (stored.length !== 1 || !this.matchesProjection(stored[0], model))
                throw new Error('Commerce Search stored projection is unconfirmed');
            await this.indexProjection(request, model);
            projections.push(model);
        }
        return {
            tenant: request.tenant,
            requested: rules.length,
            published: projections.length,
            projectionCount: projections.length,
            rules: projections.map(projection => ({ ruleCode: projection.code, status: projection.status }))
        };
    }
};
