/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module profile/test/runtimeDeploymentSeedPreservation
 * @description Explicit seed admission, placement preservation and insert-only runtime grants.
 * @layer test
 * @owner profile
 * @override Extend the profile test fixtures and expectations when this owner contract changes.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const runtime = require('../src/service/identity/defaultRuntimeAuthorizationService');
const wrapper = require('../src/service/principalScopeAssignment/defaultPrincipalScopeAssignmentService');
function fixture() {
    global.CONFIG = { get: key => key === "defaultTenant" ? "default" : undefined };
    global.CLASSES = { NodicsError: class extends Error { constructor(code) { super(code); this.code = code; } } };
    const rows = [], writes = [], checks = [], privateReads = [];
    const owner = { ...wrapper,
        get: async request => {
            const selectors = request.query.$or || [request.query];
            const result = rows.filter(row => selectors.some(selector => Object.entries(selector).every(([key, value]) =>
                (key.startsWith('runtimeScope.') ? row.runtimeScope?.[key.slice(13)] : row[key]) === value)));
            return { code: 'SUC_FIND_00000', count: result.length, result: structuredClone(result) };
        },
        save: async request => {
            assert.equal(request.query, undefined);
            assert.deepEqual(request.options, { insertOnly: true });
            if (rows.some(row => row.code === request.model.code)) throw new Error('duplicate');
            writes.push(structuredClone(request)); rows.push({ ...structuredClone(request.model), _id: 'id' });
            return { code: 'SUC_SAVE_00000', result: rows.at(-1) };
        },
    };
    global.SERVICE = { DefaultRuntimeAuthorizationService: runtime, DefaultPrincipalScopeAssignmentService: owner,
        DefaultIdentityCatalogueGovernanceService: { authorizeSeed: async request => { assert.equal(request.authData, auth); } },
        DefaultPrincipalSecurityStampGovernanceService: {
            inventory: async (service, tenant, query) => {
                assert.equal(service, owner); assert.equal(tenant, 'default');
                privateReads.push(structuredClone(query));
                return (await service.get({ query })).result;
            },
        },
        DefaultIdentityCatalogueService: { requirePermissions: async permissions => { checks.push(permissions); } } };
    const auth = { userGroups: ['adminGroup'] };
    const model = { code: 'grant', scopeCode: 'grant', scopeType: 'RUNTIME_DEPLOYMENT', active: true,
        principalType: 'service', principalCode: 'apiAdmin', tenantCode: 'default', enterpriseCode: 'default',
        effect: 'ALLOW', status: 'ACTIVE', inheritanceMode: 'DIRECT',
        runtimeScope: { projectCode: 'project', environmentCode: 'production', serverCode: 'server', instanceCode: 'instance', modules: ['profile'], permissions: ['profile.read'] } };
    return { owner, rows, writes, checks, privateReads, model,
        request: { tenant: 'default', authData: auth, models: [model] } };
}
test('explicit grant seeds use catalogue admission and insert-only owner saves, then preserve revoked/narrowed records', async () => {
    for (const environment of ['kickoffLocal', 'production']) {
        const f = fixture(); f.model.runtimeScope.environmentCode = environment;
        const source = structuredClone(f.model);
        await f.owner.ensureDeploymentAll(f.request);
        assert.equal(f.writes.length, 1); assert.equal(f.checks.length, 1);
        assert.equal(f.privateReads.length, 3);
        Object.assign(f.rows[0], { active: false, status: 'REVOKED', effect: 'DENY' });
        f.rows[0].runtimeScope.permissions = []; f.rows[0].runtimeScope.modules = [];
        const original = structuredClone(f.rows);
        await f.owner.ensureDeploymentAll(f.request);
        assert.deepEqual(f.rows, original); assert.equal(f.writes.length, 1);
        assert.equal(f.privateReads.length, 4);
        assert.deepEqual(f.model, source);
    }
});
test('owner readback accepts permutations and rejects changed membership or placement', async () => {
    for (const change of ['reverse', 'module', 'permission', 'duplicate', 'instance']) {
        const f = fixture(), save = f.owner.save;
        f.model.runtimeScope.modules.unshift('workflow');
        f.model.runtimeScope.permissions.unshift('workflow.read');
        const original = structuredClone(f.model);
        f.owner.save = async request => {
            const saved = await save(request);
            const scope = saved.result.runtimeScope;
            assert.deepEqual(scope.modules, ['profile', 'workflow']);
            assert.deepEqual(scope.permissions, ['profile.read', 'workflow.read']);
            scope.modules.reverse();
            scope.permissions.reverse();
            if (change === 'module') scope.modules[0] = 'other';
            if (change === 'permission') scope.permissions[0] = 'workflow.write';
            if (change === 'duplicate') scope.modules[0] = scope.modules[1];
            if (change === 'instance') scope.instanceCode = 'other';
            return saved;
        };
        if (change === 'reverse') await f.owner.ensureDeploymentAll(f.request);
        else await assert.rejects(f.owner.ensureDeploymentAll(f.request), { code: 'ERR_AUTH_00003' });
        assert.deepEqual(f.model, original);
        assert.equal(f.writes.length, 1);
    }
});

test('deployment seed admission cannot be replaced by public flags or header groups', async () => {
    const f = fixture();
    SERVICE.DefaultIdentityCatalogueGovernanceService.authorizeSeed = async () => { throw new Error('not admitted'); };
    await assert.rejects(f.owner.ensureDeploymentAll({ ...f.request, isSystem: true, startup: true }), /not admitted/);
    assert.equal(f.writes.length, 0);
});
test('conflicting retained placement and identity refuse before any batch writes', async () => {
    for (const key of ['principalCode', 'tenantCode', 'enterpriseCode', 'scopeCode']) {
        const f = fixture(); f.rows.push({ ...structuredClone(f.model), _id: 'id', [key]: 'other' });
        await assert.rejects(f.owner.ensureDeploymentAll(f.request)); assert.equal(f.writes.length, 0);
    }
    for (const key of ['projectCode', 'environmentCode', 'serverCode', 'instanceCode']) {
        const f = fixture(); const original = { ...structuredClone(f.model), _id: 'id' };
        original.runtimeScope[key] = 'other'; f.rows.push(original);
        f.request.models.unshift({ ...structuredClone(f.model), code: 'new', scopeCode: 'new', principalCode: 'other-service' });
        await assert.rejects(f.owner.ensureDeploymentAll(f.request)); assert.equal(f.writes.length, 0);
    }
});
test('malformed source, duplicate placement, incomplete reads and unavailable permission references refuse', async () => {
    for (const mutate of [f => { f.model.runtimeScope.permissions = ['*']; }, f => { f.model.tenantCode = 'other'; },
        f => { f.request.models.push({ ...structuredClone(f.model), code: 'alias', scopeCode: 'alias' }); },
        f => { SERVICE.DefaultPrincipalSecurityStampGovernanceService.inventory = async () => [{ _id: 'one' }, { _id: 'two' }]; },
        f => { SERVICE.DefaultIdentityCatalogueService.requirePermissions = async () => { throw new Error('missing permission'); }; }]) {
        const f = fixture(); mutate(f); await assert.rejects(f.owner.ensureDeploymentAll(f.request)); assert.equal(f.writes.length, 0);
    }
});

test('an existing alternate-code binding cannot be shadowed by another assignment', async () => {
    const f = fixture();
    f.rows.push({ ...structuredClone(f.model), _id: 'id', code: 'retained-alias', scopeCode: 'retained-alias' });
    await assert.rejects(f.owner.ensureDeploymentAll(f.request)); assert.equal(f.writes.length, 0);
});

test('deployment seeds refuse incomplete private inventory and unsuccessful saves without retries or false success receipts', async () => {
    for (const result of [undefined, null, {}, 'rows', [{ _id: 'one' }, { _id: 'two' }]]) {
        const f = fixture();
        SERVICE.DefaultPrincipalSecurityStampGovernanceService.inventory = async () => result;
        await assert.rejects(f.owner.ensureDeploymentAll(f.request));
        assert.equal(f.writes.length, 0);
    }
    for (const flag of [false, 'false', 'true', 0, null]) {
        for (const outcome of [{ acknowledged: flag }, { success: flag }, { result: { acknowledged: flag } }]) {
            const f = fixture(), save = f.owner.save;
            f.owner.save = async request => ({ ...await save(request), ...outcome });
            await assert.rejects(f.owner.ensureDeploymentAll(f.request));
            assert.equal(f.writes.length, 1);
        }
    }
});

test('dedicated first use never exceeds the current original Enterprise, deployment, modules or permissions', async () => {
    const review = require('./fixtures/dedicatedDeploymentGrant/init-v001/records/deployment/acceptanceBusinessGrantData').acceptanceBusiness;
    for (const scenario of ['approved', 'wrongEnterprise', 'wrongPrincipal', 'wrongCode', 'wrongInstance',
        'scopeWidened', 'permissionWidened', 'wildcard', 'revokedParent', 'deniedParent', 'missingParent', 'expiredParent', 'outlivesParent', 'unconfirmedPersistedScope']) {
        const f = fixture();
        Object.assign(f.model, structuredClone(review));
        f.request.tenant = review.tenantCode;
        const permission = 'profile.tenant.namespace.bind';
        CONFIG.get = key => ({ defaultTenant: 'default', defaultAuthDetail: { entCode: 'default' },
            profile: { tenantProvisioning: { permission } } })[key];
        SERVICE.DefaultMandatoryIdentityBootstrapService = require('../src/service/identity/defaultMandatoryIdentityBootstrapService');
        SERVICE.DefaultEnterpriseTenantProvisioningService = {
            authorizeRuntimeBootstrapScope: async tenant => {
                assert.equal(tenant, review.tenantCode);
                return scenario === 'wrongEnterprise' ? 'foreign' : review.enterpriseCode;
            },
        };
        SERVICE.DefaultPrincipalScopeGovernanceService = require('../src/service/identity/defaultPrincipalScopeGovernanceService');
        const parent = { ...structuredClone(review), tenantCode: 'default', enterpriseCode: 'default' };
        parent.runtimeScope.permissions.push(permission);
        if (scenario === 'wrongPrincipal') f.model.principalCode = 'other';
        if (scenario === 'wrongCode') f.model.code = f.model.scopeCode = 'other';
        if (scenario === 'wrongInstance') f.model.runtimeScope.instanceCode = 'other';
        if (scenario === 'scopeWidened') f.model.runtimeScope.modules.push('workflow');
        if (scenario === 'permissionWidened') f.model.runtimeScope.permissions.push('another.permission');
        if (scenario === 'wildcard') f.model.runtimeScope.modules = ['*'];
        if (scenario === 'revokedParent') parent.active = false;
        if (scenario === 'deniedParent') parent.effect = 'DENY';
        if (scenario === 'expiredParent') parent.effectiveTo = new Date(0).toISOString();
        if (scenario === 'outlivesParent') parent.effectiveTo = new Date(Date.now() + 60000).toISOString();
        if (scenario === 'unconfirmedPersistedScope') {
            const save = f.owner.save;
            f.owner.save = async request => {
                const result = structuredClone(await save(request));
                f.rows[0].runtimeScope.permissions = [];
                return result;
            };
        }
        SERVICE.DefaultPrincipalSecurityStampGovernanceService.inventory = async (service, tenant, query) => {
            assert.equal(service, f.owner);
            if (tenant === 'default') return scenario === 'missingParent' ? [] : [parent];
            assert.equal(tenant, review.tenantCode);
            return (await service.get({ query })).result;
        };
        if (scenario !== 'approved') {
            await assert.rejects(f.owner.ensureDeploymentAll(f.request));
            assert.equal(f.writes.length, scenario === 'unconfirmedPersistedScope' ? 1 : 0, scenario);
            continue;
        }
        await f.owner.ensureDeploymentAll(f.request);
        assert.equal(f.writes.length, 1);
        assert.deepEqual(f.writes[0].model, review);
        f.rows[0].status = 'REVOKED';
        f.rows[0].active = false;
        f.rows[0].runtimeScope.permissions = [];
        const retained = structuredClone(f.rows);
        await f.owner.ensureDeploymentAll(f.request);
        assert.deepEqual(f.rows, retained);
        assert.equal(f.writes.length, 1);
    }
});

test('independent rights cannot be seeded, inferred from old records or granted without the Profile operator', async () => {
    const { model } = fixture();
    const policy = require('../config/properties').principalAuthorizationScopes;
    CONFIG.get = key => key === 'principalAuthorizationScopes' ? { ...policy, enabled: true } : undefined;
    const owner = { ...require('../src/service/identity/defaultPrincipalScopeGovernanceService'),
        prepareScopeInvalidation: async () => true };
    const original = { ...model, _id: 'record' };
    SERVICE.DefaultPrincipalSecurityStampGovernanceService.inventory = async () => [structuredClone(original)];
    const same = { ...model.runtimeScope, independentPermissions: ['profile.read'] };
    const added = { ...model.runtimeScope, permissions: ['profile.read','independent.read'], independentPermissions: ['independent.read'] };
    const update = runtimeScope => owner.validateUpdate({
        tenant: model.tenantCode, query: { _id: original._id, runtimeScope: model.runtimeScope },
        model: { $set: { runtimeScope, reasonCode: 'Approved in Axis' } },
    });
    await assert.rejects(owner.prepareScopeSave({ model: { ...model, runtimeScope: same } }), { code: 'ERR_AUTH_00003' });
    SERVICE.DefaultRuntimeCallerApprovalService = { authorizeOperator: async () => runtime.deny() };
    await assert.rejects(update(added), { code: 'ERR_AUTH_00003' });
    SERVICE.DefaultRuntimeCallerApprovalService.authorizeOperator = async () => true;
    await assert.rejects(update(same), { code: 'ERR_AUTH_00003' });
    await assert.rejects(update({ ...added, instanceCode: 'elsewhere' }), { code: 'ERR_AUTH_00003' });
    await update(added);
});

test('Axis enrolls standard operations, narrows approved scope and refuses stale or revoked grants', async () => {
    const { rows, owner, request } = fixture();
    const access = require('../src/service/identity/defaultDeploymentAccessService');
    const bootstrap = require('../src/service/identity/defaultMandatoryIdentityBootstrapService');
    const placement = { projectCode: 'project', environmentCode: 'qa', serverCode: 'workerServer', instanceCode: 'worker1' };
    const topology = { ...placement, modules: ['system'], remoteModules: [], remoteModuleGrants: ['profile', 'backoffice', 'workflow'], startupTargets: ['profile', 'backoffice'],
        standardIntegrations: [{ name: 'workflow', permissions: ['workflow.read'] }] };
    const permissions = ['auth.internal.token.read', 'profile.enterprise.search'];
    CONFIG.get = key => ({ defaultTenant: 'default', defaultAuthDetail: { entCode: 'default' },
        authSecurity: { internalToken: { routePermission: permissions[0] } } })[key];
    global.UTILS = { getUserGroupPermissions: () => ['workflow.read', 'independent.read', '*'] };
    const operator = { loginId: 'operator', entCode: 'default' };
    Object.assign(request.authData, operator);
    Object.assign(SERVICE, {
        DefaultMandatoryIdentityBootstrapService: bootstrap,
        DefaultEnterpriseMembershipService: {
            read: async () => ({ code: 'apiAdmin', loginId: 'apiAdmin', principalType: 'service', active: true,
                apiKeyStatus: 'active', apiKeyScopes: permissions, userGroups: ['services'] }),
            groups: async () => ['services']
        },
        DefaultDeploymentModuleOwnershipService: {
            runtimeTopology: () => [topology],
            runtimePlacements: () => [{ ...placement, modules: [...topology.modules, ...topology.remoteModuleGrants] }]
        },
        DefaultRuntimeCallerApprovalService: { authorizeOperator: async input => {
            if (input.authData.loginId !== operator.loginId) runtime.deny();
        } },
        DefaultPrincipalScopeGovernanceService: require('../src/service/identity/defaultPrincipalScopeGovernanceService')
    });
    owner.update = async input => {
        assert.deepEqual(input.query.runtimeScope, rows[0].runtimeScope);
        assert.equal(input.query.updated, rows[0].updated);
        assert.equal(input.query.effect, 'ALLOW');
        Object.assign(rows[0], structuredClone(input.model.$set), { updated: rows[0].updated + 1 });
        return { code: 'SUC_UPD_00000', result: { acknowledged: true, matchedCount: 1, modifiedCount: 1 } };
    };
    const call = body => access.review({ tenant: request.tenant, authData: request.authData, httpRequest: { body } });
    const commit = async input => call({ ...input, preview: (await call(input)).preview, reason: 'Reviewed' });
    const [startup] = (await call({ list: true })).actions;
    assert.equal(startup.field, null);
    const start = { action: startup.id, add: true };
    assert.equal((await call({ action: startup.id })).canChange, true);
    const initial = await call(start);
    assert.deepEqual(initial.selected.filter(row => row.requirement === 'standard'), [
        { moduleName: 'workflow', requirement: 'standard' }, { permission: 'workflow.read', requirement: 'standard' }
    ]);
    assert(initial.selected.some(row => row.requirement === 'startup' && row.moduleName === 'profile'));
    const receipt = await commit(start);
    assert.equal(receipt.canChange, true);
    assert.equal(receipt.refreshActions, true);
    await assert.rejects(call(start));
    assert.deepEqual(rows[0].runtimeScope.modules, ['backoffice', 'profile', 'system', 'workflow']);
    assert.deepEqual(rows[0].runtimeScope.permissions, [...permissions, 'workflow.read']);
    rows[0].updated = 1;
    const [modules, rights] = (await call({ list: true })).actions;
    const view = await call({ action: modules.id });
    assert.equal(view.canChange, true);
    assert.deepEqual(view.options, []);
    assert.deepEqual(view.grants.filter(row => row.canWithdraw).map(row => row.id), ['workflow']);
    assert.deepEqual((await call({ action: rights.id })).options, ['independent.read']);
    const withdrawal = { action: modules.id, withdraw: 'workflow' };
    const reviewed = await call(withdrawal);
    assert.deepEqual(reviewed.selected, ['workflow']);
    rows[0].runtimeScope.modules.reverse();
    rows[0].runtimeScope.permissions.reverse();
    const stored = structuredClone(rows[0]);
    assert.deepEqual(await call(withdrawal), reviewed);
    assert.deepEqual(rows[0], stored);
    const removed = await call({ ...withdrawal, preview: reviewed.preview, reason: 'Reviewed' });
    assert.deepEqual(removed.options, ['workflow']);
    assert.equal(removed.canChange, true);
    assert(removed.grants.every(row => row.canWithdraw === false));
    await commit({ action: rights.id, withdraw: 'workflow.read' });
    assert.deepEqual(rows[0].runtimeScope.modules, ['backoffice', 'profile', 'system']);
    assert.deepEqual(rows[0].runtimeScope.permissions, permissions);
    assert.deepEqual((await call({ action: modules.id })).grants.map(item => item.id), rows[0].runtimeScope.modules);
    assert(!(await call({ action: rights.id })).options.includes('*'));
    const regrant = { action: rights.id, add: true, target: 'workflow.read' };
    const pending = await call(regrant);
    const active = topology.standardIntegrations;
    topology.standardIntegrations = [];
    await assert.rejects(call({ ...regrant, preview: pending.preview, reason: 'Stale review' }));
    topology.standardIntegrations = active;
    await commit({ action: rights.id, add: true, target: 'independent.read' });
    assert.deepEqual(rows[0].runtimeScope.independentPermissions, ['independent.read']);
    const approved = rows[0].runtimeScope;
    assert.deepEqual(SERVICE.DefaultRuntimeAuthorizationService.selectedDuties(approved, approved.modules,
        approved.permissions, approved, 'default'), approved.permissions);
    await commit({ action: rights.id, withdraw: 'independent.read' });
    assert(!Object.hasOwn(rows[0].runtimeScope, 'independentPermissions'));
    await assert.rejects(call({ action: modules.id, add: true, target: 'unknown' }));
    const add = { action: modules.id, add: true, target: 'workflow' };
    const preview = (await call(add)).preview;
    rows[0].updated++;
    await assert.rejects(call({ ...add, preview, reason: 'Stale' }));
    await commit(add);
    await commit({ action: rights.id, add: true, target: 'workflow.read' });
    assert.deepEqual(rows[0].runtimeScope.permissions, [...permissions, 'workflow.read']);
    await commit({ action: modules.id, withdraw: 'workflow' });
    assert.deepEqual(rows[0].runtimeScope.modules, ['backoffice', 'profile', 'system']);
    await assert.rejects(call({ action: modules.id, withdraw: 'profile' }));
    const authorize = SERVICE.DefaultRuntimeCallerApprovalService.authorizeOperator;
    let checks = 0;
    SERVICE.DefaultRuntimeCallerApprovalService.authorizeOperator = async input => {
        await authorize(input);
        if (++checks === 2) runtime.deny();
    };
    await assert.rejects(call({ action: modules.id }));
    SERVICE.DefaultRuntimeCallerApprovalService.authorizeOperator = authorize;
    request.authData.loginId = 'other';
    await assert.rejects(call({ list: true }));
    request.authData.loginId = operator.loginId;
    rows[0].active = false;
    await assert.rejects(call(add));
    await assert.rejects(call({ action: startup.id, add: true }));
    assert.equal(rows.length, 1);
});

test('Axis shows runtime access only on an exposed local Operational Profile receiver', () => {
    const provider = require('../src/service/defaultProfileBackofficeCapabilityService');
    const route = require('../src/router/routers').profile.principalScopes.deploymentAccess;
    const role = { code: 'PLATFORM', publication: 'OPERATIONAL' };
    let active = true, enabled = true;
    global.CONFIG = { get: key => ({ runtimeRole: role, apiExposure: { categories: { profileManagement: { enabled } } } })[key] };
    global.SERVICE = {
        DefaultModuleService: { isLocalModuleActive: moduleName => active && moduleName === 'profile' },
        DefaultBackofficeCapabilityDefinitionService: require('../../../../nodics.foundation/modules/nService/src/service/module/defaultBackofficeCapabilityDefinitionService')
    };
    const item = () => provider.getCapability().navigation.find(entry => entry.backendWorkspace?.workspaceCode === 'profile.delegations');
    assert.deepEqual(item().backendWorkspace.ownerSelector, { runtimeRoleCode: role.code, publicationRole: role.publication });
    assert(item().requiredPermissions.includes(route.permission));
    enabled = false;
    assert.equal(item(), undefined);
    enabled = true;
    active = false;
    assert.equal(item(), undefined);
    active = true;
    role.publication = 'STAGED';
    assert.equal(item(), undefined);
});

require('node:test')('a subset keeps exact Profile actions and never acquires another target duty', () => {
    const owner = require('../src/service/identity/defaultRuntimeAuthorizationService');
    const saved = SERVICE.DefaultDeploymentModuleOwnershipService;
    const config = global.CONFIG;
    global.CONFIG = {get: key => require('../../../../nodics.foundation/modules/nAuth/config/properties')[key]};
    const claims = {projectCode: 'app', environmentCode: 'qa', serverCode: 'receiver', instanceCode: 'one'};
    const approved = ['auth.internal.token.read', 'wallet.earn', 'notification.read'];
    const row = {...claims, standardIntegrations: [
        {name: 'wallet', permissions: ['wallet.earn', 'wallet.other']},
        {name: 'message', permissions: ['notification.read']},
    ]};
    try {
        SERVICE.DefaultDeploymentModuleOwnershipService = {runtimeTopology: () => [row]};
        assert.deepEqual(owner.selectedDuties(claims, ['message'], approved), ['auth.internal.token.read', 'notification.read']);
        assert.deepEqual(owner.selectedDuties(claims, ['wallet', 'message'], approved), approved);
        assert.deepEqual(owner.selectedDuties(claims, ['wallet'], []), []);
        row.standardIntegrations.push({name: 'second', permissions: ['wallet.earn']});
        assert.deepEqual(owner.selectedDuties(claims, ['second'], approved), approved.slice(0, 2));
        row.standardIntegrations = [];
        assert.deepEqual(owner.selectedDuties(claims, ['message'], approved), [approved[0]]);
        assert.deepEqual(owner.selectedDuties(claims, ['message'], approved,
            {independentPermissions: ['notification.read']}), [approved[0], 'notification.read']);
        assert.throws(() => owner.selectedDuties({...claims, instanceCode: 'other'}, ['wallet'], approved));
        const provision = {enabled: false, permission: 'profile.tenant.namespace.bind'};
        const read = CONFIG.get;
        CONFIG.get = key => key === 'profile' ? {tenantProvisioning: provision} : read(key);
        const approval = {independentPermissions: [provision.permission]};
        const select = modules => owner.selectedDuties(claims, modules, [provision.permission], approval);
        assert.deepEqual(select(['profile']), []);
        provision.enabled = true;
        assert.deepEqual(select(['message']), []);
        assert.deepEqual(select(['profile']), [provision.permission]);
    } finally { SERVICE.DefaultDeploymentModuleOwnershipService = saved; global.CONFIG = config; }
});
