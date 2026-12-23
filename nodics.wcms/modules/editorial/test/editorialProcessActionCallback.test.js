/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module editorial/test/editorialProcessActionCallback
 * @description Checks internal-only routing and denies the original human callback bypass without touching
 *   persistence.
 * @layer test
 * @owner editorial
 * @override Extend the editorial test fixtures and expectations when this owner contract changes.
 */
const assert = require('node:assert/strict');
const test = require('node:test');
const controller = require('../src/controller/defaultEditorialProcessActionController');
const routes = require('../src/router/routers').editorial.editorialAuthoring;
const tokens = require('../../../../nodics.foundation/modules/nAuth/src/service/identity/defaultServiceTokenService');
test('Process callbacks require scoped runtime authority; user access cannot apply a correlated decision', async () => {
    global.CLASSES = {
        NodicsError: class extends Error {
            constructor(code, message) {
                super(message);
                this.code = code;
            }
        },
    };
    let reads = 0;
    global.SERVICE = {
        ...require('./helpers/editorialOwnerServices'),
        DefaultServiceTokenService: tokens,
        DefaultEditorialArticleService: {
            get: async () => {
                reads++;
            },
        },
    };
    await assert.rejects(
        controller.applyDecision({
            tenant: 'tenantA',
            authData: { tokenType: 'access', loginId: 'submitter' },
            httpRequest: {
                body: {
                    instance: { code: 'review', context: { articleCode: 'news', articleRevision: 1 } },
                    body: { decision: { action: 'APPROVE' } },
                },
            },
        }),
        /scoped runtime/,
    );
    assert.equal(reads, 0);
    for (const route of [routes.processDecision, routes.processPublication]) {
        assert.deepEqual(route.authTokenTypes, ['service']);
        assert.equal(route.permission, undefined);
        assert.equal(route.permissionConfig, 'authSecurity.internalToken.routePermission');
        assert.equal(route.apiExposure, 'moduleInternal');
        assert.equal(route.secured, true);
    }
});


test('Online target uses internal persistence authority only after scoped Editorial and runtime validation', async () => {
    const target = require('../src/controller/defaultEditorialPublicationTargetController');
    const targetService = require('../src/service/defaultEditorialPublicationTargetService');
    const identity = require('../../../../nodics.foundation/modules/nAuth/src/service/identity/defaultIdentityGovernanceService');
    const defaults = require('../../../../nodics.foundation/modules/nAuth/config/properties');
    const access = require('../../../../nodics.foundation/modules/nDatabase/database/src/service/schema/defaultSchemaAccessHandlerService');
    const groups = require('../config/properties').schemaPolicies.editorial.operational.accessGroups;
    let runtimeRole = 'ONLINE', reads = 0, authorityRequests = 0;
    global.UTILS = { isBlank: value => !value || !Object.keys(value).length };
    const transactionContext = Object.freeze({}), publicationDefaults = require('../config/properties').editorial.publication;
    const assertScoped = request => {
        assert.ok(access.getAccessPoint(request.authData, groups) >= 10);
        assert.equal(request.authData.serviceId, 'source');
        assert.equal(request.tenant, 'tenantA');
        assert.equal(request.transactionContext, transactionContext);
    };
    global.CONFIG = { get: key => key === 'editorial' ? { publication: { ...publicationDefaults, runtimeRole } } :
        key === 'identityGovernance' ? defaults.identityGovernance : undefined };
    global.SERVICE = {
        ...require('./helpers/editorialOwnerServices'),
        DefaultServiceTokenService: tokens,
        DefaultEditorialPublicationTargetService: targetService,
        DefaultDatabaseTransactionService: {
            capabilities: () => ({ multiRecordAtomic: true, contextPropagation: true }),
            execute: async (context, work) => { assert.deepEqual(context, { moduleName: 'editorial', tenant: 'tenantA' }); return work(transactionContext); },
        },
        DefaultIdentityGovernanceService: { getSystemAuthData: () => { authorityRequests++; return identity.getSystemAuthData(); } },
        DefaultEditorialPublicationReceiptService: { get: async request => {
            assertScoped(request);
            return { code: 'SUC_FIND_00000', result: [] };
        } },
        DefaultEditorialOnlineArticleService: { get: async request => {
            assertScoped(request);
            assert.deepEqual(request.query, { articleCode: 'article-one', status: 'CURRENT' });
            reads++;
            return { code: 'SUC_FIND_00000', result: [] };
        } },
    };
    const authData = { tokenType: 'service', serviceId: 'source', entCode: 'enterpriseA', tenant: 'tenantA',
        modules: ['editorial'], runtimeInstanceId: 'source', runtimeScope: {
            instanceCode: 'source', projectCode: 'projectA', environmentCode: 'local', serverCode: 'staged', assignmentCode: 'source-grant',
        } };
    const request = { tenant: 'tenantA', authData, httpRequest: { body: { articleCode: 'article-one' } } };
    for (const invalid of [{ ...authData, tokenType: 'access' }, { ...authData, modules: ['workflow'] },
        { ...authData, tenant: 'tenantB' }, { ...authData, runtimeScope: undefined }]) {
        await assert.rejects(target.status({ ...request, authData: invalid }), /scoped runtime/);
    }
    runtimeRole = 'STAGED';
    await assert.rejects(target.status(request), /Online runtime/);
    assert.equal(reads, 0);
    assert.equal(authorityRequests, 0);
    runtimeRole = 'ONLINE';
    assert.deepEqual(await target.status(request), { version: null, revision: 0, projectionCodes: [], deployment: null });
    assert.equal(reads, 1);
    assert.equal(authorityRequests, 1);
    assert.equal(request.authData.userGroups, undefined);
    assert.equal(request.editorialPublicationTarget, undefined);
});


test('Editorial claims bind Workflow publication and reject remote or incompatible local context', async () => {
    let local = true, publication = 'STAGED', destination = 'OPERATIONAL', calls = 0;
    const pins = {};
    let configuredConnection = 'renamed-process';
    let discoveredConnection = 'declared-process';
    global.CLASSES = { NodicsError: class extends Error { constructor(code, message) { super(message); this.code = code; } } };
    global.CONFIG = { get: key => key === 'runtimeRole' ? { code: 'RENAMED_CONTENT', publication } :
        key === 'editorial' ? { workflow: { actionAuthority: { ...pins, connectionName: configuredConnection, connectionType: 'abstract', publication: destination, timeoutMs: 1000 } } } : undefined };
    global.NODICS = { isModuleActive: name => local && name === 'editorial' };
    const body = { instanceCode: 'review', executionCode: '12345678-1234-1234-1234-123456789abc' };
    const request = { tenant: 'tenantA', httpRequest: { body }, authData: {
        tokenType: 'service', serviceId: 'process', entCode: 'enterpriseA', tenant: 'tenantA', modules: ['workflow'],
        runtimeInstanceId: 'process-instance', runtimeScope: { instanceCode: 'process-instance', projectCode: 'project', environmentCode: 'test', serverCode: 'renamed-process', assignmentCode: 'grant' },
    } };
    global.SERVICE = { DefaultServiceTokenService: tokens, DefaultDeploymentModuleOwnershipService: {
        staticModuleReceiver: (name, authority) => {
            assert.equal(name, 'workflow');
            assert.deepEqual(authority, { publication: 'OPERATIONAL', ...pins });
            return discoveredConnection ? { connectionName: discoveredConnection } : undefined;
        },
    }, DefaultModuleService: {
        ...require('../../../../nodics.foundation/modules/nService/src/service/module/defaultModuleService'),
        invokeModule: async call => {
            calls++;
            assert.equal(call.moduleName, 'workflow');
            assert.equal(call.connectionName, configuredConnection ?? discoveredConnection);
            assert.deepEqual(call.targetAuthority, { publication: 'OPERATIONAL', ...pins });
            assert.equal(call.local, false); assert.equal(call.tenant, 'tenantA'); assert.equal(call.maxAttempts, 1);
            assert.deepEqual(call.secureTransport, { required: true });
            assert.equal(call.followRedirects, false);
            assert.deepEqual(call.requestBody, { executionCode: body.executionCode, actionKey: 'editorial.applyDecision', sourceRuntimeInstanceId: 'process-instance' });
            return { claimed: true };
        },
    } };
    assert.deepEqual(await controller.claimExecution('applyDecision', request), { claimed: true });
    configuredConnection = null;
    Object.assign(pins, { environment: 'test', server: 'renamed-process' });
    assert.deepEqual(await controller.claimExecution('applyDecision', request), { claimed: true });
    discoveredConnection = null;
    await assert.rejects(controller.claimExecution('applyDecision', request), /action authority is unavailable/);
    local = false; await assert.rejects(controller.claimExecution('applyDecision', request));
    local = true; publication = 'ONLINE'; await assert.rejects(controller.claimExecution('applyDecision', request));
    publication = 'STAGED'; destination = 'STAGED'; await assert.rejects(controller.claimExecution('applyDecision', request));
    assert.equal(calls, 2);
});

test('Editorial returns caller exceptions once after successful target and Process operations', async t => {
    const previous = global.SERVICE;
    t.after(() => { global.SERVICE = previous; });
    const target = require('../src/controller/defaultEditorialPublicationTargetController');
    const action = { ...controller, claimExecution: async () => ({ instance: { code: 'original',
        context: { articleCode: 'guide', articleRevision: 1 } } }) };
    global.SERVICE = {
        ...require('./helpers/editorialOwnerServices'),
        DefaultServiceTokenService: { requireRuntimePrincipal() {} },
        DefaultIdentityGovernanceService: { getSystemAuthData: () => ({}) },
        DefaultEditorialPublicationTargetService: { assertOnlineRuntime() {}, status: async () => 'ORIGINAL' },
        DefaultEditorialWorkflowAdapterService: { applyProcessDecision: async () => 'ORIGINAL' },
    };
    for (const operation of [callback => target.status({ tenant: 'routed' }, callback),
                             callback => action.applyDecision({ tenant: 'routed' }, callback)]) {
        const failure = new Error('caller completion refused');
        let completions = 0;
        await assert.rejects(operation((error, result) => {
            completions++;
            assert.ifError(error);
            assert.equal(result.result, 'ORIGINAL');
            throw failure;
        }), error => error === failure);
        assert.equal(completions, 1);
    }
});
