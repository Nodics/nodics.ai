/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module product/router/routers
 * @description Declares Product business and administrative authoring, customer catalogue discovery, and publication source and target routes.
 * @layer router
 * @owner product
 * @override Later Product extension modules may add routes or replace handlers while preserving tenant, Store, and locale isolation.
 */
module.exports = {
    product: {
        // Selective schema APIs reuse generated controllers; broad CRUD remains disabled.
        businessAuthoring: {
            businessProductSchemas: { active: true, secured: true, authTokenTypes: ['access'], accessGroups: ['employeeUserGroup'],
                permissionConfig: 'product.businessAuthoring.readPermission', apiExposure: 'commerceManagement',
                key: '/business/products/schemas', method: 'GET', controller: 'DefaultProductBusinessAuthoringController', operation: 'schemas' },
            businessProductCapabilities: { active: true, secured: true, authTokenTypes: ['access'], accessGroups: ['employeeUserGroup'],
                permissionConfig: 'product.businessAuthoring.readPermission', apiExposure: 'commerceManagement',
                key: '/business/products/capabilities', method: 'GET', controller: 'DefaultProductBusinessAuthoringController', operation: 'capabilities' },
            businessProductSearch: { active: true, secured: true, authTokenTypes: ['access'], accessGroups: ['employeeUserGroup'],
                permissionConfig: 'product.businessAuthoring.readPermission', apiExposure: 'commerceManagement', cache: { enabled: false },
                key: '/business/products/search', method: 'POST', controller: 'DefaultProductBusinessAuthoringController', operation: 'search' },
            businessProductCreate: { active: true, secured: true, authTokenTypes: ['access'], accessGroups: ['employeeUserGroup'],
                permissionConfig: 'product.businessAuthoring.writePermission', apiExposure: 'commerceManagement', cache: { enabled: false },
                key: '/business/products', method: 'PUT', controller: 'DefaultProductBusinessAuthoringController', operation: 'create' },
            businessProductUpdate: { active: true, secured: true, authTokenTypes: ['access'], accessGroups: ['employeeUserGroup'],
                permissionConfig: 'product.businessAuthoring.writePermission', apiExposure: 'commerceManagement', cache: { enabled: false },
                key: '/business/products', method: 'PATCH', controller: 'DefaultProductBusinessAuthoringController', operation: 'update' },
            businessProductArchive: { active: true, secured: true, authTokenTypes: ['access'], accessGroups: ['employeeUserGroup'],
                permissionConfig: 'product.businessAuthoring.archivePermission', apiExposure: 'commerceManagement', cache: { enabled: false },
                key: '/business/products/archive', method: 'POST', controller: 'DefaultProductBusinessAuthoringController', operation: 'archive' },
            businessProductRead: { active: true, secured: true, authTokenTypes: ['access'], accessGroups: ['employeeUserGroup'],
                permissionConfig: 'product.businessAuthoring.readPermission', apiExposure: 'commerceManagement', cache: { enabled: false },
                key: '/business/products/:productCode', method: 'GET', controller: 'DefaultProductBusinessAuthoringController', operation: 'read' },
        },

        customer: {
            list: {
                secured: false, publicAccess: true, accessGroups: ['userGroup'], apiExposure: 'commerceCustomer',
                key: '/products/discovery', method: 'GET',
                controller: 'DefaultProductDiscoveryController', operation: 'list',
                help: { requestType: 'public', message: 'Lists customer-safe Product cards from the Product search projection.' }
            },
            detail: {
                secured: false, publicAccess: true, accessGroups: ['userGroup'], apiExposure: 'commerceCustomer',
                key: '/products/:productCode', method: 'GET',
                controller: 'DefaultProductDiscoveryController', operation: 'detail',
                help: { requestType: 'public', message: 'Resolves one customer-safe Product detail projection.' }
            }
        },
        operator: {
            createGoverned: { active: true, secured: true, authTokenTypes: ['access'], accessGroups: ['employeeUserGroup'],
                permission: 'commerce.product.publish', apiExposure: { category: 'productPublicationSource', requireAdmission: true },
                key: '/products/publication', method: 'POST',
                controller: 'DefaultProductPublicationController', operation: 'createGoverned' },
            applyPublicationDecision: { active: true, secured: true, authTokenTypes: ['service'], accessGroups: ['serviceAccountUserGroup'],
                permissionConfig: 'authSecurity.internalToken.routePermission', apiExposure: { category: 'productPublicationSource', requireAdmission: true },
                key: '/workflow/actions/applyPublicationDecision', method: 'POST',
                controller: 'DefaultProductPublicationController', operation: 'applyPublicationDecision' },
            createListing:{secured:true,authTokenTypes:['service'],accessGroups:['serviceAccountUserGroup'],permission:'commerce.product.publish',apiExposure:'commerceManagement',requestPrivacy:{sensitive:true},cache:{enabled:false},key:'/internal/products/listings',method:'POST',controller:'DefaultProductListingAuthoringController',operation:'create'},
            createHumanListing: { active: true, secured: true, authTokenTypes: ['access'], accessGroups: ['employeeUserGroup'],
                permission: 'commerce.product.publish', apiExposure: { category: 'productPublicationSource', requireAdmission: true },
                requestPrivacy: { sensitive: true },
                cache: { enabled: false }, key: '/products/listings', method: 'POST',
                controller: 'DefaultProductListingAuthoringController', operation: 'createHuman' },
            listingStoreContext: { active: true, secured: true, authTokenTypes: ['service'], accessGroups: ['serviceAccountUserGroup'],
                permission: 'commerce.product.read', apiExposure: { category: 'productPublicationSource', requireAdmission: true },
                requestPrivacy: { sensitive: true },
                cache: { enabled: false }, key: '/internal/products/listings/store-context', method: 'POST',
                controller: 'DefaultProductListingAuthoringController', operation: 'storeContext' },
            listingSourceEvidence: { active: true, secured: true, authTokenTypes: ['service'], accessGroups: ['serviceAccountUserGroup'],
                permission: 'commerce.product.read', apiExposure: { category: 'productPublicationSource', requireAdmission: true },
                requestPrivacy: { sensitive: true },
                cache: { enabled: false }, key: '/internal/products/listings/source-evidence', method: 'POST',
                controller: 'DefaultProductListingAuthoringController', operation: 'sourceEvidence' },
            publishSearch: {
                secured: true, authTokenTypes: ['access','service'], accessGroups: ['employeeUserGroup','serviceAccountUserGroup'],
                permission: 'commerce.product.publish', apiExposure: 'commerceManagement',
                key: '/products/publication/search', method: 'POST',
                controller: 'DefaultProductPublicationController', operation: 'publishSearch',
                help: { requestType: 'secured', message: 'Publishes persisted Staged Product records into Product search projections.' }
            },
            restoreSearch: {
                secured: true, authTokenTypes: ['access','service'], accessGroups: ['employeeUserGroup','serviceAccountUserGroup'],
                permission: 'commerce.product.publish', apiExposure: 'commercePublicationIngestion',
                key: '/internal/products/publication/search/restore', method: 'POST',
                controller: 'DefaultProductPublicationController', operation: 'restoreSearch',
                help: { requestType: 'secured', message: 'Restores evidenced Product search projections into the Online Product search boundary.' }
            }
        }
    }
};

for (const [operation, path] of Object.entries({ targetDeploy: 'deploy', targetStatus: 'status', targetRollback: 'rollback', targetWithdraw: 'withdraw', authorizeTarget: 'authorize-target' })) {
    module.exports.product.operator[operation] = { active: true, secured: true, authTokenTypes: ['service'],
        accessGroups: ['serviceAccountUserGroup'], permission: 'commerce.product.publish',
        apiExposure: operation === 'authorizeTarget'
            ? { category: 'productPublicationSource', requireAdmission: true }
            : { category: 'productPublicationTarget', requireAdmission: true },
        key: '/internal/products/publication/' + path, method: 'POST', controller: 'DefaultProductPublicationController', operation };
}

// Native administrator targets are command fields, never substituted authentication scope.
for (const [operation, path, permission] of [
    ['Capabilities', 'capabilities', 'readPermission'], ['Search', 'search', 'readPermission'],
    ['Read', 'read', 'readPermission'], ['Create', 'create', 'writePermission'],
    ['Update', 'update', 'writePermission'], ['Archive', 'archive', 'archivePermission'],
    ['GraphCreate', 'graph-create', 'writePermission'], ['GraphRead', 'graph-read', 'readPermission'],
    ['GraphContinue', 'graph-continue', 'writePermission'],
]) {
    module.exports.product.businessAuthoring['administrative' + operation] = {
        active: true, secured: true, authTokenTypes: ['access'], accessGroups: ['employeeUserGroup'],
        permissionConfig: 'product.businessAuthoring.' + permission, apiExposure: 'commerceManagement',
        requestPrivacy: { sensitive: true }, cache: { enabled: false }, method: 'POST',
        key: '/business/products/administrative/' + path,
        controller: 'DefaultProductBusinessAuthoringController', operation: 'administrative' + operation,
    };
}
for (const operation of ['prepare', 'publish', 'inspect', 'withdraw']) {
    module.exports.product.operator['bundleListing' + operation] = { active: true, secured: true, authTokenTypes: ['service'],
        accessGroups: ['serviceAccountUserGroup'], permission: operation === 'inspect' ? 'commerce.product.read' : 'commerce.product.publish',
        apiExposure: { category: 'productPublicationSource', requireAdmission: true },
        requestPrivacy: { sensitive: true }, cache: { enabled: false }, method: 'POST',
        key: '/internal/products/bundle-listings/' + operation, controller: 'DefaultProductBundlePublicationController', operation };
}

/** Signed owner administration. No generic model access or service credentials. */
module.exports.product.ownerAccess = {
    inspectOwnerAccess: { active: true, secured: true, authTokenTypes: ['access'], accessGroups: ['adminGroup', 'platformAdministratorUserGroup'],
        permission: 'commerce.product.write', apiExposure: 'commerceManagement', cache: { enabled: false },
        key: '/direct-catalogue', method: 'GET', controller: 'DefaultProductCatalogueAccessController', operation: 'inspect' },
    changeOwnerAccess: { active: true, secured: true, authTokenTypes: ['access'], accessGroups: ['adminGroup', 'platformAdministratorUserGroup'],
        permission: 'commerce.product.write', apiExposure: 'commerceManagement', cache: { enabled: false },
        key: '/direct-catalogue', method: 'POST', controller: 'DefaultProductCatalogueAccessController', operation: 'change' },
};

module.exports.product.delegations = {
    reviewDelegation: {
        active: true, secured: true, authTokenTypes: ['access'], accessGroups: ['adminGroup', 'platformAdministratorUserGroup'],
        permission: 'commerce.product.publish', apiExposure: 'commerceManagement', cache: { enabled: false }, requestPrivacy: { sensitive: true },
        key: '/administration/delegations', method: 'POST', controller: 'DefaultProductDelegationController', operation: 'review',
    },
};
