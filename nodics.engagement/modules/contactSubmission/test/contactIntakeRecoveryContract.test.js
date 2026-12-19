/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module contactSubmission/test/contactIntakeRecoveryContract
 * @description Exercises interrupted intake and leased provider replay through the real Contact, Database and Workflow owner protocols.
 * @layer test
 * @owner contactSubmission
 * @override Preserve original scope, independent receipt reads and absence of duplicate side effects.
 */
'use strict';
const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const service = require('../src/service/defaultContactSubmissionOperationService');
const recovery = require('../src/service/defaultContactHandoffRecoveryService');
const dispatch = require('../src/service/defaultContactHandoffDispatchService');
const adapter = require('../src/service/defaultProcessHandoffAdapterService');
const handoffs = require('../src/service/defaultContactHandoffRepositoryService');
const utils = require('../src/utils/utils');
const contactSchemas = require('../src/schemas/schemas').contactSubmission;
const engagementSchema = require('../../engagementCore/src/schemas/schemas').engagementCore.engagementSubmission;
const save = require('../../../../nodics.foundation/modules/nDatabase/database/src/service/procs/save/defaultModelSaveInitializerService');
const read = require('../../../../nodics.foundation/modules/nDatabase/database/src/service/procs/get/defaultModelsGetInitializerService');
const update = require('../../../../nodics.foundation/modules/nDatabase/database/src/service/procs/update/defaultModelsUpdateInitializerService');
const workflow = require('../../../../nodics.process/modules/workflow/src/service/operation/defaultProcessRuntimeLifecycleService');
let tables, configuration, request, clock;

/** Supplies an isolated atomic backing store underneath the generated Database read, save and update initializers. */
function table(rawSchema) {
    const data = new Map();
    const key = row => JSON.stringify([row.tenant, row.code]);
    const match = (model, query) => Object.entries(query).every(([name, value]) => model[name] === value);
    const api = { data, creates: 0, updates: 0 };
    const schemaModel = {
        rawSchema,
        persistenceCapabilities: () => ({ contractVersion: 1, durableJournal: true, primaryMajorityReadback: true }),
        getItems: async input => {
            assert.equal(input.internalPersistence, 'DURABLE_JOURNAL');
            assert.equal(input.options.skipItemCache, true);
            assert.deepEqual(input.searchOptions, { pageNumber: 1, pageSize: 2 });
            const result = [...data.values()].filter(row => match(row, input.query)).map(row => structuredClone(row));
            return { result, count: result.length };
        },
        compareAndSetItem: async input => {
            assert.equal(input.internalPersistence, 'DURABLE_JOURNAL');
            if (input.operation === 'create') {
                assert.equal(input.insertOnly, true);
                if (api.failNextCreate) { delete api.failNextCreate; throw new Error('synthetic pre-write interruption'); }
                if (data.has(key(input.model))) throw new Error('synthetic primary code collision');
                data.set(key(input.model), structuredClone(input.model));
                api.creates++;
                if (api.loseCreateAck) { delete api.loseCreateAck; throw new Error('synthetic lost write acknowledgement'); }
                return structuredClone(input.model);
            }
            assert.equal(input.operation, 'update');
            for (const [name, value] of Object.entries(input.model)) {
                const field = rawSchema.definition[name];
                assert.ok(field, 'every changed field belongs to the generated schema');
                assert.notEqual(value, null, 'MongoDB permits absent optional scalar fields, not BSON null: ' + name);
                if (field.type === 'date') assert.ok(value instanceof Date);
                if (field.type === 'string') assert.equal(typeof value, 'string');
            }
            const current = data.get(key(input.query));
            if (!current || !match(current, input.query)) return null;
            if (api.rejectCompletion && input.model.status === 'SUCCEEDED') {
                delete api.rejectCompletion;
                throw new Error('synthetic completion unavailable');
            }
            Object.assign(current, structuredClone(input.model));
            api.updates++;
            return structuredClone(current);
        },
    };
    api.get = async input => ({ code: 'SUC_FIND_00000', ...await read.readItems({ ...input, schemaModel }) });
    api.save = async input => ({ code: 'SUC_SAVE_00000', result: await save.persistModel({ ...input, schemaModel }) });
    api.update = async input => ({ code: 'SUC_UPD_00000', result: await update.persistUpdates({ ...input, schemaModel }) });
    return api;
}

/** Reads the one retained item in a single-item test fixture. */
function one(table) {
    assert.equal(table.data.size, 1);
    return [...table.data.values()][0];
}

/** Provides the real owner resolver and isolates only time and durable storage. */
beforeEach(() => {
    clock = new Date('2026-09-01T00:00:00Z');
    request = { tenant: 'tenant-a', correlationId: 'first-contact', idempotencyKey: 'same-key', clock: { now: () => clock },
        payload: { type: 'SUPPORT', subject: 'Delivery question', message: 'Please follow up.', contactEmail: 'customer@example.test' } };
    configuration = structuredClone(require('../config/properties').contactSubmission);
    tables = { core: table(engagementSchema), contact: table(contactSchemas.contactRequest), handoff: table(contactSchemas.contactHandoff) };
    global._ = require('lodash');
    global.CLASSES = { NodicsError: class extends Error { constructor(code, message) { super(message || code); this.code = code; } } };
    global.CONFIG = { get: key => ({ engagement: { capabilities: { contactSubmission: true } }, contactSubmission: configuration,
        engagementCore: require('../../engagementCore/config/properties').engagementCore })[key] };
    global.SERVICE = {
        DefaultContactValidationService: require('../src/service/defaultContactValidationService'),
        DefaultContactRoutingService: require('../src/service/defaultContactRoutingService'),
        DefaultEngagementIntakeService: require('../../engagementCore/src/service/defaultEngagementIntakeService'),
        DefaultEngagementValidationService: require('../../engagementCore/src/service/defaultEngagementValidationService'),
        DefaultEngagementProtectionService: require('../../engagementCore/src/service/defaultEngagementProtectionService'),
        DefaultContactEngagementRepositoryService: require('../src/service/defaultContactEngagementRepositoryService'),
        DefaultContactRequestRepositoryService: require('../src/service/defaultContactRequestRepositoryService'),
        DefaultContactHandoffRepositoryService: handoffs, DefaultContactHandoffRecoveryService: recovery,
        DefaultEngagementSubmissionService: tables.core, DefaultContactRequestService: tables.contact,
        DefaultContactHandoffService: tables.handoff, DefaultProcessHandoffAdapterService: adapter,
    };
});

/** Creates a synthetic signed Workflow operator for one Enterprise in the requested tenant. */
function operator(enterpriseCode) {
    return { ...request, authData: { tokenType: 'access', principalId: 'operator', tenant: request.tenant, enterpriseCode } };
}

test('simultaneous original submissions converge on one Core, Contact and handoff per tenant', async () => {
    const results = await Promise.all(Array.from({ length: 8 }, (_, i) =>
        service.submit({ ...request, correlationId: 'attempt-' + i })));
    assert.equal(new Set(results.map(result => result.referenceCode)).size, 1);
    assert.equal(results.filter(result => !result.duplicate).length, 1);
    assert.deepEqual(Object.values(tables).map(table => table.creates), [1, 1, 1]);
    assert.equal(one(tables.contact).correlationId, one(tables.core).correlationId);
    assert.equal(one(tables.handoff).processDefinitionCode, configuration.processDefinitionCode);
    await assert.rejects(service.submit({ ...request, payload: { ...request.payload, subject: 'Different intent' } }), { code: 'ERR_ENG_00003' });
    await assert.rejects(service.submit({ ...request, contactCode: 'different-contact' }), { code: 'ERR_ENG_00003' });
    await service.submit({ ...request, tenant: 'tenant-b' });
    assert.deepEqual(Object.values(tables).map(table => table.creates), [2, 2, 2]);
});

test('a Core-only receipt resumes with the original decisions, time, retention and correlation', async () => {
    tables.contact.failNextCreate = true;
    await assert.rejects(service.submit(request), /pre-write interruption/);
    const original = one(tables.core);
    assert.match(original.domainDecisionHash, /^[a-f0-9]{64}$/);
    assert.equal(original.contactEmail, undefined);
    clock = new Date('2026-09-11T00:00:00Z');
    configuration.retentionPolicyCode = 'NEW_RETENTION';
    configuration.routing.fallbackQueue = 'CHANGED_QUEUE';
    await assert.rejects(service.submit(request), { code: 'ERR_ENG_00003' });
    assert.equal(tables.contact.data.size, 0);
    configuration.routing.fallbackQueue = 'GENERAL_SUPPORT';
    configuration.verification.guestRequired = false;
    await assert.rejects(service.submit(request), { code: 'ERR_ENG_00003' });
    configuration.verification.guestRequired = true;
    tables.handoff.failNextCreate = true;
    await assert.rejects(service.submit({ ...request, correlationId: 'recovery' }), /pre-write interruption/);
    const retained = one(tables.contact);
    assert.equal(retained.code, original.domainCode);
    assert.equal(retained.retentionPolicyCode, original.retentionPolicyCode);
    assert.equal(retained.correlationId, original.correlationId);
    assert.equal(retained.submittedAt.toISOString(), original.receivedAt.toISOString());
    assert.equal(retained.dueAt.toISOString(), '2026-09-02T00:00:00.000Z');
    retained.status = 'CLOSED';
    configuration.routing.fallbackQueue = 'CHANGED_QUEUE';
    tables.handoff.loseCreateAck = true;
    const replay = await service.submit(request);
    assert.equal(replay.contact.status, 'CLOSED');
    assert.equal(one(tables.handoff).status, 'PENDING');
    assert.deepEqual(Object.values(tables).map(table => table.creates), [1, 1, 1]);
});

test('risk-evidence redaction cannot authorize a different form on recovery', async () => {
    const cfg = global.CONFIG.get;
    global.CONFIG.get = key => key === 'engagementCore' ? { ...cfg(key), protection: { deniedEvidenceKeys: ['message'] } } : cfg(key);
    tables.contact.failNextCreate = true;
    await assert.rejects(service.submit(request), /pre-write interruption/);
    const changed = { ...request, payload: { ...request.payload, message: 'changed form' } };
    await assert.rejects(service.submit(changed), { code: 'ERR_ENG_00003' });
    const resumed = await service.submit(request);
    assert.equal(resumed.contact.message, request.payload.message);
    assert.equal(one(tables.core).message, undefined);
    await assert.rejects(service.submit(changed), { code: 'ERR_ENG_00003' });
});

test('historical missing, foreign and unbound Enterprise receipts cannot authorize new work', async () => {
    await service.submit(request);
    const original = one(tables.core), contact = one(tables.contact), handoff = one(tables.handoff);
    delete original.domainDecisionHash;
    assert.equal((await service.submit(request)).contact.code, contact.code);
    await assert.rejects(service.submit(operator('retail')), { code: 'ERR_ENG_00003' });
    const worker = { repository: handoffs, workerId: 'worker', configuration: {}, adapter: { send: assert.fail } };
    assert.equal((await recovery.process(handoff, operator('retail'), worker)).outcome, 'SKIPPED');
    original.enterprise = 'retail';
    assert.equal(await recovery.scopeMatches(handoff, operator('retail'), handoffs), true);
    assert.equal(await recovery.scopeMatches(handoff, operator('different'), handoffs), false);
    const oldOwner = contact.ownerId;
    contact.ownerId = 'unrelated';
    assert.equal(await recovery.scopeMatches(handoff, operator('retail'), handoffs), false);
    contact.ownerId = oldOwner;
    await assert.rejects(recovery.retry({ ...operator('different'), handoffCode: handoff.code }, worker), { code: 'ERR_CONTACT_00007' });
    handoff.externalReference = 'old-workflow';
    await assert.rejects(recovery.reconcile({ ...operator('different'), handoffCode: handoff.code }, worker), { code: 'ERR_CONTACT_00008' });
    delete original.enterprise;
    delete original.processDefinitionCode;
    delete handoff.processDefinitionCode;
    assert.equal((await recovery.process(structuredClone(handoff), request, worker)).outcome, 'RETRY_PENDING');
    assert.equal(one(tables.handoff).lastErrorCode, 'CONTACT_NOT_SENT:PROCESS_DEFINITION_UNAVAILABLE');
    tables.contact.data.clear();
    await assert.rejects(service.submit(request), { code: 'ERR_ENG_00003' });
    assert.equal(tables.contact.data.size, 0);
    assert.equal(tables.handoff.updates, 2);
});

test('competition and a lost Contact completion replay the same authorized Workflow instance', async () => {
    const start = operator('retail');
    await service.submit(start);
    const original = structuredClone(one(tables.handoff));
    assert.equal(original.enterpriseCode, 'retail');
    const worker = { repository: handoffs, workerId: 'operator-A', configuration: {} };
    const instances = new Map();
    let route = 'AUTHORIZED', startCalls = 0;
    SERVICE.DefaultModuleService = { isLocalModuleActive: () => true, isCurrentRuntimeAuthority: () => true };
    SERVICE.DefaultProcessCommandCapabilityService = { routeAuthorization: () => route };
    global.FACADE = { DefaultProcessOperationsFacade: { startInstance: async bean => {
        const body = bean.runtimeOperation;
        startCalls++;
        if (instances.has(body.instanceCode)) return workflow.replayStart(bean, body, instances.get(body.instanceCode));
        const instance = { code: workflow.assertCode(body.instanceCode), definitionCode: body.definitionCode, version: 1, status: 'RUNNING', startCompleted: true };
        instance.startFingerprint = workflow.startFingerprint(bean, body, instance);
        instances.set(instance.code, instance);
        return { data: { instance } };
    } } };
    assert.equal((await recovery.process(original, operator('different'), worker)).outcome, 'SKIPPED');
    assert.equal(tables.handoff.updates, 0);
    tables.handoff.rejectCompletion = true;
    const raced = await Promise.allSettled([recovery.process(original, start, worker),
        recovery.process(original, start, { ...worker, workerId: 'operator-B' })]);
    assert.ok(raced.some(item => item.value?.outcome === 'SKIPPED'));
    assert.ok(raced.some(item => item.reason?.message === 'synthetic completion unavailable'));
    assert.deepEqual([...instances.keys()], [original.code]);
    assert.equal(one(tables.handoff).workflowInstanceCode, original.code);
    clock = new Date(clock.getTime() + configuration.handoffRecovery.leaseMs + 1);
    assert.equal(recovery.ready(one(tables.handoff), clock), true);
    route = 'DENIED';
    assert.equal((await recovery.process(structuredClone(one(tables.handoff)), start, worker)).outcome, 'RETRY_PENDING');
    assert.equal(startCalls, 1);
    route = 'AUTHORIZED';
    clock = new Date(clock.getTime() + configuration.handoffRecovery.baseBackoffMs + 1);
    assert.equal((await recovery.process(structuredClone(one(tables.handoff)), start, worker)).outcome, 'SUCCEEDED');
    assert.equal(startCalls, 2);
    assert.equal(instances.size, 1);
    assert.equal(one(tables.handoff).externalReference, original.code);
    assert.equal(await handoffs.complete(original, 'previous-worker', { provider: 'PROCESS', reference: 'wrong' }, clock), false);
});

test('an ambiguous custom send or stale claim never generates another outbound call', async () => {
    await service.submit(request);
    const original = structuredClone(one(tables.handoff));
    let calls = 0;
    const custom = { send: async () => { calls++; throw new Error('synthetic unknown outcome'); } };
    SERVICE.DefaultProcessHandoffAdapterService = custom;
    const context = { repository: handoffs, configuration: {}, workerId: 'worker', adapter: custom };
    assert.equal((await dispatch.dispatch('PROCESS', { tenant: original.tenant, code: original.contactRequestCode }, custom, request)).deferred, true);
    assert.equal(calls, 0);
    assert.equal((await recovery.process(original, request, context)).outcome, 'DEAD_LETTER');
    assert.equal(one(tables.handoff).lastErrorCode, 'CONTACT_HANDOFF_UNCERTAIN');
    await assert.rejects(recovery.retry({ ...request, handoffCode: original.code }, context), { code: 'ERR_CONTACT_00007' });
    const row = one(tables.handoff);
    row.status = 'IN_PROGRESS';
    row.leaseExpiresAt = new Date(0);
    assert.equal((await recovery.process(structuredClone(row), request, context)).outcome, 'DEAD_LETTER');
    assert.equal(calls, 1);
    // Switching the registered adapter cannot retroactively make an unkeyed side effect repeatable.
    delete row.lastErrorCode;
    row.status = 'IN_PROGRESS'; row.leaseExpiresAt = new Date(0);
    SERVICE.DefaultProcessHandoffAdapterService = adapter;
    assert.equal((await recovery.process(structuredClone(row), request, { ...context, adapter })).outcome, 'DEAD_LETTER');
    assert.equal(one(tables.handoff).workflowInstanceCode, undefined);
});

test('a signed Enterprise sees its due records even behind another Enterprise or an unprovable historical receipt', async () => {
    const previous = Object.create(handoffs);
    const current = { code: 'current', tenant: request.tenant, enterpriseCode: 'retail' };
    const rows = ['a', 'b', 'c'].map(code => ({ code, tenant: request.tenant }));
    const pages = [];
    previous.duePage = async (tenant, now, size, filter, sort) => {
        assert.equal(tenant, request.tenant);
        assert.equal(size, 2);
        pages.push(filter);
        if (filter.enterpriseCode === 'retail') return [current];
        assert.equal(filter.enterpriseCode, null);
        assert.deepEqual(sort, { code: 1 });
        return rows.filter(row => !filter.code || row.code > filter.code.$gt).slice(0, size);
    };
    previous.originalEnterprise = async row => ({ a: undefined, b: 'other', c: 'retail' })[row.code];
    assert.deepEqual((await previous.listRecoverable(request.tenant, clock, 2, 'retail')).map(row => row.code), ['current', 'c']);
    assert.deepEqual(pages[2].code, { $gt: 'b' });
});

test('invalid owner evidence or a negative generated acknowledgement never admits delivery', async () => {
    const model = { tenant: 't', code: 'only' };
    await assert.rejects(utils.insertReceipt({ save: async () => ({ code: 'ERR_SAVE_00000', result: model }), get: assert.fail }, {}, model),
        { code: 'ERR_ENG_00003' });
    for (const bad of [{ acknowledged: false, matchedCount: 1, modifiedCount: 1 }, { acknowledged: true, matchedCount: 0, modifiedCount: 1 }]) {
        SERVICE.DefaultContactHandoffService.update = async () => ({ code: 'SUC_UPD_00000', result: bad });
        await assert.rejects(handoffs.claim({ ...model, revision: 0, status: 'PENDING' }, 'worker', clock, 1000), { code: 'ERR_ENG_00003' });
    }
});

test('named Contact records require the current form on first use and retain exact replay after replacement', async () => {
    const payload = { ...request.payload, formDefinitionCode: 'company', formVersion: 2 };
    let version = 1;
    SERVICE.DefaultContactFormQueryService = { getActiveForm: async selection => {
        assert.equal(selection.tenant, request.tenant);
        return { definitionCode: 'company', version };
    } };
    const send = data => service.submit({ ...request, payload: data });
    await assert.rejects(send(payload), { code: 'ERR_CONTACT_00000' });
    await assert.rejects(send({ ...payload, formVersion: '2' }), { code: 'ERR_CONTACT_00000' });
    assert.equal(tables.core.creates, 0);
    version = 2;
    const first = await send(payload);
    assert.equal(first.contact.formDefinitionCode, 'company');
    assert.equal(first.contact.formVersion, 2);
    version = 3;
    assert.equal((await send(payload)).referenceCode, first.referenceCode);
    await assert.rejects(send({ ...payload, formVersion: 3 }), { code: 'ERR_ENG_00003' });
    assert.deepEqual(Object.values(tables).map(table => table.creates), [1, 1, 1]);
});

test('only direct receiver selection enables Contact in the absence of an explicit override', t => {
    const prior = global.NODICS;
    t.after(() => { global.NODICS = prior; });
    let selected = [], enabled;
    CONFIG.get = () => ({ capabilities: { contactSubmission: enabled } });
    global.NODICS = { getServerName: () => 'custom', getSelectedEnvironmentName: () => 'custom-env',
        resolveTopologyModule: (name, kind, env) => {
            assert.deepEqual([name, kind, env], ['custom', 'server', 'custom-env']);
            return { metaData: { nodics: { extends: selected } } };
        }, isModuleActive: () => true };
    assert.throws(() => service.assertEnabled('one'), { code: 'ERR_CONTACT_00006' });
    selected = ['engagement'];
    service.assertEnabled('one');
    enabled = false;
    assert.throws(() => service.assertEnabled('one'), { code: 'ERR_CONTACT_00006' });
});

test('authenticated forms require a verified customer in the receiving tenant before first use', async () => {
    SERVICE.DefaultContactFormQueryService = { getActiveForm: async () => ({
        definitionCode: 'company', version: 2, structure: { authenticatedOnly: true }
    }) };
    const payload = { ...request.payload, formDefinitionCode: 'company', formVersion: 2 };
    const authData = { tokenType: 'access', principalType: 'customer', principalId: 'shopper', tenant: request.tenant };
    for (const auth of [undefined, { ...authData, tenant: 'different' }, { ...authData, principalType: 'service' }])
        await assert.rejects(service.submit({ ...request, payload, authData: auth }), { code: 'ERR_CONTACT_00000' });
    assert.equal(tables.core.creates, 0);
    const first = await service.submit({ ...request, payload, authData });
    assert.equal(first.contact.ownerId, 'shopper');
});
