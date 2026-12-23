/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
/**
 * @module publish/test/publicationRolloutStoreChoices
 * @description Exercises the Store selection route through nRouter with the original operator and Store owner.
 * @layer test
 * @owner publish
 * @override Keep actor, tenant, Store and pagination boundaries when extending rollout discovery.
 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const owner = require('../src/service/defaultPublicationDeliverySelectionService');
const controller = require('../src/controller/defaultPublicationLifecycleController');
const route = require('../src/router/routers').publish.publicationDeliveryPolicy.deliveryPolicyStores;
const dispatcher = require('../../nRouter/src/service/request/defaultRequestHandlerPipelineService');
const store = require('../../../../nodics.commerce/modules/baseCommerce/modules/store/src/service/defaultStoreContextService');
const utils = require('../../nDatabase/database/src/utils/utils');

test('Store selection uses the authorized tenant and a bounded ordered owner page through the real callback dispatcher', async t => {
    const keys = ['SERVICE', 'CONFIG', 'UTILS', 'NODICS', 'CONTROLLER'];
    const descriptors = Object.fromEntries(keys.map(key => [key, Object.getOwnPropertyDescriptor(global, key)]));
    t.after(() => {
        for (const key of keys) {
            if (descriptors[key]) Object.defineProperty(global, key, descriptors[key]);
            else delete global[key];
        }
    });
    const grant = { tenant: 'tenantA', principalType: 'human', tokenType: 'access', loginId: 'reviewer' };
    const request = { tenant: 'tenantA', authData: { ...grant }, router: route,
        httpRequest: { params: { ownerModule: 'pricing' }, query: { pageNumber: '2' } } };
    const row = { tenant: 'tenantA', code: 'outlet26', name: 'Shop', enterpriseRef: 'merchantA', revision: 7, status: 'ACTIVE' };
    let admitted = true, reads = 0, intercept = () => {};
    global.SERVICE = {
        DefaultPublicationDeliverySelectionService: owner,
        DefaultModuleService: { isLocalModuleActive: name => ['pricing', 'store'].includes(name) },
        DefaultSecuredRequestPipelineService: {
            getAuthorizationView: require('../../nRouter/src/service/request/defaultSecuredRequestPipelineService').getAuthorizationView,
            hasPlatformFullAccess: () => admitted,
            getGrantedPermissions: () => ['publish.lifecycle.withdraw'],
            isPermissionGranted: (permission, grants) => grants.includes(permission) },
        DefaultLoggerService: { isSensitiveRequest: () => true },
        DefaultStoreContextService: store,
        DefaultStoreService: { get: async r => {
            reads++;
            assert.deepEqual(r.query, { tenant: 'tenantA', status: 'ACTIVE', active: { $ne: false } });
            assert.deepEqual(r.searchOptions, { pageSize: 25, pageNumber: 2, sort: { code: 1 } });
            assert.deepEqual(r.authData, grant);
            intercept();
            return { code: 'SUC_FIND_00000', count: 26, result: [row] };
        } },
    };
    global.UTILS = utils;
    global.NODICS = { getRawModule: name => name === 'pricing' ? { metaData: { nodics: {
        publicationDeliveryPolicy: { rootCodesRequired: true, storeAuthority: 'DefaultStoreContextService' },
    } } } : undefined };
    global.CONFIG = { get: key => key === 'runtimeRole' ? { publication: 'OPERATIONAL' } : undefined };
    global.CONTROLLER = { DefaultPublicationLifecycleController: controller };
    const invoke = () => new Promise((resolve, reject) => dispatcher.handleRequest.call(
        { ...dispatcher, LOG: { debug() {} } }, request, {}, {
            nextSuccess: (_r, response) => resolve(response.success.result), error: (_r, _s, error) => reject(error),
        }));
    assert.deepEqual(await invoke(), { pageNumber: 2, hasMore: false,
        stores: [{ code: 'outlet26', name: 'Shop', enterpriseCode: 'merchantA' }] });
    request.httpRequest.query.tenant = 'foreign';
    await assert.rejects(invoke());
    delete request.httpRequest.query.tenant;
    admitted = false;
    await assert.rejects(invoke());
    assert.equal(reads, 1);
    admitted = true;
    row.tenant = 'foreign';
    await assert.rejects(invoke());
    row.tenant = 'tenantA';
    row.enterpriseCode = 'otherMerchant';
    await assert.rejects(invoke());
    delete row.enterpriseCode;
    intercept = () => { request.authData.loginId = 'otherReviewer'; };
    await assert.rejects(invoke());
});
