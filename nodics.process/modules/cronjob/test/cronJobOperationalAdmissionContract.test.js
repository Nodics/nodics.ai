/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
/**
 * @module cronjob/test/cronJobOperationalAdmissionContract
 * @description Verifies that activation freshness and runtime revocation block new work while preserving an
 *   already-running execution.
 * @layer test
 * @owner cronjob
 * @override Extend the cronjob test fixtures and expectations when this owner contract changes.
 */
const assert = require('node:assert/strict');
const { test } = require('node:test');
const agentDefinition = require('../../../../nodics.foundation/modules/nService/src/service/module/defaultModuleRegistrationAgentService');
const cronDefinition = require('../src/service/cronjob/defaultCronJobService');
const handlerDefinition = require('../src/service/trigger/defaultCronJobTriggerHandlerService');
class NodicsError extends Error { constructor(code, message) { super(message || code); this.code = code; } }
function fixture() {
    let checks = 0, executed = 0, revoked = false, release;
    global.CLASSES = { NodicsError };
    global.NODICS = { getEnvironmentName: () => 'warehouse', getSelectedEnvironmentName: () => 'local', getServerName: () => 'jobs', getInternalAuthToken: () => 'verified-by-auth-owner' };
    const auth = { tokenType: 'service', tenant: 'tenant-a', modules: ['cronjob'], runtimeScope: { instanceCode: 'jobs-1', projectCode: 'warehouse', environmentCode: 'local', serverCode: 'jobs' } };
    const agent = { ...agentDefinition, _operationalState: null, getInstanceId: () => 'jobs-1', getConfiguration: () => ({ operationalStateTtlMs: 30000 }) };
    const cron = { ...cronDefinition, acceptingWork: true };
    const handler = { ...handlerDefinition, LOG: { debug() {} } };
    global.SERVICE = {
        DefaultModuleRegistrationAgentService: agent, DefaultCronJobService: cron,
        DefaultAuthorizationProviderService: { authorizeToken: async () => { checks++; if (revoked) throw new Error('revoked'); return { code: 'SUC_SYS_00000', result: auth }; } },
        JobTarget: { run: () => { executed++; return new Promise(resolve => { release = resolve; }); } }
    };
    const snapshot = enabled => agent.recordOperationalState({ code: 'SUC_BOF_00000', data: { instanceId: 'jobs-1', registeredModules: 1, operationalState: { instanceId: 'jobs-1', projectCode: 'warehouse', expiresAt: Date.now() + 30000, modules: [{ moduleName: 'cronjob', enabled }] } } }, ['cronjob']);
    const trigger = () => {
        const outcomes = [];
        const request = { definition: { tenant: 'tenant-a', jobDetail: { startNode: 'JobTarget.run' } } };
        const finished = handler.triggerProcess(request, {}, { nextSuccess: () => outcomes.push('success'), error: (_request, _response, error) => outcomes.push(error.message) });
        return { outcomes, finished };
    };
    return { agent, cron, auth, snapshot, trigger, revoke: () => { revoked = true; }, release: () => release({}), counts: () => ({ checks, executed }) };
}
test('missing, inactive and expired authority state block jobs without remote reconciliation', async () => {
    const f = fixture();
    for (const state of ['missing', 'inactive', 'expired']) {
        if (state !== 'missing') f.snapshot(state === 'expired');
        if (state === 'expired') f.agent._operationalState.expiresAt = Date.now() - 1;
        const attempt = f.trigger(); await attempt.finished;
        assert.match(attempt.outcomes[0], /inactive|unavailable/);
    }
    assert.deepEqual(f.counts(), { checks: 0, executed: 0 });
});
test('revoked credentials, wrong tenant and wrong module cannot begin work', async () => {
    const f = fixture(); f.snapshot(true);
    f.auth.tenant = 'tenant-b'; await assert.rejects(f.cron.assertOperational('tenant-a'), /does not authorize/);
    f.auth.tenant = 'tenant-a'; f.auth.modules = ['inventory']; await assert.rejects(f.cron.assertOperational('tenant-a'), /does not authorize/);
    f.auth.modules = ['cronjob']; f.revoke(); const attempt = f.trigger(); await attempt.finished;
    assert.deepEqual(attempt.outcomes, ['revoked']); assert.equal(f.counts().executed, 0);
});
test('deactivation blocks the next execution while an admitted job completes normally', async () => {
    const f = fixture(); f.snapshot(true);
    const first = f.trigger(); await first.finished; assert.equal(f.counts().executed, 1);
    f.snapshot(false); const second = f.trigger(); await second.finished;
    assert.match(second.outcomes[0], /inactive/);
    f.release(); await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(first.outcomes, ['success']); assert.equal(f.counts().executed, 1);
});
test('shutdown and a state change during asynchronous authorization close admission', async () => {
    const f = fixture(); f.snapshot(true);
    SERVICE.DefaultAuthorizationProviderService.authorizeToken = async () => { f.snapshot(false); return { code: 'SUC_SYS_00000', result: f.auth }; };
    await assert.rejects(f.cron.assertOperational('tenant-a'), /changed/);
    f.cron.acceptingWork = false; await assert.rejects(f.cron.assertOperational('tenant-a'), /draining/);
});

test('configured owner callbacks accept the registered envelope and preserve original failure on a missing, throwing or synchronous hook', async t => {
    const original = { SERVICE: global.SERVICE, CLASSES: global.CLASSES };
    t.after(() => Object.assign(global, original));
    global.CLASSES = { NodicsError };
    const entries = [];
    const logger = { debug() {}, info: (...args) => entries.push(args), error: (...args) => entries.push(args) };
    const hooks = { ...require('../src/service/handler/defaultJobHandlerService'), LOG: logger };
    global.SERVICE = { Hooks: hooks, DefaultCronJobService: { assertOperational: async () => ({ tenant: 'a' }) },
        Throw: { run() { throw new Error('private failure'); } } };
    const trigger = { ...handlerDefinition, LOG: logger };
    const def = { code: 'job-a', name: 'nightly', tenant: 'a', jobDetail: { startNode: 'Hooks.handleSuccess' } };
    const req = { definition: def, job: {} };
    const call = async (method, response = {}) => new Promise((resolve, reject) => {
        const done = { nextSuccess: () => resolve(response.success), error: (_q, _r, e) => reject(e) };
        Promise.resolve(trigger[method](req, response, done)).catch(reject);
    });
    assert.equal((await call('triggerProcess')).code, 'SUC_JOB_00000');
    for (const target of ['Throw.run', 'Missing.run']) {
        def.jobDetail.startNode = target;
        await assert.rejects(call('triggerProcess'));
    }
    const primary = new Error('private original');
    const persisted = [];
    trigger.handleError = (_q, r) => persisted.push(r.error);
    for (const node of ['Hooks.handleError','Missing.run','Throw.run']) {
        def.jobDetail.errorNode = node;
        await trigger.handleErrorEnd(req, { error: primary }, {});
    }
    assert.deepEqual(persisted, [primary, primary, primary]);
    hooks.handleError(def, req.job, primary);
    assert.ok(entries.some(args => String(args[0]).includes('job-a')));
    assert.ok(!JSON.stringify(entries).includes('private'));
});

test('a failed token-owner reply with retained claims cannot admit a protected Cron job', async () => {
    const f = fixture();
    f.snapshot(true);
    for (const result of [{ code: 'ERR_AUTH_00001', result: f.auth },
        { code: 'SUC_SYS_00000', acknowledged: false, result: f.auth },
        { code: 'SUC_SYS_00000', result: f.auth, data: {} }]) {
        SERVICE.DefaultAuthorizationProviderService.authorizeToken = async () => result;
        await assert.rejects(f.cron.assertOperational('tenant-a'), /authorize this capability/);
    }
    assert.equal(f.counts().executed, 0);
});

test('direct and internal jobs reject refused results once and preserve owner continuation', async t => {
    const original = { SERVICE: global.SERVICE, CLASSES: global.CLASSES };
    t.after(() => Object.assign(global, original));
    global.CLASSES = { NodicsError };
    const handler = { ...handlerDefinition, LOG: { debug() {} }, prepareInternalURL: () => ({}) };
    for (const jobDetail of [{ startNode: 'Target.run' }, { internal: {} }]) {
        for (const reply of [{ failed: true }, { code: 'ERR_OWNER' }, { data: {}, result: {} },
            { success: false }, { data: { failed: true } },
            { statusCode: 503, data: {} }, { data: { acknowledged: false } }]) {
            let calls = 0;
            const run = async () => { calls++; return reply; };
            global.SERVICE = { Target: { run }, DefaultModuleService: { fetch: run },
                DefaultCronJobService: { assertOperational: async () => ({ tenant: 'a' }) } };
            await assert.rejects(new Promise((resolve, reject) => {
                handler.triggerProcess({ definition: { jobDetail, tenant: 'a' } }, {},
                    { nextSuccess: resolve, error: (_req, _res, error) => reject(error) }).catch(reject);
            }), { code: 'ERR_JOB_00008' });
            assert.equal(calls, 1);
        }
    }
    const ok = { code: 'SUC_MED_00028', data: { scanned: 2, failed: 0, skippedApproval: 2 } };
    for (const outcome of [ok, { complete: false, nextCursor: 'cursor' }, { complete: true, recoveryRequired: 1 },
        { data: { failed: 1, cleaned: 2 } }]) assert.equal(handler.confirmScheduledResult(outcome), outcome);
});
