/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module testimonial/test/testimonialPublicIntakeContract.test
 * @description Checks ownership and retained identity of testimonial candidates at public intake.
 * @layer test
 * @owner testimonial
 * @override Extend the testimonial test fixtures and expectations when this owner contract changes.
 */
const assert = require('assert');
const policy = require('../src/service/defaultTestimonialPolicyService');
const api = require('../src/service/defaultTestimonialOperationService');
let savedCandidate;
global.SERVICE = {
    DefaultTestimonialPolicyService: policy,
    DefaultTestimonialRepositoryService: {
        save: async function (type, tenant, value) {
            savedCandidate = Object.assign({ code: 'candidate-001' }, value);
            assert.strictEqual(type, 'testimonialCandidate');
            assert.strictEqual(tenant, 't1');
            return savedCandidate;
        }
    }
};

api.submitCandidate({
    tenant: 't1',
    correlationId: 'corr-public-testimonial',
    payload: {
        name: 'Aarohi Mehta',
        email: 'aarohi@example.test',
        company: 'Example Retail',
        role: 'Head of Commerce',
        testimonial: 'Nodics helped us see a safer way to move from MVP to governed enterprise delivery.'
    }
}).then(result => {
    assert.strictEqual(result.referenceCode, 'candidate-001');
    assert.strictEqual(result.status, 'CANDIDATE');
    assert.strictEqual(result.verificationRequired, true);
    assert.strictEqual(savedCandidate.sourceType, 'DIRECT');
    assert.strictEqual(savedCandidate.sourceModule, 'engagementApi');
    assert.strictEqual(savedCandidate.status, 'CANDIDATE');
    assert.strictEqual(savedCandidate.provenance.sourcePage, '', 'Absent provenance must not invent an application page');
    assert.strictEqual(savedCandidate.originalText, 'Nodics helped us see a safer way to move from MVP to governed enterprise delivery.');
    assert(savedCandidate.ownerId.startsWith('public:'));
    assert(!('publicText' in savedCandidate));
    console.log('testimonial public intake contract validated');
}).catch(error => {
    console.error(error);
    process.exitCode = 1;
});

require('node:test')('private testimonial retries retain one original candidate per Enterprise and reject changed intake', async () => {
    const repository = require('../src/service/defaultTestimonialRepositoryService');
    const records = new Map();
    const store = {
        async get(request) {
            assert.equal(request.internalPersistence, 'DURABLE_JOURNAL');
            const row = records.get(request.tenant + '/' + request.query.code);
            return { code: 'SUC_FIND_00000', result: row ? [row] : [], count: row ? 1 : 0 };
        },
        async save(request) {
            assert.equal(request.options.insertOnly, true);
            assert.equal(request.internalPersistence, 'DURABLE_JOURNAL');
            const key = request.tenant + '/' + request.model.code;
            if (records.has(key)) throw Error('Duplicate owner key');
            records.set(key, request.model);
            return { code: 'SUC_SAVE_00000', result: request.model };
        },
    };
    const scopedRepository = { ...repository, service: () => store };
    const value = { tenant: 'partition', ownerId: 'public:visitor', originalText: 'Synthetic visitor statement.',
        provenance: { sourcePage: '/contact', channel: 'WEB' }, sourceRecordType: 'PUBLIC_TESTIMONIAL_INTAKE',
        materialRelationship: '', status: 'CANDIDATE' };
    const request = { tenant: value.tenant, enterprise: { code: 'business-a' }, idempotencyKey: 'isolated-replay' };
    const [first, concurrent] = await Promise.all([scopedRepository.savePublicIntake(value, request), scopedRepository.savePublicIntake(value, request)]);
    assert.equal(first.code, concurrent.code);
    assert.equal(records.size, 1);
    const originalTime = first.created;
    const again = await scopedRepository.savePublicIntake(value, { ...request, correlationId: 'subsequent-request' });
    assert.equal(again.code, first.code);
    assert.equal(again.created, originalTime);
    await assert.rejects(scopedRepository.savePublicIntake({ ...value, originalText: 'Changed.' }, request), { code: 'ERR_ENG_00003', responseCode: '409' });
    await assert.rejects(scopedRepository.savePublicIntake(value, { ...request, authData: { enterpriseCode: 'foreign' } }), { code: 'ERR_ENG_00003' });
    const other = await scopedRepository.savePublicIntake(value, { ...request, enterprise: { code: 'business-b' } });
    assert.notEqual(other.code, first.code);
    assert.equal(records.size, 2);
    assert.equal(first.originalText, value.originalText);
});
