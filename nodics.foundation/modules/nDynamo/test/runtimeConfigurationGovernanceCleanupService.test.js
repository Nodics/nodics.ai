/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module dynamo/test/runtimeConfigurationGovernanceCleanupService.test
 * @description Checks which configuration governance records can be cleaned up under the owner's retention rules.
 * @layer test
 * @owner dynamo
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const assert = require('assert');

global.CONFIG = {
    get: function () {
        return 'default';
    }
};

global.CLASSES = {
    NodicsError: class NodicsError extends Error {
        constructor(code, message) {
            super(message || code);
            this.code = code;
        }
    }
};

const oldDate = '2025-01-01T00:00:00.000Z';
const activationRequests = [
    {
        code: 'activationRequest_pending',
        configurationType: 'routerConfiguration',
        configurationCode: 'userRoute',
        moduleName: 'profile',
        approvalStatus: 'PENDING',
        status: 'REQUESTED',
        riskLevel: 'LOW',
        creationTime: oldDate
    },
    {
        code: 'activationRequest_highRisk',
        configurationType: 'schemaConfiguration',
        configurationCode: 'tenant',
        moduleName: 'profile',
        approvalStatus: 'APPROVED',
        status: 'ACTIVATED',
        riskLevel: 'HIGH',
        creationTime: oldDate,
        preview: {
            destructive: true
        }
    },
    {
        code: 'activationRequest_rejected',
        configurationType: 'routerConfiguration',
        configurationCode: 'orderRoute',
        moduleName: 'order',
        approvalStatus: 'REJECTED',
        status: 'REJECTED',
        riskLevel: 'LOW',
        creationTime: oldDate
    }
];

const activationLogs = [
    {
        code: 'activationLog_success',
        configurationType: 'routerConfiguration',
        configurationCode: 'orderRoute',
        moduleName: 'order',
        action: 'activate',
        status: 'SUCCESS',
        riskLevel: 'LOW',
        creationTime: oldDate
    },
    {
        code: 'activationLog_highRisk',
        configurationType: 'schemaConfiguration',
        configurationCode: 'tenant',
        moduleName: 'profile',
        action: 'activate',
        status: 'FAILED',
        riskLevel: 'HIGH',
        creationTime: oldDate
    }
];

let requestRemovePayload;
let logRemovePayload;
let auditEntry;
global.SERVICE = {
    DefaultConfigurationActivationRequestService: {
        get: function () {
            return Promise.resolve({
                code: 'SUC_FIND_00000', result: activationRequests
            });
        },
        remove: function (request) {
            requestRemovePayload = request;
            return Promise.resolve({
                code: 'SUC_DEL_00000', result: { acknowledged: true, deletedCount: request.codes.length }
            });
        }
    },
    DefaultConfigurationActivationLogService: {
        get: function () {
            return Promise.resolve({
                code: 'SUC_FIND_00000', result: activationLogs
            });
        },
        remove: function (request) {
            logRemovePayload = request;
            return Promise.resolve({
                code: 'SUC_DEL_00000', result: { acknowledged: true, deletedCount: request.codes.length }
            });
        }
    },
    DefaultRuntimeConfigurationAuditService: {
        recordActivation: function (entry) {
            auditEntry = entry;
            return Promise.resolve(true);
        },
        resolveRequestedBy: function (request) {
            return request.authData && request.authData.code;
        },
        resolveCorrelationId: function (request) {
            return request.correlationId;
        }
    }
};

const service = require('../src/service/audit/defaultRuntimeConfigurationGovernanceCleanupService');

service.previewCleanup({
    tenant: 'default',
    httpRequest: {
        body: {
            olderThanDays: 1
        }
    }
}).then(preview => {
    assert.strictEqual(preview.code, 'SUC_SYS_00000');
    assert.strictEqual(preview.metadata.dryRun, true);
    assert.strictEqual(preview.data.activationRequests.loaded, 3);
    assert.strictEqual(preview.data.activationRequests.eligible.length, 1);
    assert.strictEqual(preview.data.activationRequests.eligible[0].code, 'activationRequest_rejected');
    assert.strictEqual(preview.data.activationRequests.skipped.length, 2);
    assert(preview.data.activationRequests.skipped.some(record => record.skipReason === 'PENDING_REQUEST_PROTECTED'));
    assert(preview.data.activationRequests.skipped.some(record => record.skipReason === 'HIGH_RISK_PROTECTED'));
    assert.strictEqual(preview.data.activationLogs.eligible.length, 1);
    assert.strictEqual(preview.data.activationLogs.skipped.length, 1);
    assert.strictEqual(requestRemovePayload, undefined);
    assert.strictEqual(logRemovePayload, undefined);

    return service.cleanup({
        tenant: 'default',
        httpRequest: {
            body: {
                olderThanDays: 1
            }
        }
    });
}).then(unconfirmed => {
    assert.strictEqual(unconfirmed.metadata.requiresConfirmation, true);
    assert.strictEqual(requestRemovePayload, undefined);
    assert.strictEqual(logRemovePayload, undefined);

    return service.cleanup({
        tenant: 'default',
        authData: {
            code: 'admin'
        },
        correlationId: 'cleanup-correlation',
        httpRequest: {
            body: {
                olderThanDays: 1,
                dryRun: false,
                confirmCleanup: true
            }
        }
    });
}).then(async cleanup => {
    assert.strictEqual(cleanup.code, 'SUC_SYS_00000');
    assert.strictEqual(cleanup.metadata.dryRun, false);
    assert.deepStrictEqual(requestRemovePayload.codes, ['activationRequest_rejected']);
    assert.deepStrictEqual(logRemovePayload.codes, ['activationLog_success']);
    assert.strictEqual(cleanup.data.result.activationRequests.removed, 1);
    assert.strictEqual(cleanup.data.result.activationLogs.removed, 1);
    assert.strictEqual(auditEntry.configurationType, 'runtimeGovernanceCleanup');
    assert.strictEqual(auditEntry.action, 'cleanup');
    assert.strictEqual(auditEntry.status, 'SUCCESS');
    assert.strictEqual(auditEntry.requestedBy, 'admin');
    assert.strictEqual(auditEntry.correlationId, 'cleanup-correlation');
    assert.deepStrictEqual(requestRemovePayload.query.$or[0].approvalStatus, { $eq: 'REJECTED' });
    assert.deepStrictEqual(requestRemovePayload.query.$or[0]['preview.destructive'], { $eq: null });
    assert.deepStrictEqual(logRemovePayload.authData, { code: 'admin' });
    assert.equal(service.getSkipReason(activationRequests[0], { allowPending: 'false' }, 'request'), 'PENDING_REQUEST_PROTECTED');
    assert.equal(service.getSkipReason(activationLogs[1], { allowHighRisk: 'false' }, 'log'), 'HIGH_RISK_PROTECTED');
    const owner = SERVICE.DefaultConfigurationActivationRequestService;
    const cleanupRequest = { tenant: 'default', runtimeGovernanceCleanup: {
        target: 'requests', dryRun: false, confirmCleanup: true, projection: { code: 1 }
    } };
    for (const receipt of [
        { code: 'SUC_UPD_00000', result: { acknowledged: true, deletedCount: 1 } },
        { code: 'SUC_DEL_00000', result: { acknowledged: false, deletedCount: 1 } },
        { code: 'SUC_DEL_00000', result: { acknowledged: true, deletedCount: 0 } },
        { code: 'SUC_DEL_00000', result: { acknowledged: true, deletedCount: 1, writeConcernError: {} } }
    ]) {
        owner.remove = async () => receipt;
        await assert.rejects(() => service.cleanup(cleanupRequest), /not fully confirmed/);
        assert.equal(auditEntry.status, 'FAILED');
    }
    owner.get = async () => ({ code: 'SUC_UPD_00000', result: activationRequests });
    await assert.rejects(() => service.cleanup(cleanupRequest), /page was not confirmed/);
    owner.get = async () => ({ code: 'SUC_FIND_00000', result: [{ code: 'foreign', tenant: 'different' }] });
    await assert.rejects(() => service.cleanup(cleanupRequest), /page was not confirmed/);
    const calls = [];
    owner.get = async request => {
        calls.push(request);
        const { pageSize, pageNumber } = request.searchOptions;
        return { code: 'SUC_FIND_00000', result: activationRequests.slice(pageSize * (pageNumber - 1), pageSize * pageNumber) };
    };
    const window = await service.loadActivationRequests({ ...cleanupRequest, runtimeGovernanceCleanup: { limit: 2, skip: 1, projection: { code: 1 } } });
    assert.deepStrictEqual(window, activationRequests.slice(1));
    assert.deepStrictEqual(calls.map(call => call.searchOptions.pageNumber), [1, 2]);
    assert(calls.every(call => call.options.skipItemCache && !call.searchOptions.projection));
    console.log('Runtime configuration governance cleanup service validated');
}).catch(error => {
    console.error(error);
    process.exit(1);
});
