/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module contactSubmission/test/contactHandoffRecoveryContract.test
 * @description Exercises handoff recovery and retries through the Contact and Process owners.
 * @layer test
 * @owner contactSubmission
 * @override Extend the contactSubmission test fixtures and expectations when this owner contract changes.
 */
const assert = require('assert');
const recovery = require('../src/service/defaultContactHandoffRecoveryService');
const processAdapter = require('../src/service/defaultProcessHandoffAdapterService');

async function run() {
    global.CONFIG = { get: key => key === 'contactSubmission' ? { processDefinitionCode: 'contactResolution', handoffRecovery: { batchSize: 10, leaseMs: 1000, maximumAttempts: 2, baseBackoffMs: 100, maximumBackoffMs: 500 } } : { process: { endpoint: { httpHost: '127.0.0.1', httpPort: 4330 } } } };
    let now = new Date('2026-08-09T00:00:00.000Z');
    let records = [
        { code: 'H1', tenant: 't1', contactRequestCode: 'C1', targetType: 'PROCESS', status: 'PENDING', attempts: 0, revision: 0, correlationId: 'corr-1' },
        { code: 'H2', tenant: 't1', contactRequestCode: 'C2', targetType: 'PROCESS', status: 'RETRY_PENDING', attempts: 0, revision: 0, nextRetryAt: new Date('2026-08-09T00:10:00.000Z'), correlationId: 'corr-2' }
    ];
    let completed = []; let failed = [];
    let repository = {
        listRecoverable: async () => records,
        originalIntake: async record => record.code === 'H1' ? { processDefinitionCode: 'original' } : undefined,
        claim: async record => record.code === 'H1',
        complete: async (record, workerId, result) => { completed.push({ record: record, workerId: workerId, result: result }); return true; },
        fail: async (record, workerId, failure) => { failed.push(failure); return true; }
    };
    let result = await recovery.run({ tenant: 't1', workerId: 'worker-1', clock: { now: () => now } }, { repository: repository, configuration: CONFIG.get('contactSubmission').handoffRecovery, adapter: { send: async command => { assert.equal(command.definitionCode, 'original'); return { provider: 'PROCESS', reference: 'PI1', status: 'RUNNING' }; } } });
    assert.strictEqual(result.examined, 1); assert.strictEqual(result.succeeded, 1); assert.strictEqual(completed[0].result.reference, 'PI1');
    repository.claim = async () => false;
    result = await recovery.run({ tenant: 't1', workerId: 'worker-2', clock: { now: () => now } }, { repository: repository, configuration: CONFIG.get('contactSubmission').handoffRecovery, adapter: { send: async () => ({ reference: 'duplicate' }) } });
    assert.strictEqual(result.skipped, 1); assert.strictEqual(completed.length, 1, 'a lost claim must never call the provider');
    repository.claim = async () => true;
    result = await recovery.run({ tenant: 't1', workerId: 'worker-3', clock: { now: () => now } }, { repository: repository, configuration: CONFIG.get('contactSubmission').handoffRecovery, adapter: { send: async () => { let error = new Error('down'); error.code = 'PROCESS_DOWN'; error.deliveryNotAttempted = true; throw error; } } });
    assert.strictEqual(result.retryPending, 1); assert.strictEqual(failed[0].nextRetryAt.toISOString(), '2026-08-09T00:00:00.100Z');
    records[0].attempts = 1;
    result = await recovery.run({ tenant: 't1', workerId: 'worker-4', clock: { now: () => now } }, { repository: repository, configuration: CONFIG.get('contactSubmission').handoffRecovery, adapter: { send: async () => { throw Object.assign(new Error('down'), { code: 'PROCESS_DOWN', deliveryNotAttempted: true }); } } });
    assert.strictEqual(result.deadLetter, 1);
    let reset = false;
    await recovery.retry({ tenant: 't1', handoffCode: 'H1', clock: { now: () => now } }, { repository: { get: async () => ({ code: 'H1', tenant: 't1', status: 'DEAD_LETTER' }), reset: async () => (reset = true) } });
    assert.strictEqual(reset, true);
    let reconciled = false;
    let reconcile = await recovery.reconcile({ tenant: 't1', handoffCode: 'H1', clock: { now: () => now } }, { repository: { get: async () => ({ code: 'H1', tenant: 't1', targetType: 'PROCESS', externalReference: 'PI1' }), reconciled: async () => (reconciled = true) }, adapter: { lookup: async () => ({ terminal: true, status: 'COMPLETED', reference: 'PI1' }) } });
    assert.strictEqual(reconcile.reconciled, true); assert.strictEqual(reconciled, true);
    const command = { tenant: 't1', definitionCode: 'contactResolution', contactRequestCode: 'C1', correlationId: 'corr-1' };
    const request = { tenant: 't1', entCode: 'default', correlationId: 'corr-1', authorization: 'Bearer synthetic',
        authData: { tenant: 't1', enterpriseCode: 'default', tokenType: 'access', principalType: 'human' } };
    let remote, local, response = { result: { code: 'PI2', status: 'RUNNING' } }, localOwner = false;
    global.SERVICE = { DefaultModuleService: {
        isLocalModuleActive: () => localOwner, isCurrentRuntimeAuthority: scope => scope.publication === 'OPERATIONAL',
        invokeModule: async options => { remote = options; return response; },
    } };
    const sent = await processAdapter.send(command, request);
    assert.strictEqual(sent.reference, 'PI2');
    assert.strictEqual(remote.apiName, '/instances');
    assert.deepStrictEqual(remote.targetAuthority, { publication: 'OPERATIONAL' });
    assert.deepStrictEqual(remote.secureTransport, { required: true });
    assert.strictEqual(remote.followRedirects, false); assert.strictEqual(remote.maxAttempts, 1);
    assert.strictEqual(remote.header.Authorization, request.authorization); assert.strictEqual(remote.header.tenant, request.tenant);
    assert.strictEqual(remote.timeoutMs, 10000);
    assert(!JSON.stringify(remote.requestBody).includes('synthetic'));
    response = { data: { instance: { code: 'PI3', status: 'WAITING' } } };
    assert.deepStrictEqual(await processAdapter.send(command, request), { provider: 'PROCESS', reference: 'PI3', status: 'WAITING' });
    assert.equal((await processAdapter.lookup({ tenant: 't1', externalReference: 'PI3' }, request)).reference, 'PI3');
    await assert.rejects(processAdapter.lookup({ tenant: 't1', externalReference: 'other' }, request), { code: 'PROCESS_REFERENCE_MISSING' });
    response = { data: { instance: { status: 'WAITING' } } };
    await assert.rejects(processAdapter.send(command, request), { code: 'PROCESS_REFERENCE_MISSING' });
    await assert.rejects(processAdapter.send(command, { ...request, authorization: '' }), { code: 'PROCESS_AUTH_UNAVAILABLE' });
    await assert.rejects(processAdapter.send({ ...command, tenant: 'foreign' }, request), { code: 'PROCESS_AUTH_UNAVAILABLE' });
    await assert.rejects(processAdapter.send(command, { ...request, entCode: 'foreign' }), { code: 'PROCESS_AUTH_UNAVAILABLE' });
    const original = { code: 'PI3', status: 'COMPLETED' };
    for (response of [
        { code: 'ERR_PROCESS_00007', data: original }, { data: original, result: original },
        { data: { instance: { status: 'COMPLETED' } } }, { result: { ...original, failed: true } },
        { data: { ...original, instanceCode: 'other' } }, { data: { ...original, enterpriseCode: 'other' } },
        { result: { ...original, tenant: 'foreign' } },
    ]) {
        await assert.rejects(processAdapter.lookup({ ...command, externalReference: 'PI3' }, request), { code: 'PROCESS_REFERENCE_MISSING' });
        await assert.rejects(processAdapter.send(command, request), { code: 'PROCESS_REFERENCE_MISSING' });
    }
    response = { code: 'SUC_PROCESS_00000', data: { ...original, result: { details: 'business outcome' } } };
    assert.equal((await processAdapter.lookup({ ...command, externalReference: 'PI3' }, request)).terminal, true);
    localOwner = true;
    global.FACADE = { DefaultProcessOperationsFacade: { startInstance: async bean => { local = bean; return { data: { code: 'local' } }; } } };
    await assert.rejects(processAdapter.send(command, request), { code: 'PROCESS_ROUTE_DENIED' });
    global.SERVICE.DefaultProcessCommandCapabilityService = { routeAuthorization: async (bean, name) => {
        assert.equal(bean, request); assert.equal(name, 'startInstance'); return 'AUTHORIZED';
    } };
    assert.equal((await processAdapter.send(command, request)).reference, 'local');
    assert.equal(local.authData, request.authData); assert.equal(local.runtimeOperation.context.ownerCode, 'C1');
    FACADE.DefaultProcessOperationsFacade.startInstance = async () => ({ success: false, data: original });
    await assert.rejects(processAdapter.send(command, request), { code: 'PROCESS_REFERENCE_MISSING' });
    global.SERVICE.DefaultProcessCommandCapabilityService.routeAuthorization = async () => 'DENIED';
    await assert.rejects(processAdapter.lookup({ externalReference: 'PI3' }, request), { code: 'PROCESS_ROUTE_DENIED' });
    console.log('Contact handoff recovery, concurrency, dead-letter, repair, reconciliation, and Process adapter validated');
}
run().catch(error => { console.error(error); process.exitCode = 1; });
