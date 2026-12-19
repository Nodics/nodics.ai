/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
'use strict';

/**
 * @module workflow/test/processStartReplay
 * @description Qualifies create-only process start, exact replay and incomplete-start denial.
 * @layer test
 * @owner workflow
 * @override Extend the workflow test fixtures and expectations when this owner contract changes.
 */
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const lifecycle = require('../src/service/operation/defaultProcessRuntimeLifecycleService');
const previous = { SERVICE: global.SERVICE, CLASSES: global.CLASSES };
after(() => Object.entries(previous).forEach(([key, value]) => {
    if (value === undefined) delete global[key]; else global[key] = value;
}));

function fixture() {
    const records = new Map();
    const calls = { entered: 0, audit: 0, admission: 0 };
    global.CLASSES = { NodicsError: class extends Error { constructor(code) { super(code); this.code = code; } } };
    global.SERVICE = { DefaultModuleRegistrationAgentService: { assertModuleOperational: async () => { calls.admission++; } } };
    const key = input => input.tenant + ':' + (input.query ? input.query.code : input.model.code);
    const persistence = {
        get: async input => ({ code: 'SUC_FIND_00000', result: records.has(key(input)) ? [structuredClone(records.get(key(input)))] : [] }),
        save: async input => {
            assert.equal(input.query, undefined, 'start must never upsert');
            if (records.has(key(input))) throw new Error('duplicate primary key');
            records.set(key(input), structuredClone(input.model));
            return { code: 'SUC_SAVE_00000', result: structuredClone(input.model) };
        },
        update: async input => {
            const model = records.get(key(input));
            if (!model || !Object.entries(input.query).every(([name, value]) => model[name] === value)) return { code: 'SUC_UPD_00000', result: { acknowledged: true, matchedCount: 0, modifiedCount: 0 } };
            Object.assign(model, input.model.$set);
            return { code: 'SUC_UPD_00000', result: { acknowledged: true, matchedCount: 1, modifiedCount: 1 } };
        },
    };
    const service = Object.assign({}, lifecycle, {
        instanceService: () => persistence,
        resolveStartVersion: async (request, body) => ({ definitionCode: body.definitionCode, version: 1, graph: {} }),
        audit: async () => { calls.audit++; },
        enterNode: async (request, instance) => {
            calls.entered++;
            Object.assign(records.get(request.tenant + ':' + instance.code), { status: 'WAITING', currentNode: 'review' });
            return { instance: Object.assign({}, instance, { status: 'WAITING', currentNode: 'review' }) };
        },
    });
    const request = { tenant: 'tenant-a', authData: { entCode: 'enterprise-a' },
        runtimeOperation: { instanceCode: 'review-a', definitionCode: 'approval', context: { b: 2, a: 1 } } };
    return { service, records, calls, request };
}

test('native Pricing start retains seller business context independently of original human enterprise', async () => {
    const f = fixture();
    const definition = require('../../../../nodics.commerce/modules/baseCommerce/modules/pricing/data/init-v001/records/process/pricingPublicationWorkflowDefinitionData').definitions[0];
    const version = { ...structuredClone(definition), definitionCode: definition.code, version: 1 };
    f.service.resolveStartVersion = async () => version;
    f.request.authData = { tokenType: 'access', principalType: 'human', loginId: 'admin',
        tenant: 'tenant-a', entCode: 'default' };
    f.request.httpRequest = { headers: { enterprise: 'default' } };
    f.request.runtimeOperation = { instanceCode: 'pricing-review', definitionCode: definition.code,
        context: { enterpriseCode: 'seller-a', tenantCode: 'tenant-a', requestedBy: 'admin', publicationCode: 'pricing-a' } };
    const original = structuredClone(f.request);
    await f.service.startInstance(f.request);
    const instance = f.records.get('tenant-a:pricing-review');
    assert.equal(instance.startEnterpriseCode, 'default');
    assert.deepEqual(instance.context, original.runtimeOperation.context);
    const policy = f.service.policyOf(version, version.graph.nodes.find(node => node.code === 'policyReview'));
    assert.equal(policy.actorPolicy, undefined);
    assert.doesNotThrow(() => f.service.assertTaskActor(f.request, instance, policy));
    assert.throws(() => f.service.assertTaskActor(f.request, instance, { actorPolicy: {
        permission: 'pricing.publication.approve', enterpriseContextField: 'enterpriseCode',
        requesterContextField: 'requestedBy',
    } }), { code: 'ERR_PROCESS_00029' }, 'an explicit enterprise-bound policy must still refuse the mismatch');
    assert.deepEqual(f.request, original, 'business target must not replace signed actor or transport headers');
    const replay = await f.service.startInstance(f.request);
    assert.equal(replay.data.instance.code, instance.code);
    assert.equal(f.calls.entered, 1);
    await assert.rejects(f.service.startInstance({ ...f.request,
        authData: { ...f.request.authData, entCode: 'seller-a' } }), { code: 'ERR_PROCESS_00026' });
});

test('exact retry reuses original immutable version and preserves advanced context', async () => {
    const f = fixture();
    await f.service.startInstance(f.request);
    f.records.get('tenant-a:review-a').context = { completedDecision: true };
    f.service.resolveStartVersion = async () => { throw new Error('must not select a newer version'); };
    const retry = structuredClone(f.request);
    retry.runtimeOperation.context = { a: 1, b: 2 };
    const replay = await f.service.startInstance(retry);
    assert.equal(replay.data.instance.version, 1);
    assert.deepEqual(replay.data.instance.context, { completedDecision: true });
    assert.equal(f.calls.entered, 1);
    assert.equal(f.calls.audit, 1);
    assert.equal(f.calls.admission, 2);
});

test('changed definition, context, explicit version, enterprise or task input rejects without mutation', async () => {
    const f = fixture();
    await f.service.startInstance(f.request);
    for (const patch of [{ definitionCode: 'another' }, { context: {} }, { version: 2 }, { assignee: 'other' }]) {
        const request = structuredClone(f.request);
        Object.assign(request.runtimeOperation, patch);
        await assert.rejects(f.service.startInstance(request), { code: 'ERR_PROCESS_00026' });
    }
    await assert.rejects(f.service.startInstance({ ...f.request, authData: { entCode: 'other' } }), { code: 'ERR_PROCESS_00026' });
    assert.equal(f.calls.entered, 1);
});

test('concurrent starts enter nodes once; winner response loss permits an exact later replay', async () => {
    const f = fixture();
    const results = await Promise.allSettled([f.service.startInstance(f.request), f.service.startInstance(f.request)]);
    assert.ok(results.some(result => result.status === 'fulfilled'));
    assert.equal(f.records.size, 1);
    assert.equal(f.calls.entered, 1);
    await f.service.startInstance(f.request);
    assert.equal(f.calls.entered, 1);
});

test('partial and historical starts fail closed without replaying side effects', async () => {
    const f = fixture();
    f.service.enterNode = async () => { f.calls.entered++; throw new Error('interrupted'); };
    await assert.rejects(f.service.startInstance(f.request), /interrupted/);
    await assert.rejects(f.service.startInstance(f.request), { code: 'ERR_PROCESS_00027' });
    delete f.records.get('tenant-a:review-a').startFingerprint;
    await assert.rejects(f.service.startInstance(f.request), { code: 'ERR_PROCESS_00026' });
    assert.equal(f.calls.entered, 1);
});

test('same instance code in another tenant is independent and invalid codes never persist', async () => {
    const f = fixture();
    await f.service.startInstance(f.request);
    await f.service.startInstance({ ...f.request, tenant: 'tenant-b' });
    await assert.rejects(f.service.startInstance({ ...f.request, runtimeOperation: { ...f.request.runtimeOperation, instanceCode: '../bad' } }), { code: 'ERR_PROCESS_00006' });
    assert.equal(f.records.size, 2);
});

test('start and race recovery require affirmative exact owner reads before side effects', async () => {
    for (const mode of ['refused', 'duplicate', 'unrelated', 'missing-after-save', 'refused-after-conflict']) {
        const f = fixture(), service = f.service.instanceService(), original = service.get;
        const existing = { code: 'review-a', definitionCode: 'approval', version: 1, startCompleted: true };
        existing.startFingerprint = f.service.startFingerprint(f.request, f.request.runtimeOperation, existing);
        let reads = 0;
        service.get = async input => {
            reads++;
            assert.equal(input.options.skipItemCache, true);
            assert.equal(input.tenant, f.request.tenant);
            if (mode === 'refused') return { code: 'ERR_DBS_00000', result: [existing] };
            if (mode === 'duplicate') return { code: 'SUC_FIND_00000', count: 2, result: [existing] };
            if (mode === 'unrelated') return { code: 'SUC_FIND_00000', result: [{ ...existing, code: 'another' }] };
            if (reads > 1) return mode === 'missing-after-save' ? { code: 'SUC_FIND_00000', result: [] }
                : { code: 'SUC_FIND_00000', success: false, result: [existing] };
            return original(input);
        };
        if (mode === 'refused-after-conflict') service.save = async () => { throw new Error('uncertain insert'); };
        await assert.rejects(f.service.startInstance(f.request), { code: 'ERR_PROCESS_00028' });
        assert.equal(f.calls.entered, 0);
        assert.equal(f.calls.audit, 0);
    }
});

test('a missing or failed insert receipt cannot enter a retained in-progress start', async () => {
    for (const bad of ['missing', 'different', 'refused']) {
        const f = fixture(), repository = f.service.instanceService(), save = repository.save;
        repository.save = async input => {
            const original = await save(input);
            if (bad === 'missing') return { code: 'SUC_FIND_00000', result: [] };
            if (bad === 'different') return { ...original, result: { ...original.result, startFingerprint: 'other' } };
            return { ...original, acknowledged: false };
        };
        await assert.rejects(f.service.startInstance(f.request), { code: 'ERR_PROCESS_00027' });
        assert.deepEqual([f.calls.entered, f.calls.audit], [0, 0]);
    }
});

test('a published Workflow version requires a complete FIND for the original tenant, definition and version', async () => {
    const f = fixture();
    const version = { code: 'approval_v1', definitionCode: 'approval', version: 1, tenant: 'tenant-a', status: 'PUBLISHED' };
    const found = { code: 'SUC_FIND_00000', result: [version], count: 1, total: 1 };
    let response = found;
    f.service.versionService = () => ({ get: async input => {
        assert.equal(input.tenant, 'tenant-a');
        assert.equal(input.options.skipItemCache, true);
        assert.deepEqual(input.query, { definitionCode: 'approval', version: 1 });
        return response;
    } });
    assert.deepEqual(await f.service.requireVersion(f.request, 'approval', 1), version);
    for (const delta of [{ code: 'SUC_SAVE_00000' }, { total: 2 }, { result: [{ ...version, tenant: 'tenant-b' }] },
        { result: [{ ...version, definitionCode: 'other' }] }, { result: [{ ...version, version: 2 }] }]) {
        response = { ...found, ...delta };
        await assert.rejects(f.service.requireVersion(f.request, 'approval', 1), { code: 'ERR_PROCESS_00028' });
    }
});

test('an audit insert has to confirm the original event and instance in the original tenant', async () => {
    const f = fixture();
    const input = { eventType: 'task.created', instanceCode: 'review-a', definitionCode: 'approval' };
    const saved = { code: 'SUC_SAVE_00000', result: { ...input, _id: 'event-a', tenant: 'tenant-a' } };
    let response = saved;
    f.service.auditService = () => ({ save: async request => {
        assert.equal(request.tenant, 'tenant-a');
        assert.equal(request.model.instanceCode, 'review-a');
        return response;
    } });
    assert.deepEqual(await lifecycle.audit.call(f.service, f.request, input), saved.result);
    for (const delta of [{ code: 'SUC_UPD_00000' }, { result: { ...saved.result, tenant: 'tenant-b' } },
        { result: { ...saved.result, eventType: 'task.closed' } }, { result: { ...saved.result, instanceCode: 'other' } }]) {
        response = { ...saved, ...delta };
        await assert.rejects(lifecycle.audit.call(f.service, f.request, input), { code: 'ERR_PROCESS_00027' });
    }
});
