/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics. Copyright (c) 2026. Governed by the root LICENSE. */
'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { ObjectId } = require('mongodb');
const service = require('../src/service/identity/defaultRuntimeReceiverApprovalService');
const releases = require('../../nData/nImport/import/src/service/release/defaultDataReleaseService');

/**
 * @module auth/test/runtimeReceiverApprovalContract
 * @description Verifies exact snapshot adoption and revocation through isolated generated ports.
 * @layer test
 * @owner auth
 * @override Exercise project-specific behavior in the contributing module’s tests and retain the auth owner checks.
 */
test('an adopted receiver scope survives configuration removal and a revocation closes legacy fallback', async t => {
    const globals = Object.fromEntries(['CONFIG', 'CLASSES', 'NODICS', 'SERVICE'].map(key => [key, global[key]]));
    t.after(() => Object.assign(global, globals));
    const receiver = { project: 'reference', environment: 'native', server: 'storeServer' };
    const entries = [{ tenant: 'default', serviceId: 'apiAdmin', placements: [{ enterpriseCode: 'retailer', storeCode: 'retail' }] }];
    const scopedRequest = { tenant: 'default', authData: { tenant: 'default', principalType: 'service', entCode: 'default' } };
    let legacy = entries, stored, afterRead, readReceipt, saveReceipt, updateReceipt;
    let recordId = new ObjectId();
    let selection = { moduleName: 'store', scopeCode: 'placementRead', action: 'ADOPT', entries, digest: service.digest(entries) };
    const command = { tenant: 'default', authData: { principalType: 'human', tokenType: 'access', tenant: 'default',
        entCode: 'default', loginId: 'operator', userGroups: ['adminGroup'] }, contribution: {
        installer: 'RUNTIME_RECEIVER_APPROVALS', dataType: 'sample', selectionPolicy: 'EXPLICIT', destinationRole: 'COMMERCE', lifecycle: 'REFERENCE',
        moduleName: 'reference', releaseCode: 'reference:reviewed', version: '0.0.1', checksum: 'a'.repeat(64),
    } };
    global.CLASSES = { NodicsError: Error };
    global.CONFIG = { get: key => ({ runtimeRole: { publication: 'OPERATIONAL', code: 'COMMERCE' }, store: { placementRead: { callers: legacy } } })[key] };
    global.NODICS = { getEnvironmentName: () => receiver.project, getSelectedEnvironmentName: () => receiver.environment,
        getServerName: () => receiver.server, getModule: () => ({ rawSchema: {
            storeRuntimeReceiverApproval: { runtimeReceiverApprovalScopes: {
                placementRead: ['store', 'placementRead', 'callers'],
                governedOnly: null,
            } },
        } }) };
    global.SERVICE = {
        DefaultModuleService: { isLocalModuleActive: name => name === 'store' },
        DefaultIdentityGovernanceService: { getSystemAuthData: () => ({ isSystem: true }) },
        DefaultSecuredRequestPipelineService: { getEffectiveUserGroupCodes: groups => groups,
            isPermissionGranted: () => true, getGrantedPermissions: () => [] },
        DefaultDataReleaseService: { matchesContributionTenant: releases.matchesContributionTenant,
            readContributionPayload: async () => ({ contractVersion: 1, tenant: 'default', receiver, policies: [selection] }) },
        DefaultStoreRuntimeReceiverApprovalService: {
            get: async input => {
                service.guardRead(input);
                const result = stored ? [{ ...structuredClone(stored), _id: new ObjectId(recordId) }] : [];
                afterRead?.();
                return readReceipt?.(result) ?? { code: 'SUC_FIND_00000', result, count: result.length };
            },
            save: async input => {
                service.guardSave(input);
                assert.equal(input.options.insertOnly, true);
                assert.equal(stored, undefined);
                stored = structuredClone(input.model);
                return saveReceipt?.(stored) ?? { code: 'SUC_SAVE_00000', result: { ...structuredClone(stored), _id: new ObjectId(recordId) } };
            },
            update: async input => {
                service.guardUpdate(input);
                assert.equal(input.options.upsert, false);
                assert(Object.entries(input.query).every(([key, value]) => stored[key] === value));
                Object.assign(stored, structuredClone(input.model.$set));
                return updateReceipt?.() ?? { code: 'SUC_UPD_00000', result: { acknowledged: true, matchedCount: 1, modifiedCount: 1 } };
            },
        },
    };

    assert.throws(() => service.guardSave({ tenant: 'default' }));
    const compatibility = CONFIG.get;
    const second = { tenant: 'second', authData: { ...scopedRequest.authData, tenant: 'second' } };
    CONFIG.get = (key, tenant) => key === 'store' && tenant === 'second'
      ? { placementRead: { callers: [] } } : compatibility(key, tenant);
    const absent = await service.open(second, 'store', 'placementRead');
    assert.deepEqual(absent.entries, []);
    assert.deepEqual((await service.open(scopedRequest, 'store', 'placementRead')).entries, entries);
    assert.equal(await service.assertCurrent(absent, second, 'store', 'placementRead'), true);
    CONFIG.get = (key, tenant) => key === 'store' && tenant === 'second'
      ? { placementRead: { callers: [{ code: 'different' }] } } : compatibility(key, tenant);
    await assert.rejects(service.assertCurrent(absent, second, 'store', 'placementRead'));
    CONFIG.get = compatibility;
    const governedOnly = await service.open(scopedRequest, 'store', 'governedOnly');
    assert.deepEqual(governedOnly.entries, []);
    assert.equal(await service.assertCurrent(governedOnly), true);
    for (const invalid of [
        { code: 'SUC_SAVE_00000' }, { code: 'SUC_FIND_00000', failed: true },
        { code: 'SUC_FIND_00000', total: 1 }, { code: 'SUC_FIND_00000', acknowledged: false },
        { code: 'SUC_FIND_00000', data: { result: [] } }
    ]) {
        readReceipt = () => ({ result: [], count: 0, ...invalid });
        await assert.rejects(service.open(scopedRequest, 'store', 'placementRead'));
    }
    readReceipt = undefined;
    for (const invalid of [
        row => ({ code: 'SUC_UPD_00000', result: row }),
        row => ({ code: 'SUC_SAVE_00000', failed: true, result: row }),
        row => ({ code: 'SUC_SAVE_00000', result: { ...row, adoptionSource: null } }),
        row => ({ code: 'SUC_SAVE_00000', result: { ...row, acknowledged: false } }),
        row => ({ code: 'SUC_SAVE_00000', result: { ...row, _id: new ObjectId() } })
    ]) {
        saveReceipt = invalid;
        await assert.rejects(service.installContribution(command));
        stored = undefined;
    }
    saveReceipt = undefined;
    const expectedLegacy = await service.open(scopedRequest, 'store', 'placementRead');
    await assert.rejects(service.open(scopedRequest, 'store', 'placementRead', { requireAdopted: true }));
    assert.deepEqual((await service.preflightContribution(command)).approvalStates, [
        { moduleName: 'store', scopeCode: 'placementRead', status: 'ABSENT', digest: null },
    ]);
    assert.equal(stored, undefined);
    await service.installContribution(command);
    assert.deepEqual((await service.preflightContribution(command)).approvalStates, [
        { moduleName: 'store', scopeCode: 'placementRead', status: 'APPROVED', digest: selection.digest },
    ]);
    await assert.rejects(service.assertCurrent(expectedLegacy));
    legacy = [];
    await service.installContribution(command);
    const adopted = await service.open(scopedRequest, 'store', 'placementRead', { requireAdopted: true });
    assert.deepEqual(adopted.entries, entries);
    assert.equal(await service.assertCurrent(adopted), true);
    const originalRecordId = recordId;
    recordId = new ObjectId();
    await assert.rejects(service.assertCurrent(adopted));
    recordId = originalRecordId;
    const originalAdoption = structuredClone(selection);
    const originalSource = structuredClone(command.contribution);
    afterRead = () => { afterRead = undefined; recordId = new ObjectId(); };
    await assert.rejects(service.installContribution(command));
    recordId = originalRecordId;
    selection = { moduleName: 'store', scopeCode: 'placementRead', action: 'REVOKE', digest: service.digest(entries) };
    command.contribution.releaseCode = 'reference:reviewedRevocation';
    command.contribution.checksum = 'b'.repeat(64);
    const approved = structuredClone(stored);
    for (const receipt of [
        { code: 'SUC_SAVE_00000', result: { acknowledged: true, matchedCount: 1, modifiedCount: 1 } },
        { code: 'SUC_UPD_00000', result: { acknowledged: true, matchedCount: 0, modifiedCount: 0 } },
        { code: 'SUC_UPD_00000', result: { acknowledged: false, matchedCount: 1, modifiedCount: 1 } }
    ]) {
        updateReceipt = () => receipt;
        await assert.rejects(service.installContribution(command));
        stored = structuredClone(approved);
    }
    updateReceipt = undefined;
    await service.installContribution(command);
    legacy = entries;
    assert.deepEqual((await service.preflightContribution(command)).approvalStates, [
        { moduleName: 'store', scopeCode: 'placementRead', status: 'REVOKED', digest: selection.digest },
    ]);
    await assert.rejects(service.assertCurrent(adopted));
    await assert.rejects(service.open(scopedRequest, 'store', 'placementRead'));

    await service.installContribution(command);
    const revoked = structuredClone(stored);
    selection = originalAdoption;
    command.contribution = originalSource;
    const refused = await service.preflightContribution(command);
    assert.equal(refused.ready, false);
    assert.deepEqual(refused.approvalStates, [
        { moduleName: 'store', scopeCode: 'placementRead', status: 'REVOKED', digest: selection.digest },
    ]);
    await assert.rejects(service.installContribution(command));
    assert.deepEqual(stored, revoked);

    stored = undefined;
    legacy = [];
    selection = { ...selection, action: 'ADOPT', entries };
    const dedicated = { ...command, tenant: 'retailer-tenant', authData: {
        ...command.authData, tenant: 'retailer-tenant', entCode: 'retailer',
    } };
    await assert.rejects(service.preflightContribution(dedicated));
    const payload = { contractVersion: 2, tenants: ['retailer-tenant', 'other-retailer'], receiver, policies: [selection] };
    SERVICE.DefaultDataReleaseService.readContributionPayload = async () => structuredClone(payload);
    await assert.rejects(service.preflightContribution(command));
    await assert.rejects(service.preflightContribution({ ...dedicated, tenant: 'other-retailer' }));
    payload.tenants.push(dedicated.tenant);
    await assert.rejects(service.preflightContribution(dedicated));
    payload.tenants.pop();
    await service.installContribution(dedicated);
    assert.equal(stored.tenant, dedicated.tenant);
    assert.deepEqual(stored.entries, entries);

    const original = structuredClone(stored);
    const role = CONFIG.get('runtimeRole');
    const local = { projectCode: receiver.project, environmentCode: receiver.environment, serverCode: receiver.server,
        runtimeRole: role, modules: ['store'], remoteModules: [] };
    let topology = [local, { ...local, nodeCode: 'worker' }];
    SERVICE.DefaultDeploymentModuleOwnershipService = { runtimeTopology: () => topology };
    const portable = { contractVersion: 3, tenants: payload.tenants, policies: [selection] };
    assert.equal(releases.matchesContributionTenant(portable, dedicated.tenant), false);
    SERVICE.DefaultDataReleaseService.readContributionPayload = async () => structuredClone(portable);
    await service.installContribution(dedicated);
    assert.deepEqual(stored, original);
    for (const invalid of [
        [local, { ...local, serverCode: 'otherStore' }],
        [{ ...local, serverCode: 'otherStore' }], [{ ...local, environmentCode: 'outside' }],
        [{ ...local, runtimeRole: { ...role, publication: 'ONLINE' } }], [{ ...local, remoteModules: ['store'] }],
    ]) {
        topology = invalid;
        await assert.rejects(service.preflightContribution(dedicated));
    }
    topology = [local];
    await assert.rejects(service.preflightContribution(command));
    await assert.rejects(service.preflightContribution({ ...dedicated, contribution: { ...command.contribution, destinationRole: 'OTHER' } }));
    portable.receiver = receiver;
    await assert.rejects(service.preflightContribution(dedicated));
    delete portable.receiver;
    delete portable.tenants;
    portable.tenant = dedicated.tenant;
    await service.installContribution(dedicated);
    assert.deepEqual(stored, original);
    stored = undefined;
    await service.installContribution(dedicated);
    assert.deepEqual(stored.receiver, original.receiver);
    assert.deepEqual(stored.entries, entries);
    portable.policies = [{ moduleName: 'store', scopeCode: selection.scopeCode, action: 'REVOKE', digest: selection.digest }];
    await service.installContribution(dedicated);
    portable.policies = [selection];
    await assert.rejects(service.installContribution(dedicated));
    assert.equal(stored.status, 'REVOKED');

    // The signed digest is still over the original full claims, even when the source selects a role.
    SERVICE.DefaultServiceTokenService = require('../src/service/identity/defaultServiceTokenService');
    const caller = { ...local, runtimeRole: { code: 'PROCESS', publication: 'OPERATIONAL' },
        serverCode: 'workServer', instanceCode: 'worker-1' };
    const business = { tenant: dedicated.tenant, serviceId: 'apiAdmin', placements: entries[0].placements };
    const claims = [{ ...business, projectCode: receiver.project, environmentCode: receiver.environment,
        serverCode: 'workServer', instanceCode: 'worker-1', assignmentCode: 'native-work-runtime-deployment' }];
    const adopt = { ...selection, digest: service.digest(claims), entries: [{ callerRole: 'PROCESS', ...business }] };
    portable.contractVersion = 4;
    portable.policies = [adopt];
    stored = undefined;
    for (const candidates of [[], [caller, { ...caller, nodeCode: 'replica' }], [{ ...caller, instanceCode: '' }],
        [{ ...caller, projectCode: 'other' }], [{ ...caller, instanceCode: 'worker-2' }]]) {
        topology = [local, ...candidates];
        await assert.rejects(service.installContribution(dedicated));
        assert.equal(stored, undefined);
    }
    topology = [local, caller];
    adopt.entries[0].serverCode = caller.serverCode;
    await assert.rejects(service.installContribution(dedicated));
    delete adopt.entries[0].serverCode;
    afterRead = () => { topology = [local]; };
    await assert.rejects(service.installContribution(dedicated));
    assert.equal(stored, undefined);
    afterRead = undefined;
    topology = [local, caller];
    await service.installContribution(dedicated);
    const adoptedClaims = structuredClone(stored);
    await service.installContribution(dedicated);
    assert.deepEqual(stored, adoptedClaims);
    assert.deepEqual(stored.entries, claims);
    // A retained literal decision has the same claims but different immutable source provenance.
    stored = undefined;
    portable.contractVersion = 3;
    portable.policies = [{ ...adopt, entries: claims }];
    await service.installContribution(dedicated);
    const historical = structuredClone(stored);
    portable.contractVersion = 4;
    portable.policies = [adopt];
    dedicated.contribution = { ...dedicated.contribution, checksum: 'f'.repeat(64) };
    await service.installContribution(dedicated);
    assert.deepEqual(stored, historical);
    topology = [local];
    await assert.rejects(service.installContribution(dedicated));
    portable.policies = [{ moduleName: adopt.moduleName, scopeCode: adopt.scopeCode, action: 'REVOKE', digest: adopt.digest }];
    await service.installContribution(dedicated);
    assert.equal(stored.status, 'REVOKED');
    assert.deepEqual(stored.entries, claims);
    topology = [local, caller];
    portable.policies = [adopt];
    await assert.rejects(service.installContribution(dedicated));
});

test('receiver adoption keeps its signed human admissions independent of broader deployment groups', t => {
    const security = require('../../nRouter/src/service/request/defaultSecuredRequestPipelineService');
    const globals = { CONFIG: global.CONFIG, CLASSES: global.CLASSES, SERVICE: global.SERVICE };
    t.after(() => Object.assign(global, globals));
    const broadGroups = ['partnerAdmin', 'runtimeConfigAdminUserGroup', 'serviceAccountUserGroup'];
    const configuration = {
        defaultTenant: 'authority', defaultEnterprise: 'PLATFORM',
        identityGovernance: { administrativeGroups: broadGroups, principalPolicy: { serviceGroup: 'serviceAccountUserGroup' } },
        enterpriseManagement: { teamAdministration: { genericMutationGuard: { nativeSuperAdministratorGroupCodes: broadGroups } } },
    };
    global.CONFIG = { get: name => configuration[name] };
    global.CLASSES = { NodicsError: Error };
    global.SERVICE = { DefaultSecuredRequestPipelineService: security };
    const permissions = ['import.sample.run', 'profile.enterpriseAccess.assign'];
    const employee = {
        principalType: 'human', tokenType: 'access', tenant: 'merchantTenant', entCode: 'MERCHANT',
        loginId: 'reviewer', userGroups: ['adminGroup'], permissions,
    };
    const command = (authData, context) => ({ tenant: authData.tenant, authData, ...context });

    assert.deepEqual(service.operator(command(employee)), employee);
    const inherited = { ...employee, userGroups: [{ code: 'delegated', active: true, parentGroups: ['adminGroup'] }] };
    assert.deepEqual(service.operator(command(inherited)), inherited);
    for (const group of broadGroups) {
        assert.throws(() => service.operator(command({ ...employee, userGroups: [group] })), /ERR_AUTH_00003/, group);
    }
    for (const patch of [
        { userGroups: [{ code: 'adminGroup', active: false }] }, { permissions: [permissions[0]] },
        { permissions: [permissions[1]] }, { permissions: ['*'] }, { principalType: 'service' },
        { tokenType: 'refresh' }, { isSystem: true }, { runtimeScope: {} },
    ]) assert.throws(() => service.operator(command({ ...employee, ...patch })), /ERR_AUTH_00003/);
    for (const context of [{ tenant: 'other' }, { tenantCode: 'other' }, { enterpriseCode: 'other' }]) {
        assert.throws(() => service.operator(command(employee, context)), /ERR_AUTH_00003/);
    }

    const platform = {
        ...employee, tenant: 'authority', entCode: 'PLATFORM', authenticationMethod: 'PASSWORD',
        userGroups: ['platformAdministratorUserGroup'], permissions: ['*'],
    };
    assert.deepEqual(service.operator(command(platform)), platform);
    for (const patch of [
        { permissions }, { authenticationMethod: 'API_KEY' }, { sessionContext: {} }, { entCode: 'MERCHANT' },
        { tenant: 'merchantTenant' }, { userGroups: ['platformAdministratorUserGroup', 'serviceAccountUserGroup'] },
    ]) assert.throws(() => service.operator(command({ ...platform, ...patch })), /ERR_AUTH_00003/);
});

test('receiver approval preview derives a single business partition and preserves the canonical owner digest', async t => {
    const preview = require('../src/utils/previewReceiverApproval');
    const previous = { SERVICE: global.SERVICE, NODICS: global.NODICS, CONFIG: global.CONFIG };
    t.after(() => Object.assign(global, previous));
    const receiver = { project: 'project', environment: 'env', server: 'ownerServer' };
    const role = { code: 'PREVIEW', publication: 'OPERATIONAL' };
    global.CONFIG = { get: key => key === 'runtimeRole' ? role : undefined };
    const placement = { projectCode: receiver.project, environmentCode: receiver.environment, serverCode: receiver.server,
        runtimeRole: role, modules: ['example'], remoteModules: [] };
    const topology = [placement];
    const schema = { runtimeReceiverApprovalScopes: { selection: null },
        runtimeReceiverApprovalValidators: { selection: 'ExampleService.check' } };
    global.NODICS = { getEnvironmentName: () => receiver.project, getSelectedEnvironmentName: () => receiver.environment,
        getServerName: () => receiver.server, getModule: () => ({ rawSchema: { exampleRuntimeReceiverApproval: schema } }) };
    global.SERVICE = { DefaultRuntimeReceiverApprovalService: service, DefaultModuleService: { isLocalModuleActive: n => n === 'example' },
        DefaultDeploymentModuleOwnershipService: { runtimeTopology: () => topology },
        ExampleService: { check: ({tenant, entries}) => entries.every(entry => entry.tenant === tenant && entry.phase === 'inspect') } };
    const entry = { enterpriseCode: 'retailer', principalEnterpriseCode: 'operator', phase: 'inspect' };
    const selection = { moduleName: 'example', scopeCode: 'selection', entries: [entry] };
    const placements = new Map([['retailer','shared'], ['operator','shared']]);
    const resolve = async code => placements.get(code);
    const result = await preview.prepare(selection, resolve);
    const technical = [{...entry, tenant:'shared'}];
    assert.deepEqual(result, { contractVersion: 3, tenant: 'shared', policies: [
        { moduleName: 'example', scopeCode: 'selection', action: 'ADOPT', entries: technical, digest: service.digest(technical) }
    ] });
    assert.equal(entry.tenant, undefined);
    SERVICE.DefaultServiceTokenService = require('../src/service/identity/defaultServiceTokenService');
    const caller = { ...placement, serverCode: 'senderServer', instanceCode: 'sender-1',
        runtimeRole: { code: 'SENDER', publication: 'OPERATIONAL' } };
    topology.push(caller);
    const bound = await preview.prepare({ ...selection, entries: [{ ...entry, callerRole: 'SENDER' }] }, resolve);
    assert.equal(bound.contractVersion, 4);
    assert.deepEqual(bound.policies[0].entries, [{ ...entry, callerRole: 'SENDER', tenant: 'shared' }]);
    const expected = [{ ...technical[0], projectCode: receiver.project, environmentCode: receiver.environment,
        serverCode: caller.serverCode, instanceCode: caller.instanceCode, assignmentCode: 'env-sender-runtime-deployment' }];
    assert.equal(bound.policies[0].digest, service.digest(expected));
    topology.pop();
    await assert.rejects(preview.prepare({ ...selection, entries: [{ ...entry, callerRole: 'SENDER' }] }, resolve),
        /one enrolled deployment placement/);
    topology.push({ ...placement, serverCode: 'ambiguous' });
    await assert.rejects(preview.prepare(selection, resolve), /one logical receiver/);
    topology.pop();
    await assert.rejects(preview.prepare({...selection,entries:[{...entry,tenant:'shared'}]}, resolve), /without a tenant selector/);
    placements.set('operator','other');
    await assert.rejects(preview.prepare(selection,resolve), /one exact receiver partition/);
});
