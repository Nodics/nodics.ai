/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nPublish/test/publicationRecoveryInspection
 * @description Qualifies nonpersistent operator eligibility, declared transports and independent BackOffice permission filtering without invoking lifecycle mutations or granting approval.
 * @layer test
 * @owner publish
 * @override Exercise project-specific behavior in the contributing module’s tests and retain the publish owner checks.
 */
const test = require('node:test'), assert = require('node:assert/strict');
const lifecycle = require('../src/service/defaultPublicationLifecycleService');
function fixture(t) {
    const saved = { CONFIG: global.CONFIG, SERVICE: global.SERVICE, CLASSES: global.CLASSES }; t.after(() => Object.assign(global, saved));
    const record = { code: 'request-a', domain: 'example', rootType: 'article', rootCode: 'article-a', sourceVersion: '2', state: 'ONLINE', revision: 5,
        activationOperation: { key: 'original-activation' }, targetVersion: 'new-version', previousOnlineVersion: 'retained-version', auditTrail: [] };
    const provider = { targetCommandReceiptContract: 'v1', getOnlineVersion: async () => ({ version: record.targetVersion }), rollback() { throw Error('Read invoked mutation'); }, withdraw() { throw Error('Read invoked mutation'); } };
    global.CONFIG = { get: () => ({ providers: { repositoryProvider: 'Repository', versionProviders: { example: 'VersionProvider' } } }) };
    global.SERVICE = { Repository: { get: async () => structuredClone(record) }, VersionProvider: provider };
    global.CLASSES = { NodicsError: class extends Error { constructor(code, message) { super(message); this.code = code; } } };
    const transient = (operation, failed = false) => {
        const proof = lifecycle.captureTargetCommand(record, operation), state = operation === 'ROLLBACK' ? 'ROLLING_BACK' : 'WITHDRAWING';
        record.state = state; record.revision = 6;
        record.auditTrail = [{ publicationCode: record.code, revision: 6, fromState: 'ONLINE', toState: state, details: { targetCommandOperation: proof } }];
        if (failed) { record.state = 'FAILED'; record.revision = 7; record.auditTrail.push({ publicationCode: record.code, revision: 7, fromState: state, toState: 'FAILED', details: { targetCommandOperation: proof } }); }
    };
    return { record, provider, transient, inspect: () => lifecycle.inspect({ publicationCode: record.code, tenant: 'tenant-a' }) };
}
test('inspection offers rollback only with a retained predecessor and never persists presentation evidence', async t => {
    const f = fixture(t), before = structuredClone(f.record);
    assert.deepEqual((await f.inspect()).operatorOperations, ['rollback']); assert.deepEqual(f.record, before);
    delete f.record.previousOnlineVersion; assert.deepEqual((await f.inspect()).operatorOperations, []);
});
for (const operation of ['ROLLBACK', 'WITHDRAWAL']) for (const failed of [false, true]) test(operation + ' original journal qualifies ' + (failed ? 'retry' : 'in-flight continuation') + ' without target effects', async t => {
    const f = fixture(t); f.transient(operation, failed);
    assert.deepEqual((await f.inspect()).operatorOperations, [failed ? 'retry' : operation === 'ROLLBACK' ? 'rollback' : 'withdraw']);
    delete f.record.auditTrail[0].details.targetCommandOperation;
    const held = await f.inspect(); assert.deepEqual(held.operatorOperations, []); assert.match(held.operatorGuidance, /unverified/);
});
test('missing provider and legacy failed-command proof retain readable history without an executable recovery', async t => {
    const f = fixture(t); f.transient('ROLLBACK', true); delete f.provider.targetCommandReceiptContract;
    assert.deepEqual((await f.inspect()).operatorOperations, []);
    delete SERVICE.VersionProvider; const result = await f.inspect(); assert.equal(result.code, f.record.code); assert.deepEqual(result.operatorOperations, []);
});
test('validation and activation failures offer only ordinary retry while terminal states offer no implicit resubmit', async t => {
    const f = fixture(t);
    for (const fromState of ['VALIDATING', 'ACTIVATING']) {
        f.record.state = 'FAILED'; f.record.revision = 7; f.record.auditTrail = [{ publicationCode: f.record.code, revision: 7, fromState, toState: 'FAILED' }];
        const result = await f.inspect(); assert.deepEqual(result.operatorOperations, ['retry']); assert.match(result.operatorGuidance, /Normal review and approval/);
    }
    for (const state of ['ROLLED_BACK', 'WITHDRAWN', 'REJECTED', 'PENDING_APPROVAL', 'VALIDATED']) {
        f.record.state = state; assert.deepEqual((await f.inspect()).operatorOperations, []);
    }
});
test('declined target command and activation evidence cannot confirm the original operation', t => {
    const { record, provider } = fixture(t);
    const proof = lifecycle.captureTargetCommand(record, 'ROLLBACK');
    const receipt = { ...proof, targetVersion: record.previousOnlineVersion, affected: 1 };
    const target = { version: record.targetVersion, receipt: { operationKey: record.activationOperation.key,
        publicationCode: record.code, sourceVersion: record.sourceVersion, targetVersion: record.targetVersion, previousOnlineVersion: null } };
    for (const denial of [{ failed: true }, { errors: ['denied'] }, { acknowledged: false }]) {
        for (const response of [{ ...denial, receipt }, { receipt: { ...receipt, ...denial } }]) {
            assert.throws(() => lifecycle.targetCommandReceipt(provider, record, proof, response), { code: 'ERR_PUB_00006' });
        }
        for (const response of [{ ...target, ...denial }, { ...target, receipt: { ...target.receipt, ...denial } }]) {
            assert.throws(() => lifecycle.activationReceipt({ targetReceiptContract: 'v1' }, record, response), { code: 'ERR_PUB_00006' });
        }
    }
});

test('real capability actions use existing secured human routes and BackOffice removes permissions independently', t => {
    const saved = { CONFIG: global.CONFIG, SERVICE: global.SERVICE };
    t.after(() => Object.assign(global, saved));
    const capability = require('../src/service/defaultPublishBackofficeCapabilityService').getCapability();
    const request = capability.navigation.find(item => item.id === 'publishing-requests');
    const contract = require('../../../../nodics.platform/modules/backoffice/src/service/contract/defaultBackofficeContractService');
    assert.equal(contract.validateNavigationLifecycleActions(request.lifecycleActions), true);
    assert.equal(contract.validateNavigation([request]), true);
    assert.equal(contract.validateNavigation([{ ...request, receiverOperation: 'not a route' }]), false);
    const registry = require('../../../../nodics.platform/modules/backoffice/src/service/registry/defaultBackofficeCapabilityRegistryService');
    const routes = require('../src/router/routers').publish.publicationLifecycle;
    global.CONFIG = { get: key => key === 'routeActionAuthorization' ? { enabled: true, strict: true } : undefined };
    const nodes = (operation, server) => {
        const definition = routes[operation];
        const active = { definition, route: definition, exposure: { default: { enabled: true } } };
        if (server === 'missing') return [];
        if (server === 'mixed' && operation === 'retry') return [active, { ...active, route: { ...definition, active: false } }];
        return [active];
    };
    global.SERVICE = {
        DefaultSecuredRequestPipelineService: require('../../nRouter/src/service/request/defaultSecuredRequestPipelineService'),
        DefaultRequestHandlerPipelineService: require('../../nRouter/src/service/request/defaultRequestHandlerPipelineService'),
        DefaultDeploymentModuleOwnershipService: { receiverRoutes: (name, group, operation, server) => {
            assert.equal(name, 'publish');
            assert.equal(group, 'publicationLifecycle');
            return nodes(operation, server);
        } },
    };
    const rights = ['publish.lifecycle.view', ...request.lifecycleActions.map(action => action.permission)];
    const project = (group, permissions = rights, changes = {}) => registry.authorizeNavigation(
        capability.navigation, permissions, { principalType: 'human', tokenType: 'access', tenant: 'one', entCode: 'company',
            loginId: 'employee', permissions, userGroups: [group], ...changes }, 'publish',
        [
            ...['first', 'mixed', 'missing'].map(server => ({ server, backoffice: capability })),
            { server: 'no-registration' },
            { server: 'disabled', backoffice: { ...capability, enabled: false } },
            { server: 'another-workspace', backoffice: { ...capability, navigation: [] } },
        ]
    ).find(item => item.id === request.id);
    assert.equal(project('axisViewerUserGroup'), undefined);
    assert.equal(project('runtimeConfigAdminUserGroup', []), undefined);
    assert.equal(project('adminGroup', rights, { enterpriseCode: 'other' }), undefined);
    assert.equal(project('runtimeConfigAdminUserGroup', rights, { tokenType: 'service' }), undefined);
    assert.deepEqual(project('commerceSetupPublisherUserGroup').lifecycleActions, []);
    assert.deepEqual(project('adminGroup').lifecycleActions.map(action => action.id), ['rollback']);
    const operator = project('runtimeConfigAdminUserGroup');
    assert.deepEqual(operator.eligibleServers, ['first', 'mixed']);
    assert.deepEqual(operator.lifecycleActions.map(action => action.id), ['retry', 'rollback', 'withdraw']);
    assert.deepEqual(operator.lifecycleActions[0].eligibleServers, ['first']);
    assert.deepEqual(operator.lifecycleActions[1].eligibleServers, ['first', 'mixed']);
    assert.equal(request.eligibleServers, undefined);
    for (const action of request.lifecycleActions) {
        const route = routes[action.id]; assert.equal(route.key, action.operationRoute); assert.equal(route.method, action.httpMethod);
        assert.equal(route.permission, action.permission); assert.equal(route.secured, true); assert.deepEqual(route.authTokenTypes, ['access']);
        assert.deepEqual(route.accessGroups, action.id === 'rollback' ? ['adminGroup', 'runtimeConfigAdminUserGroup'] : ['runtimeConfigAdminUserGroup']);
    }
    assert.equal(routes.approve, undefined); assert.equal(routes.activate, undefined);
});

test('a historical Online request or unavailable current target never offers rollback while history remains readable', async t => {
    const f = fixture(t);
    f.provider.getOnlineVersion = async () => ({ version: 'a-newer-version' });
    const old = await f.inspect(); assert.deepEqual(old.operatorOperations, []); assert.match(old.operatorGuidance, /historical request/);
    for (const response of [{ version: f.record.targetVersion, acknowledged: false }, { version: f.record.targetVersion, failed: true }, { version: f.record.targetVersion, errors: ['denied'] }, {}]) {
        f.provider.getOnlineVersion = async () => response;
        const result = await f.inspect(); assert.deepEqual(result.operatorOperations, []); assert.equal(result.code, f.record.code); assert.match(result.operatorGuidance, /unverified/);
    }
});


test('qualified first-publication history checks current delivery even without a retained predecessor', async t => {
    const f = fixture(t); delete f.record.previousOnlineVersion;
    for (const version of ['newer-version', null]) {
        f.provider.getOnlineVersion = async () => ({ version });
        const historical = await f.inspect(); assert.deepEqual(historical.operatorOperations, []); assert.match(historical.operatorGuidance, /historical request/);
    }
    f.provider.getOnlineVersion = async () => ({ version: f.record.targetVersion, acknowledged: false });
    assert.match((await f.inspect()).operatorGuidance, /unverified/);
    f.provider.getOnlineVersion = async () => ({ version: f.record.targetVersion });
    assert.match((await f.inspect()).operatorGuidance, /No previous published version/);
});

test('only a live owner observation can qualify delivery for a selected request', async t => {
    const f = fixture(t);
    f.record.deliveryEvidence = { status: 'CONSISTENT' };
    assert.equal((await f.inspect()).deliveryEvidence, undefined);
    f.provider.inspectDelivery = async (record, request) => {
        assert.equal(record.code, f.record.code);
        assert.equal(request.repairEvidence, false);
        return { status: 'POINTER_DRIFT' };
    };
    const drift = await f.inspect();
    assert.deepEqual(drift.deliveryEvidence, { status: 'POINTER_DRIFT' });
    assert.deepEqual(drift.operatorOperations, []);
    f.provider.inspectDelivery = async () => { throw Error('private transport failure'); };
    const lost = await f.inspect();
    assert.deepEqual(lost.deliveryEvidence, { status: 'UNVERIFIED' });
    assert.deepEqual(lost.operatorOperations, []);
    assert.equal(JSON.stringify(lost).includes('private transport'), false);
    f.record.state = 'PENDING_APPROVAL';
    assert.equal((await f.inspect()).deliveryEvidence, undefined);
});

test('support evidence binds domain permission, original journal and exact target without private fields', async t => {
    const f = fixture(t), row = f.record;
    Object.assign(row, { tenantCode: 'one', enterpriseCode: 'company', workflowRef: 'private-task',
        supportEvidence: { forged: true }, auditTrail: ['STAGED', 'VALIDATING', 'PENDING_APPROVAL', 'APPROVED', 'ACTIVATING', 'ONLINE']
            .map((toState, revision, states) => ({ publicationCode: row.code, revision, fromState: states[revision - 1],
                toState, actor: 'private-actor', reason: 'private-reason' })) });
    const delivery = { status: 'CONSISTENT', publicationCode: row.code, rootCode: row.rootCode,
        sourceVersion: row.sourceVersion, manifestCode: row.targetVersion, receiptCode: 'private-receipt',
        routes: [{ site: 'site', path: '/private-path', pageCode: 'page', locale: 'en', channel: 'web', accessMode: 'PUBLIC' }] };
    f.provider.inspectDelivery = async () => delivery;
    SERVICE.DefaultSecuredRequestPipelineService = require('../../nRouter/src/service/request/defaultSecuredRequestPipelineService');
    let denied = false;
    const scoped = { ...lifecycle, getDomainAdapter: () => ({ authorizeScopedOperator: async operation => {
        assert.equal(operation, 'get');
        if (denied) throw Error('outside site');
    } }) };
    const permissions = ['publish.lifecycle.view', 'publish.operations.view', 'export.run'];
    const inspect = async changes => (await scoped.inspect({ tenant: 'one', publicationCode: row.code,
        authData: { tokenType: 'access', principalType: 'human', tenant: 'one', entCode: 'company', loginId: 'private-login', permissions, ...changes } })).supportEvidence;
    const safe = await inspect();
    assert.equal(safe.revision, row.revision);
    assert.equal(safe.routeCount, 1);
    assert.equal(safe.workflowLinked, true);
    assert.doesNotMatch(JSON.stringify(safe), /private|company|forged|article-a|request-a/);
    for (const missing of permissions) assert.equal(await inspect({ permissions: permissions.filter(p => p !== missing) }), undefined);
    assert.deepEqual(await inspect({ entCode: undefined, enterpriseCode: 'company' }), safe);
    for (const invalid of [{ entCode: 'other' }, { enterpriseCode: 'other' }, { tenant: 'other' },
        { tenantCode: 'other' }, { loginId: '' }, { tokenType: 'service' }])
        assert.equal(await inspect(invalid), undefined);
    denied = true;
    assert.equal(await inspect(), undefined);
    denied = false;
    const start = row.auditTrail.shift();
    assert.equal(await inspect(), undefined);
    row.auditTrail.unshift(start);
    delivery.routes.push(delivery.routes[0]);
    assert.equal(await inspect(), undefined);
    delivery.routes.pop();
    delivery.manifestCode = 'different';
    assert.equal(await inspect(), undefined);
    delivery.manifestCode = row.targetVersion;
    f.provider.inspectDelivery = async () => { row.revision++; return delivery; };
    assert.equal(await inspect(), undefined);
});
