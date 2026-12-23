/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cms/test/cmsPublicationBaselineController.test
 * @description Checks the routes and controller mappings for CMS baseline status, approval reconciliation
 *   and content-pack installation.
 * @layer test
 * @owner cms
 * @override Extend the cms test fixtures and expectations when this owner contract changes.
 */

/** Proves BackOffice baseline operations receive CMS-local authority only after runtime verification. */
const assert = require('assert');
let received;
let principalChecks = 0;
global.SERVICE = {
    DefaultServiceTokenService: { requireRuntimePrincipal: (request, owner) => {
        principalChecks++;
        assert.strictEqual(owner, 'backoffice');
        if (request.authData.principalId !== 'platform-runtime') throw new Error('BackOffice runtime principal required');
        return request.authData;
    } },
    DefaultIdentityGovernanceService: { getSystemAuthData: () => ({ isSystem: true, userGroups: ['systemGroup'] }) },
    DefaultCmsPublicationBaselineService: { status: async (baselineCode, request) => {
        received = { baselineCode, request };
        return { baselineCode, readiness: 'READY' };
    } }
};
global.CLASSES = { NodicsError: class extends Error { constructor(code) { super(code); this.code = code; } } };
const controller = require('../src/controller/defaultCmsPublicationBaselineController');

(async () => {
    const source = { authData: { tokenType: 'service', principalId: 'platform-runtime' }, requestId: 'request-1',
        httpRequest: { params: { baselineCode: 'nexus' } } };
    const result = await controller.status(source);
    assert.deepStrictEqual(result, { code: 'SUC_CMS_00000', data: { baselineCode: 'nexus', readiness: 'READY' } });
    assert.strictEqual(received.baselineCode, 'nexus');
    assert.strictEqual(received.request.authData.isSystem, true);
    assert.deepStrictEqual(received.request.authData.userGroups, ['systemGroup']);
    assert.strictEqual(source.authData.isSystem, undefined);
    assert.strictEqual(source.baselineCode, undefined);
    assert.throws(() => controller.status({ authData: { tokenType: 'service', principalId: 'foreign' } }),
        /BackOffice runtime principal required/);
    SERVICE.DefaultCmsPublicationBaselineService.reconcileApproval = SERVICE.DefaultCmsPublicationBaselineService.status;
    source.tenant = 'default';
    Object.assign(source.authData, {tenant:'default', entCode:'default'});
    source.httpRequest.body = { requestedBy:'admin' };
    const employeeInput = (body = {}, headers = {}) => {
        const input = { requestedBy:'admin', authToken:'employee-proof', ...body };
        return { ...source, body:input, httpRequest:{ ...source.httpRequest, headers, body:input } };
    };
    const rights = ['initiate', 'reconcileApproval', 'retire', 'rollback'].map(action => 'backoffice.application.initialization.' + action);
    SERVICE.DefaultSecuredRequestPipelineService = {hasRoutePermission: ({authData, router}) => authData.permissions.includes(router.permission)};
    SERVICE.DefaultAuthorizationProviderService = {authorizeToken:async ({authToken}) => {
        assert.equal(authToken, 'employee-proof');
        return {code:'SUC_SYS_00000',result:{tokenType:'access', principalType:'human', tenant:'default',
            entCode:'default', loginId:'admin', principalId:'original-id', permissions:rights}};
    }};
    await controller.reconcileApproval(employeeInput());
    assert.strictEqual(received.request.authData.isSystem, true);
    assert.equal(received.request.baseline.authToken, undefined);
    assert.throws(() => controller.reconcileApproval({ authData: { tokenType: 'service', principalId: 'foreign' } }),
        /BackOffice runtime principal required/);
    SERVICE.DefaultCmsPublicationBaselineService.installContentPack = SERVICE.DefaultCmsPublicationBaselineService.status;
    await controller.installContentPack(employeeInput());
    assert.strictEqual(received.request.authData.isSystem, true);
    assert.throws(() => controller.installContentPack({ authData: { tokenType: 'service', principalId: 'foreign' } }),
        /BackOffice runtime principal required/);
    const route = require('../src/router/routers').cms.cmsPublicationBaseline.installContentPack;
    assert.strictEqual(route.secured, true);
    assert.deepStrictEqual(route.authTokenTypes, ['service']);
    assert.strictEqual(route.apiExposure, 'moduleInternal');
    assert.strictEqual(route.permissionConfig, 'authSecurity.internalToken.routePermission');
    const body = route.requestBody.content['application/json'].schema;
    assert.strictEqual(body.additionalProperties, false);
    assert.deepStrictEqual(body.required, ['authToken', 'requestedBy']);
    assert.strictEqual(body.properties.packCode, undefined);
    assert.strictEqual(principalChecks, 6);
    const scoped = require('../src/utils/publicationBaselineOperator');
    const pristine = received.request;
    await controller.reconcileApproval(employeeInput());
    const native = scoped.request(received.request, 'reconcileApproval', 'nexus', 'Review');
    assert.equal(native.authData.loginId, 'admin');
    assert.equal(native.authData.principalId, 'original-id');
    assert.deepEqual(native.authData.permissions, rights);
    assert.equal(native.authData.isSystem, undefined);
    assert.equal(native.authData.userGroups, undefined);
    assert.equal(native.httpRequest.headers.authorization, 'Bearer employee-proof');
    assert.equal(native.httpRequest.headers.accesstoken, undefined);
    assert.throws(() => scoped.request(pristine, 'reconcileApproval', 'nexus', 'Review'), {code:'ERR_AUTH_00003'});
    assert.equal(native.httpRequest.body.authToken, undefined);
    assert.equal(native.body.authToken, undefined);
    const verify = SERVICE.DefaultAuthorizationProviderService.authorizeToken;
    for (const operation of ['rollback', 'retire', 'installContentPack']) {
        SERVICE.DefaultCmsPublicationBaselineService[operation] = SERVICE.DefaultCmsPublicationBaselineService.status;
        await assert.rejects(controller[operation](source), {code:'ERR_AUTH_00003'});
        await controller[operation](employeeInput());
        assert.equal(scoped.request(received.request, operation, 'nexus').authData.principalId, 'original-id');
        assert.throws(() => scoped.request(received.request, operation, 'other'), {code:'ERR_AUTH_00003'});
        SERVICE.DefaultAuthorizationProviderService.authorizeToken = async request => {
            const result = await verify(request);
            result.result.permissions = ['backoffice.application.initialization.view'];
            return result;
        };
        await assert.rejects(controller[operation](employeeInput()), {code:'ERR_AUTH_00003'});
        SERVICE.DefaultAuthorizationProviderService.authorizeToken = verify;
    }
    SERVICE.DefaultCmsPublicationBaselineService.initiate = SERVICE.DefaultCmsPublicationBaselineService.status;
    SERVICE.DefaultAuthorizationProviderService.authorizeToken = async request => {
        const proof = await verify(request);
        proof.result.permissions = ['backoffice.axis.initialization.initiate'];
        return proof;
    };
    global.CONFIG = { get: name => name === 'axis' ? { initialization: { baselineCode: 'axis' } } : undefined };
    await assert.rejects(controller.initiate(employeeInput()), {code:'ERR_AUTH_00003'});
    const axisInput = employeeInput();
    axisInput.httpRequest.params = { baselineCode: 'axis' };
    await controller.initiate(axisInput);
    assert.equal(scoped.request(received.request, 'initiate', 'axis').authData.loginId, 'admin');
    SERVICE.DefaultAuthorizationProviderService.authorizeToken = verify;
    for (const request of [
        employeeInput({authToken:undefined}), employeeInput({authToken:['one','two']}),
        employeeInput({authToken:'one,two'}), employeeInput({authToken:'a'.repeat(32769)}),
        employeeInput({}, {accesstoken:'Bearer duplicate'}), employeeInput({requestedBy:'other'}),
        {...employeeInput(), authData:{...source.authData, entCode:'other'}},
        {...employeeInput(), tenant:'other'}
    ]) {
        await assert.rejects(controller.reconcileApproval(request), {code:'ERR_AUTH_00003'});
    }
    SERVICE.DefaultAuthorizationProviderService.authorizeToken = async () => { throw new Error('revoked'); };
    await assert.rejects(controller.reconcileApproval(employeeInput()), {code:'ERR_AUTH_00003'});
    for (const patch of [{tokenType:'service'}, {principalType:'customer'}, {isSystem:true}, {runtimeScope:{}}]) {
        SERVICE.DefaultAuthorizationProviderService.authorizeToken = async request => {
            const verified = await verify(request);
            return {...verified, result:{...verified.result, ...patch}};
        };
        await assert.rejects(controller.reconcileApproval(employeeInput()), {code:'ERR_AUTH_00003'});
    }
    const routes = require('../src/router/routers').cms.cmsPublicationBaseline;
    for (const route of [routes.initiate, routes.reconcileApproval, routes.installContentPack, routes.rollback, routes.retire]) {
        assert.deepEqual(route.authTokenTypes, ['service']);
        assert.deepEqual(route.requestPrivacy, {sensitive:true});
        assert.equal(route.cache.enabled, false);
        const contract = route.requestBody.content['application/json'].schema;
        assert(contract.required.includes('authToken'));
        assert.equal(contract.properties.authToken.writeOnly, true);
    }
    console.log('CMS publication baseline controller authority validated');
})().catch(error => { console.error(error); process.exit(1); });
