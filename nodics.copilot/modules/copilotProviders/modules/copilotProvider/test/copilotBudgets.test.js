/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';
/**
 * @module copilotProvider/test/copilotBudgets
 * @description Proves allocation authority, atomic audit, reservation interoperability and ambiguous-write
 *   recovery.
 * @layer test
 * @owner copilotProvider
 * @override Extend the copilotProvider test fixtures and expectations when this owner contract changes.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const budgetRecords = require('./helpers/budgetRecords');
const usage = require('../src/service/defaultCopilotUsageService');
const budgets = require('../src/service/defaultCopilotBudgetService');
const defaults = require('../config/properties').copilot.providers.accounting;
/** Installs isolated generated persistence with atomic update predicates. @param {Object} t Test context. @returns {Object} Fixture. */
function fixture(t) {
    const previous = { SERVICE: global.SERVICE, CLASSES: global.CLASSES },
        rows = new Map();
    const store = {
        get: async (input) => ({
            code: 'SUC_TEST',
            result: rows.has(input.query.code)
                ? [structuredClone(rows.get(input.query.code))]
                : [],
        }),
        save: async (input) => {
            if (rows.has(input.model.code)) throw new Error('duplicate');
            rows.set(input.model.code, structuredClone(input.model));
            return { code: 'SUC_TEST', result: input.model };
        },
        update: async (input) => {
            const current = rows.get(input.query.code);
            const matched =
                current &&
                Object.entries(input.query).every(
                    ([key, value]) => current[key] === value,
                );
            if (matched)
                rows.set(current.code, {
                    ...current,
                    ...structuredClone(input.model),
                });
            return {
                code: 'SUC_TEST',
                result: { matchedCount: matched ? 1 : 0 },
            };
        },
    };
    global.SERVICE = {
        DefaultCopilotPolicyService: require('../../../../copilotPolicy/src/service/defaultCopilotPolicyService'),
        DefaultSecuredRequestPipelineService: require('../../../../../../nodics.foundation/modules/nRouter/src/service/request/defaultSecuredRequestPipelineService'),
        DefaultCopilotUsageService: usage,
        DefaultCopilotUsagePeriodService: store,
    };
    global.CLASSES = {
        NodicsError: class extends Error {
            constructor(code) {
                super(code);
                this.code = code;
            }
        },
    };
    t.after(() => {
        global.SERVICE = previous.SERVICE;
        global.CLASSES = previous.CLASSES;
    });
    const request = {
        tenant: 'tenant',
        authData: {
            tenant: 'tenant', tokenType: 'access',
            loginId: 'employee',
            principalType: 'human',
            enterpriseCode: 'enterprise',
            permissions: [
                'copilot.assistant.read',
                'copilot.usage.read',
                'copilot.budget.user.manage',
            ],
        },
    };
    const policy = {
        ...structuredClone(defaults),
    };
    const enterprises = [
        {
            tenantCode: 'tenant',
            enterpriseCode: 'enterprise',
            limit: 1000,
            users: [
                { principalCode: 'employee', limit: 1000 },
                { principalCode: 'other', limit: 800 },
            ],
            adapters: ['mock'],
            profiles: ['conversation'],
        },
    ];
    const { owner: recurring } = budgetRecords(enterprises);
    return { request, policy, enterprises, recurring, rows, store };
}
/** Creates a command bound to the displayed period and revision. @param {Object} snapshot Current projection. @param {Object} overrides Test differences. @returns {Object} Command. */
function command(snapshot, overrides = {}) {
    return {
        target: 'USER',
        principalCode: 'employee',
        limit: 400,
        reason: 'Capacity review',
        changeId: 'change-1',
        periodKey: snapshot.period.key,
        policyDigest: snapshot.policyDigest,
        expectedRevision: snapshot.revision,
        confirmed: true,
        ...overrides,
    };
}

test('recurring defaults are distinct from ceilings, preserve explicit zero and do not roll period overrides forward', async (t) => {
    const f = fixture(t);
    const enterprise = f.enterprises[0];
    enterprise.defaultLimit = 600;
    enterprise.users[0].defaultLimit = 200;
    usage.validate(f.policy);
    const snapshot = await budgets.getPeriodBudget(f.request, f.policy);
    assert.equal(snapshot.enterprise.limit, 600);
    assert.equal(snapshot.enterprise.ceiling, 1000);
    assert.equal(snapshot.users[0].limit, 200);
    assert.equal(snapshot.users[0].ceiling, 600);
    await assert.rejects(
        () => usage.reserve(call(f.request, { tokens: 201 }), f.policy),
        { code: 'ERR_CPP_00003' },
    );
    assert.equal(f.rows.size, 0);
    await usage.reserve(call(f.request, { tokens: 200 }), f.policy);
    assert.equal((await usage.summary(f.request, f.policy)).available, 0);
    const scope = usage.scope(f.request);
    const current = {
        allocations: [
            {
                enterpriseCode: 'enterprise',
                principalCode: 'employee',
                limit: 300,
            },
        ],
    };
    assert.equal(usage.limits(await f.recurring.assignment(f.request, scope), scope, current).user.limit, 300);
    assert.equal(
        usage.limits(await f.recurring.assignment(f.request, scope), scope, { allocations: [] }).user.limit,
        200,
    );
    enterprise.defaultLimit = 0;
    enterprise.users[0].defaultLimit = 0;
    assert.equal(usage.limits(await f.recurring.assignment(f.request, scope), scope, {}).enterprise.limit, 0);
    assert.equal(usage.limits(await f.recurring.assignment(f.request, scope), scope, {}).user.limit, 0);
    assert.equal(
        usage.limits(await f.recurring.assignment(f.request, { ...scope, principalCode: 'not-eligible' }), scope, {}).user,
        null,
    );
});

test('invalid recurring defaults are rejected and changing a default invalidates reviewed allocation policy', async (t) => {
    const f = fixture(t);
    const scope = usage.scope(f.request);
    const before = budgets.policyDigest(f.policy, await f.recurring.configured(f.request, scope));
    f.enterprises[0].users[0].defaultLimit = 150;
    assert.notEqual(budgets.policyDigest(f.policy, await f.recurring.configured(f.request, scope)), before);
    for (const invalid of [-1, 1001, null, 1.5, Infinity, '100']) {
        f.enterprises[0].users[0].defaultLimit = invalid;
        await assert.rejects(() => f.recurring.assignment(f.request, scope), /ERR_CPP_00001/);
    }
    delete f.enterprises[0].users[0].defaultLimit;
    f.enterprises[0].defaultLimit = 1001;
    await assert.rejects(() => f.recurring.assignment(f.request, scope), /ERR_CPP_00001/);
});
/** Builds canonical provider attribution. @param {Object} request Trusted actor. @param {Object} overrides Call differences. @returns {Object} Call. */
function call(request, overrides = {}) {
    return {
        request,
        callId: 'call',
        adapter: 'mock',
        profile: 'conversation',
        model: 'model',
        purpose: 'CONVERSATION',
        tokens: 200,
        ...overrides,
    };
}

test('allocation preview is read-only; confirmed change and audit remain through reserve and settlement', async (t) => {
    const f = fixture(t),
        snapshot = await budgets.getPeriodBudget(f.request, f.policy),
        input = { ...f.request, body: command(snapshot) };
    assert.equal((await budgets.preview(input, f.policy)).impact.after, 400);
    assert.equal(f.rows.size, 0);
    const result = await budgets.change(input, f.policy);
    assert.equal(result.users[0].limit, 400);
    assert.equal(result.changes[0].actor, 'employee');
    const handle = await usage.reserve(call(f.request), f.policy);
    await usage.settle(handle, { totalTokens: 100 }, f.request, f.policy);
    assert.equal((await usage.summary(f.request, f.policy)).available, 300);
    assert.equal((await budgets.getPeriodBudget(f.request, f.policy)).changes.length, 1);
    assert.equal((await budgets.change(input, f.policy)).changes.length, 1);
});

test('enterprise changes require their own grant and body identity cannot select a different enterprise', async (t) => {
    const f = fixture(t),
        snapshot = await budgets.getPeriodBudget(f.request, f.policy);
    f.store.get = async () => {
        throw new Error('forbidden storage read');
    };
    await assert.rejects(
        budgets.change(
            {
                ...f.request,
                body: command(snapshot, {
                    target: 'ENTERPRISE',
                    principalCode: null,
                }),
            },
            f.policy,
        ),
        { code: 'ERR_CPP_00002' },
    );
    await assert.rejects(
        budgets.change(
            {
                ...f.request,
                body: command(snapshot, { enterpriseCode: 'foreign' }),
            },
            f.policy,
        ),
        { code: 'ERR_CPP_00005' },
    );
    await assert.rejects(
        budgets.getPeriodBudget(
            {
                ...f.request,
                authData: {
                    ...f.request.authData,
                    permissions: ['copilot.assistant.read'],
                },
            },
            f.policy,
        ),
        { code: 'ERR_CPP_00002' },
    );
});

test('unassigned users, ceilings, confirmation, policy drift and period drift fail closed', async (t) => {
    const f = fixture(t),
        snapshot = await budgets.getPeriodBudget(f.request, f.policy);
    for (const patch of [
        { principalCode: 'unassigned' },
        { limit: 1001 },
        { limit: -1 },
        { confirmed: false },
    ])
        await assert.rejects(
            budgets.change(
                { ...f.request, body: command(snapshot, patch) },
                f.policy,
            ),
            { code: 'ERR_CPP_00005' },
        );
    for (const patch of [
        { expectedRevision: 'old' },
        { periodKey: 'old' },
        { policyDigest: '0'.repeat(64) },
    ])
        await assert.rejects(
            budgets.change(
                { ...f.request, body: command(snapshot, patch) },
                f.policy,
            ),
            { code: 'ERR_CPP_00006' },
        );
    assert.equal(f.rows.size, 0);
});

test('concurrent reservations and allocations preserve both records and later caps block calls', async (t) => {
    const f = fixture(t);
    const handle = await usage.reserve(call(f.request), f.policy);
    const snapshot = await budgets.getPeriodBudget(f.request, f.policy);
    await Promise.all([
        budgets.change({ ...f.request, body: command(snapshot) }, f.policy),
        usage.settle(handle, { totalTokens: 100 }, f.request, f.policy),
    ]);
    assert.equal((await usage.summary(f.request, f.policy)).available, 300);
    const current = await budgets.getPeriodBudget(f.request, f.policy);
    const lower = {
        ...f.request,
        body: command(current, { limit: 50, changeId: 'change-2' }),
    };
    assert.equal(
        (await budgets.preview(lower, f.policy)).impact.belowCommitted,
        true,
    );
    await budgets.change(lower, f.policy);
    await assert.rejects(
        usage.reserve(call(f.request, { callId: 'next', tokens: 1 }), f.policy),
        { code: 'ERR_CPP_00003' },
    );
    assert.equal((await usage.summary(f.request, f.policy)).consumed, 100);
});

test('lost acknowledgement retains allocation and audit; explicit reconciliation cannot duplicate or alter the command', async (t) => {
    const f = fixture(t),
        snapshot = await budgets.getPeriodBudget(f.request, f.policy),
        input = { ...f.request, body: command(snapshot) };
    const save = f.store.save;
    f.store.save = async (input) => {
        await save(input);
        throw new Error('lost acknowledgement');
    };
    await assert.rejects(budgets.change(input, f.policy));
    assert.equal((await budgets.getPeriodBudget(f.request, f.policy)).changes.length, 1);
    assert.equal((await budgets.change(input, f.policy)).users[0].limit, 400);
    await assert.rejects(
        budgets.change(
            { ...input, body: { ...input.body, limit: 300 } },
            f.policy,
        ),
        { code: 'ERR_CPP_00006' },
    );
});

test('simultaneous administrators cannot overwrite a reviewed allocation; tenant peers are not exposed', async (t) => {
    const f = fixture(t);
    await usage.reserve(call(f.request, { tokens: 1 }), f.policy);
    const snapshot = await budgets.getPeriodBudget(f.request, f.policy);
    const results = await Promise.allSettled([
        budgets.change({ ...f.request, body: command(snapshot) }, f.policy),
        budgets.change(
            {
                ...f.request,
                body: command(snapshot, { changeId: 'change-2', limit: 300 }),
            },
            f.policy,
        ),
    ]);
    assert.equal(
        results.filter((item) => item.status === 'fulfilled').length,
        1,
    );
    assert.equal(
        results.find((item) => item.status === 'rejected').reason.code,
        'ERR_CPP_00006',
    );
    const row = [...f.rows.values()][0];
    row.journal.allocations.push({
        enterpriseCode: 'foreign',
        principalCode: null,
        limit: 20,
    });
    row.journal.allocationChanges.push({
        ...row.journal.allocationChanges[0],
        changeId: 'foreign-change',
        enterpriseCode: 'foreign',
    });
    assert.doesNotMatch(
        JSON.stringify(await budgets.getPeriodBudget(f.request, f.policy)),
        /foreign/,
    );
});

test('enterprise ceilings narrow the shared pool without erasing employee allocations', async (t) => {
    const f = fixture(t);
    f.request.authData.permissions.push('copilot.budget.enterprise.manage');
    const snapshot = await budgets.getPeriodBudget(f.request, f.policy);
    await budgets.change(
        {
            ...f.request,
            body: command(snapshot, {
                target: 'ENTERPRISE',
                principalCode: null,
                limit: 100,
            }),
        },
        f.policy,
    );
    assert.equal((await usage.summary(f.request, f.policy)).available, 100);
    const current = await budgets.getPeriodBudget(f.request, f.policy);
    assert.equal(current.users[0].ceiling, 100);
    await assert.rejects(
        budgets.change(
            {
                ...f.request,
                body: command(current, { limit: 101, changeId: 'change-2' }),
            },
            f.policy,
        ),
        { code: 'ERR_CPP_00005' },
    );
});

test('corrupt allocation metadata fails closed before new reservations', async (t) => {
    const f = fixture(t),
        snapshot = await budgets.getPeriodBudget(f.request, f.policy);
    await budgets.change({ ...f.request, body: command(snapshot) }, f.policy);
    const row = [...f.rows.values()][0];
    row.journal.allocations.push({ ...row.journal.allocations[0] });
    await assert.rejects(budgets.getPeriodBudget(f.request, f.policy), {
        code: 'ERR_CPP_00001',
    });
    await assert.rejects(usage.reserve(call(f.request), f.policy), {
        code: 'ERR_CPP_00001',
    });
    assert.equal(row.journal.items.length, 0);
});

test('allocation history bound rejects more changes without erasing commitments', async (t) => {
    const f = fixture(t),
        snapshot = await budgets.getPeriodBudget(f.request, f.policy);
    await budgets.change({ ...f.request, body: command(snapshot) }, f.policy);
    const row = [...f.rows.values()][0],
        first = row.journal.allocationChanges[0];
    row.journal.allocationChanges = Array.from({ length: 500 }, (_, index) => ({
        ...first,
        changeId: 'entry-' + index,
    }));
    const current = await budgets.getPeriodBudget(f.request, f.policy);
    assert.equal(current.changes.length, 50);
    assert.equal(current.hasMoreChanges, true);
    await assert.rejects(
        budgets.change(
            { ...f.request, body: command(current, { changeId: 'overflow' }) },
            f.policy,
        ),
        { code: 'ERR_CPP_00001' },
    );
    assert.equal(row.journal.allocationChanges.length, 500);
    const handle = await usage.reserve(call(f.request), f.policy);
    await usage.settle(handle, { totalTokens: 100 }, f.request, f.policy);
    assert.equal((await budgets.getPeriodBudget(f.request, f.policy)).changes.length, 50);
});

/** Creates scoped Profile fixtures and a transactional generated-store port. */
function recurringFixture(t) {
    const { policy } = fixture(t), { owner, store, records } = budgetRecords([]);
    const previous = global.CONFIG;
    t.after(() => { global.CONFIG = previous; });
    const scope = { tenantCode: 'tenant', enterpriseCode: 'enterprise' };
    const actor = {
        tenant: scope.tenantCode,
        authData: { tenant: scope.tenantCode, entCode: scope.enterpriseCode, loginId: 'employee',
            tokenType: 'access', principalType: 'human', permissions: ['copilot.budget.enterprise.manage', 'copilot.budget.user.manage'] },
    };
    const superAdmin = { ...actor, authData: { ...actor.authData, permissions: ['*'] } };
    const configuration = { accounting: policy, default: { profile: 'conversation' },
        adapters: { mock: { enabled: true, locality: 'IN_PROCESS' } },
        profiles: { conversation: {}, customerGuidance: {} } };
    global.CONFIG = { get: key => ({ defaultEnterprise: scope.enterpriseCode, copilot: {
        providers: configuration, core: {}, api: { enabled: true },
    } })[key] };
    const person = loginId => ({ active: true, principalType: 'human', loginId });
    const employees = ['employee', 'colleague', 'newEmployee'].map(loginId => ({ person: person(loginId) }));
    Object.assign(SERVICE, {
        DefaultModuleService: { isLocalModuleActive: name => name === 'profile' },
        DefaultCopilotProviderService: require('../src/service/defaultCopilotProviderService'),
        DefaultAuthenticationProviderService: { assertEmployeeRegistrationSession: async (person, enterprise) => {
            if ((person.loginId === 'foreignEmployee') !== (enterprise.code === 'foreign'))
                throw new Error('Profile denied employee enterprise');
        } },
        DefaultSecuredRequestPipelineService: {
            getGrantedPermissions: request => request.authData.permissions,
            isPermissionGranted: (code, permissions) => permissions.includes(code) || permissions.includes('*'),
        },
        DefaultEnterpriseMembershipService: {
            read: async (_, tenant, { loginId }) => {
                if (loginId === 'admin') return person(loginId);
                const people = tenant === 'foreign-tenant' ? [{ person: person('foreignEmployee') }] : employees;
                return people.find(row => row.person.loginId === loginId)?.person;
            },
            verifyEnterpriseOperator: async ({ authData }, enterprise, permission) => {
                if (!authData.permissions.includes('*') &&
                    (!authData.permissions.includes(permission) || authData.entCode !== enterprise))
                    throw new Error('Profile denied');
            },
        },
        DefaultIdentityCatalogueGovernanceService: {
            authorize: async ({ authData }) => {
                if (!authData?.permissions?.includes('*')) throw new Error('Profile denied platform authority');
            },
        },
        DefaultIdentityGovernanceService: { getSystemAuthData: () => ({ isSystem: true }) },
        DefaultEnterpriseTeamAdministrationService: {
            enterpriseForAccess: async code => ({ enterprise: { code, active: true },
                tenantCode: code === 'foreign' ? 'foreign-tenant' : scope.tenantCode }),
        },
        DefaultEnterpriseBusinessAccessService: {
            inventory: async (_, target) => target.enterprise.code === 'foreign' ? [{ person: person('foreignEmployee') }] : employees,
        },
        DefaultDatabaseTransactionService: {
            execute: async ({ moduleName, tenant }, work) => {
                assert.equal(moduleName, 'copilotProvider');
                const before = structuredClone(records);
                try { return await work({ tenant }); } catch (error) {
                    records.clear();
                    for (const [key, row] of before) records.set(key, row);
                    throw error;
                }
            },
        },
    });
    const body = (target, values = {}) => ({ target, limit: 500, changeId: 'recurring-budget-change', reason: 'Test approval', ...values });
    const preview = (command, request = actor) => owner.preview({ ...request, body: command }, configuration);
    const confirm = (command, review, request = actor) => owner.change({
        ...request, body: { ...command, confirmed: true, previewDigest: review.previewDigest },
    }, configuration);
    const approve = async (command, request) => confirm(command, await preview(command, request), request);
    return { owner, configuration, store, records, scope, actor, superAdmin, body, preview, confirm, approve, policy, employees };
}

test('database grants the pool and employee allocation without runtime settings and revocation retains ledger evidence', async t => {
    const f = recurringFixture(t);
    const employee = f.body('EMPLOYEE', { principalCode: 'employee', limit: 200 });
    await assert.rejects(f.preview(employee), { code: 'ERR_CPP_00002' });
    // Even a supplied legacy value grants no eligibility.
    await assert.rejects(usage.reserve(call(f.actor), {
        ...f.policy, enterprises: [{ ...f.scope, limit: 1000, users: [{ principalCode: 'employee', limit: 1000 }] }],
    }), { code: 'ERR_CPP_00002' });
    assert.equal(f.records.size, 0);
    await f.approve(f.body('ENTERPRISE'));
    await assert.rejects(usage.reserve(call(f.actor), f.policy), { code: 'ERR_CPP_00002' });
    await f.approve(employee);
    const reservation = await usage.reserve(call(f.actor, { tokens: 100 }), f.policy);
    assert.equal((await usage.summary(f.actor, f.policy)).available, 100);
    await f.approve(f.body('ENTERPRISE', { active: false, changeId: 'enterprise-revocation' }));
    await assert.rejects(usage.reserve(call(f.actor, { callId: 'after-revocation' }), f.policy), { code: 'ERR_CPP_00002' });
    await usage.settle(reservation, { totalTokens: 10 }, f.actor, f.policy);
    const current = await usage.read(f.actor, reservation.scope, reservation.period);
    assert.equal(current.journal.items[0].totalTokens, 10);
    await assert.rejects(f.preview(f.body('ALL_EMPLOYEES', { limit: 200 })), { code: 'ERR_CPP_00002' });
});

test('reviewed recurring API forwards to the existing Profile authority and exact physical tenant', async t => {
    const f = recurringFixture(t);
    const core = require('../../../../copilotCore/src/service/defaultCopilotOrchestrationService');
    const api = require('../../../../copilotApi/src/facade/defaultCopilotFacade');
    const routes = require('../../../../copilotApi/src/router/routers');
    const route = routes.copilotApi.budgets.previewRecurringBudget;
    assert.deepEqual(route.permissions, ['copilot.budget.enterprise.manage', 'copilot.budget.user.manage']);
    assert.equal(route.secured, true);
    SERVICE.DefaultCopilotOrchestrationService = core;
    const foreign = f.body('ENTERPRISE', { enterpriseCode: 'foreign' });
    await assert.rejects(f.preview(foreign), /Profile denied/);
    await assert.rejects(f.preview(f.body('ENTERPRISE', { tenant: 'foreign-tenant' })), { code: 'ERR_CPP_00005' });
    await assert.rejects(f.preview(f.body('ENTERPRISE'), {
        ...f.actor, authData: { ...f.actor.authData, permissions: [] },
    }), { code: 'ERR_CPP_00002' });
    await assert.rejects(f.preview(f.body('ENTERPRISE'), {
        ...f.actor, authData: { ...f.actor.authData, permissions: ['copilot.budget.user.manage'] },
    }), { code: 'ERR_CPP_00002' });
    const review = await api.previewRecurringBudget({ ...f.superAdmin, body: foreign });
    assert.equal(review.data.enterpriseCode, 'foreign');
    assert.equal(f.records.size, 0);
    await api.changeRecurringBudget({ ...f.superAdmin,
        body: { ...foreign, confirmed: true, previewDigest: review.data.previewDigest } });
    assert.equal([...f.records.values()][0].tenantCode, 'foreign-tenant');
    assert.equal(await f.owner.find(f.actor, f.scope), null);
});

test('bulk applies all eligible missing rows together, preserves explicit grants and rejects changed rosters or write failure', async t => {
    const f = recurringFixture(t);
    await f.approve(f.body('ENTERPRISE'));
    await f.approve(f.body('EMPLOYEE', { principalCode: 'employee', limit: 100 }));
    const bulk = f.body('ALL_EMPLOYEES', { limit: 200 });
    const review = await f.preview(bulk);
    assert.deepEqual(review.budgets.map(item => item.principalCode), ['colleague', 'newEmployee']);
    f.employees.pop();
    await assert.rejects(f.confirm(bulk, review), { code: 'ERR_CPP_00006' });
    assert.equal(f.records.size, 2);
    f.employees.push({ person: { loginId: 'newEmployee', active: true, principalType: 'human' } });
    const save = f.store.save;
    f.store.save = async input => {
        assert.equal(input.transactionContext?.tenant, f.scope.tenantCode);
        if (input.model.principalCode === 'newEmployee') throw new Error('Simulated write failure');
        return save(input);
    };
    await assert.rejects(f.confirm(bulk, review), /Simulated write failure/);
    assert.equal(f.records.size, 2);
    f.store.save = save;
    await f.confirm(bulk, review);
    assert.equal(f.records.size, 4);
    assert.equal((await f.owner.find(f.actor, f.scope, 'employee')).limit, 100);
    assert.equal((await f.owner.find(f.actor, f.scope, 'colleague')).limit, 200);
    assert.deepEqual((await f.preview(bulk)).budgets, []);
});

test('only a locally owned Profile resolves the Platform budget startup tenant', async t => {
    const f = recurringFixture(t);
    const request = { tenant: f.scope.tenantCode,
        contribution: { dataType: 'init', moduleName: 'copilotProvider', installer: 'COPILOT_BUDGET_BOOTSTRAP' } };
    delete SERVICE.DefaultMandatoryIdentityBootstrapService;
    SERVICE.DefaultModuleService.isLocalModuleActive = () => false;
    assert.equal(await f.owner.startupTenant(), null);
    await assert.rejects(f.owner.preflightContribution(request), { code: 'ERR_CPP_00002' });
    delete SERVICE.DefaultModuleService;
    await assert.rejects(f.owner.startupTenant(), { code: 'ERR_CPP_00002' });

    SERVICE.DefaultModuleService = { isLocalModuleActive: name => name === 'profile' };
    await assert.rejects(f.owner.startupTenant(), { code: 'ERR_CPP_00002' });
    SERVICE.DefaultMandatoryIdentityBootstrapService = {
        defaultEnterpriseSeedTenant: async () => { throw new Error('Profile lookup refused'); },
    };
    await assert.rejects(f.owner.startupTenant(), /Profile lookup refused/);
});

test('governed Init uses the existing Platform admin and preserves any installed budget', async t => {
    const f = recurringFixture(t);
    const init = require('../data/init-v001/records/accounting/copilotBootstrapBudget.json');
    const request = { tenant: f.scope.tenantCode,
        contribution: { dataType: 'init', moduleName: 'copilotProvider', installer: 'COPILOT_BUDGET_BOOTSTRAP' } };
    SERVICE.DefaultIdentityCatalogueService = { tenant: () => f.scope.tenantCode };
    SERVICE.DefaultMandatoryIdentityBootstrapService = {
        defaultEnterpriseSeedTenant: async () => f.scope.tenantCode,
    };
    assert.equal(await f.owner.startupTenant(), f.scope.tenantCode);
    SERVICE.DefaultDataReleaseService = { isStartupReleaseExecution: () => false,
        readContributionPayload: async (_, code, file) => {
            assert.equal(code, 'COPILOT_BUDGET_BOOTSTRAP');
            assert.equal(file, 'copilotBootstrapBudget.json');
            return init;
        } };
    await assert.rejects(f.owner.installContribution(request), /Profile denied platform authority/);
    SERVICE.DefaultDataReleaseService.isStartupReleaseExecution = () => true;
    assert.deepEqual(await f.owner.preflightContribution(request), { ready: true });
    await assert.rejects(f.owner.preflightContribution({ ...request, tenant: 'other-tenant' }),
        { code: 'ERR_CPP_00002' });
    assert.equal(f.records.size, 0);
    SERVICE.DefaultEnterpriseTenantProvisioningService = { rows: async (_, query) =>
        [{ ...query, userGroups: ['platformAdministratorUserGroup'] }] };
    assert.deepEqual(await f.owner.installContribution(request), { data: { added: 2 } });
    const parent = f.records.get(f.owner.code(f.scope)), child = f.records.get(f.owner.code(f.scope, 'admin'));
    assert.equal(child.parentBudgetCode, parent.code);
    assert.equal(child.limit, 100000);
    assert.deepEqual(parent.adapters, ['mock']);
    assert.deepEqual(parent.profiles, ['conversation']);
    assert.equal(parent.limit, 100000);
    const updateOwn = f.body('EMPLOYEE', { principalCode: 'admin', limit: 90000, changeId: 'platform-admin-budget' });
    await f.approve(updateOwn, f.superAdmin);
    assert.equal((await f.owner.find(f.superAdmin, f.scope, 'admin')).limit, 90000);
    const reduce = f.body('ENTERPRISE', { limit: 75000 });
    await f.approve(reduce);
    assert.deepEqual(await f.owner.installContribution(request), { data: { added: 0 } });
    assert.equal(f.records.get(parent.code).limit, 75000);
});

test('bulk preserves active and revoked budgets past the first page and qualifies linked employees', async t => {
    const f = recurringFixture(t);
    const enterprise = await f.approve(f.body('ENTERPRISE'));
    assert.equal(enterprise.budgets.length, 1);
    const linked = { loginId: 'last-linked', active: true, principalType: 'human', authenticationIdentity: { recordId: 'anchor' } };
    f.employees.push({ person: linked });
    const retained = [];
    for (let index = 0; index < 125; index++) {
        const principalCode = 'retained-' + index;
        const record = {
            ...f.scope, code: f.owner.code(f.scope, principalCode), principalCode,
            ownerType: 'EMPLOYEE', parentBudgetCode: f.owner.code(f.scope),
            active: index % 2 === 0, limit: index + 1, defaultLimit: index + 1, revision: index, changes: [],
        };
        retained.push(record);
        f.records.set(record.code, structuredClone(record));
        f.employees.push({ person: { loginId: principalCode, active: true, principalType: 'human' } });
    }
    SERVICE.DefaultEnterpriseBusinessAccessService.inventory = async (request, target, options) => {
        assert.equal(request.authData, f.actor.authData);
        assert.equal(target.enterprise.code, f.scope.enterpriseCode);
        assert.deepEqual(options, { completeRoster: true });
        return f.employees;
    };
    let membershipQualified = false;
    SERVICE.DefaultAuthenticationProviderService.resolveMembershipContext = async ({ person, enterprise, type }) => {
        assert.equal(person, linked);
        assert.equal(enterprise.code, f.scope.enterpriseCode);
        assert.equal(type, 'Employee');
        return membershipQualified ? { scope: f.scope } : null;
    };
    const get = f.store.get, pages = [];
    f.store.get = async input => {
        if (input.query.ownerType === 'EMPLOYEE') {
            pages.push(input.searchOptions.pageNumber);
            assert.equal(Object.hasOwn(input.query, 'active'), false);
        }
        return get(input);
    };
    const bulk = f.body('ALL_EMPLOYEES', { limit: 200 });
    await assert.rejects(f.preview(bulk), { code: 'ERR_CPP_00002' });
    assert.equal(f.records.size, 126);
    membershipQualified = true;
    const review = await f.preview(bulk);
    assert.deepEqual(pages, [1, 2]);
    assert.deepEqual(review.budgets.map(item => item.principalCode), ['colleague', 'employee', 'last-linked', 'newEmployee']);
    await f.confirm(bulk, review);
    assert.deepEqual(pages, [1, 2, 1, 2]);
    assert.equal(f.records.size, 130);
    for (const row of retained) assert.deepEqual(f.records.get(row.code), row);
    assert.deepEqual((await f.preview(bulk)).budgets, []);
});

test('recurring budget reads reject a failed or substituted physical owner before allocating', async t => {
    const f = fixture(t);
    const scope = usage.scope(f.request);
    const store = f.recurring.storage();
    const get = store.get;
    for (const alter of [
        reply => ({ ...reply, failed: true }),
        reply => ({ ...reply, code: 'SUC_SAVE_00000' }),
        reply => ({ ...reply, data: [] }),
        reply => ({ ...reply, totalCount: reply.count + 1 }),
        reply => ({ ...reply, result: reply.result.map(row => ({ ...row, tenant: 'different-tenant' })) }),
    ]) {
        store.get = async input => alter(await get(input));
        await assert.rejects(f.recurring.find(f.request, scope), { code: 'ERR_CPP_00001' });
    }
    store.get = async input => {
        const reply = await get(input);
        input.query.enterpriseCode = 'different-enterprise';
        return reply;
    };
    await assert.rejects(f.recurring.find(f.request, scope), { code: 'ERR_CPP_00001' });
});

test('an allocation requires a confirmed scoped insert or one changed revision', async t => {
    const f = fixture(t);
    const scope = usage.scope(f.request);
    const store = f.recurring.storage();
    const model = { code: f.recurring.code(scope), tenantCode: scope.tenantCode, enterpriseCode: scope.enterpriseCode };
    for (const save of [
        async ({ model }) => ({ code: 'SUC_SAVE_00000', failed: true, result: model }),
        async ({ model }) => ({ code: 'SUC_SAVE_00000', result: { ...model, tenantCode: 'different-tenant' } }),
    ]) {
        store.save = save;
        await assert.rejects(f.recurring.save(f.request, scope, null, model), { code: 'ERR_CPP_00006' });
    }
    store.update = async () => ({ code: 'SUC_UPD_00000', result: { acknowledged: true, matchedCount: 1, modifiedCount: 0 } });
    await assert.rejects(f.recurring.save(f.request, scope, { ...model, revision: 1 }, {}), { code: 'ERR_CPP_00006' });
});
