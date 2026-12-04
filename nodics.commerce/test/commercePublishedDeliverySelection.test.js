/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.commerce/test/commercePublishedDeliverySelection.test
 * @description Checks that governed Store rollouts select delivery on each of the four Commerce owners.
 * @layer test
 * @owner nodics.commerce
 * @override Extend the nodics.commerce test fixtures and expectations when this owner contract changes.
 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const owners = Object.fromEntries(['pricing', 'tax', 'inventory', 'promotion'].map(domain => [domain,
    require('../modules/baseCommerce/modules/' + domain + '/src/service/default' + domain[0].toUpperCase() + domain.slice(1) + 'PublicationService')]));
const product = require('../modules/baseCommerce/modules/product/src/service/defaultProductDiscoveryService');

/** Exercises the normal Publication owner entrypoints using the approved Store evidence. */
test('the four Commerce owners admit only a governed rollout and preserve Product scope and revocation', async t => {
    const old = { CONFIG: global.CONFIG, SERVICE: global.SERVICE };
    t.after(() => Object.assign(global, old));
    let publicationRole = 'OPERATIONAL';
    global.CONFIG = { get: key => key === 'runtimeRole' ? { publication: publicationRole } : undefined };
    let approval, fail = false, queried = [];
    global.SERVICE = { DefaultModuleService: { isLocalModuleActive: () => true }, DefaultPublicationDeliverySelectionService: { resolve: async (request, domain) => {
        assert.equal(request.tenant, 'merchantTenant');
        queried.push(domain);
        if (fail) throw new Error('Revoked or unavailable');
        return approval;
    } }, DefaultProductPublicationTargetService: { activeVersions: async () => ['originalRetainedVersion'] } };
    const scope = { tenant: 'merchantTenant', storeCode: 'selectedStore' };
    for (const [domain, service] of Object.entries(owners)) {
        const owner = { ...service, publicationSettings: () => ({ runtimeRole: 'ONLINE' }) };
        approval = { adopted: false };
        assert.equal(await owner.deliveryEnabled(scope), false);
        await assert.rejects(async () => owner.deliveryRoots(scope), /unavailable|require/i);
        approval = { adopted: true, selected: true, rootCodes: ['approvedRoot'], revision: 1 };
        assert.equal(await owner.deliveryEnabled(scope), true);
        assert.deepEqual(await owner.deliveryRoots(scope), ['approvedRoot']);
        const reads = queried.length;
        publicationRole = 'STAGED';
        assert.equal(await owner.deliveryEnabled(scope), false);
        assert.equal(queried.length, reads);
        publicationRole = 'OPERATIONAL';
        if (domain === 'pricing') {
            owner.getTargetStatus = async () => ({ version: 'retainedBook', revision: 1 });
            owner.targetServices = () => ({ pointer: { get: async () => assert.fail('Changed rollout must refuse before querying row pointers') } });
        }
        owner.readActivated = async () => {
            approval = { adopted: true, selected: true, rootCodes: ['changedRoot'], revision: 2 };
            return [];
        };
        await assert.rejects(owner.readConfigured(scope), /policy changed during read|Bounded exact Pricing row selection required/);
        assert.equal(queried.at(-1), domain);
        approval = { adopted: true, selected: false };
        assert.equal(await owner.deliveryEnabled(scope), false);
        await assert.rejects(owner.deliveryRoots(scope), /unavailable/);
        fail = true;
        await assert.rejects(async () => owner.deliveryEnabled(scope), /Revoked or unavailable/);
        fail = false;
    }
    const discovery = { ...product, policy: () => ({ activationService: 'DefaultProductPublicationTargetService', activationScopes: [scope] }), serviceAuthData: () => ({}) };
    approval = { adopted: true, selected: false };
    assert.equal(await discovery.activeSelection(scope), undefined);
    approval = { adopted: true, selected: true, revision: 1 };
    assert.deepEqual(await discovery.activeSelection(scope), ['originalRetainedVersion']);
    SERVICE.DefaultProductPublicationTargetService.activeVersions = async () => {
        approval = { adopted: true, selected: false };
        return ['revokedDuringRead'];
    };
    await assert.rejects(discovery.activeSelection({ ...scope }), /delivery policy changed/);
    fail = true;
    await assert.rejects(discovery.activeSelection(scope), /Revoked or unavailable/);
    assert.equal(queried.at(-1), 'product');
});
