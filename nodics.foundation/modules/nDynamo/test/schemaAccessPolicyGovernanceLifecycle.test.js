/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module dynamo/test/schemaAccessPolicyGovernanceLifecycle.test
 * @description Tests authoring, preview and governed activation for a schema access policy.
 * @layer test
 * @owner dynamo
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const assert = require('assert');

global.CONFIG = {
    get: function (key) {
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

let policies = {
    productCostPolicy: {
        code: 'productCostPolicy',
        moduleName: 'catalog',
        schemaName: 'product',
        propertyName: 'cost',
        actions: ['read'],
        effect: 'MASK',
        priority: 50,
        status: 'ACTIVE'
    }
};
let storedRequests = {};
let auditEntries = [];

global.SERVICE = {
    DefaultSchemaAccessPolicyContractService: require('../src/service/access/defaultSchemaAccessPolicyContractService'),
    DefaultRuntimeConfigurationPreviewService: require('../src/service/audit/defaultRuntimeConfigurationPreviewService'),
    DefaultRuntimeConfigurationAuditService: {
        recordActivation: function (entry) {
            auditEntries.push(entry);
            return Promise.resolve({
                code: 'SUC_SAVE_00000', result: entry
            });
        },
        resolveRequestedBy: function (request) {
            return request.authData && request.authData.code;
        },
        resolveCorrelationId: function (request) {
            return request.correlationId;
        }
    },
    DefaultConfigurationActivationRequestService: {
        save: function (request) {
            storedRequests[request.model.code] = request.model;
            return Promise.resolve({
                code: 'SUC_SAVE_00000', result: request.model
            });
        },
        update: async function (request) {
            const row = storedRequests[request.query.code];
            const matched = row && Object.entries(request.query).every(([key, value]) => row[key] === value);
            if (matched) storedRequests[row.code] = { ...row, ...structuredClone(request.model) };
            return { code: 'SUC_UPD_00000', result: { acknowledged: true, matchedCount: matched ? 1 : 0, modifiedCount: matched ? 1 : 0 } };
        },
        get: function (request) {
            return Promise.resolve({
                code: 'SUC_FIND_00000',
                result: storedRequests[request.query.code] ? [storedRequests[request.query.code]] : []
            });
        }
    },
    DefaultConfigurationActivationLogService: {
        get: function (request) {
            return Promise.resolve({
                code: 'SUC_FIND_00000', result: auditEntries.filter(entry => entry.code === request.query.code)
            });
        }
    },
    DefaultSchemaAccessPolicyService: {
        get: function (request) {
            return Promise.resolve({
                code: 'SUC_FIND_00000', result: policies[request.query.code] ? [policies[request.query.code]] : []
            });
        },
        save: function (request) {
            policies[request.model.code] = request.model;
            return Promise.resolve({
                code: 'SUC_SAVE_00000', result: request.model
            });
        }
    }
};

const activationRequestService = require('../src/service/audit/defaultRuntimeConfigurationActivationRequestService');
const rollbackService = require('../src/service/audit/defaultRuntimeConfigurationRollbackService');

let proposedPolicy = {
    code: 'productCostPolicy',
    moduleName: 'catalog',
    schemaName: 'product',
    propertyName: 'cost',
    actions: ['read', 'export'],
    effect: 'HIDE',
    priority: 10,
    status: 'ACTIVE',
    reason: 'Hide cost from catalog viewers'
};

activationRequestService.createActivationRequest({
    tenant: 'default',
    authData: {
        code: 'requester'
    },
    correlationId: 'schema-access-request',
    activationRequest: {
        code: 'schemaAccessPolicyRequest1',
        configurationType: 'schemaAccessPolicy',
        configurationCode: 'productCostPolicy',
        moduleName: 'catalog',
        configuration: proposedPolicy,
        requestReason: 'Govern product cost visibility'
    }
}).then(async success => {
    assert.strictEqual(success.code, 'SUC_SYS_00000');
    assert.strictEqual(success.data.approvalStatus, 'PENDING');
    assert.strictEqual(success.data.riskLevel, 'HIGH');
    assert.strictEqual(success.data.preview.configurationType, 'schemaAccessPolicy');
    assert.strictEqual(success.data.preview.previousSnapshot.effect, 'MASK');
    assert.strictEqual(success.data.preview.nextSnapshot.effect, 'HIDE');
    assert(success.data.preview.changedPaths.includes('effect'));
    assert(success.data.preview.warnings.includes('schema access policy effect will change'));
    assert.strictEqual(success.data.configuration.effect, 'HIDE');
    assert(success.data.configurationDigest);

    return activationRequestService.approveActivationRequest({
        tenant: 'default',
        authData: {
            code: 'approver'
        },
        activationRequest: {
            activationRequestCode: 'schemaAccessPolicyRequest1',
            approvalReason: 'Approved by data governance'
        }
    });
}).then(async success => {
    assert.strictEqual(success.data.approvalStatus, 'APPROVED');
    assert.strictEqual(success.data.approvedBy, 'approver');

    return activationRequestService.activateApprovedRequest({
        tenant: 'default',
        authData: {
            code: 'operator'
        },
        activationRequest: {
            activationRequestCode: 'schemaAccessPolicyRequest1'
        }
    });
}).then(async success => {
    assert.strictEqual(success.code, 'SUC_SYS_00000');
    assert.strictEqual(policies.productCostPolicy.effect, 'HIDE');
    assert.strictEqual(auditEntries.length, 1);
    assert.strictEqual(auditEntries[0].configurationType, 'schemaAccessPolicy');
    assert.strictEqual(auditEntries[0].action, 'activate');
    assert.strictEqual(auditEntries[0].status, 'SUCCESS');
    assert.strictEqual(auditEntries[0].previousSnapshot.effect, 'MASK');
    assert.strictEqual(auditEntries[0].nextSnapshot.effect, 'HIDE');
    auditEntries[0].code = 'schemaAccessPolicyAudit1';

    return rollbackService.rollbackActivation({
        tenant: 'default',
        activationCode: 'schemaAccessPolicyAudit1',
        authData: {
            code: 'rollbackOperator'
        },
        correlationId: 'schema-access-rollback'
    });
}).then(async success => {
    assert.strictEqual(success.code, 'SUC_SYS_00000');
    assert.strictEqual(policies.productCostPolicy.effect, 'MASK');
    assert.strictEqual(auditEntries.length, 2);
    assert.strictEqual(auditEntries[1].action, 'rollback');
    assert.strictEqual(auditEntries[1].status, 'SUCCESS');
    assert.strictEqual(auditEntries[1].previousSnapshot.effect, 'HIDE');
    assert.strictEqual(auditEntries[1].nextSnapshot.effect, 'MASK');
    const proposed = { code: 'exactPolicy', permissionCodes: ['review'] };
    const original = { configuration: proposed, configurationDigest: activationRequestService.createConfigurationDigest(proposed) };
    SERVICE.DefaultSchemaAccessPolicyService.save = async () => ({
        code: 'SUC_SAVE_00000', result: { ...proposed, permissionCodes: ['review', 'different'] }
    });
    await assert.rejects(() => activationRequestService.activateSchemaAccessPolicyConfiguration({}, original, { tenant: 'default' }), /save was not confirmed/);
    assert.equal(auditEntries.at(-1).status, 'FAILED');
    console.log('Schema access policy governance lifecycle validated');
}).catch(error => {
    console.error(error);
    process.exit(1);
});
