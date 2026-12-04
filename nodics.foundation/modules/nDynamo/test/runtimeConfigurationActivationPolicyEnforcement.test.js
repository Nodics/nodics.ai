/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module dynamo/test/runtimeConfigurationActivationPolicyEnforcement.test
 * @description Verifies that runtime configuration activation enforces the approved policy before applying a change.
 * @layer test
 * @owner dynamo
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const assert = require('assert');

global.CONFIG = {
    get: function (name) {
        if (name === 'defaultPageSize') return 10;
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

let rawRouters = {
    profile: {
        users: {
            runtimeUser: {
                code: 'runtimeUser',
                moduleName: 'profile',
                groupName: 'users',
                key: '/old/users/:id',
                method: 'GET',
                controller: 'OldUserController',
                operation: 'getUser'
            }
        }
    }
};
let registeredRouters = [];
let auditEntries = [];

global.SERVICE = {
    DefaultIdentityGovernanceService: { getSystemAuthData: function () { return { isSystem: true }; } },
    DefaultConfigurationActivationRequestService: {
        get: function () {
            return Promise.resolve({ code: 'SUC_FIND_00000', result: [{
                code: 'approved-router-request', configurationType: 'routerConfiguration', configurationCode: 'runtimeUser',
                requestedBy: 'requester', approvedBy: 'change-manager', approvalReason: 'Approved change ticket',
                approvalStatus: 'APPROVED', status: 'ACTIVATING', revision: 2, activatedBy: 'operator'
            }] });
        }
    },
    DefaultRuntimeConfigurationActivationPolicyService: require('../src/service/audit/defaultRuntimeConfigurationActivationPolicyService'),
    DefaultRuntimeConfigurationPreviewService: {
        previewActivation: function () {
            return Promise.resolve({
                data: {
                    destructive: true,
                    warnings: ['route method will change'],
                    changedPaths: ['method']
                }
            });
        }
    },
    DefaultRuntimeConfigurationAuditService: {
        recordActivation: function (entry) {
            auditEntries.push(entry);
            return Promise.resolve(true);
        },
        resolveRequestedBy: function (request) {
            return request.authData && request.authData.code;
        },
        resolveCorrelationId: function (request) {
            return request.correlationId;
        }
    },
    DefaultRouterConfigurationService: {
        getRawRouters: function () {
            return rawRouters;
        },
        setRawRouters: function (routers) {
            rawRouters = routers;
        }
    },
    DefaultFilesLoaderService: {
        mergeRuntimeRouterFiles: function (frameworkFile, runtimeFile) {
            return Object.assign({}, frameworkFile, runtimeFile);
        }
    },
    DefaultRouterService: {
        registerRouter: function (routers) {
            registeredRouters.push(routers);
            return Promise.resolve(true);
        }
    }
};

const routerService = require('../src/service/router/defaultRouterConfigurationService');
routerService.get = function () {
    return Promise.resolve({
        code: 'SUC_FIND_00000', count: 1,
        result: [{
            code: 'runtimeUser',
            moduleName: 'profile',
            groupName: 'users',
            key: '/new/users/:id',
            method: 'POST',
            controller: 'RuntimeUserController',
            operation: 'saveUser'
        }]
    });
};

routerService.registerRoutersFromDatabase({
    tenant: 'default',
    authData: {
        code: 'admin'
    },
    correlationId: 'blocked-router'
}).then(() => {
    throw new Error('Destructive router activation without approval should fail');
}).catch(error => {
    assert.strictEqual(error.code, 'ERR_SYS_00002');
    assert.strictEqual(registeredRouters.length, 0);
    assert.strictEqual(auditEntries.length, 1);
    assert.strictEqual(auditEntries[0].status, 'FAILED');
    assert.strictEqual(auditEntries[0].approvalStatus, 'REQUIRED');
    assert.strictEqual(auditEntries[0].riskLevel, 'HIGH');

    auditEntries = [];
    return routerService.registerRoutersFromDatabase({
        tenant: 'default',
        authData: { code: 'operator' },
        runtimeActivationSource: 'approvedRequest',
        trustedRuntimeActivation: true,
        activationRevision: 2,
        activationRequestCode: 'approved-router-request',
        activationApproval: {
            approved: true,
            approvedBy: 'spoofed-approver',
            activationRequestCode: 'approved-router-request',
            approvalReason: 'Approved change ticket'
        },
        correlationId: 'approved-router'
    });
}).then(success => {
    assert.strictEqual(success.message, 'Routers successfully activated');
    assert.strictEqual(registeredRouters.length, 1);
    assert.strictEqual(auditEntries.length, 1);
    assert.strictEqual(auditEntries[0].approvalStatus, 'APPROVED');
    assert.strictEqual(auditEntries[0].approvedBy, 'change-manager');
    assert.strictEqual(auditEntries[0].riskLevel, 'HIGH');
    assert.deepStrictEqual(auditEntries[0].warnings, ['route method will change']);
    console.log('Runtime configuration activation policy enforcement validated');
}).catch(error => {
    console.error(error);
    process.exit(1);
});
