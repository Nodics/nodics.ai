/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module contactSubmission/test/contactOwnerPolicyContract.test
 * @description Verifies effective contactSubmission policy through the authorized item operations, including
 *   failures and concurrent state changes.
 * @layer test
 * @owner contactSubmission
 * @override Extend the contactSubmission test fixtures and expectations when this owner contract changes.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const configuration = require('../config/properties').contactSubmission;
const validation = require('../src/service/defaultContactValidationService');
const routing = require('../src/service/defaultContactRoutingService');
const lifecycle = require('../src/service/defaultContactLifecycleService');
const operator = require('../src/service/defaultContactOperatorService');
const repository = require('../src/service/defaultContactRequestRepositoryService');
const helpdesk = require('../src/service/defaultHelpdeskSandboxAdapterService');

test('uses typed Contact intake limits, immediate SLA and current signed transition at storage', async t => {
    const payload = { type: 'SUPPORT', subject: 'XY', message: 'abc', contactEmail: 'a@example.test' };
    assert.equal(validation.validate({ payload }, configuration).subject, 'XY');
    assert.throws(() => validation.validate({ payload }, { ...configuration, limits: { subjectLength: 'bad' } }), RangeError);
    assert.throws(() => validation.validate({ payload }, { ...configuration, limits: { messageLength: 2 } }), { code: 'ERR_CONTACT_00000' });
    const now = new Date('2026-01-01T00:00:00Z');
    assert.equal(routing.route({ reasonCode: 'case' }, { ...configuration.routing, reasons: { case: { slaMinutes: 0 } } }, now).dueAt, now.toISOString());
    assert.equal(routing.route({ reasonCode: 'case' }, { ...configuration.routing, defaultSlaMinutes: 1, reasons: undefined }, now).dueAt, '2026-01-01T00:01:00.000Z');
    const original = { CONFIG: global.CONFIG, SERVICE: global.SERVICE };
    t.after(() => { for (const [key, value] of Object.entries(original)) if (value === undefined) delete global[key]; else global[key] = value; });
    global.CONFIG = { get: () => configuration };
    const item = { tenant: 't', code: 'contact', status: 'OPEN', revision: 0 };
    const auth = { tenant: 't', principalId: 'operator' };
    global.SERVICE = {
        DefaultContactRequestRepositoryService: repository, DefaultContactLifecycleService: lifecycle,
        DefaultContactRequestService: {
            get: async () => ({ result: [structuredClone(item)] }),
            update: async input => {
                assert.equal(input.authData, auth);
                assert.equal(input.options.upsert, false);
                assert.deepEqual(input.query, { tenant: 't', code: 'contact', status: 'OPEN', revision: 0 });
                const changed = input.query.revision === item.revision;
                if (changed) Object.assign(item, input.model.$set);
                return { result: { modifiedCount: +changed, models: changed ? [structuredClone(item)] : [] } };
            },
        },
    };
    const request = { tenant: 't', submissionCode: 'contact', authData: auth, actionCode: 'ATTEMPT_CONTACT', payload: { expectedRevision: '0' } };
    const results = await Promise.allSettled([operator.act(request), operator.act(request)]);
    assert.equal(results.filter(x => x.status === 'fulfilled').length, 1);
    assert.equal(results.find(x => x.status === 'rejected').reason.code, 'ERR_CONTACT_00003');
    await assert.rejects(repository.transition({ ...request, tenant: 'other' }, item, item), { code: 'ERR_ENG_API_00002' });
    for (const invalid of [null, false, '', -1, Infinity])
        assert.throws(() => lifecycle.transition({ ...item, revision: 0 }, { toStatus: 'RESOLVED', expectedRevision: invalid }, configuration.lifecycle), { code: 'ERR_CONTACT_00003' });
});

test('a disabled or unqualified sandbox admits no ticket or lookup, including an existing reference', async t => {
    const original = global.CONFIG;
    t.after(() => { if (original === undefined) delete global.CONFIG; else global.CONFIG = original; });
    let called = 0;
    const ports = {
        resolveCredential: async () => { called++; return 'ephemeral'; },
        lookup: async input => { assert.equal(input.timeoutMilliseconds, 3000); return { status: 'CLOSED' }; },
    };
    const approved = { ...configuration.helpdeskProvider, enabled: true, endpoint: 'https://sandbox.invalid', credentialReference: 'private', workspaceReference: 'test', timeoutMilliseconds: 3000 };
    const reads = [];
    global.CONFIG = { get: (name, tenant) => {
        assert.equal(name, 'contactSubmission');
        reads.push(tenant);
        return { helpdeskProvider: tenant === 'admitted' ? approved : configuration.helpdeskProvider };
    } };
    const command = { tenant: 'admitted', externalReference: 'ticket', contactRequestCode: 'contact', correlationId: 'trace' };
    const request = { tenant: 'admitted', authData: { tenant: 'admitted' } };
    ports.send = async input => {
        assert.equal(input.workspaceReference, 'test');
        assert.equal(input.timeoutMilliseconds, 3000);
        return { reference: 'ticket' };
    };
    assert.equal((await helpdesk.send(command, request, ports)).reference, 'ticket');
    assert.equal((await helpdesk.lookup(command, request, ports)).terminal, true);
    const disabled = { ...command, tenant: 'disabled' };
    for (const method of ['send', 'lookup']) {
        await assert.rejects(helpdesk[method](disabled, { tenant: 'disabled' }, ports), { code: 'HELPDESK_DISABLED' });
        await assert.rejects(helpdesk[method](command, { tenant: 'different' }, ports), { code: 'HELPDESK_REQUEST' });
    }
    assert.deepEqual(reads, ['admitted', 'admitted', 'disabled', 'disabled']);
    assert.equal(called, 2);
    const previous = called;
    for (const overrides of [{ enabled: false }, { sandboxOnly: false }, { liveQualified: true }, { credentialReference: '' }, { timeoutMilliseconds: -1 }])
        await assert.rejects(helpdesk.lookup(command, {}, ports, { ...approved, ...overrides }));
    assert.equal(called, previous);
    const lookup = status => helpdesk.lookup(command, request, { ...ports, lookup: async () => status }, approved);
    assert.equal((await lookup({ status: 'OPEN' })).terminal, false);
    for (const response of [undefined, {}, { status: ' ' }])
        await assert.rejects(lookup(response), { code: 'HELPDESK_RESPONSE' });
});

test('Contact respects the tenant capability and intake policy on its real operation entry', async t => {
    const operation = require('../src/service/defaultContactSubmissionOperationService');
    const original = { CONFIG: global.CONFIG, SERVICE: global.SERVICE };
    t.after(() => { for (const [key, value] of Object.entries(original)) if (value === undefined) delete global[key]; else global[key] = value; });
    let reads = 0;
    global.CONFIG = { get: (name, tenant) => {
        if (name === 'engagement') return { capabilities: { contactSubmission: tenant === 'open' } };
        if (name === 'contactSubmission') { assert.equal(tenant, 'open'); return { tenant }; }
        throw Error(name);
    } };
    global.SERVICE = { DefaultContactFormQueryService: { getActiveForm(request) { reads++; return request.tenant; } } };
    assert.throws(() => operation.getActiveForm({ tenant: 'closed' }), { code: 'ERR_CONTACT_00006' });
    assert.equal(reads, 0); assert.equal(operation.getActiveForm({ tenant: 'open' }), 'open');
    assert.deepEqual(operation.context('open').configuration, { tenant: 'open' });
});

test('recovery selects due same-tenant records before a bounded first page and denies an unreadable response', async t => {
    const handoffs = require('../src/service/defaultContactHandoffRepositoryService');
    const prior = global.SERVICE;
    t.after(() => { if (prior === undefined) delete global.SERVICE; else global.SERVICE = prior; });
    const now = new Date('2026-01-01T00:00:00Z');
    const future = new Date(now.getTime() + 60000);
    const rows = Array.from({ length: 35 }, (_, idx) => ({ tenant: 't', code: 'waiting' + idx, status: 'RETRY_PENDING', nextRetryAt: future }));
    rows.push({ code: 'foreign', tenant: 'other', status: 'PENDING' }, { code: 'due', tenant: 't', status: 'PENDING' });
    global.SERVICE = { DefaultContactHandoffService: { get: async ({ tenant, query, searchOptions }) => {
        assert.equal(tenant, 't'); assert.equal(query.tenant, tenant);
        assert.deepEqual(query.$or, [{ status: 'PENDING' }, { status: 'RETRY_PENDING', nextRetryAt: null },
            { status: 'RETRY_PENDING', nextRetryAt: { $lte: now } }, { status: 'IN_PROGRESS', leaseExpiresAt: { $lte: now } }]);
        assert.deepEqual(searchOptions, { pageNumber: 1, pageSize: 1, sort: { created: 1, code: 1 } });
        return { result: rows.filter(r => r.tenant === query.tenant && query.$or.some(branch =>
            r.status === branch.status && (Object.keys(branch).length === 1 || r.nextRetryAt == null && branch.nextRetryAt === null || r.nextRetryAt <= branch.nextRetryAt?.$lte)
        )).slice(0, searchOptions.pageSize) };
    } } };
    assert.deepEqual((await handoffs.listRecoverable('t', now, 1)).map(row => row.code), ['due']);
    global.SERVICE.DefaultContactHandoffService.get = async () => ({});
    await assert.rejects(handoffs.listRecoverable('t', now, 1));
});

test('customer Contact reads pin the signed identity before storage pagination and recheck the reply', async t => {
    const former = { SERVICE: global.SERVICE, CONFIG: global.CONFIG };
    t.after(() => {
        for (const [key, old] of Object.entries(former)) if (old === undefined) delete global[key]; else global[key] = old;
    });
    const owner = require('../src/service/defaultContactSubmissionOperationService');
    const auth = { tenant: 'scope', principalId: 'customer' };
    const person = { tenant: 'scope', ownerId: 'customer', code: 'second' };
    const request = { tenant: 'scope', authData: auth, submissionCode: 'second', query: { ownerId: 'other', limit: 1, page: 2 } };
    let response = { code: 'SUC_FIND_00000', result: [person], count: 2 };
    let calls = 0;
    global.CONFIG = { get: () => ({ capabilities: { contactSubmission: true } }) };
    global.SERVICE = { DefaultContactRequestRepositoryService: repository, DefaultContactRequestService: {
        get: async r => {
            calls++; assert.equal(r.authData, auth);
            assert.equal(r.query.tenant, auth.tenant); assert.equal(r.query.ownerId, auth.principalId);
            return response;
        },
    } };
    assert.deepEqual(await owner.listOwnSubmissions(request), [person]);
    assert.equal(request.query.ownerId, 'other');
    response = { ...response, count: 1 };
    assert.deepEqual(await owner.getOwnSubmission(request), person);
    for (const bad of [{ ...response, success: false }, { ...response, errors: ['incomplete'] },
        { ...response, count: 2 }, { ...response, result: [{ ...person, ownerId: 'other' }] },
        { ...response, result: [{ ...person, tenant: 'other' }] }]) {
        response = bad;
        await assert.rejects(owner.getOwnSubmission(request), { code: 'ERR_ENG_API_00002' });
    }
    const count = calls;
    for (const denied of [{ ...request, authData: {} }, { ...request, tenant: 'another' }])
        assert.throws(() => owner.listOwnSubmissions(denied), { code: 'ERR_ENG_API_00003' });
    assert.equal(calls, count);
});
