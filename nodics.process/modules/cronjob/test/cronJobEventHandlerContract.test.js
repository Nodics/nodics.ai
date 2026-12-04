/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.process/modules/cronjob/test/cronJobEventHandlerContract.test
 * @description Validates cronjob event-handler jobs build internal NEMS requests, update execution state, and persist optional job logs.
 * @layer test
 * @owner cronjob
 * @override Project modules may add event-job variants while preserving this NEMS processing and log contract.
 */

const assert = require('assert');

const buildRequests = [];
const fetchRequests = [];
const savedJobs = [];
const savedLogs = [];
const logger = {
    debug: function () {},
    info: function () {},
    warn: function () {},
    error: function () {}
};

global.CONFIG = {
    get: function (key) {
        if (key === 'nodeId') {
            return 'nodeA';
        }
        if (key === 'nemsModuleName') {
            return 'nems';
        }
        return undefined;
    }
};

global.ENUMS = {
    CronJobStatus: {
        SUCCESS: { key: 'SUCCESS' },
        ERROR: { key: 'ERROR' }
    },
    CronJobState: {}
};

global.CLASSES = {
    NodicsError: class NodicsError extends Error {
        constructor(code, message) {
            super(message || code);
            this.code = message ? code : undefined;
        }

        toJson() {
            return {
                code: this.code,
                message: this.message
            };
        }
    }
};

global.NODICS = {
    getInternalAuthToken: function (tenant) {
        return 'token-' + tenant;
    }
};

let shouldFetchFail = false;

global.SERVICE = {
    DefaultModuleService: {
        isModuleEndpointAvailable: ({ moduleName }) => moduleName === 'nems',
        buildInternalAuthorizationHeader: require('../../../../nodics.foundation/modules/nService/src/service/module/defaultModuleService').buildInternalAuthorizationHeader,
        buildRequest: function (request) {
            buildRequests.push(request);
            return Object.assign({ built: true }, request);
        },
        fetch: function (request) {
            fetchRequests.push(request);
            if (shouldFetchFail) {
                return Promise.reject(new Error('nems failed'));
            }
            return Promise.resolve({
                code: 'SUC_NEMS_00000',
                result: ['processed']
            });
        }
    },
    DefaultCronJobService: {
        save: function (request) {
            savedJobs.push(request);
            return Promise.resolve({ result: request.model });
        }
    },
    DefaultCronJobLogService: {
        save: function (request) {
            savedLogs.push(request);
            return Promise.resolve({ result: request.model });
        }
    }
};

const eventHandlerJobService = require('../src/service/event/defaultEventHandlerJobService');
eventHandlerJobService.LOG = logger;

(async function run() {
    let definition = {
        code: 'eventProcessor',
        tenant: 'tenantA',
        targetNodeId: 'nodeB',
        logResult: true
    };

    let url = eventHandlerJobService.prepareURL(definition);
    assert.strictEqual(url.connectionType, 'node', 'target node should force node connection');
    assert.strictEqual(url.nodeId, 'nodeB', 'target node should be used in module request');
    assert.strictEqual(url.moduleName, 'nems', 'event handler should call the configured NEMS module');
    assert.strictEqual(url.apiName, '/event/process', 'event handler should target event processing API');
    assert.strictEqual(url.header.Authorization, 'Bearer token-tenantA', 'event handler should use tenant internal auth token');
    assert.deepStrictEqual(url.secureTransport, { required: true });
    assert.strictEqual(url.followRedirects, false);

    const cron = require('../src/service/trigger/defaultCronJobTriggerHandlerService');
    const internal = {module:'nems',uri:'/owned/run',method:'POST',body:{scope:'selected'}};
    const selected = cron.prepareInternalURL({ tenant:'tenantA', jobDetail:{internal} });
    assert.deepStrictEqual(selected.secureTransport,{required:true}); assert.strictEqual(selected.followRedirects,false);
    assert.strictEqual(selected.header.Authorization, 'Bearer token-tenantA');
    const previousCount = buildRequests.length;
    SERVICE.DefaultModuleService.isModuleEndpointAvailable = () => false;
    assert.throws(() => eventHandlerJobService.prepareURL(definition));
    assert.throws(() => cron.prepareInternalURL({tenant:'tenantA',jobDetail:{internal}}));
    assert.strictEqual(buildRequests.length,previousCount); assert.strictEqual(fetchRequests.length,0);
    SERVICE.DefaultModuleService.isModuleEndpointAvailable = ({moduleName}) => moduleName === 'nems';
    let success = await eventHandlerJobService.triggerEventHandlerJob(definition, {});
    assert.strictEqual(success.code, 'SUC_JOB_00000', 'successful NEMS processing should resolve as job success envelope');
    assert.equal(definition.lastResult, undefined);
    assert.equal(definition.state, undefined);
    assert.deepEqual(savedJobs, []);
    assert.deepEqual(savedLogs, []);
    shouldFetchFail = true;
    definition = {
        code: 'eventProcessorFailure',
        tenant: 'tenantA',
        logResult: true
    };

    await assert.rejects(eventHandlerJobService.runJob({ definition, job: {} }), /nems failed/);
    assert.equal(definition.state, undefined);
    assert.deepEqual(savedJobs, []);
    assert.deepEqual(savedLogs, []);
    assert.strictEqual(fetchRequests[1].connectionType, 'abstract', 'missing target node should use abstract module connection');

    SERVICE.DefaultModuleService.fetch = async () => ({ code: 'ERR_SYS_00000' });
    await assert.rejects(eventHandlerJobService.runJob(definition), /did not confirm/);
    console.log('Cron event target follows receiver acknowledgement and scheduler-owned bookkeeping');
})().catch((error) => {
    console.error(error);
    process.exit(1);
});
