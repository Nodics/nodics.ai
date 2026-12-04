/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.process/modules/cronjob/test/cronJobRuntimeServiceContract.test
 * @description Validates cronjob all-job startup, node ownership, temporary
 * failover ownership, runtime-service lifecycle, and service customization.
 * @layer test
 * @owner cronjob
 * @override Project modules may add scheduler integration tests while preserving this deterministic container contract.
 */

const assert = require('assert');

const updateCalls = [];
const fakeJobs = [];
const logger = {
    debug: function () {},
    info: function () {},
    warn: function () {},
    error: function () {}
};

global.UTILS = {
    isBlank: function (value) {
        return value === undefined || value === null || value === '' ||
            (Array.isArray(value) && value.length === 0) ||
            (typeof value === 'object' && Object.keys(value).length === 0);
    }
};

global.CONFIG = {
    get: function (key) {
        if (key === 'defaultPageSize') return 10;
        if (key === 'nodeId') {
            return 'nodeA';
        }
        return undefined;
    }
};

global.ENUMS = {
    CronJobState: {
        CREATED: { key: 'CREATED' }
    }
};

class NodicsError extends Error {
    constructor(code, message, fallbackCode) {
        if (code instanceof Error) {
            super(message || code.message);
            this.code = fallbackCode || code.code;
        } else {
            super(message || code);
            this.code = code;
        }
    }
}

class CronJobError extends NodicsError {}

function FakeCronJob(definition) {
    fakeJobs.push(this);
    this.definition = definition;
    this.active = false;
    this.paused = false;
    this.running = false;
    this.validateCalled = false;
    this.initCalled = false;
    this.authToken = undefined;
    this.jobPool = undefined;
    this.validate = function () {
        this.validateCalled = true;
    };
    this.init = function () {
        this.initCalled = true;
    };
    this.setAuthToken = function (authToken) {
        this.authToken = authToken;
    };
    this.setJobPool = function (jobPool) {
        this.jobPool = jobPool;
    };
    this.runOnce = function () { this.manualRuns = (this.manualRuns || 0) + 1; };
    this.getDefinition = function () {
        return this.definition;
    };
    this.isActive = function () {
        return this.active;
    };
    this.isRunning = function () {
        return this.running;
    };
    this.startJob = function () {
        this.active = true;
        this.paused = false;
        return Promise.resolve('started ' + this.definition.code);
    };
    this.stopJob = function () {
        this.active = false;
        return Promise.resolve('stopped ' + this.definition.code);
    };
    this.pauseJob = function () {
        this.paused = true;
        return Promise.resolve('paused ' + this.definition.code);
    };
    this.resumeJob = function () {
        this.paused = false;
        return Promise.resolve('resumed ' + this.definition.code);
    };
}

global.CLASSES = {
    CronJob: FakeCronJob,
    CronJobError,
    NodicsError
};

global.NODICS = {
    getActiveTenants: function () {
        return ['tenantA', 'tenantB'];
    },
    getInternalAuthToken: function (tenant) {
        return 'token-' + tenant;
    }
};

global.SERVICE = {
    DefaultIdentityGovernanceService: {
        getSystemAuthData: () => ({ isSystem: true, userGroups: ['system'], permissions: [] })
    },
    DefaultLoggerService: {
        createLogger: function () {
            return logger;
        }
    },
    DefaultPipelineService: {
        start: function () {
            return Promise.resolve(true);
        }
    },
    DefaultCronJobConfigurationService: {
        getDefaultQuery: function () {
            return {
                active: true
            };
        }
    }
};

global.SERVICE.DefaultCronJobRuntimeService =
    require('../src/service/cronjob/defaultCronJobRuntimeService');
global.SERVICE.DefaultCronJobRuntimeService.LOG = logger;

const cronJobService = require('../src/service/cronjob/defaultCronJobService');
global.SERVICE.DefaultCronJobService = cronJobService;

cronJobService.update = function (request) {
    updateCalls.push(request);
    return Promise.resolve({ code: "SUC_UPD_00000", result: { acknowledged: true, matchedCount: 1, modifiedCount: 1 } });
};

const tenantJobs = {
    tenantA: [
        {
            code: 'ownedJob', active: true,
            tenant: 'tenantA',
            runOnNode: 'nodeA',
            trigger: { expression: '* * * * * *' },
            jobDetail: {}
        },
        {
            code: 'remoteJob', active: true,
            tenant: 'tenantA',
            runOnNode: 'nodeB',
            trigger: { expression: '* * * * * *' },
            jobDetail: {}
        }
    ],
    tenantB: [
        {
            code: 'failoverJob', active: true,
            tenant: 'tenantB',
            runOnNode: 'nodeB',
            tempNode: 'nodeA',
            trigger: { expression: '* * * * * *' },
            jobDetail: {}
        }
    ]
};

cronJobService.get = function (request) {
    return Promise.resolve({
        code: "SUC_FIND_00000", result: (tenantJobs[request.tenant] || []).map(job => Object.assign({}, job))
    });
};

(async function run() {
    updateCalls.length = 0;
    fakeJobs.length = 0;
    global.SERVICE.DefaultCronJobRuntimeService.jobPool = {};

    const allJobsResult = await cronJobService.createAllJobs(['tenantA', 'tenantB']);

    assert.strictEqual(allJobsResult.code, 'SUC_JOB_00001', 'all-job creation should report partial success when a remote-owned job is skipped');
    assert.strictEqual(allJobsResult.result.length, 2, 'all-job creation should create local and temporary failover jobs');
    assert.strictEqual(allJobsResult.failed.length, 1, 'all-job creation should fail closed for jobs owned by another node');
    assert.deepStrictEqual(fakeJobs.map(job => job.definition.code), ['ownedJob', 'failoverJob'], 'container should instantiate only jobs owned by this node or tempNode');
    assert.deepStrictEqual(updateCalls.map(call => call.query.code), ['ownedJob', 'failoverJob'], 'container should persist CREATED state for instantiated jobs');
    assert.strictEqual(fakeJobs[0].authToken, 'token-tenantA', 'container should inject tenant internal auth token into runtime job');
    assert.strictEqual(fakeJobs[1].authToken, 'token-tenantB', 'container should inject failover tenant internal auth token into runtime job');
    assert(updateCalls.every(call => call.authData.isSystem === true), 'runtime bookkeeping uses canonical internal identity');
    const runtime = global.SERVICE.DefaultCronJobRuntimeService;
    const writes = updateCalls.length;
    await assert.rejects(runtime.persistRuntimeState({ getDefinition: () => tenantJobs.tenantA[0] }, { state: 'ACTIVE' }));
    await assert.rejects(runtime.persistRuntimeState(fakeJobs[0], { active: true }));
    await assert.rejects(runtime.persistRuntimeState(fakeJobs[0], { jobDetail: { external: '/unsafe' } }));
    await assert.rejects(runtime.persistRuntimeState(fakeJobs[0], { '$set': { state: 'ACTIVE' } }));
    const originalTenant = fakeJobs[0].definition.tenant;
    fakeJobs[0].definition.tenant = 'tenantB';
    await assert.rejects(runtime.persistRuntimeState(fakeJobs[0], { state: 'ACTIVE' }));
    fakeJobs[0].definition.tenant = originalTenant;
    assert.strictEqual(updateCalls.length, writes, 'forged wrappers, tenant changes and definition mutations never reach persistence');
    const statePatch = { state: 'STOPED', log: ['completed'] };
    await runtime.persistRuntimeState(fakeJobs[0], statePatch);
    statePatch.log.push('changed');
    assert.deepStrictEqual(updateCalls.at(-1).model.log, ['completed'], 'caller cannot mutate a submitted state update');
    assert.deepStrictEqual(updateCalls.at(-1).query, { code: 'ownedJob', runOnNode: 'nodeA' });
    const originalUpdate = cronJobService.update;
    for (const acknowledgement of [
        { code: 'SUC_SAVE_00000', result: { acknowledged: true, matchedCount: 1, modifiedCount: 1 } },
        { code: 'SUC_UPD_00000', result: { acknowledged: true, matchedCount: 1, modifiedCount: 1, writeConcernError: { code: 64 } } },
        { code: 'SUC_SYS_00000', result: { matchedCount: 0 } },
        { code: 'SUC_SYS_00000', result: { matchedCount: 2 } },
        { code: 'SUC_SYS_00000', result: { matchedCount: 1, acknowledged: false } },
        { code: 'ERR_SYS_00000', result: { matchedCount: 1 } },
        { code: 'SUC_SYS_00000', result: { matchedCount: 1, error: true } }
    ]) {
        cronJobService.update = async () => acknowledgement;
        await assert.rejects(runtime.persistRuntimeState(fakeJobs[0], { state: 'STOPED' }));
    }
    cronJobService.update = originalUpdate;

    assert.strictEqual(cronJobService.getCronJobContainer(), cronJobService.getCronJobRuntimeService(),
        'legacy container accessor should resolve the runtime service');
    let startResult = await cronJobService.getCronJobRuntimeService().startJobs('tenantA', ['ownedJob']);
    assert.strictEqual(startResult.code, 'SUC_JOB_00000', 'startJobs should succeed for created jobs');
    assert.strictEqual(fakeJobs[0].active, true, 'startJobs should activate the runtime job');

    let manualRunResult = await cronJobService.getCronJobRuntimeService().runJobs({
        tenant: 'tenantA',
        definitions: [Object.assign({}, tenantJobs.tenantA[0])]
    });
    assert.strictEqual(manualRunResult.result.length, 1, 'manual run should succeed for an active tenant-owned job');
    assert.strictEqual(manualRunResult.failed.length, 0, 'manual run should not record failures for an active tenant-owned job');
    assert.strictEqual(fakeJobs[0].paused, false, 'manual run preserves the active timer state');
    assert.strictEqual(fakeJobs[0].manualRuns, 1, 'manual run uses the original pooled wrapper');
    assert.strictEqual(fakeJobs.length, 2, 'manual run creates no temporary wrapper');

    let pauseResult = await cronJobService.getCronJobRuntimeService().pauseJobs('tenantA', ['ownedJob']);
    assert.strictEqual(pauseResult.code, 'SUC_JOB_00000', 'pauseJobs should succeed for created jobs');
    assert.strictEqual(fakeJobs[0].paused, true, 'pauseJobs should pause the runtime job');

    let resumeResult = await cronJobService.getCronJobRuntimeService().resumeJobs('tenantA', ['ownedJob']);
    assert.strictEqual(resumeResult.code, 'SUC_JOB_00000', 'resumeJobs should succeed for created jobs');
    assert.strictEqual(fakeJobs[0].paused, false, 'resumeJobs should resume the runtime job');

    let stopResult = await cronJobService.getCronJobRuntimeService().stopJobs('tenantA', ['ownedJob']);
    assert.strictEqual(stopResult.code, 'SUC_JOB_00000', 'stopJobs should succeed for created jobs');
    assert.strictEqual(fakeJobs[0].active, false, 'stopJobs should deactivate the runtime job');

    let missingStart = await cronJobService.getCronJobRuntimeService().startJobs('tenantA', ['missingJob']);
    assert.strictEqual(missingStart.code, 'SUC_JOB_00000', 'missing job lifecycle should remain idempotent and non-fatal');
    assert(missingStart.result[0].includes('not available'), 'missing job lifecycle should explain the missing runtime job');

    const originalStartJobs = global.SERVICE.DefaultCronJobRuntimeService.startJobs;
    global.SERVICE.DefaultCronJobRuntimeService.startJobs = function () {
        return Promise.resolve({ customized: true });
    };
    assert.deepStrictEqual(await cronJobService.startJob({ tenant: 'tenantA', jobCodes: [] }), {
        customized: true
    }, 'cronjob service should dispatch through the effective runtime service member');
    global.SERVICE.DefaultCronJobRuntimeService.startJobs = originalStartJobs;

    const down = require('../src/service/node/defaultCronJobNodeDownHandlerService');
    const up = require('../src/service/node/defaultCronJobNodeUpHandlerService');
    const node = {};
    const activeTenants = Object.freeze(['tenantA', 'tenantB']);
    global.NODICS.getActiveTenants = () => activeTenants;
    global.NODICS.getModule = () => ({ nms: { nodes: { nodeB: node } } });
    const config = global.CONFIG.get;
    global.CONFIG.get = key => key === 'defaultPageSize' ? 1 : config(key);
    const definition = (tenant, code) => ({ ...tenantJobs.tenantA[1], tenant, code, runOnNode: 'nodeB' });
    const rows = { tenantA: [definition('tenantA', 'shared'), definition('tenantA', 'tail')], tenantB: [definition('tenantB', 'shared')] };
    const reads = [];
    cronJobService.get = async ({ tenant, query, searchOptions }) => {
        const selector = query.$and?.[0] || query;
        assert.deepStrictEqual(selector, { active: true, runOnNode: 'nodeB' });
        assert.deepStrictEqual(searchOptions.sort, { code: 1 });
        const after = query.$and?.[1].code.$gt;
        reads.push([tenant, after]);
        return { code: "SUC_FIND_00000", result: rows[tenant].filter(row => !after || row.code > after).slice(0, searchOptions.pageSize) };
    };
    const pipeline = (fn, request) => new Promise((resolve, reject) => fn(request, {}, {
        nextSuccess: (_request, response) => resolve(response), error: (_request, _response, error) => reject(error)
    }));
    const nodeEvent = { moduleName: 'cronjob', remoteNode: 'nodeB' };
    const take = () => pipeline(down.handleResponsibilities.bind(down), nodeEvent);
    // No concurrent takeover or manual run may dispatch while the shared CREATED write is uncertain.
    let settle, started;
    const waiting = new Promise(resolve => { started = resolve; });
    const write = cronJobService.update;
    let creates = 0;
    cronJobService.update = request => {
        if (request.query.code !== 'shared') return write(request);
        creates++;
        started();
        return new Promise(resolve => { settle = resolve; });
    };
    const first = take();
    await waiting;
    const sameCreate = runtime.createJob('token-tenantA', { ...rows.tenantA[0], tempNode: 'nodeA' });
    const manual = runtime.runJob('token-tenantA', { ...rows.tenantA[0], tempNode: 'nodeA' });
    const pending = fakeJobs.at(-1);
    assert.strictEqual(runtime.jobPool.tenantA.shared, undefined);
    assert.strictEqual(pending.active, false);
    const refusals = [first, sameCreate, manual].map(operation => assert.rejects(operation));
    settle({ code: 'SUC_SYS_00000', result: { acknowledged: false, matchedCount: 1 } });
    await Promise.all(refusals);
    assert.strictEqual(creates, 1);
    assert.strictEqual(pending.manualRuns || 0, 0);
    assert.strictEqual(runtime.jobPool.tenantA.shared, undefined);
    assert.strictEqual(node.remoteData.tenantA, undefined);
    cronJobService.update = write;
    await take();
    assert.deepStrictEqual([...node.remoteData.tenantA], ['shared', 'tail']);
    assert.deepStrictEqual([...node.remoteData.tenantB], ['shared']);
    assert.ok(reads.some(([tenant, cursor]) => tenant === 'tenantA' && cursor === 'shared'));
    const original = runtime.jobPool.tenantA.shared, other = runtime.jobPool.tenantB.shared;
    assert.notStrictEqual(original, other);
    assert.strictEqual(original.authToken, 'token-tenantA');
    assert.strictEqual(other.authToken, 'token-tenantB');
    await take();
    assert.strictEqual(runtime.jobPool.tenantA.shared, original);
    assert.deepStrictEqual([...node.remoteData.tenantA], ['shared', 'tail']);
    assert.strictEqual(rows.tenantA[0].tempNode, undefined);
    const giveBack = () => pipeline(up.shutdownResponsibilities.bind(up), { ...nodeEvent, remoteData: node.remoteData });
    original.running = true;
    await assert.rejects(giveBack(), { code: 'ERR_JOB_00006' });
    assert.strictEqual(runtime.jobPool.tenantA.shared, original);
    original.running = false;
    // A retained name cannot remove a replacement now owned by the local node.
    node.remoteData.tenantA.push('ownedJob');
    await giveBack();
    await giveBack();
    assert.strictEqual(runtime.jobPool.tenantA.shared, undefined);
    assert.strictEqual(runtime.jobPool.tenantB.shared, undefined);
    assert.ok(runtime.jobPool.tenantA.ownedJob);
    assert.ok(runtime.jobPool.tenantB.failoverJob);
    rows.tenantB[0] = definition('foreignTenant', 'unrelated');
    await assert.rejects(take(), { code: 'ERR_JOB_00003' });
    assert.strictEqual(runtime.jobPool.foreignTenant, undefined);
    await assert.rejects(down.startTenantSpecificJobs('cronjob', 'unknown', activeTenants), { code: 'ERR_JOB_00003' });

    console.log('CronJob runtime service contract validated: startup, ownership, failover, lifecycle, customization');
})().catch((error) => {
    console.error(error);
    process.exit(1);
});
