/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module dynamo/test/runtimeConfigurationRollbackService.test
 * @description Checks that rollback uses the approved source configuration and retains the result for recovery.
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

let savedModels = [];
let schemaActivationRequests = [];
let routerActivationRequests = [];
let auditEntries = [];

global.SERVICE = {
    DefaultConfigurationActivationLogService: {
        get: function (request) {
            if (request.query.code === 'schemaAudit') {
                return Promise.resolve({
                    code: 'SUC_FIND_00000', result: [{
                        code: 'schemaAudit',
                        configurationType: 'schemaConfiguration',
                        configurationCode: 'tenant',
                        moduleName: 'profile',
                        nextSnapshot: {
                            code: 'tenant',
                            moduleName: 'profile',
                            definition: {
                                code: {
                                    type: 'string'
                                },
                                displayName: {
                                    type: 'string'
                                }
                            }
                        },
                        previousSnapshot: {
                            code: 'tenant',
                            moduleName: 'profile',
                            definition: {
                                code: {
                                    type: 'string'
                                }
                            }
                        }
                    }]
                });
            }
            return Promise.resolve({
                code: 'SUC_FIND_00000', result: [{
                    code: 'routerAudit',
                    configurationType: 'routerConfiguration',
                    configurationCode: 'runtimeUser',
                    moduleName: 'profile',
                    nextSnapshot: {
                        code: 'runtimeUser',
                        moduleName: 'profile',
                        groupName: 'users',
                        key: '/new/users/:id',
                        method: 'GET',
                        controller: 'RuntimeUserController',
                        operation: 'getUser'
                    },
                    previousSnapshot: {
                        code: 'runtimeUser',
                        moduleName: 'profile',
                        groupName: 'users',
                        key: '/old/users/:id',
                        method: 'GET',
                        controller: 'OldUserController',
                        operation: 'getUser'
                    }
                }]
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
    DefaultSchemaConfigurationService: {
        save: function (request) {
            savedModels.push(request.model);
            return Promise.resolve({
                code: 'SUC_SAVE_00000', result: request.model
            });
        },
        handleSchemaUpdate: function (request, schemas) {
            schemaActivationRequests.push({
                request: request,
                schemas: schemas
            });
            return Promise.resolve('Updated all schemas');
        }
    },
    DefaultRouterConfigurationService: {
        save: function (request) {
            savedModels.push(request.model);
            return Promise.resolve({
                code: 'SUC_SAVE_00000', result: request.model
            });
        },
        registerRoutersFromDatabase: function (request) {
            routerActivationRequests.push(request);
            return Promise.resolve({
                message: 'Routers successfully activated', count: 1
            });
        }
    }
};

const service = require('../src/service/audit/defaultRuntimeConfigurationRollbackService');

service.rollbackActivation({
    tenant: 'default',
    activationCode: 'schemaAudit',
    authData: {
        code: 'admin'
    },
    correlationId: 'schema-rollback'
}).then(async success => {
    assert.strictEqual(success.code, 'SUC_SYS_00000');
    assert.strictEqual(savedModels.length, 1);
    assert.strictEqual(savedModels[0].code, 'tenant');
    assert.strictEqual(savedModels[0].moduleName, 'profile');
    assert.strictEqual(savedModels[0].definition.displayName, undefined);
    assert.deepStrictEqual(schemaActivationRequests[0].schemas, ['tenant']);
    assert.strictEqual(auditEntries[0].action, 'rollback');
    assert.strictEqual(auditEntries[0].status, 'SUCCESS');
    assert.strictEqual(auditEntries[0].nextSnapshot.controller, undefined);

    savedModels = [];
    auditEntries = [];
    return service.rollbackActivation({
        tenant: 'default',
        activationCode: 'routerAudit',
        authData: {
            code: 'admin'
        },
        correlationId: 'router-rollback'
    });
}).then(async success => {
    assert.strictEqual(success.code, 'SUC_SYS_00000');
    assert.strictEqual(savedModels.length, 1);
    assert.strictEqual(savedModels[0].code, 'runtimeUser');
    assert.strictEqual(savedModels[0].controller, 'OldUserController');
    assert.strictEqual(routerActivationRequests.length, 1);
    assert.strictEqual(routerActivationRequests[0].query.code, 'runtimeUser');
    assert.strictEqual(auditEntries[0].action, 'rollback');
    assert.strictEqual(auditEntries[0].previousSnapshot.controller, 'RuntimeUserController');
    assert.strictEqual(auditEntries[0].nextSnapshot.controller, 'OldUserController');
    const request = { tenant: 'default', activationCode: 'routerAudit' };
    const owner = SERVICE.DefaultConfigurationActivationLogService;
    const actual = await owner.get({ query: { code: 'routerAudit' } });
    const row = actual.result[0];
    for (const failed of [
        { code: 'SUC_UPD_00000', result: [row] },
        { ...actual, total: 2 }, { ...actual, result: [{ ...row, tenant: 'other' }] },
        { ...actual, result: [{ ...row, code: 'other' }] }
    ]) {
        owner.get = async () => failed;
        await assert.rejects(() => service.rollbackActivation(request), /not confirmed/);
    }
    for (const changed of [{ code: 'wrong' }, { moduleName: 'different' }, { tenant: 'other' }]) {
        owner.get = async () => ({ ...actual, result: [{ ...row, previousSnapshot: { ...row.previousSnapshot, ...changed } }] });
        await assert.rejects(() => service.rollbackActivation(request), /original activation scope/);
    }
    owner.get = async () => actual;
    SERVICE.DefaultRouterConfigurationService.save = async req => ({
        code: 'SUC_SAVE_00000', result: { ...req.model, controller: 'DifferentController' }
    });
    await assert.rejects(() => service.rollbackActivation(request), /save was not confirmed/);
    assert.equal(routerActivationRequests.length, 1);
    assert.equal(auditEntries.at(-1).status, 'FAILED');
    SERVICE.DefaultRouterConfigurationService.save = async req => ({ code: 'SUC_SAVE_00000', result: req.model });
    for (const reply of [{ code: 'ERR_SYS_00001', count: 1 }, { count: 0 }, { count: 2 }, { failed: true, count: 1 }]) {
        SERVICE.DefaultRouterConfigurationService.registerRoutersFromDatabase = async () => reply;
        const before = auditEntries.length;
        await assert.rejects(() => service.rollbackActivation(request), /Router activation was not confirmed/);
        assert.equal(auditEntries.length, before + 1);
        assert.equal(auditEntries.at(-1).status, 'FAILED');
    }
    console.log('Runtime configuration rollback service validated');
}).catch(error => {
    console.error(error);
    process.exit(1);
});
