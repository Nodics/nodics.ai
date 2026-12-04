/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const assert = require('assert');

/**
 * @module nodics.process/modules/cronjob/test/cronJobServiceLifecycleContract.test
 * @description Validates cronjob service delegation to the runtime service for
 * create, update, run, start, stop, remove, pause, and resume operations.
 * @layer test
 * @owner cronjob
 * @override Project modules may add service lifecycle tests for custom scheduler behavior while preserving this base service-container contract.
 */

const runtimeCalls = [];
global.CONFIG = { get: key => key === 'defaultPageSize' ? 20 : undefined };
global.CLASSES = { NodicsError: class extends Error { constructor(code, message) { super(message); this.code = code; } } };

const cronJobRuntimeService = {
    createJobs: function (input) {
        runtimeCalls.push({ operation: 'createJobs', input });
        return Promise.resolve({ result: ['created'], failed: [] });
    },
    updateJobs: function (input) {
        runtimeCalls.push({ operation: 'updateJobs', input });
        return Promise.resolve({ result: ['updated'], failed: [] });
    },
    runJobs: function (input) {
        runtimeCalls.push({ operation: 'runJobs', input });
        return Promise.resolve({ result: ['ran'], failed: [] });
    },
    startJobs: function (tenant, jobCodes) {
        runtimeCalls.push({ operation: 'startJobs', tenant, jobCodes });
        return Promise.resolve({ result: ['started'], failed: [] });
    },
    stopJobs: function (tenant, jobCodes) {
        runtimeCalls.push({ operation: 'stopJobs', tenant, jobCodes });
        return Promise.resolve({ result: ['stopped'], failed: [] });
    },
    removeJobs: function (tenant, jobCodes) {
        runtimeCalls.push({ operation: 'removeJobs', tenant, jobCodes });
        return Promise.resolve({ result: ['removed'], failed: [] });
    },
    pauseJobs: function (tenant, jobCodes) {
        runtimeCalls.push({ operation: 'pauseJobs', tenant, jobCodes });
        return Promise.resolve({ result: ['paused'], failed: [] });
    },
    resumeJobs: function (tenant, jobCodes) {
        runtimeCalls.push({ operation: 'resumeJobs', tenant, jobCodes });
        return Promise.resolve({ result: ['resumed'], failed: [] });
    }
};

global.NODICS = {
    getActiveTenants: function () {
        return ['tenantA'];
    }
};

global.SERVICE = {
    DefaultCronJobRuntimeService: cronJobRuntimeService,
    DefaultCronJobConfigurationService: {
        getDefaultQuery: function () {
            return { active: true };
        }
    }
};

const service = require('../src/service/cronjob/defaultCronJobService');

const getCalls = [];
service.get = function (request) {
    getCalls.push(request);
    const jobs = [
        { code: 'jobA', active: true, trigger: { expression: '* * * * * *' } },
        { code: 'jobB', active: true, tenant: 'tenantA', trigger: { expression: '* * * * * *' } }
    ];
    const result = jobs.filter(job => !request.query.code || request.query.code === job.code);
    return Promise.resolve({ code: 'SUC_FIND_00000', result, count: result.length });
};
global.SERVICE.DefaultCronJobService = service;

async function assertLifecycleCall(operation, expectedContainerOperation) {
    runtimeCalls.length = 0;
    await service[operation]({
        tenant: 'tenantA',
        jobCodes: ['jobA', 'jobB']
    });

    assert.strictEqual(runtimeCalls.length, 1, `${operation} should call runtime service once`);
    assert.strictEqual(runtimeCalls[0].operation, expectedContainerOperation);
    assert.strictEqual(runtimeCalls[0].tenant, 'tenantA');
    assert.deepStrictEqual(runtimeCalls[0].jobCodes, ['jobA', 'jobB']);
}

(async function run() {
    const jobs = await service.getTenantsJobs({ query: { active: true } }, ['tenantA']);
    assert.strictEqual(jobs.length, 2, 'getTenantsJobs should return tenant jobs');
    assert.strictEqual(jobs[0].tenant, 'tenantA', 'getTenantsJobs should default missing job tenant from request tenant');
    assert.strictEqual(jobs[1].tenant, 'tenantA', 'explicit stored placement must agree with the requested tenant');
    await assert.rejects(service.getTenantsJobs({}, ['unrelated']), { code: 'ERR_JOB_00003' });
    assert.deepStrictEqual(getCalls[0].query, { active: true });

    runtimeCalls.length = 0;
    const createResult = await service.createJob({ tenant: 'tenantA', query: { code: 'jobA' } });
    assert.strictEqual(createResult.code, 'SUC_JOB_00000');
    assert.strictEqual(runtimeCalls[0].operation, 'createJobs');
    assert.strictEqual(runtimeCalls[0].input.tenant, 'tenantA');
    assert.strictEqual(runtimeCalls[0].input.definitions.length, 1);

    runtimeCalls.length = 0;
    await service.updateJob({ tenant: 'tenantA', query: { code: 'jobA' } });
    assert.strictEqual(runtimeCalls[0].operation, 'updateJobs');

    runtimeCalls.length = 0;
    await service.runJob({ tenant: 'tenantA', query: { code: 'jobA' } });
    assert.strictEqual(runtimeCalls[0].operation, 'runJobs');

    await assertLifecycleCall('startJob', 'startJobs');
    await assertLifecycleCall('stopJob', 'stopJobs');
    await assertLifecycleCall('removeJob', 'removeJobs');
    await assertLifecycleCall('pauseJob', 'pauseJobs');
    await assertLifecycleCall('resumeJob', 'resumeJobs');

    console.log('CronJob service lifecycle contract validated');
})().catch((error) => {
    console.error(error);
    process.exit(1);
});
