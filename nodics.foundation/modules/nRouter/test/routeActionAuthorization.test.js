/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module router/test/routeActionAuthorization.test
 * @description Verifies a route action admits the original authenticated credential before the request pipeline continues.
 * @layer test
 * @owner router
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const assert = require('assert');

let routeActionAuthorization = {
    enabled: true,
    strict: false,
    superPermissions: ['*', 'runtime.config.*'],
    groupPermissions: {
        userGroup: ['*']
    }
};
let identityGovernance = {
    migration: {
        groupTargets: {}
    }
};

global.CONFIG = {
    get: function (key) {
        if (key === 'routeActionAuthorization') {
            return routeActionAuthorization;
        }
        if (key === 'identityGovernance') {
            return identityGovernance;
        }
        if (key === 'authSecurity') {
            return {
                internalToken: {
                    routePermission: 'auth.internal.token.read'
                }
            };
        }
        return undefined;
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

const service = require('../src/service/request/defaultSecuredRequestPipelineService');
service.LOG = { debug: function () {} };

function executeCheckAccess(request) {
    let state = {
        success: false,
        error: undefined
    };
    service.checkAccess(request, {}, {
        nextSuccess: function () {
            state.success = true;
        },
        error: function (req, res, error) {
            state.error = error;
        }
    });
    return state;
}

function createRequest(options) {
    return {
        authData: {
            entCode: 'defaultEnterprise',
            tenant: 'default',
            tokenType: options.tokenType,
            userGroups: options.userGroups || ['userGroup'],
            permissions: options.permissions
        },
        router: {
            accessGroups: options.accessGroups || ['userGroup'],
            permission: options.permission,
            authTokenTypes: options.authTokenTypes
        }
    };
}

routeActionAuthorization = {
    enabled: true,
    strict: false,
    groupPermissions: {}
};
for (const strict of [undefined, null, 'off']) {
    routeActionAuthorization.strict = strict;
    const result = executeCheckAccess(createRequest({ permission: 'runtime.config.request.approve', permissions: [] }));
    assert.strictEqual(result.success, false);
}
routeActionAuthorization.strict = false;
let backwardCompatible = executeCheckAccess(createRequest({
    permission: 'runtime.config.request.approve',
    permissions: []
}));
assert.strictEqual(backwardCompatible.success, false, 'Route actions always require authority');
routeActionAuthorization.enabled = false;
assert.equal(executeCheckAccess(createRequest({ permission: 'runtime.config.request.approve', permissions: [] })).success, false);
assert.deepEqual(service.getGrantedPermissions({authData: {permissions: [], userGroupPermissions: ['stale']}}), []);
assert.deepEqual(service.getGrantedPermissions({authData: {permissions: ['a','b'], apiKeyScopes: ['a']}}), ['a']);

routeActionAuthorization = {
    enabled: true,
    strict: true,
    groupPermissions: {}
};
let denied = executeCheckAccess(createRequest({
    permission: 'runtime.config.request.approve',
    permissions: ['runtime.config.request.view']
}));
assert.strictEqual(denied.success, false, 'Strict mode should deny missing route permission');
assert.strictEqual(denied.error.code, 'ERR_AUTH_00003');

let granted = executeCheckAccess(createRequest({
    permission: 'runtime.config.request.approve',
    permissions: ['runtime.config.request.approve']
}));
assert.strictEqual(granted.success, true, 'Strict mode should allow matching route permission');

let wildcardGranted = executeCheckAccess(createRequest({
    permission: 'runtime.config.cleanup.execute',
    permissions: ['runtime.config.*']
}));
assert.strictEqual(wildcardGranted.success, true, 'Wildcard permission should allow matching route action');

let runtimeConfigurationUpdateDenied = executeCheckAccess(createRequest({
    permission: 'runtime.config.update',
    permissions: ['runtime.config.schema.view', 'runtime.config.effective.view']
}));
assert.strictEqual(runtimeConfigurationUpdateDenied.success, false,
    'Runtime configuration update route must deny read-only configuration users');
assert.strictEqual(runtimeConfigurationUpdateDenied.error.code, 'ERR_AUTH_00003');

let runtimeConfigurationUpdateGranted = executeCheckAccess(createRequest({
    permission: 'runtime.config.update',
    permissions: ['runtime.config.update']
}));
assert.strictEqual(runtimeConfigurationUpdateGranted.success, true,
    'Runtime configuration update route must allow the explicit update grant');

routeActionAuthorization = {
    enabled: true,
    strict: true,
    groupPermissions: {
        runtimeApproverGroup: ['runtime.config.request.approve']
    }
};
let groupGranted = executeCheckAccess(createRequest({
    userGroups: ['runtimeApproverGroup'],
    accessGroups: ['runtimeApproverGroup'],
    permission: 'runtime.config.request.approve',
    permissions: []
}));
assert.strictEqual(groupGranted.success, false, 'Router configuration cannot grant permissions absent from persisted claims');

routeActionAuthorization = {
    enabled: true,
    strict: true,
    groupPermissions: {}
};
identityGovernance = {
    migration: {
        groupTargets: {
            runtimeConfigAdminUserGroup: {
                permissions: ['media.content.download'],
                parentGroups: ['runtimeConfigOperatorUserGroup']
            },
            runtimeConfigOperatorUserGroup: {
                permissions: ['system.health.readiness.view'],
                parentGroups: []
            }
        }
    }
};
let governedGroupPermissionGranted = executeCheckAccess(createRequest({
    userGroups: ['runtimeConfigAdminUserGroup'],
    accessGroups: ['runtimeConfigAdminUserGroup'],
    permission: 'media.content.download',
    permissions: []
}));
assert.strictEqual(governedGroupPermissionGranted.success, false,
    'Configuration group targets cannot restore a revoked permission');

let tokenUserGroupPermissionGranted = executeCheckAccess({
    authData: {
        entCode: 'defaultEnterprise',
        tenant: 'default',
        userGroups: ['runtimeConfigAdminUserGroup'],
        userGroupPermissions: ['media.content.download']
    },
    router: {
        accessGroups: ['runtimeConfigAdminUserGroup'],
        permission: 'media.content.download'
    }
});
assert.strictEqual(tokenUserGroupPermissionGranted.success, true,
    'Token userGroupPermissions should authorize route actions without requiring duplicated permissions claims');

let governedParentGroupPermissionGranted = executeCheckAccess(createRequest({
    userGroups: ['runtimeConfigAdminUserGroup'],
    accessGroups: ['runtimeConfigAdminUserGroup'],
    permission: 'system.health.readiness.view',
    permissions: []
}));
assert.strictEqual(governedParentGroupPermissionGranted.success, false,
    'Configuration parent groups cannot restore inherited permissions');

let governedParentAccessGroupGranted = executeCheckAccess(createRequest({
    userGroups: ['runtimeConfigAdminUserGroup'],
    accessGroups: ['runtimeConfigOperatorUserGroup'],
    permission: 'system.health.readiness.view',
    permissions: []
}));
assert.strictEqual(governedParentAccessGroupGranted.success, false,
    'Configuration parent groups cannot satisfy route access groups');

let unownedGovernedPermissionDenied = executeCheckAccess(createRequest({
    userGroups: ['runtimeConfigAdminUserGroup'],
    accessGroups: ['runtimeConfigAdminUserGroup'],
    permission: 'export.run',
    permissions: []
}));
assert.strictEqual(unownedGovernedPermissionDenied.success, false,
    'Identity-governed group resolution must not grant unrelated route permissions');
assert.strictEqual(unownedGovernedPermissionDenied.error.code, 'ERR_AUTH_00003');

routeActionAuthorization = {
    enabled: true,
    strict: true,
    groupPermissions: {
        runtimeApproverGroup: ['runtime.config.request.approve']
    }
};

let configuredPermissionGranted = executeCheckAccess({
    authData: {
        entCode: 'defaultEnterprise',
        tenant: 'default',
        userGroups: ['serviceAccountUserGroup'],
        permissions: ['auth.internal.token.read']
    },
    router: {
        accessGroups: ['serviceAccountUserGroup'],
        permissionConfig: 'authSecurity.internalToken.routePermission'
    }
});
assert.strictEqual(configuredPermissionGranted.success, true, 'Configured route permission should resolve from layered properties');

// Real per-tenant layering must preserve the exact signed runtime requirement.
{
    const registry = require('../../nConfig/bin/config');
    const original = global.CONFIG;
    const effective = new registry();
    effective.setProperties({ selection: { grant: 'scope.base' }, routeActionAuthorization: { enabled: true, strict: true } });
    effective.setProperties({ selection: { grant: 'scope.partner' } }, 'partner');
    effective.setProperties({ selection: {} }, 'incomplete');
    global.CONFIG = effective;
    try {
        const can = (tenant, permissions, extra = {}, router = { permissionConfig: 'selection.grant' }) =>
            service.hasRoutePermission({ tenant, authData: { tenant, permissions, ...extra }, router });
        assert.equal(can('partner', ['scope.partner']), true);
        assert.equal(can('partner', ['scope.base']), false);
        assert.equal(can('incomplete', ['scope.base']), false);
        assert.equal(can('remote', ['scope.base']), true);
        assert.equal(can('partner', ['scope.partner'], { runtimeScope: {} }), false);
        assert.equal(can('partner', ['scope.partner', 'scope.base'], { runtimeScope: {} }), true);
        assert.equal(can('partner', ['scope.partner'], { tenant: 'another' }), false);
        assert.equal(can('partner', ['scope.partner'], {}, { permissionConfig: ['selection.grant', 'selection.absent'] }), false);
        assert.equal(can('partner', [], {}, {}), true);
    } finally { global.CONFIG = original; }
}

let configuredPermissionDenied = executeCheckAccess({
    authData: {
        entCode: 'defaultEnterprise',
        tenant: 'default',
        userGroups: ['serviceAccountUserGroup'],
        permissions: []
    },
    router: {
        accessGroups: ['serviceAccountUserGroup'],
        permissionConfig: 'authSecurity.internalToken.routePermission'
    }
});
assert.strictEqual(configuredPermissionDenied.success, false, 'Configured route permission should deny missing grants');
assert.strictEqual(configuredPermissionDenied.error.code, 'ERR_AUTH_00003');

let serviceTokenGranted = executeCheckAccess(createRequest({
    authTokenTypes: ['service'], tokenType: 'service', permissions: []
}));
assert.strictEqual(serviceTokenGranted.success, true, 'Service-only routes should accept service tokens');

let humanTokenDenied = executeCheckAccess(createRequest({
    authTokenTypes: ['service'], tokenType: 'access', permissions: ['*']
}));
assert.strictEqual(humanTokenDenied.success, false, 'Human tokens must not impersonate module service tokens');
assert.strictEqual(humanTokenDenied.error.code, 'ERR_AUTH_00003');

let missingTokenTypeDenied = executeCheckAccess(createRequest({
    authTokenTypes: ['service'], permissions: ['*']
}));
assert.strictEqual(missingTokenTypeDenied.success, false, 'Service-only routes must fail closed when token type is absent');

global.UTILS = {
    getUserGroupCodes: function (groups) {
        return groups.map(group => group.code);
    },
    getUserGroupPermissions: function (groups) {
        return groups.reduce((permissions, group) => permissions.concat(group.permissions || []), []);
    }
};
require('node:test').test('actual original credential receipts precede admission and pipeline continuation', async t => {
    const existing = Object.getOwnPropertyDescriptor(global, 'SERVICE');
    t.after(() => { if (existing) Object.defineProperty(global, 'SERVICE', existing); else delete global.SERVICE; });
    const principal = { enterprise: { code: 'defaultEnterprise', tenant: { code: 'default' } },
        person: { userGroups: [{ code: 'serviceAccountUserGroup', permissions: ['auth.internal.token.read'] }], apiKeyScopes: [] } };
    const claims = { tenant: 'default', entCode: principal.enterprise.code };
    const auth = { authorizeAPIKey: async () => principal, authorizeToken: async () => ({ code: 'SUC_SYS_00000', result: claims }) };
    global.SERVICE = { DefaultAuthorizationProviderService: auth };
    const advance = { nextSuccess: r => r.authData, error: (_r, _s, error) => { throw error; } };
    const captured = await service.authorizeAPIKey({ apiKey: 'fixture' }, {}, advance);
    assert.deepEqual(captured.permissions, [], 'An empty API key cannot inherit the employee group');
    assert.deepEqual(captured.apiKeyScopes, []);
    assert.equal(await service.authorizeAuthToken({ authToken: 'fixture' }, {}, advance), claims);
    const observer = new Error('completion failed');
    for (const [method, input] of [['authorizeAPIKey', { apiKey: 'fixture' }], ['authorizeAuthToken', { authToken: 'fixture' }]]) {
        let again = 0;
        await assert.rejects(service[method](input, {}, { nextSuccess() { throw observer; }, error() { again++; } }), e => e === observer);
        assert.equal(again, 0);
    }
    for (const receipt of [{ ...principal, failed: true }, { ...principal, tenant: 'foreign' }]) {
        auth.authorizeAPIKey = async () => receipt;
        await assert.rejects(service.authorizeAPIKey({ apiKey: 'fixture' }, {}, advance));
    }
    for (const receipt of [{ code: 'SUC_SYS_00000', result: claims, failed: true },
        { code: 'SUC_SYS_00000', result: claims, data: claims }, { code: 'ERR_AUTH_00001', result: claims }]) {
        auth.authorizeToken = async () => receipt;
        await assert.rejects(service.authorizeAuthToken({ authToken: 'fixture' }, {}, advance));
    }
});

let accessGroupDenied = executeCheckAccess(createRequest({
    userGroups: ['runtimeApproverGroup'],
    accessGroups: ['runtimeAdminGroup'],
    permission: 'runtime.config.request.approve',
    permissions: ['runtime.config.request.approve']
}));
assert.strictEqual(accessGroupDenied.success, false, 'Access group mismatch should deny before permission check');
assert.strictEqual(accessGroupDenied.error.code, 'ERR_AUTH_00003');

// Profile hydrates persisted ancestry before session issuance; router consumes it without config supplementation.
const persistedParent = { code: 'runtimeConfigOperatorUserGroup', active: true,
    permissions: ['system.health.readiness.view'], parentGroups: [] };
const persistedChild = { code: 'runtimeConfigAdminUserGroup', active: true,
    permissions: [], parentGroups: [persistedParent] };
const persistedRequest = createRequest({
    userGroups: [persistedChild], accessGroups: ['runtimeConfigOperatorUserGroup'],
    permission: 'system.health.readiness.view', permissions: ['system.health.readiness.view']
});
assert.strictEqual(executeCheckAccess(persistedRequest).success, true);
persistedChild.parentGroups = [];
assert.strictEqual(executeCheckAccess(persistedRequest).success, false,
    'Removing the persisted parent survives even while configuration retains that parent');
persistedChild.parentGroups = [persistedParent];
persistedParent.active = false;
assert.strictEqual(executeCheckAccess(persistedRequest).success, false,
    'Inactive hydrated parents cannot satisfy route access groups');

const systemRequest = createRequest({ permissions: ['*'], permission: 'system.health.readiness.view' });
systemRequest.authData.isSystem = true;
assert.strictEqual(executeCheckAccess(systemRequest).success, false,
    'A storage identity cannot carry a platform wildcard');
systemRequest.authData.permissions = [];
assert.strictEqual(executeCheckAccess(systemRequest).success, false,
    'A system marker is not an implicit permission grant');

console.log('Route action authorization validated');

// Co-location and extra groups cannot change who the verified person is.
for (const [principalType, forbidden] of [['customer', 'employeeUserGroup'], ['human', 'customerUserGroup']]) {
    const req = createRequest({userGroups: [forbidden], accessGroups: [forbidden], tokenType: 'access',
        authTokenTypes: ['access'], permission: 'object.read', permissions: ['object.read']});
    req.authData.principalType = principalType;
    assert.equal(executeCheckAccess(req).success, false);
}
const crossTenant = createRequest({permission: 'object.read', permissions: ['object.read']});
crossTenant.tenant = 'other';
assert.equal(executeCheckAccess(crossTenant).success, false);
assert.equal(executeCheckAccess(createRequest({authTokenTypes: [], tokenType: 'access'})).success, false);
assert.deepEqual(service.getGrantedPermissions({authData: {permissions: [null, '*', 'a'], apiKeyScopes: ['a']}}), ['a']);

require('node:test').test('one grant read per synchronous decision and a fresh read after withdrawal', t => {
    const previous = identityGovernance;
    identityGovernance = { principalPolicy: { serviceGroup: 'serviceAccountUserGroup' } };
    t.after(() => { identityGovernance = previous; });
    const router = { secured: true, authTokenTypes: ['access'], accessGroups: ['adminGroup'], permission: 'owner.read' };
    const authData = { tenant: 'default', entCode: 'default', authenticationMethod: 'PASSWORD',
        principalType: 'human', tokenType: 'access', userGroups: ['platformAdministratorUserGroup'], permissions: ['*'] };
    const request = { tenant: 'default', router, authData };
    let reads = 0;
    const pipeline = { ...service, getGrantedPermissions(input) {
        reads++;
        return service.getGrantedPermissions.call(this, input);
    } };
    const original = structuredClone(request);
    assert.equal(pipeline.allowsHumanRoute(request, router), true);
    assert.equal(reads, 1);
    assert.deepEqual(pipeline.getAuthorizationView(request), { permissions: ['*'], platform: true });
    assert.equal(reads, 2);
    assert.deepEqual(request, original);
    authData.permissions = [];
    assert.equal(pipeline.allowsHumanRoute(request, router), false);
    assert.equal(reads, 3);
    assert.deepEqual(pipeline.getAuthorizationView(request), { permissions: [], platform: false });
    assert.equal(reads, 4);
    authData.permissions = ['*'];
    request.tenant = 'different';
    assert.deepEqual(pipeline.getAuthorizationView(request), { permissions: [], platform: false });
    assert.equal(pipeline.allowsHumanRoute(request, router), false);
});

require('node:test').test('actor aliases must agree and service groups cannot retain a human wildcard', t => {
    const previous = identityGovernance;
    identityGovernance = { principalPolicy: { serviceGroup: 'renamedService' } };
    t.after(() => { identityGovernance = previous; });
    const router = { secured: true, authTokenTypes: ['access'], accessGroups: ['adminGroup'], permission: 'owner.read' };
    const authData = { tenant: 'default', entCode: 'default', authenticationMethod: 'PASSWORD',
        principalType: 'human', tokenType: 'access', userGroups: ['platformAdministratorUserGroup'], permissions: ['*'] };
    const check = extra => executeCheckAccess({ tenant: 'default', router, authData: { ...authData, ...extra } }).success;
    assert.equal(check({ tenantCode: 'default', enterpriseCode: 'default' }), true);
    for (const conflict of [{ tenantCode: 'other' }, { enterpriseCode: 'other' }]) {
        assert.equal(check(conflict), false);
        assert.deepEqual(service.getGrantedPermissions({ authData: { ...authData, ...conflict, permissions: ['owner.read'] } }), []);
    }
    for (const code of ['serviceAccountUserGroup', 'renamedService']) {
        assert.equal(check({ allUserGroupCodes: [code] }), false);
        assert.equal(check({ userGroups: [...authData.userGroups, code] }), false);
    }
});
