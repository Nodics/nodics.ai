/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module publish/test/storeRolloutWorkspaceRegistration
 * @description Verifies Store rollout navigation against the registered receiver role and published BackOffice contract.
 * @owner publish
 * @layer test
 * @override Extend receiver fixtures when adding supported publication placements.
 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const provider = require('../src/service/defaultPublishBackofficeCapabilityService');
const definition = require('../../nService/src/service/module/defaultBackofficeCapabilityDefinitionService');
const contracts = require('../../../../nodics.platform/modules/backoffice/src/service/contract/defaultBackofficeContractService');
const registry = require('../../../../nodics.platform/modules/backoffice/src/service/registry/defaultBackofficeCapabilityRegistryService');

test('registered rollout workspaces select the exact eligible receiver, including split delivery roles', t => {
    const before = Object.getOwnPropertyDescriptors(global);
    t.after(() => {
        for (const name of ['CONFIG', 'SERVICE']) {
            if (before[name]) Object.defineProperty(global, name, before[name]);
            else delete global[name];
        }
    });
    const placement = (code, publication, serverCode, modules) => ({
        serverCode, runtimeRole: { code, publication }, modules: ['publish', ...modules], remoteModules: [],
    });
    const warehouse = placement('WAREHOUSE', 'OPERATIONAL', 'stock', ['inventory']);
    const online = placement('SHOP', 'ONLINE', 'catalogue', ['product']);
    const staged = placement('SHOP_STAGED', 'STAGED', 'author', ['product']);
    let current, exposed = true, graph = [warehouse, staged];
    global.CONFIG = { get: key => key === 'runtimeRole' ? current.runtimeRole :
        { categories: { publicationLifecycle: { enabled: exposed } } } };
    global.SERVICE = {
        DefaultBackofficeCapabilityDefinitionService: definition,
        DefaultPublicationDeliverySelectionService: { eligibleOwners: () =>
            current.runtimeRole.publication === 'STAGED' ? [] : current.modules.filter(name => name !== 'publish') },
        DefaultDeploymentModuleOwnershipService: {
            runtimeTopology: () => graph,
            selectedModuleMetadata: (_field, publication) => graph.filter(row => row.runtimeRole.publication === publication)
                .flatMap(row => row.modules.filter(name => name !== 'publish').map(moduleName => ({ moduleName }))),
        },
    };
    const capabilityFor = row => { current = row; return provider.getCapability(); };
    const workspace = row => capabilityFor(row).navigation.find(item => item.backendWorkspace?.workspaceCode === 'publish.storeRollout');
    assert.equal(workspace(warehouse).route, '/publishing/store-rollouts');
    assert.deepEqual(workspace(warehouse).requiredPermissions, ['publish.lifecycle.withdraw']);
    assert.equal(workspace(staged), undefined);
    exposed = false;
    assert.equal(workspace(warehouse), undefined);
    exposed = true;
    graph = [warehouse, online, staged];
    const providers = graph.map(row => ({ runtimeRole: row.runtimeRole, backoffice: capabilityFor(row) }));
    const contributions = registry.alignRoleNavigation('publish', providers);
    for (const capability of contributions) {
        const entries = capability.navigation.filter(item => item.backendWorkspace?.workspaceCode === 'publish.storeRollout');
        assert.equal(entries.length, 2);
        assert(contracts.validateNavigation(entries));
        assert.deepEqual(new Set(entries.map(item => item.route)), new Set([
            '/publishing/store-rollouts/warehouse-operational', '/publishing/store-rollouts/shop-online',
        ]));
        for (const entry of entries) {
            const selector = entry.backendWorkspace.ownerSelector;
            assert.equal(providers.filter(p => p.runtimeRole.code === selector.runtimeRoleCode &&
                p.runtimeRole.publication === selector.publicationRole).length, 1);
        }
    }
    graph.push({ ...warehouse, serverCode: 'other-stock' });
    assert.equal(workspace(warehouse), undefined);
    assert.equal(workspace(graph[3]), undefined);
    assert.ok(workspace(online));
});
