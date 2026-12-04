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
