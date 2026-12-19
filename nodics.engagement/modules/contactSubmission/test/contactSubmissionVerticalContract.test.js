/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module contactSubmission/test/contactSubmissionVerticalContract.test
 * @description Exercises Contact submission from published form selection and validation through replay and
 *   follow-up.
 * @layer test
 * @owner contactSubmission
 * @override Extend the contactSubmission test fixtures and expectations when this owner contract changes.
 */
const assert = require('assert');
const schemas = require('../src/schemas/schemas').contactSubmission;
const configuration = require('../config/properties').contactSubmission;
const coreConfiguration = require('../../engagementCore/config/properties').engagementCore;
const validation = require('../src/service/defaultContactValidationService');
const routing = require('../src/service/defaultContactRoutingService');
const lifecycle = require('../src/service/defaultContactLifecycleService');
const handoff = require('../src/service/defaultContactHandoffDispatchService');
const contactApi = require('../src/service/defaultContactSubmissionOperationService');
const coreIntake = require('../../engagementCore/src/service/defaultEngagementIntakeService');
const coreValidation = require('../../engagementCore/src/service/defaultEngagementValidationService');
const coreProtection = require('../../engagementCore/src/service/defaultEngagementProtectionService');

async function verifyPublishedForm() {
    const query = require('../src/service/defaultContactFormQueryService');
    const tenant = 'form-tenant';
    const identity = { code: 'contact', submissionType: 'CONTACT', targetCapability: 'contactSubmission' };
    const definition = { tenant, ...identity, currentVersion: 2, status: 'ACTIVE', active: true };
    const version = { tenant, definitionCode: 'contact', version: 2, status: 'ACTIVE', active: true };
    const previousServices = global.SERVICE;
    let current = definition, versions = [version], definitionReads = 0, revoke = false;
    global.SERVICE = {
        DefaultContactRequestRepositoryService: require('../src/service/defaultContactRequestRepositoryService'),
        DefaultEngagementFormDefinitionService: {
            get: async request => {
                assert.deepEqual(request.query, { ...identity, tenant, status: 'ACTIVE', active: true });
                assert.equal(request.options.skipItemCache, true);
                definitionReads++;
                return { result: [revoke && definitionReads === 2 ? { ...current, status: 'RETIRED' } : current], count: 1 };
            },
        },
        DefaultEngagementFormVersionService: {
            get: async request => {
                assert.deepEqual(request.query, { definitionCode: 'contact', version: 2, tenant, status: 'ACTIVE', active: true });
                assert.deepEqual(request.authData, global.SERVICE.DefaultContactRequestRepositoryService.internalAccess());
                assert.equal(request.searchOptions.pageSize, 2);
                return { result: versions, count: versions.length };
            },
        },
    };
    const read = () => query.getActiveForm({ tenant, definitionCode: 'contact' });
    try {
        assert.deepEqual(await read(), version);
        assert.equal(definitionReads, 2);
        current = { ...definition, sites: ['portal'] };
        versions = [{ ...version, locales: ['en'] }];
        assert.equal(await read(), undefined);
        const selected = { tenant, definitionCode: 'contact', site: { code: 'portal' }, locale: 'en' };
        assert.equal((await query.getActiveForm(selected)).version, 2);
        assert.equal(await query.getActiveForm({ ...selected, locale: undefined }), undefined);
        assert.equal(await query.getActiveForm({ ...selected, site: 'other' }), undefined);
        current = definition;
        versions = [version];
        for (const mismatch of [{ active: false }, { active: undefined }, { submissionType: 'FEEDBACK' },
            { targetCapability: 'customerFeedback' }, { targetCapability: undefined }]) {
            current = { ...definition, ...mismatch };
            assert.equal(await read(), undefined);
        }
        current = definition;
        for (const mismatch of [{ active: false }, { active: undefined }, { version: 1 }, { tenant: 'different' }, { status: 'RETIRED' }]) {
            versions = [{ ...version, ...mismatch }];
            assert.equal(await read(), undefined);
        }
        versions = [version, version];
        assert.equal(await read(), undefined);
        versions = [version];
        revoke = true;
        definitionReads = 0;
        assert.equal(await read(), undefined);
        current = { ...definition, currentVersion: 0 };
        assert.equal(await read(), undefined);
    } finally {
        global.SERVICE = previousServices;
    }
}

async function run() {
    await verifyPublishedForm();
    assert.strictEqual(Object.keys(schemas).length, 6);
    Object.values(schemas).forEach(schema => { assert.strictEqual(schema.router.enabled, false); assert(schema.definition.tenant && schema.definition.correlationId); });
    assert.throws(() => validation.validate({ payload: {} }, configuration), error => error.code === 'ERR_CONTACT_00001');
    let request = { tenant: 't1', correlationId: 'c1', idempotencyKey: 'i1', payload: { type: 'support', subject: ' Need help ', message: 'Please call me', contactEmail: 'USER@EXAMPLE.COM', password: 'must-not-persist' }, clock: { now: () => new Date('2026-08-09T00:00:00.000Z') } };
    let engagementRecord; let contactRecord; let handoffRecord;
    let context = {
        enabled: true,
        configuration: configuration, validation: validation, routing: routing, lifecycle: lifecycle, coreIntake: coreIntake, coreValidation: coreValidation, coreProtection: coreProtection, handoff: handoff,
        engagementRepository: { findByIdempotencyKey: async () => engagementRecord, create: async model => (engagementRecord = Object.assign({ code: 'E1' }, model)) },
        contactRepository: { create: async model => (contactRecord = Object.assign({ code: 'C1' }, model)), findByEngagementSubmissionCode: async () => contactRecord }, handoffRecovery: require('../src/service/defaultContactHandoffRecoveryService'),
        handoffRepository: {
            findReceipt: async () => handoffRecord,
            create: async model => (handoffRecord = model),
            claim: async () => true,
            fail: async (_record, _worker, failure) => { handoffRecord = { ...handoffRecord, ...failure }; return true; },
        },
        processAdapter: { send: async () => { let error = new Error('down'); error.code = 'PROCESS_DOWN'; error.deliveryNotAttempted = true; throw error; } }
    };
    global.CONFIG = { get: key => key === 'engagementCore' ? coreConfiguration : configuration };
    await assert.rejects(() => contactApi.submit(request, Object.assign({}, context, { enabled: false })), error => error.code === 'ERR_CONTACT_00006');
    let accepted = await contactApi.submit(request, context);
    assert.strictEqual(accepted.referenceCode, contactRecord.code); assert.strictEqual(engagementRecord.domainCode, contactRecord.code); assert.strictEqual(accepted.verificationRequired, true); assert.strictEqual(accepted.handoff.status, 'RETRY_PENDING');
    assert.strictEqual(contactRecord.queueCode, 'GENERAL_SUPPORT'); assert.strictEqual(contactRecord.dueAt, '2026-08-10T00:00:00.000Z');
    assert.strictEqual(contactRecord.contactEmail, 'user@example.com'); assert.strictEqual(contactRecord.password, undefined);
    assert.strictEqual(handoffRecord.contactRequestCode, contactRecord.code);
    let replay = await contactApi.submit(request, context); assert.strictEqual(replay.duplicate, true);
    assert.equal(replay.referenceCode, accepted.referenceCode);
    assert.equal(replay.verificationRequired, accepted.verificationRequired);
    const linked = contactRecord;
    for (const row of [{ ...linked, code: 'unlinked' }, { ...linked, ownerId: 'different' }]) {
        contactRecord = row;
        await assert.rejects(contactApi.submit(request, context), { code: 'ERR_ENG_00003' });
    }
    contactRecord = undefined;
    const proof = engagementRecord.domainDecisionHash;
    delete engagementRecord.domainDecisionHash;
    await assert.rejects(contactApi.submit(request, context), { code: 'ERR_ENG_00003' });
    engagementRecord.domainDecisionHash = proof;
    const resumed = await contactApi.submit(request, context);
    assert.equal(resumed.duplicate, true);
    assert.equal(resumed.contact.code, linked.code);
    contactRecord = linked;
    const utils = require('../src/utils/utils');
    const query = { tenant: request.tenant, engagementSubmissionCode: engagementRecord.code };
    assert.equal(utils.replayRecord({ result: [], count: 0 }, query), undefined);
    assert.equal(utils.replayRecord({ result: [linked], count: 1 }, query), linked);
    for (const response of [undefined, {}, { result: [linked, linked] }, { result: [], count: 1 }, { result: [{ ...linked, tenant: 'elsewhere' }] }])
        assert.throws(() => utils.replayRecord(response, query), { code: 'ERR_ENG_00003' });
    await assert.rejects(() => contactApi.submit(Object.assign({}, request, { payload: Object.assign({}, request.payload, { message: 'changed' }) }), context), error => error.code === 'ERR_ENG_00003');
    let opened = Object.assign({}, contactRecord, { status: 'OPEN', revision: 0 });
    let inProgress = lifecycle.transition(opened, { toStatus: 'IN_PROGRESS', expectedRevision: 0, clock: request.clock }, configuration.lifecycle);
    assert.strictEqual(inProgress.revision, 1);
    assert.throws(() => lifecycle.transition(inProgress, { toStatus: 'CLOSED', expectedRevision: 1 }, configuration.lifecycle), error => error.code === 'ERR_CONTACT_00002');
    assert.deepStrictEqual(lifecycle.visibleCorrespondence([{ visibility: 'INTERNAL' }, { visibility: 'CUSTOMER' }], true), [{ visibility: 'CUSTOMER' }]);
    let deferred = await handoff.dispatch('CRM', contactRecord, null, request); assert.strictEqual(deferred.deferred, true);
    console.log('ContactSubmission vertical contract validated');
}
run().catch(error => { console.error(error); process.exitCode = 1; });
