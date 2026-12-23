/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
/**
 * @module publish/test/publicationDeliverySelectionContract.test
 * @description Covers the scenarios “manifest installation creates a draft and only original Platform management can approve the reviewed scope” and “active snapshot cannot drop or reactivate effective tombstones and refuses missing/duplicate policy evidence”.
 * @layer test
 * @owner publish
 * @override Add project-specific cases in the contributing module’s test suite.
 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const owner = require('../src/service/defaultPublicationDeliverySelectionService');
const middleware = require('../src/interceptors/interceptors');
const bindings = require('../../nConfig/src/service/defaultConfigurationBindingService');
const saveInitializer = require('../../nDatabase/database/src/service/procs/save/defaultModelSaveInitializerService');
const queryBuilder = require('../../nDatabase/database/src/service/procs/query/defaultModelQueryBuilderPipelineService');
const { default: databaseSchemas } = require('../../nDatabase/database/src/schemas/schemas');
const { publish: publishSchemas } = require('../src/schemas/schemas');
const policyCode = 'publicationDeliveryPolicy:pricing';
const selected = { storeCode: 'storeA', enterpriseCode: 'merchantA', status: 'ACTIVE', rootCodes: ['bookA'] };
const conditional = { storeCode: 'storeB', enterpriseCode: 'merchantB', status: 'ACTIVE', rootCodes: ['bookB'],
    composition: { name: 'storefront', member: 'appB' } };
const schemaModel = { rawSchema: { definition: { ...databaseSchemas.super.definition,
    ...databaseSchemas.base.definition, ...publishSchemas.publicationDeliveryPolicy.definition } } };
const LOG = { debug() {} };

function fixture(t, tenant) {
    const present = ['SERVICE', 'CONFIG', 'NODICS', 'UTILS'].filter(key => Object.hasOwn(global, key));
    const original = Object.fromEntries(['SERVICE', 'CONFIG', 'NODICS', 'UTILS'].map(key => [key, global[key]]));
    t.after(() => {
        for (const key of Object.keys(original)) {
            if (present.includes(key)) global[key] = original[key]; else delete global[key];
        }
    });
    const state = { rows: [], writes: 0, admin: true, lookupFails: false, store: selected.enterpriseCode };
    const policy = { code: policyCode, ownerModule: 'pricing', tenant, status: 'DRAFT', revision: 0, stores: [selected, conditional] };
    const request = { tenant, authData: { tenant, principalType: 'human', tokenType: 'access', loginId: 'reviewer' },
        contribution: { installer: 'PUBLICATION_DELIVERY_POLICY_DRAFTS', selectionPolicy: 'EXPLICIT', dataType: 'sample' } };
    global.NODICS = { getRawModule: moduleName => moduleName === 'pricing' ? { metaData: { nodics: {
        publicationDeliveryPolicy: { rootCodesRequired: true },
    } } } : undefined, getModels: (moduleName, partition) => {
        assert.equal(moduleName, 'publish');
        assert.equal(partition, tenant);
        return { publicationDeliveryPolicy: schemaModel };
    } };
    global.UTILS = { createModelName: name => name, isBlank: value => !value || !Object.keys(value).length };
    global.CONFIG = { get: key => ({ runtimeRole: { publication: 'OPERATIONAL' },
        activeModules: { compositions: { storefront: { domains: [{ code: 'appA' }, { code: 'appB' }], selection: 'appA' } } },
    }[key]) };
    global.SERVICE = {
        DefaultModuleService: { isLocalModuleActive: moduleName => moduleName === 'pricing' },
        DefaultIdentityGovernanceService: { getSystemAuthData: () => ({ isSystem: true }) },
        DefaultSecuredRequestPipelineService: {
            getAuthorizationView: require('../../nRouter/src/service/request/defaultSecuredRequestPipelineService').getAuthorizationView,
            hasPlatformFullAccess: () => state.admin,
            getGrantedPermissions: () => ['publish.lifecycle.withdraw'],
            isPermissionGranted: (permission, grants) => grants.includes(permission),
        },
        DefaultConfigurationBindingService: bindings,
        DefaultModelSaveInitializerService: { ...saveInitializer, LOG },
        DefaultPropertyInitialValueProviderService: { getCurrentTimestamp: () => new Date() },
        DefaultStoreContextService: { resolveMerchantStore: async (r, enterpriseCode) => {
            assert.equal(r.tenant, tenant);
            assert.equal(r.authData.isSystem, true);
            return { code: r.storeCode, enterpriseCode: r.storeCode === selected.storeCode ? state.store : enterpriseCode, revision: 1 };
        } },
        DefaultDataReleaseService: { readContributionPayload: async (_contribution, installer, name) => {
            assert.equal(installer, 'PUBLICATION_DELIVERY_POLICY_DRAFTS');
            assert.equal(name, 'publicationDeliveryPolicies.json');
            return { contractVersion: 1, policies: [structuredClone(policy)] };
        } },
        DefaultPublicationDeliveryPolicyService: {
            get: async r => {
                assert.deepEqual(r.query, { tenant, ownerModule: 'pricing' });
                assert.equal(r.options.skipItemCache, true);
                if (state.lookupFails) throw new Error('Owner database unavailable');
                return { code: 'SUC_FIND_00000', count: state.rows.length, result: structuredClone(state.rows) };
            },
            save: async r => {
                r.schemaModel = schemaModel;
                let stopped = false;
                const continuePipeline = { nextSuccess() {}, stop() { stopped = true; }, error(_r, _response, error) { throw error; } };
                const builder = { ...queryBuilder, LOG };
                builder.buildFromOriginalQuery(r, {}, continuePipeline);
                if (!stopped) builder.buildPrimeryQuery(r, {}, continuePipeline);
                SERVICE.DefaultModelSaveInitializerService.applyDefaultValues(r, {}, continuePipeline);
                assert.equal(r.model.active, true);
                assert(r.model.created instanceof Date);
                if (state.tamperWrite) state.tamperWrite(r);
                assert.equal(owner.protect(r), true);
                assert.deepEqual(r.query, { tenant, code: policyCode, ownerModule: 'pricing' });
                assert.equal(r.options.insertOnly, true);
                assert.equal(state.rows.length, 0);
                state.writes++;
                state.rows = [{ ...structuredClone(r.model), _id: 'row-' + tenant }];
                return { code: 'SUC_SAVE_00000', result: structuredClone(state.rows[0]) };
            },
            update: async r => {
                if (state.tamperWrite) state.tamperWrite(r);
                assert.equal(owner.protect(r), true);
                assert.equal(r.options.upsert, false);
                assert.equal(state.rows[0].revision, r.query.revision);
                state.writes++;
                state.rows = [{ ...structuredClone(r.model), _id: state.rows[0]._id }];
                return { code: 'SUC_UPD_00000', result: { acknowledged: true, matchedCount: 1, modifiedCount: 1 } };
            },
        },
    };
    return { policy, state, request };
}

test('compact and historical Samples create identical drafts and cannot change the import scope or grant approval', async t => {
    const { request, policy, state } = fixture(t, 'tenantA');
    const expected = await owner.draftRecords(request);
    const row = { ownerModule: policy.ownerModule, stores: policy.stores };
    const source = { contractVersion: 2, tenant: request.tenant, policies: [row] };
    SERVICE.DefaultDataReleaseService.readContributionPayload = async () => source;
    assert.deepEqual(await owner.draftRecords(request), expected);
    await assert.rejects(owner.installContribution({ ...request, tenant: 'anotherTenant' }));
    for (const field of ['code', 'tenant', 'revision', 'approval', 'status']) {
        source.policies = [{ ...row, [field]: policy[field] }];
        await assert.rejects(owner.installContribution(request));
    }
    source.policies = [row, row];
    await assert.rejects(owner.installContribution(request));
    assert.equal(state.writes, 0);
    source.policies = [row];
    await owner.installContribution(request);
    await owner.installContribution(request);
    assert.equal(state.writes, 1);
    assert.equal(state.rows[0].status, 'DRAFT');
});

test('manifest installation creates a draft and only original Platform management can approve the reviewed scope', async t => {
    const { request, state } = fixture(t, 'tenantA');
    assert.deepEqual(await owner.resolve({ tenant: request.tenant, storeCode: 'storeA' }, 'pricing'), { adopted: false });
    assert.equal((await owner.preflightContribution(request)).ready, true);
    assert.equal(state.writes, 0);
    await owner.installContribution(request);
    assert.equal(state.rows[0].status, 'DRAFT');
    assert.deepEqual(await owner.resolve({ tenant: request.tenant, storeCode: 'storeA' }, 'pricing'), { adopted: false });
    state.admin = false;
    await assert.rejects(owner.approve(request, 'pricing', { expectedRevision: 0, confirmed: true }));
    state.admin = true;
    await assert.rejects(owner.approve({ ...request, authData: { ...request.authData, tenant: 'foreign' } }, 'pricing',
        { expectedRevision: 0, confirmed: true }));
    await assert.rejects(owner.approve(request, 'pricing', { expectedRevision: 1, confirmed: true }));
    await assert.rejects(owner.approve(request, 'pricing', { expectedRevision: 0, confirmed: true,
        stores: [{ ...selected, rootCodes: ['otherBook'] }, conditional] }));
    assert.equal(state.writes, 1);
    const approved = await owner.approve(request, 'pricing', { expectedRevision: 0, confirmed: true });
    assert.equal(approved.revision, 1);
    await owner.installContribution(request);
    assert.equal(state.writes, 2);
    assert.deepEqual(await owner.resolve({ tenant: request.tenant, storeCode: 'storeA' }, 'pricing'),
        { adopted: true, selected: true, rootCodes: ['bookA'], revision: 1 });
    assert.deepEqual(await owner.resolve({ tenant: request.tenant, storeCode: 'storeB' }, 'pricing'), { adopted: true, selected: false });
    assert.deepEqual(await owner.resolve({ tenant: request.tenant, storeCode: 'unselected' }, 'pricing'), { adopted: true, selected: false });
    const scope = { tenant: request.tenant, storeCode: 'storeA' };
    const authority = SERVICE.DefaultStoreContextService;
    const originalLookup = authority.resolveMerchantStore;
    authority.resolveMerchantStore = async (...args) => {
        const store = await originalLookup(...args);
        scope.storeCode = 'storeB';
        return store;
    };
    await assert.rejects(owner.resolve(scope, 'pricing'), /policy is unavailable/);
    authority.resolveMerchantStore = originalLookup;
    state.lookupFails = true;
    await assert.rejects(owner.resolve({ tenant: request.tenant, storeCode: 'storeA' }, 'pricing'), /database unavailable/);
    state.lookupFails = false;
    state.store = 'foreign';
    await assert.rejects(owner.resolve({ tenant: request.tenant, storeCode: 'storeA' }, 'pricing'));
    const deliveryMiddleware = Object.values(middleware).filter(entry => entry.item === 'publicationDeliveryPolicy');
    assert.equal(deliveryMiddleware.length, 3);
    assert(deliveryMiddleware.every(entry => entry.handler === 'DefaultPublicationDeliverySelectionService.protect'));
    assert.throws(() => owner.protect({ tenant: request.tenant, model: approved }));
});

test('active snapshot cannot drop or reactivate effective tombstones and refuses missing/duplicate policy evidence', async t => {
    const { request, state } = fixture(t, 'tenantB');
    await owner.installContribution(request);
    await owner.approve(request, 'pricing', { expectedRevision: 0, confirmed: true });
    await assert.rejects(owner.approve(request, 'pricing', { expectedRevision: 1, confirmed: true, stores: [conditional] }));
    const revoked = { ...selected, status: 'REVOKED' };
    await owner.approve(request, 'pricing', { expectedRevision: 1, confirmed: true, stores: [revoked, conditional] });
    await assert.rejects(owner.resolve({ tenant: request.tenant, storeCode: 'storeA' }, 'pricing'));
    await assert.rejects(owner.approve(request, 'pricing', { expectedRevision: 2, confirmed: true, stores: [selected, conditional] }));
    state.rows.push(structuredClone(state.rows[0]));
    await assert.rejects(owner.resolve({ tenant: request.tenant, storeCode: 'newStore' }, 'pricing'));
    state.rows = [];
    await assert.rejects(owner.resolve({ tenant: request.tenant, storeCode: 'storeA' }, 'pricing'));
    assert.equal(state.writes, 3);
});

test('generated default initialization admits only the original untouched private write', async t => {
    const { request, state } = fixture(t, 'tenantC');
    state.tamperWrite = command => { command.model.stores[0].rootCodes = ['otherRoot']; };
    await assert.rejects(owner.installContribution(request), /policy is unavailable/);
    assert.equal(state.writes, 0);
    delete state.tamperWrite;
    await owner.installContribution(request);
    state.tamperWrite = command => { delete command.query.revision; };
    await assert.rejects(owner.approve(request, 'pricing', { expectedRevision: 0, confirmed: true }), /policy is unavailable/);
    assert.equal(state.writes, 1);
    assert.equal((await owner.read(request.tenant, 'pricing')).status, 'DRAFT');
});

test('a failed lookup or competing identical write cannot establish delivery approval', async t => {
    const { request, state } = fixture(t, 'tenantOriginal');
    const repository = SERVICE.DefaultPublicationDeliveryPolicyService;
    const get = repository.get, save = repository.save, update = repository.update;
    for (const partial of [{ code: 'SUC_SAVE_00000' }, { failed: true }, { count: undefined }, { totalCount: 1 }]) {
        repository.get = async r => ({ ...await get(r), ...partial });
        await assert.rejects(owner.installContribution(request), /policy is unavailable/);
        assert.equal(state.writes, 0);
    }
    repository.get = get;
    for (const partial of [{ failed: true }, { code: 'SUC_UPD_00000' }, { result: { code: policyCode } }]) {
        repository.save = async r => ({ ...await save(r), ...partial });
        await assert.rejects(owner.installContribution(request), /policy is unavailable/);
        state.rows = [];
    }
    repository.save = async r => {
        const receipt = await save(r);
        state.rows[0]._id = 'different-row';
        return receipt;
    };
    await assert.rejects(owner.installContribution(request), /policy is unavailable/);
    state.rows = [];
    repository.save = save;
    await owner.installContribution(request);
    const command = { confirmed: true, expectedRevision: 0 };
    repository.update = async r => {
        await update(r);
        return { code: 'SUC_UPD_00000', result: { acknowledged: true, matchedCount: 0, modifiedCount: 0 } };
    };
    await assert.rejects(owner.approve(request, 'pricing', command), /policy is unavailable/);
    assert.equal(state.rows[0].status, 'ACTIVE');
});

test('authorized rollout routes create, correct, approve, amend and revoke with no Sample or implicit approval', async t => {
    const { request, state } = fixture(t, 'humanFirstUse');
    const controller = require('../src/controller/defaultPublicationLifecycleController');
    const routes = require('../src/router/routers').publish.publicationDeliveryPolicy;
    SERVICE.DefaultPublicationDeliverySelectionService = owner;
    SERVICE.DefaultDataReleaseService.readContributionPayload = () => assert.fail('No Sample is selected');
    NODICS.getActiveModules = () => ['pricing', 'inventory', 'workflow'];
    const http = (operation, body) => new Promise((resolve, reject) => {
        const command = { ...request, httpRequest: { params: { ownerModule: 'pricing' }, body } };
        controller[operation](command, (err, res) => err ? reject(err) : resolve(res.result));
    });
    for (const key of ['deliveryPolicyRead', 'deliveryPolicyDraft', 'deliveryPolicyConfirm', 'deliveryPolicyOwners']) {
        assert.equal(routes[key].secured, true);
        assert.deepEqual(routes[key].authTokenTypes, ['access']);
        assert.deepEqual(routes[key].accessGroups, ['platformAdministratorUserGroup']);
        assert.equal(routes[key].permission, 'publish.lifecycle.withdraw');
        assert.equal(routes[key].operation, key);
    }
    assert.deepEqual(await http('deliveryPolicyOwners'), [{ ownerModule: 'pricing', rootCodesRequired: true }]);
    assert.equal(await http('deliveryPolicyRead'), null);
    state.admin = false;
    await assert.rejects(http('deliveryPolicyOwners'));
    await assert.rejects(http('deliveryPolicyDraft', { stores: [selected] }));
    state.admin = true;
    const save = stores => http('deliveryPolicyDraft', { stores });
    const confirm = (revision, stores) => http('deliveryPolicyConfirm', { expectedRevision: revision, confirmed: true, stores });
    await assert.rejects(save([]));
    await assert.rejects(save([{ ...selected, enterpriseCode: 'foreign' }]));
    await assert.rejects(save([{ ...selected, status: 'REVOKED' }]));
    await assert.rejects(save([conditional]));
    await assert.rejects(http('deliveryPolicyDraft', { stores: [selected], tenant: 'outside' }));
    const draft = await save([selected]);
    assert.equal(draft.status, 'DRAFT');
    assert.deepEqual(await save([selected]), draft);
    assert.deepEqual(await owner.resolve({ tenant: request.tenant, storeCode: 'storeA' }, 'pricing'), { adopted: false });
    const edited = { ...selected, rootCodes: ['bookB'] };
    await assert.rejects(save([edited]));
    const corrected = await http('deliveryPolicyDraft', { expectedRevision: 0, stores: [edited] });
    assert.equal(corrected.revision, 1);
    assert.equal(corrected.status, 'DRAFT');
    await assert.rejects(save([edited]));
    await assert.rejects(confirm(0));
    await assert.rejects(confirm(1, [selected]));
    const active = await confirm(1);
    assert.deepEqual(active.approval.digest, owner.digest(request.tenant, 'pricing', 2, [edited]));
    await assert.rejects(confirm(1));
    await assert.rejects(save([edited]));
    assert.deepEqual(await owner.resolve({ tenant: request.tenant, storeCode: 'storeB' }, 'pricing'), { adopted: true, selected: false });
    const expanded = { ...edited, rootCodes: ['bookB', 'bookC'] };
    assert.equal((await confirm(2, [expanded])).revision, 3);
    assert.deepEqual((await owner.resolve({ tenant: request.tenant, storeCode: 'storeA' }, 'pricing')).rootCodes, expanded.rootCodes);
    const revoked = { ...expanded, status: 'REVOKED' };
    await assert.rejects(confirm(3, [{ ...revoked, rootCodes: ['other'] }]));
    assert.equal((await confirm(3, [revoked])).revision, 4);
    await assert.rejects(confirm(4, [{ ...revoked, rootCodes: ['other'] }]));
    await assert.rejects(confirm(4, [expanded]));
    await assert.rejects(confirm(4, []));
    await assert.rejects(owner.resolve({ tenant: request.tenant, storeCode: 'storeA' }, 'pricing'));
    assert.deepEqual((await http('deliveryPolicyRead')).stores, [revoked]);
    assert.equal(state.writes, 5);
});

test('draft verification pins the original caller, tenant and proposed Store across asynchronous checks', async t => {
    const { request, state } = fixture(t, 'firstUseChangedIdentity');
    const authority = SERVICE.DefaultStoreContextService;
    const resolve = authority.resolveMerchantStore;
    for (const tamper of [
        (command) => { command.tenant = 'foreign'; },
        (command) => { command.authData.loginId = 'anotherOperator'; },
        (_command, input) => { input.stores[0].rootCodes.push('extra'); },
        () => { state.admin = false; },
    ]) {
        const command = structuredClone(request), input = { stores: [structuredClone(selected)] };
        state.admin = true;
        authority.resolveMerchantStore = async (...args) => {
            const match = await resolve(...args);
            tamper(command, input);
            return match;
        };
        await assert.rejects(owner.saveDraft(command, 'pricing', input));
        assert.equal(state.writes, 0);
    }
});

test('two operators racing for the first draft cannot replace one another and a changed reader cannot receive the policy', async t => {
    const { request, state } = fixture(t, 'competingFirstUse');
    const repository = SERVICE.DefaultPublicationDeliveryPolicyService;
    const get = repository.get;
    let opens = 0, release;
    const both = new Promise(resolve => { release = resolve; });
    repository.get = async command => {
        const snapshot = await get(command);
        if (++opens <= 2) {
            if (opens === 2) release();
            await both;
        }
        return snapshot;
    };
    const second = { ...request, authData: { ...request.authData, loginId: 'secondOperator' } };
    const attempts = await Promise.allSettled([
        owner.saveDraft(request, 'pricing', { stores: [selected] }),
        owner.saveDraft(second, 'pricing', { stores: [{ ...selected, rootCodes: ['bookB'] }] }),
    ]);
    const successes = attempts.filter(item => item.status === 'fulfilled');
    assert.equal(successes.length, 1);
    assert.equal(state.writes, 1);
    assert.deepEqual(await owner.read(request.tenant, 'pricing'), successes[0].value);
    SERVICE.DefaultPublicationDeliverySelectionService = owner;
    const controller = require('../src/controller/defaultPublicationLifecycleController');
    const command = { ...request, httpRequest: { params: { ownerModule: 'pricing' } } };
    repository.get = async query => {
        const value = await get(query);
        command.authData = { ...command.authData, loginId: 'changedReader' };
        return value;
    };
    await assert.rejects(controller.deliveryPolicyRead(command));
});

test('Store authority defaults only on an admitted delivery owner', t => {
    fixture(t, 'default');
    assert.equal(owner.owner('pricing').storeAuthority, 'DefaultStoreContextService');
    assert.throws(() => owner.owner('unknown'), /unavailable/);
    const raw = NODICS.getRawModule('pricing');
    NODICS.getRawModule = () => raw;
    const policy = raw.metaData.nodics.publicationDeliveryPolicy;
    policy.storeAuthority = 'DefaultPartnerStoreService';
    assert.equal(owner.owner('pricing').storeAuthority, 'DefaultPartnerStoreService');
    policy.storeAuthority = '';
    assert.throws(() => owner.owner('pricing'), /unavailable/);
});
