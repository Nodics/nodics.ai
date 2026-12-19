/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module editorial/service/DefaultEditorialDeliveryService
 * @description Serves bounded public Editorial Online projections under trusted context.
 * @layer service
 * @owner editorial
 * @override A later active module can extend DefaultEditorialDeliveryService through the service loader using the same artifact name.
 */
const { isAcknowledgedGeneratedFind } = require("../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils");

const { isDeepStrictEqual } = require('node:util');

module.exports = {
    /** Builds a generated-service request context for public delivery reads. */
    serviceRequest: function (request, additions) {
        return Object.assign({
            tenant: request.tenant,
            authData: request.authData || { userGroups: ['serviceAccountUserGroup'], permissions: [] }
        }, additions || {});
    },

    /** Resolves and validates trusted delivery scope. */
    context: function (request) {
        let input = request.delivery || {};
        let settings = (CONFIG.get('editorial', request.tenant) || {}).delivery || {};
        if ([request.tenant, input.siteCode, input.localeCode, input.channel].some(value => typeof value !== 'string' || !value.trim() || value !== value.trim() || value.length > 256 || /[\u0000-\u001f\u007f]/.test(value))) throw new CLASSES.NodicsError('ERR_EDT_00001', 'Trusted Editorial delivery context is required');
        if ((request.authData?.tenant !== undefined && request.authData.tenant !== request.tenant) ||
            !Array.isArray(settings.supportedLocales) || !settings.supportedLocales.includes(input.localeCode) ||
            !Array.isArray(settings.supportedChannels) || !settings.supportedChannels.includes(input.channel)) throw new CLASSES.NodicsError('ERR_EDT_00001', 'Editorial delivery context is unsupported');
        return input;
    },
    /** Admits inert supported filters only; public callers cannot replace trusted scope or visibility predicates. */
    filters: function (input) {
        if (input === undefined) return {};
        if (!input || typeof input !== 'object' || Array.isArray(input)) throw new CLASSES.NodicsError('ERR_EDT_00001', 'Editorial delivery filters are invalid');
        const result = {}, fields = ['contentTypeCode', 'slug', 'payload.taxonomyTermCodes', 'payload.authorCodes', 'payload.seriesCode'];
        for (const [field, value] of Object.entries(input)) {
            if (field === 'payload.featuredMediaCode' && value && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length === 1 && value.$ne === null) {
                result[field] = { $ne: null }; continue;
            }
            if (!fields.includes(field) || typeof value !== 'string' || !value.trim() || value !== value.trim() || value.length > 256 || /[\u0000-\u001f\u007f]/.test(value)) throw new CLASSES.NodicsError('ERR_EDT_00001', 'Unsupported Editorial delivery filter');
            result[field] = value;
        }
        return result;
    },
    /** Intersect Series and discovery selections with the existing public filter allowlist. */
    collectionFilters: function (input) {
        const filters = this.filters(input.filters);
        for (const [key, field] of Object.entries({ seriesCode: 'payload.seriesCode', authorCode: 'payload.authorCodes',
            taxonomyCode: 'payload.taxonomyTermCodes', contentTypeCode: 'contentTypeCode' })) {
            if (input[key] === undefined) continue;
            if (Object.hasOwn(filters, field) && filters[field] !== input[key])
                throw new CLASSES.NodicsError('ERR_EDT_00001', 'Conflicting Editorial collection filters');
            filters[field] = input[key];
        }
        return this.filters(filters);
    },
    /** Produces the invariant public visibility query. */
    visibilityQuery: function (request, additions) {
        let context = this.context(request), now = new Date();
        return Object.assign({}, this.filters(additions), { siteCode: context.siteCode, localeCode: context.localeCode, active: true, status: 'CURRENT', $and: [
            { $or: [{ 'payload.embargoAt': null }, { 'payload.embargoAt': { $lte: now } }] },
            { $or: [{ 'payload.publishFrom': null }, { 'payload.publishFrom': { $lte: now } }] },
            { $or: [{ 'payload.publishUntil': null }, { 'payload.publishUntil': { $gt: now } }] }
        ] });
    },
    /** Rechecks trusted visibility and the bounded filters against the generated Online record before public delivery. */
    visibleRecord: function (row, query, tenant) {
        if (!row || typeof row.code !== 'string' || !row.code || !row.payload || typeof row.payload !== 'object' ||
            Array.isArray(row.payload) || [row.tenant, row.tenantCode].some(value => value !== undefined && value !== tenant)) return false;
        if (['articleCode', 'siteCode', 'localeCode', 'slug', 'contentTypeCode'].some(field =>
            row[field] !== undefined && row.payload[field] !== undefined && row[field] !== row.payload[field])) return false;
        for (const [field, required] of Object.entries(query)) {
            if (field === '$and') continue;
            const value = field.startsWith('payload.') ? row.payload[field.slice(8)] : row[field];
            if (field === 'payload.featuredMediaCode' ? typeof value !== 'string' || !value.trim() :
                ['payload.taxonomyTermCodes', 'payload.authorCodes'].includes(field)
                    ? !Array.isArray(value) || !value.includes(required) : value !== required) return false;
        }
        const now = Date.now();
        for (const field of ['embargoAt', 'publishFrom', 'publishUntil']) {
            const value = row.payload[field];
            if (value == null) continue;
            const at = value instanceof Date ? value.getTime() : typeof value === 'string' ? Date.parse(value) : NaN;
            if (!Number.isFinite(at) || (field === 'publishUntil' ? at <= now : at > now)) return false;
        }
        return true;
    },
    /** Accepts a confirmed bounded first page from the original Site and language; listings may have more results. */
    records: function (response, limit, query, tenant) {
        const rows = response?.result;
        if (response?.code !== 'SUC_FIND_00000' || !isAcknowledgedGeneratedFind(response) ||
            !Array.isArray(rows) || rows.length > limit ||
            [response.count, response.total, response.totalCount].some(total => total !== undefined &&
                (!Number.isSafeInteger(total) || total < 0 || Math.min(limit, total) !== rows.length)) ||
            rows.some(row => !this.visibleRecord(row, query, tenant)) || new Set(rows.map(row => row.code)).size !== rows.length) {
            throw new CLASSES.NodicsError('ERR_EDT_00008', 'Editorial delivery could not be confirmed');
        }
        return rows;
    },
    /** Compare results to the original public selection even if a generated adapter rewrites its query. */
    readVisible: async function (request, detail, limit) {
        const tenant = request.tenant;
        const context = this.context(request);
        const channel = context.channel;
        const select = input => detail ? this.filters({ slug: input.slug }) : this.collectionFilters(input);
        const selection = select(context);
        const query = this.visibilityQuery(request, selection);
        const response = await SERVICE.DefaultEditorialOnlineArticleService.get(this.serviceRequest(request, {
            query: structuredClone(query), options: { skipItemCache: true },
            searchOptions: { pageNumber: 1, pageSize: limit, sort: { publishedAt: -1, code: 1 } }
        }));
        const current = this.context(request);
        if (request.tenant !== tenant || channel !== current.channel || query.siteCode !== current.siteCode ||
            query.localeCode !== current.localeCode || !isDeepStrictEqual(selection, select(current)))
            throw new CLASSES.NodicsError('ERR_EDT_00008', 'Editorial delivery scope changed');
        return this.records(response, limit, query, tenant);
    },
    /** Lists visible articles with a bounded result window. */
    list: async function (request) {
        let context = this.context(request), settings = (CONFIG.get('editorial', request.tenant) || {}).delivery || {};
        const requested = context.limit === undefined ? settings.defaultLimit : Number(context.limit), maximum = settings.maximumLimit;
        if (!Number.isSafeInteger(requested) || requested < 1 || !Number.isSafeInteger(maximum) || maximum < 1) throw new CLASSES.NodicsError('ERR_EDT_00001', 'Editorial delivery limit must be a positive whole number');
        let limit = Math.min(requested, maximum);
        if (context.slugs !== undefined) {
            const slugs = typeof context.slugs === 'string' ? context.slugs.split(',') : structuredClone(context.slugs);
            if (!Array.isArray(slugs) || !slugs.length || slugs.length > maximum || new Set(slugs).size !== slugs.length ||
                slugs.some(value => typeof value !== 'string' || !value.trim() || value !== value.trim()))
                throw new CLASSES.NodicsError('ERR_EDT_00001', 'Invalid ordered article collection');
            const items = [], selected = structuredClone(context), tenant = request.tenant;
            for (const slug of slugs) {
                const filters = this.collectionFilters(selected);
                if (filters.slug && filters.slug !== slug) throw new CLASSES.NodicsError('ERR_EDT_00001');
                const matches = await this.readVisible({ ...request, delivery: { ...selected, filters: { ...filters, slug } } }, false, 2);
                if (request.tenant !== tenant || !isDeepStrictEqual(this.context(request), selected) || matches.length > 1)
                    throw new CLASSES.NodicsError('ERR_EDT_00008');
                if (matches.length) items.push(matches[0].payload);
                if (items.length === limit) break;
            }
            return { items, limit };
        }
        const rows = await this.readVisible(request, false, limit);
        return { items: rows.map(item => item.payload), limit: limit };
    },
    /** Resolves one visible article by slug. */
    detail: async function (request) {
        const rows = await this.readVisible(request, true, 2);
        if (rows.length > 1) throw new CLASSES.NodicsError('ERR_EDT_00008', 'Editorial article delivery is unverified or ambiguous');
        let item = rows[0];
        if (!item) throw new CLASSES.NodicsError('ERR_EDT_00003', 'Editorial article was not found');
        return item.payload;
    }
};
