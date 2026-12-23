/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module customerReview/test/customerReviewPublicExperienceContract.test
 * @description Exercises public review reads through the selected experience projection and capability
 *   gates.
 * @layer test
 * @owner customerReview
 * @override Extend the customerReview test fixtures and expectations when this owner contract changes.
 */
const assert = require('assert');
const aggregate = require('../src/service/defaultCustomerReviewAggregateService');
const projection = require('../src/service/defaultCustomerReviewProjectionService');
const records = {
    customerReviewProjection: [],
    customerReviewVersion: [{ code: 'v1', tenant: 't1', enterpriseCode: 'ent', reviewCode: 'r1', version: 1, status: 'CURRENT', overallRating: 5, dimensionRatings: {}, body: 'Excellent', contentHash: 'hash' }],
    customerReviewAuthenticityEvidence: [{ code: 'a1', tenant: 't1', enterpriseCode: 'ent', reviewCode: 'r1', verificationStatus: 'VERIFIED', interactionType: 'PURCHASE' }],
    customerReviewResponse: [],
    customerReviewAggregate: []
};
const repositoryOwner = require('../src/service/defaultCustomerReviewRepositoryService');
const pages = [];
let alterPage;
const repository = {
    ...repositoryOwner,
    service(type) {
        return {
            get: async request => {
                pages.push({ type, ...request });
                const { pageNumber, pageSize, sort } = request.searchOptions;
                const value = (row, key) => key === 'authenticity.verified' ? row.authenticity?.verified : row[key];
                const selected = records[type].filter(row => Object.entries(request.query).every(([key, expected]) =>
                    expected === null ? value(row, key) == null : value(row, key) === expected));
                selected.sort((left, right) => {
                    for (const [key, direction] of Object.entries(sort)) {
                        if (left[key] < right[key]) return -direction;
                        if (left[key] > right[key]) return direction;
                    }
                    return 0;
                });
                const offset = (pageNumber - 1) * pageSize;
                const response = { code: 'SUC_FIND_00000', count: selected.length, result: selected.slice(offset, offset + pageSize) };
                return alterPage ? alterPage(type, request, response) : response;
            },
        };
    },
    list: async (type, tenant, query) => (records[type] || []).filter(item => item.tenant === tenant && Object.keys(query || {}).every(key => query[key] === undefined || item[key] === query[key])),
    save: async (type, tenant, value) => { let list = records[type]; let index = list.findIndex(item => item.code === value.code); let saved = Object.assign({ code: value.code || type + '-' + (list.length + 1) }, value); if (index >= 0) list[index] = saved; else list.push(saved); return saved; }
};
global.CONFIG = { get: name => name === 'customerReview' ? { publicExperience: { aggregatePolicyVersion: '1', calculationVersion: '1', maximumGalleryItems: 12 } } : {} };
global.SERVICE = {
    DefaultCustomerReviewRepositoryService: repository,
    DefaultCustomerReviewProjectionService: projection,
    DefaultCustomerReviewAggregateService: aggregate,
    DefaultCustomerReviewGovernanceService: { error: (code, message) => Object.assign(new Error(message), { code }) }
};
const experience = require('../src/service/defaultCustomerReviewPublicExperienceService');

async function run() {
    const feedbackOwner = require('../../customerFeedback/src/service/defaultCustomerFeedbackRepositoryService');
    for (const [owner, failure] of [[repositoryOwner, 'ERR_REVIEW_00001'], [feedbackOwner, 'ERR_FEEDBACK_00007']]) {
        let response;
        const adapter = { ...owner, service: () => ({ get: async () => response, save: async () => response }) };
        const original = { tenant: 't1', enterpriseCode: 'ent', code: 'one', ownerId: 'writer', status: 'APPROVED' };
        response = { code: 'SUC_FIND_00000', count: 1, result: [original] };
        assert.equal(await adapter.get('entry', 't1', 'one', { tenant: 't1', tokenType: 'access', entCode: 'ent' }), original);
        for (const denied of [{ ...response, acknowledged: false }, { ...response, count: 2 },
            { ...response, result: [{ ...original, enterpriseCode: 'sibling' }] },
            { ...response, result: [{ ...original, tenant: 'other' }] }, { ...response, result: [{ ...original, code: 'other' }] }]) {
            response = denied;
            await assert.rejects(adapter.get('entry', 't1', 'one', { tenant: 't1', tokenType: 'access', entCode: 'ent' }), { code: failure });
        }
        response = { code: 'SUC_FIND_00000', result: [{ ...original, ownerId: 'different' }] };
        await assert.rejects(adapter.list('entry', 't1', { ownerId: 'writer', enterpriseCode: 'ent' }), { code: failure });
        response = { code: 'SUC_SAVE_00000', result: original };
        assert.equal(await adapter.save('entry', 't1', original), original);
        response = { ...response, success: false };
        await assert.rejects(adapter.save('entry', 't1', original), { code: failure });
    }

    const approved = { code: 'r1', tenant: 't1', enterpriseCode: 'ent', targetType: 'PRODUCT', targetCode: 'p1', site: 'main', locale: 'en', channel: 'WEB', status: 'APPROVED', correlationId: 'corr' };
    await assert.rejects(experience.projection(approved, { reviewVersion: 2 }), { code: 'ERR_REVIEW_00014' });
    await assert.rejects(experience.projection(approved, { reviewVersion: 1, reviewHash: 'different' }), { code: 'ERR_REVIEW_00014' });
    for (const type of ['customerReviewVersion', 'customerReviewAuthenticityEvidence', 'customerReviewResponse']) {
        const original = records[type];
        const row = original[0] || { tenant: 't1', enterpriseCode: 'ent', reviewCode: 'r1', status: 'PUBLISHED' };
        records[type] = [{ ...row, code: 'one' }, { ...row, code: 'two' }];
        await assert.rejects(experience.projection(approved), { code: 'ERR_REVIEW_00001' });
        records[type] = original;
    }
    assert.equal(records.customerReviewProjection.length, 0);
    let published = await experience.reconcile(approved, { now: new Date('2026-08-10T03:00:00Z') });
    assert.strictEqual(published.projection.status, 'PUBLISHED');
    assert.strictEqual(published.aggregate.count, 1);
    assert.strictEqual(published.aggregate.average, 5);
    assert(published.invalidation.cache.includes('PRODUCT:p1'));
    let hidden = await experience.reconcile(Object.assign({}, approved, { status: 'HIDDEN' }), { now: new Date('2026-08-10T04:00:00Z') });
    assert.strictEqual(hidden.projection.status, 'HIDDEN');
    assert.strictEqual(hidden.aggregate.count, 0);
    let restored = await experience.reconcile(approved, { now: new Date('2026-08-10T05:00:00Z') });
    assert.strictEqual(restored.aggregate.count, 1);
    assert.strictEqual(records.customerReviewProjection.length, 1, 'retry and restore update the projection rather than duplicating it');
    const operations = require('../src/service/defaultCustomerReviewOperationService');
    const governance = require('../src/service/defaultCustomerReviewGovernanceService');
    const activation = require('../../engagementCore/src/service/defaultEngagementCapabilityActivationService');
    const defaults = require('../config/properties').customerReview;
    const policy = { ...defaults, review: { ...defaults.review, allowRatingOnly: false }, publicExperience: { ...defaults.publicExperience, enabled: false } };
    global.CONFIG = { get: name => name === 'customerReview' ? policy : undefined };
    Object.assign(global.SERVICE, {
        DefaultCustomerReviewGovernanceService: governance,
        DefaultEngagementCapabilityActivationService: activation,
        DefaultCustomerReviewOperationControlService: { get: async () => ({ code: "SUC_FIND_00000", count: 0, result: [] }) },
      DefaultIdentityGovernanceService: { getSystemAuthData: () => ({}) },
      DefaultRuntimeReceiverApprovalService: {
            digest: () => 'absent',
      scope: (tenant, owner, kind) => ({ tenant, receiver: { moduleName: owner }, scopeCode:kind, code: [tenant, owner, kind].join('/') }),
            read: async () => ({ status: 'APPROVED', entries: ['ENABLED'] }),
        },
    });
    const signed = { tenant: 't1', enterpriseCode: 'ent', authData: { tenant: 't1', enterpriseCode: 'ent', tokenType: 'access', principalId: 'member' }, payload: { targetType: 'PRODUCT', targetCode:'dress', site:'store', locale:'en',channel:'web', overallRating: 2 } };
    const sample = {...signed, principalId:'other',authData:{...signed.authData,customerCode:'buyer',principalId:undefined},payload:{...signed.payload,body:'Good fit'}};
    assert.equal(operations.customerSubmission(sample).ownerId,'buyer');
    for(const field of ['code','revision','ownerId','authenticity','status','moderationMode','tenant'])
        assert.throws(()=>operations.customerSubmission({...sample,payload:{...sample.payload,[field]:'other'}}));
    const savedRecords = [];
    const review = { ...approved, status: 'PENDING_MODERATION', revision: 2 };
    const originalRepository = SERVICE.DefaultCustomerReviewRepositoryService;
    SERVICE.DefaultCustomerReviewLifecycleService = require('../src/service/defaultCustomerReviewLifecycleService');
    SERVICE.DefaultCustomerReviewPublicExperienceService = experience;
    SERVICE.DefaultCustomerReviewRepositoryService = {
        ...repository,
        get: async () => review,
        save: async (type, tenant, value) => { savedRecords.push([type, value]); return value; },
    };
    const approval = { tenant: 't1', enterpriseCode: 'ent', reviewCode: review.code, actionCode: 'APPROVE',
        authData: { tenant: 't1', enterpriseCode: 'ent', tokenType: 'access', principalType: 'human', principalId: 'moderator' },
        payload: { expectedRevision: 2 } };
    try {
        await assert.rejects(operations.moderate({ ...approval, payload: { ...approval.payload, reviewVersion: 3 } }),
            error => error.code === 'ERR_REVIEW_00014');
        assert.equal(savedRecords.length, 0);
        records.customerReviewVersion[0].version = 2;
        await operations.moderate(approval);
        assert.equal(savedRecords[0][0], 'customerReviewModeration');
        assert.equal(savedRecords[0][1].reviewVersion, 2);
        assert.equal(savedRecords.find(([type]) => type === 'customerReviewProjection')[1].reviewVersion, 2);
    } finally {
        records.customerReviewVersion[0].version = 1;
        SERVICE.DefaultCustomerReviewRepositoryService = originalRepository;
    }
    await assert.rejects(operations.submit(signed), error => error.code === 'ERR_REVIEW_00002');
    const routed = { tenant: 't1', enterpriseCode: 'ent', entCode: 'ent', enterprise: { code: 'ent', tenant: { code: 't1' } }, router: { secured: false, apiExposure: 'engagementPublic', operation: 'listReviews' } };
    const disabledStatus = require('../src/utils/statusDefinitions').ERR_REVIEW_00012;
    assert.deepEqual(disabledStatus, { code: '404', message: 'Customer reviews are unavailable' });
    await assert.rejects(operations.listPublished(routed), error => error.code === 'ERR_REVIEW_00012' && error.responseCode === disabledStatus.code && error.message === disabledStatus.message);
    policy.publicExperience.enabled = true;
    assert.strictEqual((await operations.listPublished(routed)).total, 1);
    const scoped = { ...approved, variantCode: 'red' };
    const fixtureProjection = (code, changes) => ({ ...published.projection, ...scoped, status: 'PUBLISHED',
        code, reviewCode: code, reviewVersion: 1, overallRating: 5, sourceHash: code, ...changes });
    for (let index = 0; index < 103; index++)
        records.customerReviewProjection.push(fixtureProjection('review-' + String(index).padStart(3, '0')));
    for (const [index, changed] of [{ variantCode: 'blue' }, { locale: 'fr' }, { site: 'another' },
        { tenant: 'foreign' }, { enterpriseCode: 'sibling' }, { status: 'HIDDEN' }, { targetCode: 'other' }].entries())
        records.customerReviewProjection.push(fixtureProjection('other-' + index, { ...changed, overallRating: 1 }));
    const exact = await experience.aggregate(scoped);
    assert.equal(exact.count, 103);
    assert.equal(exact.average, 5);
    assert.equal((await experience.aggregate(approved)).count, 1);
    const readPage = pages.find(item => item.query.variantCode === 'red' && item.searchOptions.pageNumber === 2);
    assert.equal(readPage.query.tenant, 't1');
    assert.equal(readPage.query.locale, 'en');
    assert.deepEqual(readPage.searchOptions.sort, { code: 1 });
    assert.equal(readPage.options.skipItemCache, true);
    const routedPage = { ...routed, query: { targetCode: 'p1', variantCode: 'red', site: 'main',
        locale: 'en', rating: 5, verified: 'true', sort: 'RATING_HIGH', offset: '98', limit: '4' } };
    const result = await operations.listPublished(routedPage);
    assert.equal(result.total, 103);
    assert.deepEqual(result.items.map(item => item.code), ['review-098', 'review-099', 'review-100', 'review-101']);
    assert.deepEqual((await operations.listPublished({ ...routedPage, query: { ...routedPage.query, offset: 104 } })).items, []);
    const routedAggregate = { ...routed, router: { ...routed.router, operation: 'getReviewAggregate' },
        targetType: 'PRODUCT', targetCode: 'p1', query: { site: 'main', variantCode: 'red', locale: 'en' } };
    assert.equal((await operations.getAggregate(routedAggregate)).count, 103);
    assert.equal(await operations.getAggregate({ ...routedAggregate, query: { ...routedAggregate.query, locale: 'fr' } }), undefined);
    await assert.rejects(operations.getAggregate({ ...routedAggregate, query: {} }), /ambiguous review aggregate/);
    const retained = structuredClone(records.customerReviewAggregate);
    for (const change of [
        response => ({ ...response, code: 'ERR_FIND_00005' }),
        response => ({ ...response, result: [] }),
        response => ({ ...response, result: response.result.map(row => ({ ...row, locale: 'fr' })) }),
        response => ({ ...response, result: response.result.map(row => ({ ...row, code: 'review-000' })) }),
        response => ({ ...response, count: response.count + 1 }),
    ]) {
        alterPage = (type, request, response) => type === 'customerReviewProjection' && request.searchOptions.pageNumber === 2 ? change(response) : response;
        await assert.rejects(experience.aggregate(scoped), error => error.code === 'ERR_REVIEW_00001');
        assert.deepEqual(records.customerReviewAggregate, retained);
    }
    alterPage = undefined;
    global.SERVICE.DefaultRuntimeReceiverApprovalService.read = async () => ({ status: 'REVOKED', entries: ['ENABLED'] });
    await assert.rejects(operations.listPublished(routed), error => error.code === 'ERR_REVIEW_00012' && error.responseCode === disabledStatus.code && error.message === disabledStatus.message);
    console.log('customerReview public experience reconciliation validated');
}
run().catch(error => { console.error(error); process.exitCode = 1; });
