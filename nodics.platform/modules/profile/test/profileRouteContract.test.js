/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module profile/test/profileRouteContract
 * @description Checks Profile authentication, Enterprise and governance routes and unique employee browser-session endpoints.
 * @layer test
 * @owner profile
 * @override Verify any additional Profile route with its owner permission, handler and exposure.
 */

const path = require('path');
const assert = require('node:assert/strict');
const repositoryRoot = path.resolve(__dirname, '../../../..');
const { assertRouteContracts } = require(path.join(repositoryRoot,
    'nodics.foundation/modules/nRouter/test/routerContractTestUtils'));
const routerConfig = require('../src/router/routers');

const expectedRoutes = [
    { key: '/administration/delegations', method: 'POST', controller: 'DefaultPrincipalScopeController', operation: 'deploymentAccess', secured: true, permission: '*' },
    { key: '/internal/enterprise/resolve', method: 'POST', controller: 'DefaultEnterpriseController', operation: 'resolveRuntimeEnterprise', secured: true, permission: 'profile.enterprise.search' },
    { key: '/auth/token/:tntCode', method: 'GET', controller: 'DefaultInternalAuthenticationProviderController', operation: 'getInternalAuthToken', secured: true, permissionConfig: 'authSecurity.internalToken.routePermission' },
    { key: '/enterprise/get', method: 'GET', controller: 'DefaultEnterpriseController', operation: 'getEnterprise', secured: true },
    { key: '/tenant/get', method: 'GET', controller: 'DefaultTenantController', operation: 'getTenants', secured: true },
    { key: '/employee/authenticate', method: 'POST', handler: 'DefaultAuthenticationProviderController', operation: 'authenticateEmployee', secured: false },
    { key: '/employee/browser/authenticate', method: 'POST', handler: 'DefaultAuthenticationProviderController', operation: 'authenticateEmployeeBrowser', secured: false },
    { key: '/employee/browser/restore', method: 'POST', handler: 'DefaultAuthenticationProviderController', operation: 'restoreEmployeeBrowser', secured: false },
    { key: '/employee/browser/logout', method: 'POST', handler: 'DefaultAuthenticationProviderController', operation: 'logoutEmployeeBrowser', secured: false },
    { key: '/customer/authenticate', method: 'POST', handler: 'DefaultAuthenticationProviderController', operation: 'authenticateCustomer', secured: false },
    { key: '/token/refresh', method: 'POST', handler: 'DefaultAuthenticationProviderController', operation: 'refreshToken', secured: false },
    { key: '/token/logout', method: 'POST', controller: 'DefaultAuthenticationProviderController', operation: 'logout', secured: true },
    { key: '/token/authorize', method: 'POST', handler: 'DefaultAuthorizationProviderController', operation: 'authorizeToken', secured: true },
    { key: '/identity/migration/preview', method: 'POST', controller: 'DefaultIdentityGovernanceController', operation: 'previewMigration', secured: true, permission: 'identity.migration.preview' },
    { key: '/identity/migration/apply', method: 'POST', controller: 'DefaultIdentityGovernanceController', operation: 'applyMigration', secured: true, permission: 'identity.migration.apply' },
    { key: '/identity/migration/rollback', method: 'POST', controller: 'DefaultIdentityGovernanceController', operation: 'rollbackMigration', secured: true, permission: 'identity.migration.rollback' },
    { key: '/identity/credential/rotate', method: 'POST', controller: 'DefaultIdentityGovernanceController', operation: 'rotateServiceKey', secured: true, permission: 'identity.credential.rotate' },
    { key: '/enterprises/search', method: 'GET', controller: 'DefaultEnterpriseManagementController', operation: 'search', secured: true, permission: 'profile.enterprise.search' },
    { key: '/enterprises', method: 'POST', controller: 'DefaultEnterpriseManagementController', operation: 'create', secured: true, permission: 'profile.enterprise.create' },
    { key: '/enterprises/access-assignments', method: 'GET', controller: 'DefaultEnterpriseManagementController', operation: 'searchAccessAssignments', secured: true, permission: 'profile.enterpriseAccess.search' },
    { key: '/enterprises/:enterpriseCode/access-assignments', method: 'POST', controller: 'DefaultEnterpriseManagementController', operation: 'preAssignAccess', secured: true, permission: 'profile.enterpriseAccess.assign' },
    { key: '/enterprise-access/resolve', method: 'GET', controller: 'DefaultEnterpriseManagementController', operation: 'resolvePreAssignedAccess', secured: false },
    { key: '/enterprise-access/workspace', method: 'GET', controller: 'DefaultEnterpriseManagementController', operation: 'getPublicAccessWorkspace', secured: false },
    { key: '/enterprise-access/register', method: 'POST', controller: 'DefaultEnterpriseManagementController', operation: 'registerPreAssignedEmployee', secured: false },
    { key: '/customer/exist', method: 'POST', controller: 'DefaultCustomerController', operation: 'isCustomerExist', secured: true },
    { key: '/customer/signup', method: 'POST', controller: 'DefaultCustomerController', operation: 'signUp', secured: true }
];

assertRouteContracts(routerConfig, expectedRoutes);
const directory = routerConfig.profile.loadDefaults;
assert.deepEqual(directory.getEnterprise.authTokenTypes, ['service']);
assert.equal(directory.getEnterprise.permission, 'profile.enterprise.search');
assert.deepEqual(directory.getTenants.authTokenTypes, ['access']);
assert.equal(directory.getTenants.permissionConfig, 'profile.tenantProvisioning.inventoryPermission');
assert.equal(directory.getTenants.cache.enabled, false);
for (const route of [routerConfig.profile.customerExist.isCustomerExist, routerConfig.profile.customerSignUp.registerCustomer]) {
    assert.deepEqual(route.authTokenTypes, ['service']);
    assert.deepEqual(route.accessGroups, ['serviceAccountUserGroup']);
    assert.equal(route.permission, 'profile.customer.register');
}
const browserKeys = ['/employee/browser/authenticate', '/employee/browser/restore', '/employee/browser/logout'];
const browserRoutes = Object.values(routerConfig.profile).flatMap(Object.values).filter(route => browserKeys.includes(route.key));
assert.deepEqual(browserRoutes.map(route => route.key).sort(), browserKeys.sort(),
    'Each browser-session operation must appear exactly once');
console.log(`Profile route contract validated: ${expectedRoutes.length} routes`);
