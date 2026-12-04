/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/** @module customerReview/src/service/defaultCustomerReviewProjectionService @description Creates sanitized public review and Schema.org projections from approved evidence. @layer service @owner customerReview @override Later modules may add allow-listed presentation fields without exposing owner or moderation evidence. */
const ownerDefaults = require('../../config/properties').customerReview;
const policyValues = require('../../../engagementCore/src/utils/engagementPolicyValues');

module.exports = {
    /** Creates a public projection only when the review is approved. */
    publish: function (review, version, authenticity, response, options) { options = options || {}; if (!review || review.status !== 'APPROVED') { let error = new Error('only approved reviews can be published'); error.code = 'ERR_REVIEW_00013'; throw error; } let verified = authenticity && authenticity.verificationStatus === 'VERIFIED'; return { tenant: review.tenant, reviewCode: review.code, reviewVersion: version.version, targetType: review.targetType, targetCode: review.targetCode, variantCode: review.variantCode, overallRating: version.overallRating, dimensionRatings: version.dimensionRatings || {}, title: version.title, body: version.body, recommendation: review.recommendation, media: (options.media || []).slice(0, policyValues.integer(options.maximumGalleryItems, ownerDefaults.publicExperience.maximumGalleryItems, 'maximumGalleryItems', 0)).map(item => ({ code: item.code, alt: item.alt, type: item.type })), businessResponse: response && response.status === 'PUBLISHED' ? { body: response.body, publishedAt: response.publishedAt } : undefined, authenticity: { verified: verified, type: authenticity ? authenticity.interactionType : 'NONE' }, disclosures: [authenticity && authenticity.incentiveType, authenticity && authenticity.samplingDisclosure, authenticity && authenticity.materialRelationship].filter(Boolean), helpfulCount: 0, unhelpfulCount: 0, site: review.site, locale: review.locale, channel: review.channel, status: 'PUBLISHED', publishedAt: options.now || new Date(), policyVersion: options.policyVersion || '1', sourceHash: version.contentHash, correlationId: review.correlationId }; },
    /** Removes a projection from public visibility while retaining audit evidence. */
    hide: function (projection, status, now) { return Object.assign({}, projection, { status: status || 'HIDDEN', hiddenAt: now || new Date() }); },
    /** Uses the tenant's existing review page policy for internal and public reads. */
    pageLimit: function (requested, policy = {}) {
        const pageSize = policyValues.integer(policy.pageSize, ownerDefaults.publicExperience.pageSize, 'pageSize');
        const maximum = policyValues.integer(policy.maximumPageSize, ownerDefaults.publicExperience.maximumPageSize, 'maximumPageSize');
        const limit = Math.min(Math.max(Number(requested || pageSize), 1), maximum);
        if (!Number.isSafeInteger(limit)) throw new RangeError('Invalid review pagination');
        return limit;
    },
    /** Resolves permitted storage filters, a stable sort and the public page bounds. */
    pageSelection: function (query = {}, policy = {}) {
        const supported = ownerDefaults.publicExperience.sortModes;
        const allowed = policy.sortModes === undefined ? supported : policy.sortModes;
        if (!Array.isArray(allowed) || !allowed.length || allowed.some(mode => !supported.includes(mode)))
            throw new RangeError('Invalid Engagement policy sortModes');
        const sort = allowed.includes(query.sort) ? query.sort : allowed[0];
        const sortField = { HELPFUL: 'helpfulCount', RATING_HIGH: 'overallRating', RATING_LOW: 'overallRating', RECENT: 'publishedAt' }[sort];
        const order = { [sortField]: sort === 'RATING_LOW' ? 1 : -1, code: 1 };
        const filters = { status: 'PUBLISHED' };
        for (const key of ['targetType', 'targetCode', 'variantCode', 'site', 'locale']) {
            if (!query[key]) continue;
            if (typeof query[key] !== 'string') throw new TypeError('Invalid review filter ' + key);
            filters[key] = query[key];
        }
        if (query.rating) {
            const rating = Number(query.rating);
            if (!Number.isFinite(rating)) throw new RangeError('Invalid review rating');
            filters.overallRating = rating;
        }
        if (query.verified === true || query.verified === 'true') filters['authenticity.verified'] = true;
        const limit = this.pageLimit(query.limit, policy);
        const offset = Math.max(Number(query.offset || 0), 0);
        if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(limit) || !Number.isSafeInteger(offset + limit))
            throw new RangeError('Invalid review pagination');
        const appliedFilters = { targetType: query.targetType, targetCode: query.targetCode, variantCode: query.variantCode,
            rating: query.rating, verified: query.verified };
        return { filters, order, sort, limit, offset, appliedFilters };
    },
    /** Returns a bounded sorted page when the caller already holds all candidate projections. */
    page: function (projections, query = {}, policy = {}) {
        const { filters, order, sort, limit, offset, appliedFilters } = this.pageSelection(query || {}, policy || {});
        const values = (projections || []).filter(item => Object.entries(filters).every(([key, value]) => {
            if (key === 'authenticity.verified') return item.authenticity?.verified === value;
            if (key === 'overallRating') return Number(item[key]) === value;
            return item[key] === value;
        }));
        const field = Object.keys(order)[0];
        const score = item => field === 'publishedAt' ? new Date(item[field]).getTime() : Number(item[field] || 0);
        values.sort((a, b) => order[field] * (score(a) - score(b)) || String(a.code || '').localeCompare(String(b.code || '')));
        return { items: values.slice(offset, offset + limit), total: values.length, offset, limit, sort, appliedFilters };
    },
    /** Builds an eligible Schema.org projection without emitting executable markup. */
    schemaOrg: function (aggregate, projections) { let reviews = (projections || []).filter(item => item.status === 'PUBLISHED' && item.body).map(item => {
        const review = { '@type': 'Review', reviewBody: item.body };
        if (item.overallRating !== undefined && item.overallRating !== null && Number.isFinite(Number(item.overallRating)))
            review.reviewRating = { '@type': 'Rating', ratingValue: item.overallRating, bestRating: 5, worstRating: 1 };
        return review;
    }); return { eligible: Boolean(aggregate && aggregate.count > 0), diagnostics: aggregate && aggregate.count > 0 ? [] : ['NO_PUBLISHED_RATINGS'], value: aggregate && aggregate.count > 0 ? { '@context': 'https://schema.org', '@type': 'AggregateRating', ratingValue: aggregate.average, reviewCount: aggregate.count, bestRating: 5, worstRating: 1, reviews: reviews } : undefined }; }
};
