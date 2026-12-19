/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics. Copyright (c) 2026. Governed by the root LICENSE. */
/**
 * @module workflow/test/processTaskTransitionAcknowledgement
 * @description Authored conditional cancellation and failed-acknowledgement fixtures; not cross-owner
 *   concurrency acceptance.
 * @layer test
 * @owner workflow
 * @override Extend the workflow test fixtures and expectations when this owner contract changes.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const source = require('../src/service/operation/defaultProcessRuntimeLifecycleService');

test('assignment requires exact unchanged task CAS and verified readback before audit', async () => {
    global.CLASSES = { NodicsError: class extends Error {} };
    global.SERVICE = {
        DefaultModelsUpdateInitializerService: {
            getAffectedCount: (r) => r.result.matchedCount,
        },
    };
    const task = {
        code: 'task',
        status: 'OPEN',
        instanceCode: 'instance',
        nodeCode: 'review',
    };
    let matched = 0,
        drift = false,
        audited = 0;
    const owner = {
        ...source,
        requireTask: async () => task,
        taskService: () => ({
            update: async (request) => {
                assert.deepEqual(request.query, {
                    ...task,
                    assignee: { $exists: false },
                });
                return {
                    code: 'SUC_UPD_00000',
                    result: { acknowledged: true, matchedCount: matched, modifiedCount: matched },
                };
            },
        }),
        readTaskTransition: async () => ({
            ...task,
            assignee: drift ? 'other' : 'reviewer',
        }),
        audit: async () => {
            audited++;
        },
    };
    const request = {
        tenant: 'tenant',
        taskCode: 'task',
        body: { assignee: 'reviewer' },
    };
    await assert.rejects(owner.assignTask(request));
    matched = 1;
    drift = true;
    await assert.rejects(owner.assignTask(request));
    assert.equal(audited, 0);
    drift = false;
    assert.equal((await owner.assignTask(request)).data.assignee, 'reviewer');
    assert.equal(audited, 1);
});

test('another eligible employee cannot complete an already claimed task', async () => {
    global.CLASSES = {
        NodicsError: class extends Error {
            constructor(code) { super(code); this.code = code; }
        },
    };
    let writes = 0;
    const task = { code: 'task', instanceCode: 'instance', nodeCode: 'review', status: 'CLAIMED', assignee: 'reviewer-one' };
    const owner = {
        ...source,
        getActor: (request) => request.authData.loginId,
        requireTask: async () => task,
        requireInstance: async () => ({ code: 'instance', definitionCode: 'definition', version: 1, status: 'WAITING' }),
        requireVersion: async () => ({ graph: { nodes: [{ code: 'review', type: 'TASK' }] } }),
        taskService: () => ({ update: async () => { writes++; } }),
    };
    await assert.rejects(() => owner.completeTask({
        tenant: 'tenant',
        taskCode: 'task',
        authData: { loginId: 'reviewer-two', tokenType: 'access', principalType: 'human', permissions: ['process.task.complete'] },
        body: { decision: { approved: true } },
    }), { code: 'ERR_PROCESS_00029' });
    assert.strictEqual(writes, 0);
});

test('failed envelopes cannot be converted into task success by an affected count', () => {
    global.CLASSES = { NodicsError: class extends Error {} };
    global.SERVICE = {
        DefaultModelsUpdateInitializerService: {
            getAffectedCount: (response) => response.result.matchedCount,
        },
    };
    for (const response of [
        {
            code: 'ERR_SYS_00000',
            result: { acknowledged: true, matchedCount: 1, modifiedCount: 1 },
        },
        {
            code: 'SUC_UPD_00000',
            result: { acknowledged: false, matchedCount: 1 },
        },
        {
            code: 'SUC_UPD_00000',
            result: { acknowledged: true, matchedCount: 0, modifiedCount: 0 },
        },
        {
            code: 'SUC_UPD_00000',
            error: {},
            result: { acknowledged: true, matchedCount: 1, modifiedCount: 1 },
        },
    ])
        assert.throws(() => source.assertTaskTransitionWrite(response));
});

test('a concurrent task change cannot be overwritten or audited by cancellation', async () => {
    global.CLASSES = { NodicsError: class extends Error {} };
    global.SERVICE = {
        DefaultModelsUpdateInitializerService: {
            getAffectedCount: (response) => response.result.matchedCount,
        },
    };
    let audited = false;
    const owner = {
        ...source,
        requireTask: async () => ({
            code: 'task',
            status: 'CLAIMED',
            assignee: 'reviewer',
            instanceCode: 'instance',
            nodeCode: 'review',
        }),
        requireInstance: async () => ({
            definitionCode: 'definition',
            version: 1,
        }),
        requireVersion: async () => ({ graph: {} }),
        findNode: () => ({}),
        policyOf: () => ({}),
        taskService: () => ({
            update: async (request) => {
                assert.equal(request.query.status, 'CLAIMED');
                assert.equal(request.query.assignee, 'reviewer');
                assert.equal(request.query.nodeCode, 'review');
                return {
                    code: 'SUC_UPD_00000',
                    result: { acknowledged: true, matchedCount: 0, modifiedCount: 0 },
                };
            },
        }),
        audit: async () => {
            audited = true;
        },
    };
    await assert.rejects(
        owner.cancelTask({
            tenant: 'tenant',
            taskCode: 'task',
            body: { reason: 'cancel' },
        }),
    );
    assert.equal(audited, false);
});

test('instance cancellation requires confirmed cleanup even when the open queue reads empty', async () => {
    global.CLASSES = { NodicsError: class extends Error {} };
    global.SERVICE = { DefaultModelsUpdateInitializerService: { getAffectedCount: r => r.result.matchedCount } };
    const instance = { code: 'instance', status: 'WAITING', definitionCode: 'definition', version: 1 };
    const success = count => ({ code: 'SUC_UPD_00000', result: {
        acknowledged: true, matchedCount: count, modifiedCount: count,
    } });
    let cleanup, audited = 0;
    const owner = {
        ...source,
        requireInstance: async () => instance,
        requireVersion: async () => ({ graph: { nodes: [] } }),
        instanceService: () => ({
            update: async () => success(1),
            get: async () => ({ code: 'SUC_FIND_00000', result: [{ ...instance, status: 'CANCELLED' }] }),
        }),
        taskService: () => ({
            update: async () => cleanup,
            get: async () => ({ code: 'SUC_FIND_00000', result: [] }),
        }),
        audit: async () => { audited++; },
    };
    const cancel = () => owner.cancelInstance({ tenant: 'tenant', instanceCode: 'instance', body: {} });
    for (cleanup of [
        { ...success(1), failed: true }, { ...success(1), data: {} },
        { ...success(1), result: { ...success(1).result, writeConcernErrors: [{}] } },
        { ...success(1), result: { ...success(1).result, success: false } },
    ]) await assert.rejects(cancel);
    assert.equal(audited, 0);
    for (cleanup of [success(0), success(2)]) await cancel();
    assert.equal(audited, 2);
});

test('generic instance cancellation cannot bypass governed review policy', async () => {
    global.CLASSES = { NodicsError: class extends Error {} };
    let wrote = false;
    const owner = {
        ...source,
        requireInstance: async () => ({
            code: 'instance',
            status: 'WAITING',
            definitionCode: 'definition',
            version: 1,
        }),
        requireVersion: async () => ({
            graph: { nodes: [{ policy: { actorPolicy: {} } }] },
        }),
        instanceService: () => ({
            update: async () => {
                wrote = true;
            },
        }),
    };
    await assert.rejects(
        owner.cancelInstance({
            tenant: 'tenant',
            instanceCode: 'instance',
            body: {},
        }),
    );
    assert.equal(wrote, false);
});

test('completion readback drift cannot audit or advance a process', async () => {
    global.CLASSES = { NodicsError: class extends Error {} };
    global.SERVICE = {
        DefaultModelsUpdateInitializerService: {
            getAffectedCount: (response) => response.result.matchedCount,
        },
    };
    let advanced = false;
    let audited = false;
    const task = {
        code: 'task',
        status: 'CLAIMED',
        assignee: 'reviewer',
        instanceCode: 'instance',
        nodeCode: 'review',
    };
    const owner = {
        ...source,
        requireTask: async () => task,
        requireInstance: async () => ({
            code: 'instance',
            status: 'WAITING',
            definitionCode: 'definition',
            version: 1,
        }),
        requireVersion: async () => ({ graph: {} }),
        findNode: () => ({}),
        nextNode: () => undefined,
        assertTaskCompletionPolicy: () => ({}),
        taskService: () => ({
            update: async () => ({
                code: 'SUC_UPD_00000',
                result: { acknowledged: true, matchedCount: 1, modifiedCount: 1 },
            }),
        }),
        readTaskTransition: async () => ({
            ...task,
            status: 'COMPLETED',
            completedBy: 'other',
        }),
        audit: async () => {
            audited = true;
        },
        enterNode: async () => {
            advanced = true;
        },
    };
    await assert.rejects(
        owner.completeTask({
            tenant: 'tenant',
            taskCode: 'task',
            authData: { loginId: 'reviewer' },
            body: { decision: { approved: true } },
        }),
    );
    assert.equal(audited, false);
    assert.equal(advanced, false);
});

test('transition readback bypasses cache and rejects error envelopes and duplicate records', async () => {
    global.CLASSES = { NodicsError: class extends Error {} };
    let response = { code: 'ERR_SYS_00000', result: [{ code: 'task' }] };
    const owner = {
        ...source,
        taskService: () => ({
            get: async (request) => {
                assert.equal(request.options.skipItemCache, true);
                assert.equal(request.options.recursive, false);
                assert.deepEqual(request.searchOptions, {
                    pageSize: 2,
                    pageNumber: 1,
                });
                return response;
            },
        }),
    };
    await assert.rejects(
        owner.readTaskTransition({ tenant: 'tenant' }, 'task'),
    );
    response = {
        code: 'SUC_FIND_00000',
        result: [{ code: 'task' }, { code: 'task' }],
    };
    await assert.rejects(
        owner.readTaskTransition({ tenant: 'tenant' }, 'task'),
    );
    response = {
        code: 'SUC_FIND_00000',
        result: [{ code: 'task', status: 'COMPLETED' }],
    };
    assert.equal(
        (await owner.readTaskTransition({ tenant: 'tenant' }, 'task')).status,
        'COMPLETED',
    );
});
