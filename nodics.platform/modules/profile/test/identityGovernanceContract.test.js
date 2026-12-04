/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module profile/test/identityGovernanceContract.test
 * @description Verifies administrative access, identity catalogue rules and the Profile schema policies that
 *   enforce them.
 * @layer test
 * @owner profile
 * @override Extend the profile test fixtures and expectations when this owner contract changes.
 */

const assert = require('assert');
const path = require('path');
const repositoryRoot = path.resolve(__dirname, '../../../..');

let retiredGeneration;
global.CONFIG = {
    get: function (key) {
        if (key === 'schemaPolicies') {
            return require('../config/properties').schemaPolicies;
        }
        if (key === 'identityGovernance') {
            return {
                administrativeGroups: ['adminGroup', 'serviceAccountUserGroup'],
                systemAccessGroups: ['serviceAccountUserGroup'],
                principalPolicy: {
                    allowedTypes: ['human', 'service', 'customer'],
                    serviceType: 'service',
                    serviceGroup: 'serviceAccountUserGroup',
                    minimumServiceApiKeyLength: 32
                },
                customerRegistration: { group: 'customerUserGroup', principalType: 'customer', active: true }
            };
        }
        if (key === 'forceAPIKeyGenerate') return retiredGeneration;
        if (key === 'authSecurity') return { apiKey: { defaultLifetimeSeconds: 3600, pepper: 'test-api-key-pepper-with-more-than-thirty-two-characters' } };
        if (key === 'accessPoints') return { readAccessPoint: 1, writeAccessPoint: 2, removeAccessPoint: 3, fullAccessPoint: 10 };
        return undefined;
    }
};
global.UTILS = {
    isObject: value => value !== null && typeof value === 'object' && !Array.isArray(value),
    isBlank: value => value === undefined || value === null || (typeof value === 'object' && Object.keys(value).length === 0)
};
global.CLASSES = {
    NodicsError: class NodicsError extends Error {
        constructor(code, message) { super(message || code); this.code = code; }
    }
};
global.ENUMS = { ContactType: { EMAIL: { key: 'EMAIL' }, PHONE: { key: 'PHONE' }, FAX: { key: 'FAX' }, PAGER: { key: 'PAGER' } } };

const identityService = require(path.join(repositoryRoot,
    'nodics.foundation/modules/nAuth/src/service/identity/defaultIdentityGovernanceService'));
const groupGovernance = require('../src/service/group/defaultUserGroupGovernanceService');
const principalGovernance = require('../src/service/identity/defaultPrincipalGovernanceService');
const registration = require('../src/service/customer/defaultCustomerRegistrationService');
const apiKeyInterceptor = require('../src/service/interceptors/defaultAPIKeyInterceptorService');
const apiKeyCredential = require(path.join(repositoryRoot,
    'nodics.foundation/modules/nAuth/src/service/identity/defaultAPIKeyCredentialService'));
const employeeService = require('../src/service/employee/defaultEmployeeService');
const schemaHandler = require(path.join(repositoryRoot,
    'nodics.foundation/modules/nDatabase/database/src/service/schema/defaultDatabaseSchemaHandlerService'));
const profileSchemas = schemaHandler.applyNamedSchemaPolicies(
    'profile', require('../src/schemas/schemas').profile);
const schemaAccessHandler = require(path.join(repositoryRoot,
    'nodics.foundation/modules/nDatabase/database/src/service/schema/defaultSchemaAccessHandlerService'));
registration.LOG = { debug: function () {} };

global.SERVICE = { DefaultIdentityGovernanceService: identityService, DefaultAPIKeyCredentialService: apiKeyCredential };
global.SERVICE.DefaultIdentityCatalogueService = require("./helpers/identityCatalogueFixture").catalogue(undefined, ["profile.read", "profile.write"]);

assert.strictEqual(identityService.hasAdministrativeAccess({ userGroups: ['adminGroup'] }), true);
assert.strictEqual(identityService.hasAdministrativeAccess({ userGroups: ['customerUserGroup'] }), false);
assert.deepStrictEqual(identityService.getSystemAuthData().userGroups, ['serviceAccountUserGroup']);

assert.throws(() => groupGovernance.validateGraph([
    { code: 'one', active: true, parentGroups: ['two'] },
    { code: 'two', active: true, parentGroups: ['one'] }
], []), /Cyclic/);
assert.throws(() => groupGovernance.validateGraph([
    { code: 'active', active: true, parentGroups: ['inactive'] },
    { code: 'inactive', active: false }
], []), /Inactive parent/);

let registrationRequest = {
    model: {
        loginId: 'customer@example.com',
        userGroups: ['adminGroup'],
        apiKey: 'forbidden',
        permissions: ['profile.write']
    },
    defaultCustomerService: {}
};
let registrationState = { success: false, error: undefined };
registration.validateRequest(registrationRequest, {}, {
    nextSuccess: () => { registrationState.success = true; },
    error: (request, response, error) => { registrationState.error = error; }
});
assert.strictEqual(registrationState.success, true);
assert.deepStrictEqual(registrationRequest.model.userGroups, ['customerUserGroup']);
assert.strictEqual(registrationRequest.model.principalType, 'customer');
assert.strictEqual(registrationRequest.model.ownerId, 'customer@example.com');
assert.strictEqual(registrationRequest.model.ownerType, 'customer');
assert.strictEqual(registrationRequest.model.apiKey, undefined);
assert.strictEqual(registrationRequest.model.permissions, undefined);

[
    'tenant',
    'address',
    'contact',
    'enterprise',
    'userState',
    'userGroup',
    'password',
    'employee',
    'customer',
    'principalScopeAssignment',
    'enterpriseAccessAssignment'
].forEach(schemaName => {
    assert(profileSchemas[schemaName].accessGroups, schemaName + ' must define explicit access groups');
    assert.strictEqual(profileSchemas[schemaName].accessGroups.adminGroup, 10);
    assert.strictEqual(profileSchemas[schemaName].accessGroups.serviceAccountUserGroup, 10);
});
assert.strictEqual(schemaAccessHandler.getAccessPoint({ userGroups: ['customerUserGroup'] }, profileSchemas.employee.accessGroups), 0);
assert.strictEqual(schemaAccessHandler.getAccessPoint({ userGroups: ['adminGroup'] }, profileSchemas.employee.accessGroups), 10);

(async function () {
    await assert.rejects(groupGovernance.validatePermissions([{ permissions: ['unknown.permission'] }]), /Unknown permission/);
    await assert.rejects(principalGovernance.validate({ model: {
        principalType: 'human', userGroups: ['serviceAccountUserGroup']
    } }), /Only service principals/);
    await assert.rejects(principalGovernance.validate({ model: {
        principalType: 'human', userGroups: ['employeeUserGroup'], apiKey: 'forbidden'
    } }), /API keys are restricted/);
    await assert.rejects(principalGovernance.validate({ model: {
        principalType: 'service', userGroups: ['serviceAccountUserGroup'], apiKey: 'too-short'
    } }), /at least 32 characters/);

    const originalRead = CONFIG.get;
    const ownerPolicy = originalRead('identityGovernance').principalPolicy;
    try {
        for (const delta of [{ serviceGroup: [] }, { serviceGroup: ' ' }, { serviceType: 'undefinedType' }]) {
            CONFIG.get = key => key === 'identityGovernance' ? { principalPolicy: { ...ownerPolicy, ...delta } } : originalRead(key);
            assert.throws(() => principalGovernance.getPrincipalPolicy(), error => error.code === 'ERR_AUTH_00003');
        }
        for (const minimum of [0, 31, 96]) {
            CONFIG.get = key => key === 'identityGovernance' ? { principalPolicy: { ...ownerPolicy,
                minimumServiceApiKeyLength: minimum } } : originalRead(key);
            assert.throws(() => principalGovernance.validateModels([{ principalType: 'service',
                userGroups: ['serviceAccountUserGroup'], apiKey: 'x'.repeat(40) }]), error => error.code === 'ERR_AUTH_00003');
        }
    } finally {
        CONFIG.get = originalRead;
    }
    assert.throws(() => principalGovernance.validateModels([{ principalType: ownerPolicy.serviceType, userGroups: ownerPolicy.serviceGroup }]),
        error => error.code === 'ERR_AUTH_00003');
    let groupLookupCount = 0;
    global.SERVICE.DefaultUserGroupService = {
        get: request => {
            groupLookupCount++;
            return Promise.resolve({ code: 'SUC_FIND_00000', result: request.query.code.$in.map(code => ({ code: code, active: true })) });
        }
    };
    global.SERVICE.DefaultEmployeeService = {
        get: () => Promise.resolve({ code: 'SUC_FIND_00000', result: [] })
    };
    await principalGovernance.validateSave({
        tenant: 'default',
        schemaModel: { schemaName: 'employee' },
        query: { code: 'newEmployee' },
        model: { code: 'newEmployee', principalType: 'human', userGroups: ['employeeUserGroup'] }
    });
    assert.strictEqual(groupLookupCount, 1, 'Save idempotency query must not be treated as a persisted-principal update');
    await assert.rejects(principalGovernance.validateUpdate({
        tenant: 'default',
        schemaModel: { schemaName: 'employee' },
        query: { code: 'missingEmployee' },
        model: { userGroups: ['employeeUserGroup'] }
    }), /requires an existing record/);

    let humanRequest = { tenant: 'default', model: { principalType: 'human', loginId: 'human' } };
    await apiKeyInterceptor.generateAPIKey(humanRequest, {});
    assert.strictEqual(humanRequest.model.apiKey, undefined, 'Human updates must not create API keys');

    let serviceRequest = { tenant: 'default', model: { principalType: 'service', loginId: 'service', apiKey: 'client-generated-key-value-1234567890' } };
    await apiKeyInterceptor.generateAPIKey(serviceRequest, {});
    assert.strictEqual(serviceRequest.model.apiKey, undefined);
    assert.strictEqual(serviceRequest.model.apiKeyHash, apiKeyCredential.digest('client-generated-key-value-1234567890'));
    assert.strictEqual(serviceRequest.model.apiKeyPrefix, 'client-g');
    assert.strictEqual(serviceRequest.model.apiKeyStatus, 'active');
    await assert.rejects(apiKeyInterceptor.generateAPIKey({ model: { apiKeyHash: 'caller-supplied-digest' }, authData: { loginId: 'admin' } }, {}), /governed credential service/);
    await assert.rejects(apiKeyInterceptor.generateAPIKey({ tenant: 'default', model: { principalType: 'service', rotateAPIKey: true } }, {}), /Server-generated API-key rotation is disabled/);
    retiredGeneration = true;
    await assert.rejects(apiKeyInterceptor.generateAPIKey({ tenant: 'default', model: { principalType: 'service' } }, {}), /Server-generated API-key rotation is disabled/);
    retiredGeneration = undefined;

    let lookupQuery;
    employeeService.get = request => {
        lookupQuery = request.query;
        assert.equal(request.options.skipItemCache, true);
        return Promise.resolve({ code: 'SUC_FIND_00000', count: 1, result: [{ loginId: 'service', principalType: 'service', apiKeyHash: request.query.apiKeyHash, apiKeyStatus: 'active', active: true }] });
    };
    let servicePrincipal = await employeeService.findByAPIKey({ tenant: 'default', apiKey: 'client-generated-key-value-1234567890' });
    assert.strictEqual(servicePrincipal.loginId, 'service');
    assert.strictEqual(lookupQuery.apiKeyHash, apiKeyCredential.digest('client-generated-key-value-1234567890'));
    assert.strictEqual(lookupQuery.apiKey, undefined);

    const submitted = serviceRequest.model.apiKeyHash;
    const valid = { principalType: 'service', active: true, apiKeyHash: submitted };
    const originalGet = CONFIG.get;
    CONFIG.get = (name, ...args) => name === 'authSecurity' ? { apiKey: { ...originalGet(name, ...args).apiKey, allowLegacyPlaintextLookup: true } } : originalGet(name, ...args);
    try {
        for (const refused of [
            { code: 'ERR_READ', result: [], count: 0 },
            { code: 'SUC_SAVE_00000', result: [valid], count: 1 },
            { code: 'SUC_FIND_00000', result: [], count: 1 },
            { code: 'SUC_FIND_00000', result: [valid], data: [valid], count: 1 },
            { code: 'SUC_FIND_00000', result: [{ ...valid, apiKeyHash: 'other' }], count: 1 },
            { code: 'SUC_FIND_00000', result: [{ ...valid, active: false }], count: 1 }
        ]) {
            let lookups = 0;
            employeeService.get = async command => { lookups++; assert.ok(command.query.apiKeyHash); return refused; };
            await assert.rejects(employeeService.findByAPIKey({ tenant: 'default', apiKey: 'client-generated-key-value-1234567890' }));
            assert.strictEqual(lookups, 1);
        }
        const calls = [];
        employeeService.get = async command => {
            calls.push(command);
            const rows = command.query.apiKey ? [{ principalType: 'service', ...command.query }] : [];
            return { code: 'SUC_FIND_00000', result: rows, count: rows.length };
        };
        assert.equal((await employeeService.findByAPIKey({ tenant: 'default', apiKey: 'client-generated-key-value-1234567890' })).principalType, 'service');
        assert.equal(calls.length, 2);
        assert.ok(calls.every(command => command.tenant === 'default' && command.options.skipItemCache));
    } finally {
        CONFIG.get = originalGet;
    }
    console.log('Profile identity governance contract validated');
})().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
