/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module backoffice/test/backofficeCapabilityRegistryService.test
 * @description Exercises BackOffice capability registration, validation and retrieval.
 * @layer test
 * @owner backoffice
 * @override Extend the backoffice test fixtures and expectations when this owner contract changes.
 */
'use strict';
const assert = require('node:assert/strict');
const contract = require('../src/service/contract/defaultBackofficeContractService');
global.CLASSES = { NodicsError: class NodicsError extends Error { constructor(code, message) { super(message); this.code = code; } } };
global.SERVICE = {
    DefaultSecuredRequestPipelineService: require('../../../../nodics.foundation/modules/nRouter/src/service/request/defaultSecuredRequestPipelineService'),
    DefaultBackofficeContractService: contract,
    DefaultBackofficeRegistryService: { evaluateCompatibility: () => ({ status: 'COMPATIBLE' }) }
};
const registry = require('../src/service/registry/defaultBackofficeCapabilityRegistryService');
const capability = (id, navigation) => ({ enabled: true, capabilityId: id, displayName: id,
    category: 'commerce', icon: 'commerce', contractVersion: 0, minimumClientContractVersion: 0,
    roles: ['FUNCTIONAL_CAPABILITY_PROVIDER'], navigation: navigation });
const item = (id, parentId, parentModuleName, permission) => Object.assign({ id: id, label: id,
    route: '/' + id, icon: 'commerce', order: 10, perspectives: ['business'], contexts: ['tenant'],
    featureState: 'ACTIVE', requiredPermissions: [permission], workbenchTarget: { moduleName: id, schemaName: id },
    help: { summary: id } }, parentId ? { parentId: parentId } : {}, parentModuleName ? { parentModuleName: parentModuleName } : {});

const modules = {
    product: [{ backoffice: capability('product', [item('catalog', undefined, undefined, 'catalog.read')]) },
        { backoffice: capability('product', [item('catalog', undefined, undefined, 'catalog.read')]) }],
    pricing: [{ backoffice: capability('pricing', [item('prices', 'catalog', 'product', 'pricing.read')]) }]
};
let catalogue = registry.buildCatalogue(modules, 1, { permissions: ['catalog.read', 'pricing.read'] });
assert.deepEqual(Object.keys(catalogue), ['pricing', 'product']);
assert.equal(catalogue.pricing.navigation.length, 1);
assert.equal(catalogue.product.navigation.length, 1, 'identical providers from multiple runtime instances must deduplicate');
catalogue = registry.buildCatalogue(modules, 1, { permissions: ['catalog.read', 'pricing.read'], apiKeyScopes: ['pricing.read'] });
assert.equal(catalogue.product.navigation.length, 0, 'revoked access cannot enter through the catalogue');
assert.equal(catalogue.pricing.navigation.length, 0);
catalogue = registry.buildCatalogue(modules, 1, { permissions: ['pricing.read'] });
assert.equal(catalogue.product.navigation.length, 0);
assert.equal(catalogue.pricing.navigation.length, 0, 'cross-module descendants must be removed when the parent is unauthorized');
catalogue = registry.buildCatalogue({
    product: [{ backoffice: capability('product', [Object.assign(item('catalog', undefined, undefined, 'catalog.read'),
        { group: { id: 'products-merchandising', label: 'Products and Merchandising', order: 500 } }),
    item('products', 'catalog', undefined, 'catalog.read')]) }],
    pricing: [{ backoffice: capability('pricing', [item('prices', 'products', 'product', 'pricing.read')]) }]
}, 1, { permissions: ['catalog.read', 'pricing.read'] });
assert.equal(catalogue.product.navigation.find(entry => entry.id === 'products').group.label,
    'Products and Merchandising', 'same-module descendants must inherit the authorized parent group');
assert.equal(catalogue.pricing.navigation.find(entry => entry.id === 'prices').group.label,
    'Products and Merchandising', 'cross-module descendants must inherit the authorized parent group');
let gated = registry.applyFunctionalModuleEligibility(modules, {
    governedModules: ['product', 'pricing'], eligibleModules: ['product']
});
assert.deepEqual(Object.keys(gated), ['product'], 'inactive functional-module members must not enter the effective capability catalogue');
const ownedModules = {
    wasteCore: [{ functionalModuleIdentity: 'nodics.waste' }],
    product: [{ functionalModuleIdentity: 'nodics.commerce' }],
    projectUtility: [{}]
};
assert.deepEqual(Object.keys(registry.applyFunctionalModuleEligibility(ownedModules, {
    governedModules: [], eligibleModules: []
})), ['projectUtility'], 'missing durable records must not expose functional capabilities');
assert.deepEqual(Object.keys(registry.applyFunctionalModuleEligibility(ownedModules)), ['projectUtility'],
    'unavailable eligibility must not bypass declared functional ownership');
assert.deepEqual(Object.keys(registry.applyFunctionalModuleEligibility(ownedModules, {
    governedModules: ['product', 'nodics.commerce'], eligibleModules: ['product', 'nodics.commerce']
})), ['product', 'projectUtility'], 'only the registered active functional owner is eligible');
assert.deepEqual(Object.keys(registry.applyFunctionalModuleEligibility({
    backoffice: [{ functionalModuleIdentity: 'nodics.platform' }],
    profile: [{ functionalModuleIdentity: 'nodics.platform' }]
}, { governedModules: ['nodics.platform', 'axis'], eligibleModules: ['nodics.platform', 'axis'] })),
['backoffice', 'profile'], 'validated lease ownership survives a narrower technical-member list from another server');
assert.deepEqual(Object.keys(registry.applyFunctionalModuleEligibility(ownedModules, {
    eligibleModules: ['wasteCore']
})), ['projectUtility'], 'an eligible member cannot bypass an ineligible functional owner');
assert.deepEqual(Object.keys(registry.applyFunctionalModuleEligibility({
    wasteCore: [{ functionalModuleIdentity: 'nodics.waste' }, { functionalModuleIdentity: 'nodics.other' }]
}, { eligibleModules: ['wasteCore', 'nodics.waste'] })), [], 'all declared instance owners must be eligible');
assert.throws(() => registry.buildCatalogue({ product: [{ backoffice: capability('one', []) },
    { backoffice: capability('two', []) }] }, 1, { permissions: ['catalog.read'] }), /Inconsistent BackOffice capability providers/);
let roleLocal = capability('product', [item('catalog', undefined, undefined, 'catalog.read')]);
roleLocal.navigation[0].lifecycleActions = [{ id: 'archive', permission: 'catalog.archive', featureState: 'ACTIVE' }];
let operational = structuredClone(roleLocal);
operational.navigation[0].lifecycleActions[0].featureState = 'DISABLED';
let selected = registry.selectMetadata('product', [{ backoffice: roleLocal }, { backoffice: operational }]);
assert.equal(selected.navigation[0].lifecycleActions[0].featureState, 'ACTIVE',
    'a structurally identical action remains available when one registered runtime role can execute it');
assert.equal(operational.navigation[0].lifecycleActions[0].featureState, 'DISABLED', 'selection must not mutate provider metadata');
let inconsistentAction = structuredClone(operational);
inconsistentAction.navigation[0].lifecycleActions[0].permission = 'catalog.delete';
assert.throws(() => registry.selectMetadata('product', [{ backoffice: roleLocal }, { backoffice: inconsistentAction }]),
    /Inconsistent BackOffice capability providers/, 'only role-local availability may differ');
assert.throws(() => registry.buildCatalogue({ first: [{ backoffice: capability('first', [item('duplicate', undefined, undefined, 'read')]) }],
    second: [{ backoffice: capability('second', [item('duplicate', undefined, undefined, 'read')]) }] }, 1, { permissions: ['read'] }),
    /Duplicate BackOffice navigation id/);
// An owner can omit one scoped workspace from receivers that cannot serve it.
const scopedMerchant = item('merchant', undefined, undefined, 'merchant.redeem');
scopedMerchant.workbenchPresentation = { ownerSelector: { publicationRole: 'OPERATIONAL' } };
const sharedReceipt = item('receipts', undefined, undefined, 'receipts.read');
const roleProvider = (publication, navigation) => ({
    runtimeRole: { code: publication.toLowerCase(), publication },
    backoffice: capability('digital', structuredClone(navigation)),
});
const merchantOwner = roleProvider('OPERATIONAL', [scopedMerchant, sharedReceipt]);
const authoringPeer = roleProvider('STAGED', [sharedReceipt]);
for (const providers of [[merchantOwner, authoringPeer], [authoringPeer, merchantOwner]]) {
    const projection = registry.selectMetadata('digital', providers);
    assert.deepEqual(projection.navigation.find(entry => entry.id === 'merchant'), scopedMerchant);
    assert.equal(registry.authorizeNavigation(projection.navigation, []).some(entry => entry.id === 'merchant'), false);
}
assert.equal(registry.selectMetadata('digital', [authoringPeer]).navigation.some(entry => entry.id === 'merchant'), false,
    'retiring the last matching registration removes its workspace');
const changed = delta => ({ ...structuredClone(scopedMerchant), ...delta });
for (const providers of [
    [merchantOwner, authoringPeer, roleProvider('OPERATIONAL', [sharedReceipt])],
    [roleProvider('OPERATIONAL', [sharedReceipt]), roleProvider('STAGED', [scopedMerchant, sharedReceipt])],
    [roleProvider('OPERATIONAL', [changed({ workbenchPresentation: {} }), sharedReceipt]), authoringPeer],
    [merchantOwner, authoringPeer, roleProvider('OPERATIONAL', [changed({ route: '/different' }), sharedReceipt])],
    [merchantOwner, authoringPeer, roleProvider('OPERATIONAL', [changed({ requiredPermissions: ['*'] }), sharedReceipt])],
    [merchantOwner, roleProvider('STAGED', [{ ...sharedReceipt, route: '/different' }])],
]) assert.throws(() => registry.selectMetadata('digital', providers), /Inconsistent BackOffice capability providers/);
assert.equal(authoringPeer.backoffice.navigation.length, 1, 'scope projection does not mutate the registered source');

// Optional action state has the same ACTIVE default as Axis's admitted navigation contract.
for (const [state, expected] of [[undefined, 'ACTIVE'], ['PREVIEW', 'PREVIEW'], ['DISABLED', 'DISABLED'], ['HIDDEN', 'HIDDEN']]) {
    const metadata = structuredClone(roleLocal);
    if (state === undefined) delete metadata.navigation[0].lifecycleActions[0].featureState;
    else metadata.navigation[0].lifecycleActions[0].featureState = state;
    const before = structuredClone(metadata);
    const projected = registry.selectMetadata('product', [{ backoffice: metadata }]);
    assert.equal(projected.navigation[0].lifecycleActions[0].featureState, expected);
    assert.deepEqual(metadata, before, 'action state aggregation must not mutate provider authority');
    assert.equal(registry.authorizeNavigation(projected.navigation, ['catalog.read']).flatMap(row => row.lifecycleActions || []).length, 0,
        'a default or preview state must never grant its action permission');
}
const originalServices = global.SERVICE;
try {
    global.SERVICE = Object.assign({}, originalServices, { DefaultBackofficeCapabilityDefinitionService:
        require('../../../../nodics.foundation/modules/nService/src/service/module/defaultBackofficeCapabilityDefinitionService') });
    const office = require('../src/service/defaultBackofficeBackofficeCapabilityService').getCapability();
    const setup = registry.authorizeNavigation(office.navigation, ['backoffice.bootstrap.view',
        'backoffice.application.initialization.view', 'documentation.navigation.update']);
    assert(setup.some(row => row.id === 'setup-accelerators'));
    assert(!setup.some(row => ['documentation-management', 'documentation-navigation', 'imports-exports'].includes(row.id)));
    const reader = registry.authorizeNavigation(office.navigation, ['backoffice.bootstrap.view', 'import.release.view']);
    assert(reader.some(row => row.id === 'imports-exports'));
    assert(!reader.some(row => row.requiredPermissions?.includes('backoffice.registry.view')));
    SERVICE.DefaultBackofficeDiscoveryService = { getSnapshot: () => ({ internal: true }) };
    assert.equal(registry.buildCatalogue(modules, 1, { permissions: ['catalog.read'] }).product.contract, undefined);
    assert.equal(registry.buildCatalogue(modules, 1, { permissions: ['backoffice.registry.view'] }).product.contract.internal, true);
    const metadata = require('../../../../nodics.wcms/modules/editorial/src/service/defaultEditorialBackofficeCapabilityService').getCapability();
    const projected = registry.selectMetadata('editorial', [{ backoffice: metadata }]);
    const operator = registry.authorizeNavigation(projected.navigation, ['*']);
    assert.equal(operator.find(row => row.id === 'editorial-content').lifecycleActions.length, 7,
        'the real Editorial owner contribution must retain all admitted actions');
    assert(operator.find(row => row.id === 'editorial-content').lifecycleActions.every(action => action.featureState === 'ACTIVE'));
    assert.equal(operator.find(row => row.id === 'article-editor').featureState, 'DISABLED', 'unfinished workspaces remain explicitly disabled');
    assert.equal(registry.authorizeNavigation(projected.navigation, ['editorial.backoffice.read'])
        .find(row => row.id === 'editorial-content').lifecycleActions.length, 0);
} finally { global.SERVICE = originalServices; }
console.log('BackOffice capability registry service validated');
