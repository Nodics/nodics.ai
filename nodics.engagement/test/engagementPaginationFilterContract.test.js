/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module nodics.engagement/test/engagementPaginationFilterContract
 * @description Prevents API pagination controls from becoming persistence filters that hide valid operator
 *   records.
 * @layer test
 * @owner nodics.engagement
 * @override Extend the nodics.engagement test fixtures and expectations when this owner contract changes.
 */

const assert = require('node:assert/strict');
const path = require('node:path');
const root = path.resolve(__dirname, '../modules');
const feedback = require(path.join(root, 'customerFeedback/src/service/defaultCustomerFeedbackOperationService'));
const review = require(path.join(root, 'customerReview/src/service/defaultCustomerReviewOperationService'));
const operations = require(path.join(root, 'engagementCore/src/service/defaultEngagementOperationService'));

const input = { status: 'RECEIVED', limit: 25, offset: 10, page: 2, pageSize: 25, sort: '-submittedAt' };
const expected = { status: 'RECEIVED' };
assert.deepEqual(feedback.filters(input), expected);
assert.deepEqual(review.filters(input), expected);
assert.deepEqual(operations.filters(input), expected);
assert.deepEqual(input, { status: 'RECEIVED', limit: 25, offset: 10, page: 2, pageSize: 25, sort: '-submittedAt' });
console.log('Engagement pagination and persistence-filter separation contract validated');

require('node:test')('all three storage lists pin the admitted tenant and preserve owner filters', async t => {
    const prior = global.SERVICE;
    t.after(() => { if (prior === undefined) delete global.SERVICE; else global.SERVICE = prior; });
    const policy = { error: (code, text) => Object.assign(new Error(text), { code }) };
    global.SERVICE = { DefaultCustomerFeedbackGovernanceService: policy, DefaultCustomerReviewGovernanceService: policy, DefaultTestimonialPolicyService: policy };
    for (const [module, name] of [['customerFeedback', 'CustomerFeedback'], ['customerReview', 'CustomerReview'], ['testimonial', 'Testimonial']]) {
        const owner = require(path.join(root, module, 'src/service/default' + name + 'RepositoryService'));
        const attribution = module === 'testimonial' ? {} : { enterpriseCode: 'merchant' };
        const row = { code: "scoped", tenant: "approved", ownerId: "person", ...attribution };
        let calls = 0;
        const reader = { ...owner, service: () => ({ get: async request => {
            calls++;
            assert.equal(request.tenant, 'approved');
            assert.equal(request.authData.tenant, 'approved');
            assert.deepEqual(request.query, { ownerId: 'person', tenant: 'approved', ...attribution });
            return { code: 'SUC_FIND_00000', count: 1, result: [row] };
        } }) };
        const criteria = { ownerId: 'person', tenant: 'different' };
        assert.deepEqual(await reader.list('record', 'approved', criteria, { tenant: 'approved', tokenType: 'access', entCode: 'merchant' }, 1), [row]);
        assert.deepEqual(criteria, { ownerId: 'person', tenant: 'different' });
        await assert.rejects(reader.list('record', 'different', {}, { tenant: 'approved' }, 1), /tenant mismatch/);
        assert.equal(calls, 1);
    }
});
