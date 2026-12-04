/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
const crypto = require('crypto');
const { isDeepStrictEqual } = require('node:util');
/** @module customerReview/src/service/defaultCustomerReviewAggregateService @description Builds deterministic, rebuildable rating aggregates from published review projections. @layer service @owner customerReview @override Later modules may replace grouping or storage while preserving published-only inclusion and drift evidence. */
const ownerDefaults = require('../../config/properties').customerReview;
const policyValues = require('../../../engagementCore/src/utils/engagementPolicyValues');

module.exports = {
    /** Returns whether a projection contributes to public rating evidence. */
    included: function (projection) { return projection && projection.status === 'PUBLISHED' && projection.overallRating !== undefined && projection.overallRating !== null && Number.isFinite(Number(projection.overallRating)); },
    /** Produces a stable source hash for drift and retry detection. */
    sourceHash: function (projections) { let evidence = (projections || []).filter(this.included).map(item => [item.reviewCode, item.reviewVersion, Number(item.overallRating), item.sourceHash]).sort((a, b) => String(a[0]).localeCompare(String(b[0]))); return crypto.createHash('sha256').update(JSON.stringify(evidence)).digest('hex'); },
    /** Rebuilds one aggregate from its published source projections. */
    rebuild: function (scope, projections, options) {
        options = options || {};
        const included = (projections || []).filter(this.included);
        const distribution = { '1': 0, '2': 0, '3': 0, '4': 0, '5': 0 };
        const dimensions = new Map();
        let sum = 0;
        let verifiedCount = 0;
        for (const item of included) {
            const rating = Number(item.overallRating);
            sum += rating;
            distribution[rating] = (distribution[rating] || 0) + 1;
            if (item.authenticity?.verified === true) verifiedCount++;
            for (const [code, raw] of Object.entries(item.dimensionRatings || {})) {
                const value = Number(raw);
                if ((typeof raw !== 'number' && (typeof raw !== 'string' || !raw.trim())) || !Number.isFinite(value))
                    throw Object.assign(new Error('review dimension rating is invalid'), { code: 'ERR_REVIEW_00001' });
                const bucket = dimensions.get(code) || { count: 0, sum: 0, average: 0 };
                bucket.count++;
                bucket.sum += value;
                bucket.average = Number((bucket.sum / bucket.count).toFixed(4));
                dimensions.set(code, bucket);
            }
        }
        const count = included.length;
        return {
            ...scope, count, sum, average: count ? Number((sum / count).toFixed(4)) : 0,
            distribution, dimensions: Object.fromEntries(dimensions), verifiedCount, unverifiedCount: count - verifiedCount,
            policyVersion: policyValues.text(options.policyVersion, ownerDefaults.publicExperience.aggregatePolicyVersion, 'policyVersion'),
            calculationVersion: policyValues.text(options.calculationVersion, ownerDefaults.publicExperience.calculationVersion, 'calculationVersion'),
            sourceHash: this.sourceHash(included), calculatedAt: options.now || new Date(), status: 'CURRENT',
            correlationId: options.correlationId,
        };
    },
    /** Compares stored aggregate evidence with a deterministic rebuild. */
    reconcile: function (stored, scope, projections, options) {
        const aggregate = this.rebuild(scope, projections, options);
        const drifted = !stored || stored.sourceHash !== aggregate.sourceHash ||
            ['count', 'sum', 'average', 'verifiedCount', 'unverifiedCount'].some(key => Number(stored[key]) !== aggregate[key]) ||
            ['dimensions', 'distribution', 'policyVersion', 'calculationVersion'].some(key => !isDeepStrictEqual(stored[key], aggregate[key]));
        return { drifted, previous: stored, aggregate, action: drifted ? 'REPLACE' : 'NONE' };
    }
};
