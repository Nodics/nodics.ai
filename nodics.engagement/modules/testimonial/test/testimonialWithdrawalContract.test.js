/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module testimonial/test/testimonialWithdrawalContract
 * @description Exercises customer withdrawal, emergency hide, recovery and delivery through the Testimonial
 *   owner.
 * @layer test
 * @owner testimonial
 * @override Extend the testimonial test fixtures and expectations when this owner contract changes.
 */
'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const operations = require('../src/service/defaultTestimonialOperationService');
const repository = require('../src/service/defaultTestimonialRepositoryService');
const lifecycle = require('../src/service/defaultTestimonialLifecycleService');
const policy = require('../src/service/defaultTestimonialPolicyService');
const publication = require('../src/service/defaultTestimonialPublicationAdapterService');

function fixture() {
    const tenant = 'customerTenant', candidate = 'candidateOne', owner = 'customerOne';
    const scope = { tenant, candidateCode: candidate };
    const projections = Array.from({ length: 205 }, (_, i) => ({
        ...scope, code: 'p' + String(i).padStart(3, '0'), status: 'PUBLISHED',
        revision: 0, channel: 'WEB', region: 'AE', locale: 'fr', attribution: { name: 'Customer' }, versionCode: 'v1', projectionVersion: 1, publicText: 'Merci',
    }));
    const consent = { ...scope, code: 'consent', ownerId: owner, evidence: { versionCode: 'v1', locale: 'fr' }, status: 'GRANTED', version: 1, policyVersion: '1',
        attribution: { name: 'Customer' }, validFrom: '2025-01-01', channels: ['WEB'], regions: ['AE'] };
    const version = { ...scope, code: 'v1', version: 1, locale: 'fr', sanitizedText: 'Merci', status: 'APPROVED', mediaCodes: [] };
    const other = { ...projections[0], code: 'other', candidateCode: 'candidateTwo' };
    const foreign = { ...projections[0], code: 'foreign', tenant: 'otherTenant' };
    const data = { testimonialCandidate: [{ tenant, code: candidate, ownerId: owner }], testimonialProjection: [...projections, other, foreign], testimonialConsent: [consent], testimonialVersion: [version] };
    const reads = [], writes = [], failure = {}, settings = { recovery: { batchSize: 100 }, publication: { defaultLocale: 'fr' } };
    function service(type) {
        return {
            async get(request) {
                const { query, searchOptions } = request;
                reads.push({ type, ...request });
                if (failure.read === type && (!failure.later || query.code?.$gt)) throw new Error('storage read failed');
                if (failure.bad === type) return { result: null };
                if (failure.falseRead === type) return { success: false, result: data[type].slice(0, 1) };
                let items = data[type].filter(row => Object.entries(query).every(([k, value]) =>
                    value && typeof value === 'object' ? row[k] > value.$gt : row[k] === value));
                if (searchOptions.sort) items = items.sort((a, b) => Buffer.compare(Buffer.from(a.code), Buffer.from(b.code)));
                return { result: items.slice(0, searchOptions.pageSize).map(x => ({ ...x })) };
            },
            async update(request) {
                writes.push({ type, ...request });
                assert.deepEqual(request.options, { upsert: false, returnModified: true });
                const row = data[type].find(value => Object.entries(request.query).every(([key, expected]) => value[key] === expected));
                if (!row || failure.conflict) return { result: { modifiedCount: 0, models: [] } };
                if (!failure.uncertain) Object.assign(row, request.model.$set);
                return { result: { acknowledged: true, modifiedCount: 1, models: [{ ...row, ...request.model.$set }] } };
            },
            async save(request) {
                if (failure.write === request.model.code) throw new Error('storage write failed');
                if (failure.falseSave === request.model.code) return { success: false, result: request.model };
                if (failure.unstoredSave === request.model.code) return { code: 'SUC_SAVE_00000', result: request.model };
                writes.push({ type, ...request });
                const i = data[type].findIndex(row => row.tenant === request.tenant && row.code === request.model.code);
                if (i < 0) data[type].push(request.model);
                else data[type][i] = request.model;
                return { result: request.model };
            },
        };
    }
    global.CONFIG = { get(key, routedTenant) { assert.equal(key, 'testimonial'); assert.equal(routedTenant, tenant); return settings; } };
    global.SERVICE = { DefaultTestimonialPolicyService: policy, DefaultTestimonialLifecycleService: lifecycle,
        DefaultTestimonialOperationService: operations, DefaultTestimonialRepositoryService: repository };
    for (const type of Object.keys(data)) SERVICE['Default' + type[0].toUpperCase() + type.slice(1) + 'Service'] = service(type);
    const request = { tenant, testimonialCode: candidate, consentCode: 'consent', authData: { tenant, principalId: owner } };
    return { tenant, candidate, data, reads, writes, settings, request, failure, other, foreign, consent, version };
}

test('withdrawal covers every page, preserves evidence on retry, and rejects a foreign principal', async () => {
    const f = fixture();
    const forged = { ...f.request, principalId: f.consent.ownerId, authData: { tenant: f.tenant, principalId: 'otherCustomer' } };
    await assert.rejects(operations.withdrawOwnConsent(forged), { code: 'ERR_TESTIMONIAL_00001' });
    assert.equal(f.writes.length, 0);
    f.failure.read = 'testimonialProjection'; f.failure.later = true;
    await assert.rejects(operations.withdrawOwnConsent(f.request), /storage read failed/);
    const withdrawnAt = f.data.testimonialConsent[0].withdrawnAt;
    assert.equal(f.data.testimonialConsent[0].status, 'WITHDRAWN');
    assert.equal(f.data.testimonialProjection.filter(x => x.status === 'WITHDRAWN').length, 100);
    const query = { tenant: f.tenant, query: { channel: 'WEB', region: 'AE', limit: 100 } };
    assert.deepEqual(await operations.listPublished(query), []);
    delete f.failure.read;
    const retry = await operations.withdrawOwnConsent(f.request);
    assert.equal(retry.hiddenCount, 205);
    assert.equal(retry.withdrawnAt, withdrawnAt);
    assert.equal(f.writes.filter(w => w.type === 'testimonialConsent').length, 1);
    assert.equal(f.other.status, 'PUBLISHED'); assert.equal(f.foreign.status, 'PUBLISHED');
    const pages = f.reads.filter(r => r.type === 'testimonialProjection' && r.searchOptions.sort);
    assert.ok(pages.some(r => r.query.code?.$gt === 'p199'));
    assert.ok(pages.every(r => r.query.tenant === f.tenant && r.query.candidateCode === f.candidate &&
        r.searchOptions.pageNumber === 1 && r.options.skipItemCache === true &&
        r.authData.userGroups.includes('serviceAccountUserGroup')));
});

test('withdrawal and public visibility require confirmed owner responses', async () => {
    const f = fixture(), visible = { tenant: f.tenant, query: { channel: 'WEB', region: 'AE' } };
    f.failure.falseRead = 'testimonialProjection';
    await assert.rejects(operations.listPublished(visible), { code: 'ERR_TESTIMONIAL_00001' });
    delete f.failure.falseRead;
    for (const evidence of ['falseSave', 'unstoredSave']) {
        f.failure[evidence] = f.consent.code;
        await assert.rejects(operations.withdrawOwnConsent(f.request), { code: 'ERR_TESTIMONIAL_00001' });
        assert.equal(f.consent.status, 'GRANTED'); assert.equal(f.writes.length, 0);
        delete f.failure[evidence];
    }
    f.failure.unstoredSave = f.data.testimonialProjection[0].code;
    await assert.rejects(operations.withdrawOwnConsent(f.request), { code: 'ERR_TESTIMONIAL_00001' });
    assert.equal(f.data.testimonialConsent[0].status, 'WITHDRAWN');
    assert.equal(f.data.testimonialProjection[0].status, 'PUBLISHED');
    assert.deepEqual(await operations.listPublished(visible), []);
    delete f.failure.unstoredSave;
    assert.equal((await operations.withdrawOwnConsent(f.request)).hiddenCount, 205);
});

test('reconciliation and emergency hide include off-page evidence and preserve tenant and actor', async () => {
    const f = fixture();
    f.settings.recovery.batchSize = 2;
    f.data.testimonialProjection = f.data.testimonialProjection.slice(0, 7);
    const unrelated = i => ({ ...f.consent, code: 'a' + i, regions: ['GB'] });
    f.data.testimonialConsent.unshift(unrelated(0), unrelated(1), unrelated(2));
    f.data.testimonialConsent.push({ ...f.consent, code: 'z', status: 'WITHDRAWN' });
    const result = await operations.act({ ...f.request, actionCode: 'RECONCILE' });
    assert.equal(result.examined, 7); assert.equal(result.repaired, 7);
    assert.ok(result.projections.every(x => x.status === 'WITHDRAWN'));
    assert.ok(f.writes.every(w => w.authData === f.request.authData));
    f.data.testimonialProjection.forEach(x => { x.status = 'PUBLISHED'; });
    assert.equal((await operations.act({ ...f.request, actionCode: 'EMERGENCY_HIDE' })).hiddenCount, 7);
    await assert.rejects(operations.act({ ...f.request, testimonialCode: '', actionCode: 'EMERGENCY_HIDE' }), { code: 'ERR_TESTIMONIAL_00001' });
    await assert.rejects(operations.act({ ...f.request, authData: { tenant: 'elsewhere' }, actionCode: 'RECONCILE' }), { code: 'ERR_TESTIMONIAL_00008' });
});

test('public delivery and nPublish require current scoped consent while immutable version lookup keeps working', async () => {
    const f = fixture();
    const publicRequest = { tenant: f.tenant, query: { channel: 'WEB', region: 'AE', limit: 1 } };
    const projection = f.data.testimonialProjection[0], release = { code: 'release', domain: 'testimonial', state: 'ACTIVATING',
        rootCode: f.candidate, sourceVersion: projection.code, activationOperation: { key: 'release:activate:3' } };
    assert.equal((await operations.listPublished(publicRequest))[0].code, projection.code);
    assert.deepEqual(await operations.listPublished({ tenant: f.tenant, query: { channel: 'WEB' } }), []);
    f.failure.read = 'testimonialConsent';
    await assert.rejects(operations.listPublished(publicRequest), /storage read failed/);
    delete f.failure.read; f.failure.bad = 'testimonialConsent';
    await assert.rejects(operations.listPublished(publicRequest), { code: 'ERR_TESTIMONIAL_00001' });
    delete f.failure.bad;
    for (const patch of [{ channels: 'WEB' }, { validFrom: 'broken' }, { validFrom: '2999-01-01' }, { expiresAt: '2000-01-01' },
        { regions: ['GB'] }, { attribution: { name: 'Different customer' } }]) {
        f.data.testimonialConsent[0] = { ...f.consent, ...patch };
        assert.deepEqual(await operations.listPublished(publicRequest), []);
    }
    f.data.testimonialConsent[0] = f.consent;
    projection.expiresAt = '2000-01-01';
    assert.deepEqual(await operations.listPublished(publicRequest), []);
    delete projection.expiresAt; projection.status = 'PREVIEW';
    assert.equal((await publication.validate(release, projection, f.request)).valid, true);
    f.version.status = 'REJECTED';
    assert.equal((await publication.validate(release, projection, f.request)).valid, false);
    f.version.status = 'APPROVED'; f.version.mediaCodes = ['media'];
    assert.equal((await publication.validate(release, projection, f.request)).valid, false);
    f.consent.mediaAllowed = true;
    assert.deepEqual(await publication.activate(release, f.request), { version: projection.code, channel: 'WEB', region: 'AE', locale: 'fr', tenant: f.tenant,
        activationKey: release.activationOperation.key, candidateCode: f.candidate, versionCode: 'v1', projectionVersion: 1, projectionRevision: 0 });
    f.consent.status = 'WITHDRAWN';
    await assert.rejects(publication.activate(release, f.request), { code: 'ERR_TESTIMONIAL_00003' });
    assert.equal((await publication.getVersion(release, f.request)).code, projection.code);
    f.data.testimonialConsent[0] = { ...f.consent, status: 'GRANTED', validFrom: '2026-01-03' };
    f.data.testimonialConsent.push({ ...f.consent, code: 'old', withdrawnAt: '2026-01-02' });
    projection.created = '2026-01-01';
    assert.equal((await publication.validate(release, projection, f.request)).valid, false);
    projection.created = '2026-01-04';
    assert.equal((await publication.validate(release, projection, f.request)).valid, true);
});

test('nPublish reconciles only its committed activation while exact visibility, consent and schedule still match', async () => {
    const f = fixture(), projection = f.data.testimonialProjection[3];
    projection.status = 'PREVIEW';
    const release = { code: 'release', domain: 'testimonial', rootType: 'testimonialCandidate', rootCode: f.candidate,
        sourceVersion: projection.code, state: 'ACTIVATING', revision: 5, activationOperation: { key: 'release:activate:5' } };
    const request = { ...f.request, publicationCode: release.code };
    const generic = require('../../../../nodics.foundation/modules/nPublish/src/service/defaultPublicationOperationsService');
    const details = await publication.activate(release, request);
    const online = { ...release, revision: 6, state: 'ONLINE', targetVersion: projection.code,
        auditTrail: [{ publicationCode: release.code, fromState: 'ACTIVATING', toState: 'ONLINE', revision: 6, details }] };
    let stored = online;
    const source = { list: async (r, size) => {
        assert.equal(r.publicationCode, release.code); assert.equal(r.tenant, f.tenant); assert.equal(r.authData, f.request.authData);
        return stored ? [stored] : [];
    } };
    SERVICE.DefaultPublicationLifecycleService = { getRepository: () => source, getVersionProvider: domain => {
        assert.equal(domain, 'testimonial'); return publication;
    } };
    SERVICE.DefaultPublicationAuditReconciliationService = { getRepository: () => source, reconcile: async () => ({ repaired: 0 }) };
    const run = () => generic.reconcile.call({ ...generic, bound: () => 10 }, request).then(result => result.target[0].result);
    assert.deepEqual(await publication.getOnlineVersion(release, request), { version: null });
    assert.equal(f.writes.length, 0);
    stored = { ...online, auditTrail: [{ ...online.auditTrail[0], details: { version: projection.code } }] };
    assert.equal((await run()).status, 'ACTIVATION_EVIDENCE_UNAVAILABLE');
    stored = { ...online, auditTrail: [{ ...online.auditTrail[0], details: { ...details, tenant: 'other' } }] };
    assert.equal((await run()).status, 'ACTIVATION_EVIDENCE_UNAVAILABLE');
    stored = online;
    f.consent.status = 'WITHDRAWN'; assert.equal((await run()).status, 'PROJECTION_INELIGIBLE'); f.consent.status = 'GRANTED';
    projection.status = 'SCHEDULED'; projection.scheduledAt = '2999-01-01';
    assert.equal((await run()).status, 'SCHEDULE_PENDING'); projection.scheduledAt = '2025-01-01';
    assert.equal(f.writes.length, 0);
    f.failure.conflict = true; assert.equal((await run()).failureCode, 'ERR_TESTIMONIAL_00005'); delete f.failure.conflict;
    f.failure.uncertain = true; assert.equal((await run()).failureCode, 'ERR_TESTIMONIAL_00005'); delete f.failure.uncertain;
    assert.deepEqual(await run(), { status: 'PUBLISHED', repaired: true });
    assert.deepEqual(await publication.getOnlineVersion(release, request), { version: projection.code, revision: 1 });
    assert.deepEqual(await run(), { status: 'PUBLISHED', repaired: false });
    const committedWrites = f.writes.length;
    assert.ok(f.writes.every(w => w.authData === f.request.authData && w.query.tenant === f.tenant && w.query.code === projection.code));
    const hidden = lifecycle.hideAll([projection], 'EMERGENCY')[0];
    Object.assign(projection, lifecycle.restore(hidden, f.version, f.consent));
    assert.deepEqual(await run(), { status: 'PROJECTION_INELIGIBLE', repaired: false });
    assert.equal(projection.status, 'PREVIEW'); assert.equal(f.writes.length, committedWrites);
    await assert.rejects(publication.reconcile(online, { ...request, authData: { tenant: 'foreign' } }), { code: 'ERR_TESTIMONIAL_00008' });
    stored = { ...online, state: 'WITHDRAWN' };
    assert.equal((await publication.reconcile(online, request)).status, 'PUBLICATION_CHANGED');
    assert.equal(f.other.status, 'PUBLISHED'); assert.equal(f.foreign.status, 'PUBLISHED');
});

test('the actual nPublish activation and audit journal feed the protected owner reconciliation', async () => {
    const f = fixture(), projection = f.data.testimonialProjection[1];
    projection.status = 'PREVIEW';
    const lifecycleSource = require('../../../../nodics.foundation/modules/nPublish/src/service/defaultPublicationLifecycleService');
    const repositorySource = require('../../../../nodics.foundation/modules/nPublish/src/service/defaultPublicationRepositoryService');
    const operationsSource = require('../../../../nodics.foundation/modules/nPublish/src/service/defaultPublicationOperationsService');
    const defaults = require('../../../../nodics.foundation/modules/nPublish/config/properties').publish;
    let durable = { code: 'approved-placement', state: 'APPROVED', revision: 3, domain: 'testimonial',
        rootType: 'testimonialCandidate', rootCode: f.candidate, sourceVersion: projection.code, auditTrail: [] };
    const journal = [];
    const source = { ...repositorySource,
        get: async (code, r) => { assert.equal(r.tenant, f.tenant); assert.equal(code, durable.code); return durable; },
        list: async r => { assert.equal(r.authData, f.request.authData); assert.equal(r.publicationCode, durable.code); return [durable]; },
        transition: async (previous, revision, patch, r) => {
            assert.equal(durable, previous); assert.equal(revision, durable.revision); assert.equal(r.authData, f.request.authData);
            durable = { ...previous, ...patch, revision: revision + 1 }; return durable;
        },
        appendAudit: async entry => { journal.push(entry); },
    };
    const publishing = { ...lifecycleSource, getConfiguration: () => defaults, getRepository: () => source,
        getVersionProvider: () => publication, getDomainAdapter: () => publication };
    const r = { ...f.request, publicationCode: durable.code, expectedRevision: durable.revision };
    SERVICE.DefaultPublicationLifecycleService = publishing;
    SERVICE.DefaultPublicationAuditReconciliationService = { reconcile: async () => ({}), getRepository: () => source };
    await publishing.activate(r);
    assert.deepEqual(journal.map(e => [e.fromState, e.toState, e.actor]), [
        ['APPROVED', 'ACTIVATING', f.request.authData.principalId], ['ACTIVATING', 'ONLINE', f.request.authData.principalId]]);
    assert.equal(durable.auditTrail.at(-1).details.activationKey, durable.activationOperation.key);
    assert.equal(durable.auditTrail.at(-1).details.projectionRevision, projection.revision);
    assert.equal(projection.status, 'PREVIEW'); assert.equal(f.writes.length, 0);
    const result = await operationsSource.reconcile.call({ ...operationsSource, bound: () => 10 }, r);
    assert.deepEqual(result.target, [{ publicationCode: durable.code, result: { status: 'PUBLISHED', repaired: true } }]);
    assert.equal(projection.publicationRequestCode, durable.code); assert.equal(projection.revision, 1);
});

test('owner limits allow later tenant overrides and reject invalid numbers before data access', async () => {
    const f = fixture();
    assert.equal(policy.intakeLimit(f.tenant), 1000);
    f.settings.intake = { publicCandidateMaximumTextLength: 2 };
    await assert.rejects(operations.submitCandidate({ ...f.request, payload: { message: '123' } }), { code: 'ERR_TESTIMONIAL_00010' });
    f.settings.intake.publicCandidateMaximumTextLength = 'bad';
    await assert.rejects(operations.submitCandidate({ ...f.request, payload: { message: '1' } }), RangeError);
    f.settings.recovery.batchSize = 0;
    await assert.rejects(repository.consentsFor(f.tenant, f.candidate), RangeError);
    assert.equal(f.reads.length, 0);
    const before = { ...f.consent, status: 'GRANTED', channels: ['WEB'], regions: ['AE'], expiresAt: '2030-01-01' };
    const projected = policy.project(f.data.testimonialCandidate[0], f.version, before,
        { channel:'WEB', region:'AE', expiresAt:'2031-01-01' }, '2029-01-01');
    assert.equal(projected.expiresAt, before.expiresAt);
});

test('a grant cannot follow a different edition, participant, locale or altered public wording', async () => {
    const f = fixture(), projection = f.data.testimonialProjection[0], candidate = f.data.testimonialCandidate[0];
    const target = { channel: 'WEB', region: 'AE' };
    const request = { tenant: f.tenant, query: { ...target, limit: 2 } };
    const release = { rootCode: f.candidate, sourceVersion: projection.code };
    f.consent.version = 8;
    assert.equal((await operations.listPublished(request)).length, 2);
    for (const type of ['testimonialVersion', 'testimonialCandidate'])
        assert.equal(f.reads.filter(read => read.type === type).length, 1);
    for (const [record, key, changed] of [
        [f.consent, 'evidence', {}], [f.consent.evidence, 'versionCode', 'v2'], [f.consent.evidence, 'locale', 'en'],
        [candidate, 'ownerId', 'other'], [f.version, 'candidateCode', 'other'], [f.version, 'locale', 'en'],
        [f.version, 'sanitizedText', 'Rewritten'], [f.version, 'status', 'REJECTED'], [f.version, 'mediaCodes', ['added']],
    ]) {
        const before = record[key];
        record[key] = changed;
        assert.deepEqual(await operations.listPublished(request), []);
        assert.equal((await publication.validate(release, { ...projection, status: 'PREVIEW' }, f.request)).valid, false);
        record[key] = before;
    }
    for (const patch of [{ versionCode: 'v2' }, { publicText: 'Edited' }, { locale: 'en' }, { projectionVersion: 2 }])
        assert.throws(() => lifecycle.restore({ ...projection, ...patch, status: 'HIDDEN' }, f.version, f.consent),
            { code: 'ERR_TESTIMONIAL_00003' });
    assert.throws(() => lifecycle.prepareProjection({ ...candidate, ownerId: 'other' }, f.version, f.consent, target),
        { code: 'ERR_TESTIMONIAL_00003' });
    assert.equal((await operations.listPublished(request)).length, 2);
});

test('Engagement confirms scoped moderator and participant outcomes without exposing internal projection rows', async () => {
    const f = fixture();
    const api = require('../../engagementApi/src/facade/defaultEngagementApiFacade');
    const configuration = require('../../engagementApi/config/properties').engagementApi;
    const get = CONFIG.get;
    CONFIG.get = (name, tenant) => name === 'engagementApi' ? configuration : get(name, tenant);
    Object.assign(SERVICE, {
        DefaultEngagementApiPolicyService: require('../../engagementApi/src/service/defaultEngagementApiPolicyService'),
        DefaultEngagementApiProjectionService: require('../../engagementApi/src/service/defaultEngagementApiProjectionService'),
        DefaultEngagementDomainGatewayService: require('../../engagementApi/src/service/defaultEngagementDomainGatewayService'),
    });
    const request = { ...f.request, correlationId: 'scoped-review' };
    const moderator = { ...request, authData: { tenant: f.tenant, principalId: 'reviewer' } };
    const descriptor = require('../src/service/defaultTestimonialBackofficeCapabilityService').getCapability()
        .navigation.find(entry => entry.id === 'testimonial-publications');
    const route = require('../../engagementApi/src/router/routers').engagementApi.operator.actOnTestimonial;
    const controller = require('../../engagementApi/src/controller/defaultEngagementApiController');
    const selected = f.data.testimonialProjection[0];
    assert.notEqual(selected.code, selected.candidateCode);
    const invoke = async actionCode => {
        const descriptorAction = descriptor.lifecycleActions.find(item => item.operationRoute.endsWith('/' + actionCode));
        assert.equal(descriptorAction.permission, route.permission);
        assert.equal(descriptorAction.ownerModule, 'engagementApi');
        const url = descriptorAction.operationRoute.replace(/:(\w+)/g, (_, field) => selected[field]);
        assert.equal(url, route.key.replace(':testimonialCode', f.candidate).replace(':actionCode', actionCode));
        const previous = global.FACADE;
        global.FACADE = { DefaultEngagementApiFacade: api };
        try {
            const result = await controller.actOnTestimonial({ tenant: f.tenant, authData: moderator.authData,
                correlationId: moderator.correlationId, httpRequest: {
                    params: { testimonialCode: selected.candidateCode, actionCode },
                    body: { identity: { code: selected.code }, model: { candidateCode: 'other' } }
                } });
            return result.data;
        } finally { global.FACADE = previous; }
    };
    const hidden = await invoke('EMERGENCY_HIDE');
    assert.deepEqual(hidden, { testimonialCode: f.candidate, status: 'HIDDEN', hiddenCount: 205 });
    const result = await invoke('RECONCILE');
    assert.deepEqual(Object.keys(result).sort(), ['examined', 'repaired', 'testimonialCode']);
    assert.equal(result.examined, 205);
    const before = f.writes.length;
    await assert.rejects(api.withdrawOwnTestimonialConsent({ ...request,
        authData: { tenant: f.tenant, loginId: f.consent.ownerId } }), { code: 'ERR_TESTIMONIAL_00001' });
    assert.equal(f.writes.length, before);
    const withdrawn = await api.withdrawOwnTestimonialConsent(request);
    assert.equal(withdrawn.consentCode, f.consent.code);
    assert.equal(withdrawn.status, 'WITHDRAWN');
    assert.equal(withdrawn.ownerId, undefined);
    assert.equal(withdrawn.tenant, undefined);
    assert.equal(withdrawn.projections, undefined);
    const repeated = await api.withdrawOwnTestimonialConsent(request);
    assert.equal(+new Date(repeated.withdrawnAt), +new Date(withdrawn.withdrawnAt));
});
