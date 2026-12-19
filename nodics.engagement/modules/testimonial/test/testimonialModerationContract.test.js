/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module testimonial/test/testimonialModerationContract
 * @description Exercises signed submissions, exact editions, decisions and independent review via Engagement.
 * @layer test
 * @owner testimonial
 * @override Preserve scoped ownership, insert-only receipts and held publication on drift.
 */
const assert = require('node:assert/strict');
const test = require('node:test');
const controller = require('../../engagementApi/src/controller/defaultEngagementApiController');
const routes = require('../../engagementApi/src/router/routers').engagementApi;
const permissions = require('../data/init-v001/records/identity/testimonialParticipantPermissionData');

/** Generated storage double enforces unique slots and conditional transitions. */
function fixture() {
    const data = { Candidate: [], Version: [], Consent: [], Projection: [] };
    const matches = query => row => Object.entries(query).every(([key, value]) => {
        const actual = key.split('.').reduce((o, k) => o?.[k], row);
        return value?.$gt ? actual > value.$gt : actual === value;
    });
    global.CONFIG = { get: key => require('../../engagementApi/config/properties')[key] };
    global.FACADE = { DefaultEngagementApiFacade: require('../../engagementApi/src/facade/defaultEngagementApiFacade') };
    global.SERVICE = {};
    for (const area of ['ApiPolicy', 'ApiProjection', 'DomainGateway'])
        SERVICE['DefaultEngagement' + area + 'Service'] = require('../../engagementApi/src/service/defaultEngagement' + area + 'Service');
    for (const area of ['Operation', 'Repository', 'Lifecycle', 'Policy', 'Moderation', 'PublicationAdapter'])
        SERVICE['DefaultTestimonial' + area + 'Service'] = require('../src/service/defaultTestimonial' + area + 'Service');
    for (const [type, rows] of Object.entries(data)) {
        SERVICE['DefaultTestimonial' + type + 'Service'] = {
            get({ query, searchOptions }) {
                const list = rows.filter(matches(query));
                if (searchOptions.sort?.version) list.sort((a,b) => b.version - a.version);
                else list.sort((a,b) => a.code.localeCompare(b.code));
                return { result: structuredClone(list.slice(0, searchOptions.pageSize)), count: list.length };
            },
            save({ model, options }) {
                const index = rows.findIndex(row => row.code === model.code);
                if (index >= 0 && options?.insertOnly) throw new Error('conflict');
                rows[index < 0 ? rows.length : index] = structuredClone(model);
                return { code: 'SUC_SAVE_00000', result: model };
            },
            update({ query, model }) {
                const row = rows.find(matches(query));
                if (!row) return { result: { modifiedCount: 0, models: [] } };
                Object.assign(row, model.$set);
                return { result: { modifiedCount: 1, models: [structuredClone(row)] } };
            },
        };
    }
    const call = async (operation, principalId, body = {}, overrides = {}) => {
        const request = { tenant: 'shared', enterprise: 'A', correlationId: 'trace',
            authData: { tenant: 'shared', tokenType: 'access', enterpriseCode: 'A', principalId },
            httpRequest: { body, headers: { 'idempotency-key': 'first' },
                params: { testimonialCode: data.Candidate[0]?.code, consentCode: data.Consent[0]?.code } }, ...overrides };
        return (await controller[operation](request)).data;
    };
    const original = { originalText: 'Great service.', materialRelationship: 'Sample supplied' };
    const proposal = { previousVersion: 0, editorialText: 'Excellent service.', locale: 'en',
        attribution: 'A customer', channel: 'WEB', region: 'AE', expiresAt: new Date(Date.now() + 86400000).toISOString() };
    const start = async () => {
        await call('submitOwnTestimonial', 'customer', original);
        const { digest, versionCode } = await call('proposeTestimonial', 'editor', proposal);
        return { digest, versionCode };
    };
    return { data, call, original, proposal, start };
}

test('secured routes keep their actor, permission and exposure boundary', () => {
    const codes = Object.values(permissions).map(item => item.code);
    for (const [group, operations] of [['customer', ['submitOwnTestimonial', 'inspectOwnTestimonial', 'decideOwnTestimonial']],
        ['operator', ['selectTestimonials', 'inspectTestimonial', 'proposeTestimonial', 'approveTestimonial']]]) {
        for (const operation of operations) {
            const route = routes[group][operation];
            assert.deepEqual(route.authTokenTypes, ['access']);
            assert.equal(route.secured, true);
            assert.deepEqual(route.accessGroups, [group === 'customer' ? 'customerUserGroup' : 'employeeUserGroup']);
            assert.equal(route.apiExposure, group === 'customer' ? 'engagementCustomer' : 'engagementManagement');
            if (group === 'customer' && route.method === 'POST') assert.ok(codes.includes(route.permission));
        }
    }
});

test('private confirmation, independent release preview, approved replay and withdrawal', async () => {
    const { data, call, start, original } = fixture();
    const receipt = await start();
    await call('submitOwnTestimonial', 'customer', original);
    assert.equal(data.Candidate.length, 1);
    const selection = await call('selectTestimonials', 'editor');
    assert.deepEqual(Object.keys(selection[0]).sort(), ['candidateCode','capturedAt']);
    const edition = await call('inspectOwnTestimonial', 'customer');
    assert.equal(edition.digest, receipt.digest);
    assert.equal(edition.mediaAllowed, false);
    assert.equal(edition.likenessAllowed, false);
    assert.equal(edition.ownerId, undefined);
    await assert.rejects(call('approveTestimonial', 'reviewer', receipt));
    const granted = await call('decideOwnTestimonial', 'customer', { ...receipt, decision: 'GRANTED' });
    assert.equal(granted.status, 'CUSTOMER_CONFIRMED');
    assert.equal(granted.consentCode, data.Consent[0].code);
    await assert.rejects(call('approveTestimonial', 'editor', receipt));
    const preview = await call('approveTestimonial', 'reviewer', receipt);
    assert.equal((await call('approveTestimonial', 'reviewer', receipt)).projectionCode, preview.projectionCode);
    assert.equal(data.Projection.length, 1);
    const row = data.Projection[0];
    assert.equal(row.status, 'PREVIEW');
    assert.equal(row.publicText, edition.editorialText);
    assert.equal(data.Candidate[0].originalText, original.originalText);
    const validate = () => SERVICE.DefaultTestimonialRepositoryService.permitsProjection(row);
    assert.equal(await validate(), true);
    const previous = data.Consent[0].channels;
    data.Consent[0].channels = ['WEB', 'STORE'];
    assert.equal(await validate(), false);
    data.Consent[0].channels = previous;
    await call('withdrawOwnTestimonialConsent', 'customer');
    assert.equal(row.code, preview.projectionCode);
    assert.equal(data.Projection[0].status, 'WITHDRAWN');
    await assert.rejects(call('decideOwnTestimonial', 'customer', { ...receipt, decision: 'GRANTED' }));
    assert.equal(await validate(), false);
});

test('deny substitution of actor, Enterprise, source, terms, previous edition or decision', async () => {
    const { call, start, proposal, data } = fixture();
    const receipt = await start();
    const input = { ...receipt, decision: 'GRANTED' };
    await assert.rejects(call('decideOwnTestimonial', 'another', input));
    await assert.rejects(call('decideOwnTestimonial', 'customer', input, { enterprise: 'B' }));
    await assert.rejects(call('inspectTestimonial', 'editor', {}, { enterprise:'B',
        authData:{ enterpriseCode:'B', tenant:'shared', tokenType:'access', principalId:'editor' } }));
    await assert.rejects(call('decideOwnTestimonial', 'customer', { ...input, channel:'APP' }));
    await assert.rejects(call('decideOwnTestimonial', 'customer', { ...input, digest: 'unknown' }));
    await assert.rejects(call('proposeTestimonial', 'editor', { ...proposal, editorialText:'<img>' }));
    await assert.rejects(call('proposeTestimonial', 'editor', { ...proposal, region:'DE' }));
    assert.equal((await call('proposeTestimonial', 'editor', proposal)).digest, receipt.digest);
    const second = await call('proposeTestimonial', 'editor', { ...proposal, previousVersion:1, region:'DE' });
    await assert.rejects(call('decideOwnTestimonial', 'customer', input));
    assert.equal(data.Consent.length, 0);
    const current = { digest:second.digest, versionCode:second.versionCode };
    await call('decideOwnTestimonial', 'customer', {...current, decision:'DENIED'});
    await assert.rejects(call('decideOwnTestimonial', 'customer', {...current, decision:'GRANTED'}));
    await assert.rejects(call('approveTestimonial', 'reviewer', current));
    assert.equal(data.Version.length, 2);
    assert.equal(data.Projection.length, 0);
    data.Candidate[0].ownerId = 'public:unverified';
    await assert.rejects(call('inspectTestimonial', 'editor'));
});

test('an interrupted decision reuses the exact first receipt and refuses changed evidence', async () => {
    const { data, call, start } = fixture();
    const input = { ...await start(), decision:'GRANTED' };
    const service = SERVICE.DefaultTestimonialVersionService, update = service.update;
    service.update = () => { throw new Error('lost'); };
    await assert.rejects(call('decideOwnTestimonial', 'customer', input));
    const original = data.Consent[0].validFrom;
    service.update = update;
    await call('decideOwnTestimonial', 'customer', input);
    assert.equal(data.Consent.length, 1);
    assert.deepEqual(data.Version[0].customerConfirmedAt, original);
    data.Version[0].proposal.channel = 'APP';
    await assert.rejects(call('inspectOwnTestimonial', 'customer'));
});

test('another Enterprise in the same tenant cannot approve, publish, hide or withdraw a reviewed quotation', async () => {
    const { call, data, start } = fixture();
    const receipt = await start();
    await call('decideOwnTestimonial', 'customer', { ...receipt, decision: 'GRANTED' });
    const preview = await call('approveTestimonial', 'reviewer', receipt);
    const adapter = SERVICE.DefaultTestimonialPublicationAdapterService;
    const request = { tenant: 'shared', enterprise: 'A',
        authData: { tenant:'shared', enterpriseCode:'A', tokenType:'access', principalId:'reviewer' } };
    const release = { domain:'testimonial', rootCode:data.Candidate[0].code, sourceVersion:preview.projectionCode };
    const projection = await adapter.getVersion(release, request);
    assert.equal((await adapter.validate(release, projection, request)).valid, true);
    const other = { ...request, enterprise:'B', authData:{ ...request.authData, enterpriseCode:'B' } };
    await assert.rejects(adapter.getVersion(release, other));
    assert.equal((await adapter.validate(release, projection, other)).valid, false);
    await assert.rejects(call('actOnTestimonial', 'reviewer', {}, { ...other, actionCode:'EMERGENCY_HIDE' }));
    await assert.rejects(call('approveTestimonial', 'reviewer', receipt, other));
    await assert.rejects(call('withdrawOwnTestimonialConsent', 'customer', {}, {
        ...other, authData:{ ...other.authData, principalId:'customer' },
    }));
    assert.equal(data.Projection[0].status, 'PREVIEW');
    assert.equal(data.Consent[0].status, 'GRANTED');
    data.Projection[0].status = 'PUBLISHED';
    const query = { region:'AE', channel:'WEB', locale:'en' };
    assert.equal((await call('listTestimonials', undefined, {}, { query, enterprise:'A' })).length, 1);
    assert.deepEqual(await call('listTestimonials', undefined, {}, { query, enterprise:'B' }), []);
    assert.deepEqual(await call('listTestimonials', undefined, {}, { query:{...query,channel:'APP'} }), []);
});

test('conflicting submissions and participant decisions cannot occupy a second slot', async () => {
    const { call, data, original, proposal } = fixture();
    await call('submitOwnTestimonial', 'customer', original);
    const proposals = await Promise.allSettled([proposal, {...proposal, locale:'ar'}]
        .map(body => call('proposeTestimonial', 'editor', body)));
    assert.equal(proposals.filter(x => x.status === 'fulfilled').length, 1);
    const { digest, versionCode } = await call('inspectOwnTestimonial', 'customer');
    const decisions = await Promise.allSettled(['GRANTED','DENIED']
        .map(decision => call('decideOwnTestimonial', 'customer', { decision, versionCode, digest })));
    assert.equal(decisions.filter(x => x.status === 'fulfilled').length, 1);
    assert.equal(data.Version.length, 1);
    assert.equal(data.Consent.length, 1);
});

test('a reviewer change during consent lookup cannot approve the edition', async () => {
    const { data, call, start } = fixture();
    const receipt = await start();
    await call('decideOwnTestimonial', 'customer', { ...receipt, decision: 'GRANTED' });
    const repo = SERVICE.DefaultTestimonialRepositoryService;
    const get = repo.get;
    repo.get = async function (type, tenant, code, auth) {
        const result = await get.call(this, type, tenant, code, auth);
        if (type === 'testimonialConsent') auth.principalId = 'editor';
        return result;
    };
    try {
        await assert.rejects(call('approveTestimonial', 'reviewer', receipt));
        assert.equal(data.Projection.length, 0);
        assert.equal(data.Version[0].status, 'CUSTOMER_CONFIRMED');
    } finally { repo.get = get; }
});
