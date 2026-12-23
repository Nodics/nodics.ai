/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module copilotPolicy/test/copilotPolicySecurityContract.test
 * @description Checks normalization, immutability and refusal of incomplete Copilot security contexts.
 * @layer test
 * @owner copilotPolicy
 * @override Extend the copilotPolicy test fixtures and expectations when this owner contract changes.
 */
'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const policy = require('../src/service/defaultCopilotPolicyService');
const configuration = require('../config/properties').copilot.policy;
global.SERVICE = { DefaultSecuredRequestPipelineService: require('../../../../nodics.foundation/modules/nRouter/src/service/request/defaultSecuredRequestPipelineService') };

test('security contexts are normalized, immutable, and fail closed', () => {
    const publicContext = policy.normalizeSecurityContext({ channel: 'public', permissions: ['copilot.record.delete'] }, configuration);
    assert.equal(publicContext.actor, 'anonymous');
    assert.equal(publicContext.principalType, 'ANONYMOUS');
    assert.deepEqual(publicContext.permissions, []);
    assert.equal(Object.isFrozen(publicContext), true);
    assert.equal(Object.isFrozen(publicContext.permissions), true);
    assert.throws(() => policy.normalizeSecurityContext({ channel: 'employee', actor: 'employee' }, configuration), /COPILOT_SECURITY_CONTEXT_INVALID/);
    assert.throws(() => policy.normalizeSecurityContext({ channel: 'unknown' }, configuration), /COPILOT_SECURITY_CONTEXT_INVALID/);
});

test('public Nexus can use only explicitly public read-only capabilities', () => {
    const context = policy.normalizeSecurityContext({ channel: 'PUBLIC' }, configuration);
    assert.equal(policy.decideCapabilityAccess({ code: 'docs.search', riskClass: 'PUBLIC_READ', public: true, mutates: false }, context).allowed, true);
    assert.equal(policy.decideCapabilityAccess({ code: 'employee.list', riskClass: 'SENSITIVE_READ', permission: 'employee.read' }, context).allowed, false);
    assert.equal(policy.decideCapabilityAccess({ code: 'record.create', riskClass: 'CREATE', public: true, mutates: true }, context).allowed, false);
    assert.equal(policy.decideCapabilityAccess({ code: 'data.export', riskClass: 'PUBLIC_READ', public: true, export: true }, context).allowed, false);
    assert.equal(policy.decideCapabilityAccess({ code: 'hidden.read', riskClass: 'PUBLIC_READ', public: false }, context).allowed, false);
    assert.equal(policy.decideCapabilityAccess({ code: 'unknown', riskClass: 'UNCLASSIFIED', public: true }, context).allowed, false);
});

test('source decisions enforce publication, permission, channel, and tenant scope', () => {
    const publicContext = policy.normalizeSecurityContext({ channel: 'PUBLIC' }, configuration);
    const axisViewer = policy.normalizeSecurityContext({ channel: 'EMPLOYEE', actor: 'e1', tenant: 't1' }, configuration);
    const axisAdmin = policy.normalizeSecurityContext({ channel: 'EMPLOYEE', actor: 'admin', tenant: 't1', permissions: ['copilot.knowledge.internal.read', 'copilot.knowledge.restricted.read', 'copilot.knowledge.customer.read'] }, configuration);
    const publicSource = { classification: 'PUBLIC', public: true, lifecycle: 'ONLINE', allowedChannels: ['PUBLIC', 'EMPLOYEE'] };
    const internalSource = { classification: 'INTERNAL', allowedChannels: ['EMPLOYEE'], tenantScopes: ['t1'] };
    const restrictedSource = { classification: 'RESTRICTED', allowedChannels: ['EMPLOYEE'], tenantScopes: ['t2'] };
    assert.equal(policy.decideSourceAccess(publicSource, publicContext, configuration).allowed, true);
    assert.equal(policy.decideSourceAccess(Object.assign({}, publicSource, { lifecycle: 'STAGED' }), publicContext, configuration).allowed, false);
    assert.equal(policy.decideSourceAccess(internalSource, publicContext, configuration).allowed, false);
    assert.equal(policy.decideSourceAccess(internalSource, axisViewer, configuration).allowed, false);
    assert.equal(policy.decideSourceAccess(internalSource, axisAdmin, configuration).allowed, true);
    assert.equal(policy.decideSourceAccess(restrictedSource, axisAdmin, configuration).reason, 'TENANT_SCOPE_FORBIDDEN');
});

test('confirmation never elevates execution authority', () => {
    const plan = { id: 'p1', schema: 'product', records: [{ code: 'p-1' }], preview: { count: 1 } };
    const confirmation = Object.assign(policy.createConfirmation(plan, { tenant: 't1', actor: 'e1', permissions: ['copilot.mutation.prepare'] }), { confirmed: true });
    assert.throws(() => policy.authorizeExecution(confirmation, { tenant: 't1', actor: 'e1', permissions: [] }, plan), /COPILOT_MUTATION_EXECUTE_FORBIDDEN/);
    assert.equal(policy.authorizeExecution(confirmation, { tenant: 't1', actor: 'e1', permissions: ['copilot.mutation.execute'] }, plan), true);
    assert.throws(() => policy.authorizeExecution(confirmation, { tenant: 't1', actor: 'e1', permissions: ['copilot.mutation.execute'] }, Object.assign({}, plan, { records: [{ code: 'tampered' }] })), /COPILOT_MUTATION_PLAN_MISMATCH/);
});


test('capability audiences are application independent and cannot be extended into unclassified authority', () => {
    const customer = policy.normalizeSecurityContext({ channel: 'CUSTOMER', actor: 'customer-one', customer: 'customer-one', tenant: 'tenant-one' }, configuration);
    assert.equal(customer.channel, 'CUSTOMER');
    assert.equal(policy.decideSourceAccess({ classification: 'INTERNAL', allowedChannels: ['CUSTOMER'] }, customer, configuration).allowed, false);
    assert.equal(policy.decideCapabilityAccess({ code: 'records.create', riskClass: 'CREATE', permission: 'records.create' }, customer).allowed, false);
    for (const channel of ['NEXUS_PUBLIC', 'NEXUS_CUSTOMER', 'AXIS_EMPLOYEE', 'CUSTOM_APP_ADMIN']) {
        assert.throws(() => policy.normalizeSecurityContext({ channel, actor: 'caller', customer: 'caller', tenant: 'tenant-one', permissions: ['*'] }, { channels: [channel] }), /COPILOT_SECURITY_CONTEXT_INVALID/);
    }
});

test('channel admission accepts only a well-formed subset of the owner channels', () => {
    const identity = { channel: 'PUBLIC' };
    assert.equal(policy.normalizeSecurityContext(identity).channel, 'PUBLIC');
    assert.equal(policy.normalizeSecurityContext(identity, { channels: ['PUBLIC'] }).channel, 'PUBLIC');
    for (const channels of [null, true, 'PUBLIC', [], ['EMPLOYEE'], ['PUBLIC', 'CUSTOM']]) {
        assert.throws(() => policy.normalizeSecurityContext(identity, { channels }), /COPILOT_SECURITY_CONTEXT_INVALID/);
    }
});

test('an additional deployment permission narrows each owner source grant', () => {
    for (const [name, classification] of [['internalKnowledge', 'INTERNAL'], ['restrictedKnowledge', 'RESTRICTED'], ['customerKnowledge', 'CUSTOMER']]) {
        const required = configuration.permissions[name];
        const source = { classification, allowedChannels: ['EMPLOYEE'], tenantScopes: ['t1'] };
        const decide = (grants, settings) => policy.decideSourceAccess(source, policy.normalizeSecurityContext({ channel: 'EMPLOYEE', actor: 'employee', tenant: 't1', permissions: grants }), settings);
        assert.equal(decide([required], {}).allowed, true);
        const narrowed = { permissions: { [name]: 'project.reviewed' } };
        assert.equal(decide([required, 'project.reviewed'], narrowed).allowed, true);
        assert.equal(decide([required], narrowed).allowed, false);
        assert.equal(decide(['project.reviewed'], narrowed).allowed, false);
        for (const permissions of [null, false, [], { [name]: [] }, { [name]: '' }]) {
            assert.equal(decide([required], { permissions }).allowed, false);
        }
    }
});

test('both prepared and recovered challenges use the effective bounded policy expiry', t => {
    const previous = Object.getOwnPropertyDescriptor(global, 'CONFIG');
    t.after(() => { if (previous) Object.defineProperty(global, 'CONFIG', previous); else delete global.CONFIG; });
    const now = 1700000000000;
    t.mock.method(Date, 'now', () => now);
    const plan = { id: 'plan', records: [], preview: {} };
    const actor = { actor: 'employee', tenant: 'tenant', permissions: ['copilot.mutation.prepare'] };
    let effective = {};
    global.CONFIG = {
        getProperties: () => ({}),
        get: (key, tenant) => key === 'copilot' && tenant === actor.tenant ? { policy: effective } : undefined,
    };
    assert.throws(() => policy.createConfirmation(plan, { ...actor, tenant: 'other' }), /COPILOT_MUTATION_CONFIRMATION_EXPIRY_INVALID/);
    assert.equal(policy.createConfirmation(plan, actor).expiresAt, now + configuration.confirmationTtlMs);
    effective = { confirmationTtlMs: 1000 };
    assert.equal(policy.createConfirmation(plan, actor).expiresAt, now + 1000);
    for (const value of [null, 0, -1, '1000', 1.5, configuration.confirmationTtlMs + 1]) {
        effective.confirmationTtlMs = value;
        assert.throws(() => policy.createConfirmation(plan, actor), /COPILOT_MUTATION_CONFIRMATION_EXPIRY_INVALID/);
    }
});

test('permission, role and group bindings accept only their original typed members', () => {
    const context = policy.normalizeSecurityContext({ channel: 'EMPLOYEE', actor: 'employee', tenant: 'dedicated',
        permissions: [['*'], 'copilot.data.query'], roles: [['administrator']], groups: [['adminGroup']] }, configuration);
    assert.deepEqual(context.permissions, ['copilot.data.query']);
    assert.deepEqual(context.roles, []);
    assert.deepEqual(context.groups, []);
    assert.equal(policy.hasPermission({permissions:'unrelated.copilot.data.query'}, 'copilot.data.query'), false);
    assert.equal(policy.hasPermission(context, 'copilot.mutation.execute'), false);
    assert.equal(policy.hasPermission({permissions:['*']}, 'copilot.data.query'), false);
});

test('full access stays bound to the authenticated native employee and current scope', t => {
    const previous = global.CONFIG;
    t.after(() => { if (previous === undefined) delete global.CONFIG; else global.CONFIG = previous; });
    global.CONFIG = { get: key => key === 'identityGovernance'
        ? { principalPolicy: { serviceGroup: 'serviceAccountUserGroup' } } : undefined };
    const authData = { tenant: 'default', entCode: 'default', loginId: 'operator', tokenType: 'access',
        principalType: 'human', authenticationMethod: 'PASSWORD', userGroups: ['platformAdministratorUserGroup'],
        permissions: ['*'] };
    const request = { tenant: 'default', authData };
    const projected = () => policy.normalizeSecurityContext(policy.employeeContext(request), configuration);
    const current = projected();
    assert.equal(policy.hasPermission(current, 'employee.read'), true);
    assert.equal(policy.hasPermission(structuredClone(current), 'employee.read'), false);
    assert.equal(policy.hasPermission(policy.normalizeSecurityContext({ ...current }, configuration), 'employee.read'), false);
    assert.throws(() => policy.employeeContext({ ...request, enterpriseCode: 'other' }), /CONTEXT_INVALID/);
    assert.throws(() => policy.employeeContext({ ...request, tenant: 'other' }), /CONTEXT_INVALID/);
    authData.authenticationMethod = 'EXTERNAL';
    assert.equal(policy.hasPermission(projected(), 'employee.read'), false);
    authData.authenticationMethod = 'PASSWORD';
    authData.permissions = [];
    assert.equal(policy.hasPermission(projected(), 'employee.read'), false);
});

test('employee checks share one effective scope and honor revocation and restrictions', () => {
    const authData = { tokenType: 'access', principalType: 'human', loginId: 'reader', tenant: 'one',
        entCode: 'company', userGroupPermissions: ['copilot.activity.read', 'copilot.activity.lifecycle.read'] };
    const request = { tenant: 'one', authData };
    const eligible = () => policy.employeeHasPermission(request, 'copilot.activity.read', 'copilot.activity.lifecycle.read');
    assert.equal(eligible(), true);
    authData.permissions = ['copilot.activity.*'];
    assert.equal(eligible(), true);
    authData.permissions = [];
    assert.equal(eligible(), false);
    authData.permissions = authData.userGroupPermissions;
    authData.apiKeyScopes = ['copilot.activity.read'];
    assert.equal(eligible(), false);
    delete authData.apiKeyScopes;
    for (const mismatch of [{ tenant: 'other' }, { enterpriseCode: 'other' }, { principalType: 'service' },
        { permissions: ['*'] }, { tokenType: 'service' }, { loginId: '' }]) {
        assert.equal(policy.employeeHasPermission({ ...request, authData: { ...authData, ...mismatch } },
            'copilot.activity.read'), false);
    }
    assert.equal(policy.employeeHasPermission(request), false);
});

test('employee source and capability restrictions use active issuer groups even with contradictory aliases', () => {
    const current = { loginId: 'staff', principalType: 'human', tokenType: 'access', tenant: 'a', entCode: 'retail' };
    const eligible = changes => {
        const context = policy.employeeContext({ tenant: 'a', authData: { ...current, ...changes } }, { groups: ['reviewers'] });
        assert(Object.isFrozen(context.groups));
        return policy.assessRestrictions({ requiredGroups: ['reviewers'] }, context).allowed;
    };
    assert.equal(eligible({ groups: [], userGroups: [{ code: 'staff', parentGroups: ['reviewers'] }] }), true);
    assert.equal(eligible({ groups: ['reviewers'], userGroups: [] }), false);
    assert.equal(eligible({ groups: ['reviewers'] }), false);
    assert.equal(eligible({ userGroups: [{ code: 'reviewers', active: false }] }), false);
});
