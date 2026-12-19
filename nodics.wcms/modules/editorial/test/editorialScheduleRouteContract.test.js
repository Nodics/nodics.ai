/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module editorial/test/editorialScheduleRouteContract
 * @description Exercises the Editorial controller, both owner admissions, delegated Process command and
 *   receipt path.
 * @layer test
 * @owner editorial
 * @override Extend the editorial test fixtures and expectations when this owner contract changes.
 */
const assert = require('node:assert/strict');
const test = require('node:test');
const controller = require('../src/controller/defaultEditorialAuthoringController');
const editorial = require('../src/facade/defaultEditorialAuthoringFacade');
const drafts = require('../src/service/defaultEditorialDraftCommandService');
const schedule = require('../src/service/defaultEditorialScheduleService');
const adapter = require('../src/service/defaultEditorialWorkflowAdapterService');
const security = require('../../../../nodics.foundation/modules/nRouter/src/service/request/defaultSecuredRequestPipelineService');
const exposure = require('../../../../nodics.foundation/modules/nRouter/src/service/request/defaultRequestHandlerPipelineService');
const processRoutes = require('../../../../nodics.process/modules/workflow/src/router/routers');
const workflowSchemas = require('../../../../nodics.process/modules/workflow/src/schemas/schemas').workflow;
const baseSchemas = require('../../../../nodics.foundation/modules/nDatabase/database/src/schemas/schemas').default;
const capabilities = require('../../../../nodics.process/modules/workflow/src/service/operation/defaultProcessCommandCapabilityService');
const processFacade = require('../../../../nodics.process/modules/workflow/src/facade/defaultProcessOperationsFacade');
const processReceipts = require('../../../../nodics.process/modules/workflow/src/service/operation/defaultProcessTriggerCommandReceiptService');
const lifecycle = require('../../../../nodics.process/modules/workflow/src/service/operation/defaultProcessRuntimeLifecycleService');
const protocol = require('../../../../nodics.foundation/modules/nDatabase/database/src/service/schema/defaultModelCommandReceiptService');

function fixture(t, local) {
    const previous = Object.fromEntries(['SERVICE','CONFIG','CLASSES','FACADE','NODICS','fetch','_'].map(key => [key, global[key]]));
    t.after(() => Object.assign(global, previous));
    const settings = {
        editorial: { publication: { runtimeRole: 'STAGED' }, workflow: { processBaseUrl: 'https://peer.example' } },
        routeActionAuthorization: { enabled: true, strict: true },
        apiExposure: { categories: { processManagement: { enabled: true } } }
    };
    const raw = structuredClone(processRoutes);
    global.CLASSES = { NodicsError: class extends Error { constructor(code) { super(code); this.code = code; } } };
    global.CONFIG = { get: key => settings[key] };
    const journal = workflowSchemas.processCommandReceipt;
    const rawSchema = { processCommandReceipt: { ...baseSchemas[journal.super], ...journal } };
    global.NODICS = { isModuleActive: name => name === 'workflow' && local,
        getModule: name => name === 'workflow' && local ? { rawSchema } : undefined };
    global._ = require('lodash');
    const receipts = [], effects = [], calls = [];
    const article = { code: 'source-story', status: 'APPROVED', revision: 4, siteCodes: ['news'],
        workflowInstanceCode: 'editorial-source-story-r4' };
    const site = { code: 'news', active: true, enterpriseCode: 'enterpriseA' };
    global.SERVICE = {
        DefaultEditorialDraftCommandService: drafts, DefaultEditorialScheduleService: schedule,
        DefaultEditorialArticleAuthoringService: require('../src/service/defaultEditorialArticleAuthoringService'),
        DefaultEditorialArticleService: { get: async () => ({ code: 'SUC_FIND_00000', result: [article] }) },
        DefaultCmsSiteService: { get: async () => ({ code: 'SUC_FIND_00000', result: [site] }) },
        DefaultEditorialWorkflowAdapterService: adapter, DefaultSecuredRequestPipelineService: security,
        DefaultRequestHandlerPipelineService: exposure, DefaultProcessCommandCapabilityService: capabilities,
        DefaultRouterConfigurationService: { getRawRouters: () => raw },
        DefaultProcessTriggerCommandReceiptService: processReceipts,
        DefaultProcessCommandReceiptService: { get() {}, save() {}, update() {} },
        DefaultModelCommandReceiptService: { ...protocol, async execute(request, command, execute) {
            command.authorize();
            receipts.push({ scope: protocol.selection(request, command).scope, key: command.key });
            const result = await execute(); command.resultIdentity(result); return result;
        } },
        DefaultProcessRuntimeLifecycleService: { ...lifecycle, async createTrigger(request) {
            effects.push({ auth: request.authData, tenant: request.tenant, body: request.runtimeOperation });
            return { code: 'SUC_PROCESS_00010', data: request.runtimeOperation };
        } }
    };
    global.FACADE = { DefaultEditorialAuthoringFacade: editorial, DefaultProcessOperationsFacade: processFacade };
    const request = {
        tenant: 'tenant-a', entCode: 'enterpriseA', authData: { tenant: 'tenant-a', entCode: 'enterpriseA',
            loginId: 'editor', principalType: 'human', tokenType: 'access', userGroups: ['employeeUserGroup','runtimeConfigAdminUserGroup'],
            permissions: ['editorial.publish.schedule', 'process.trigger.manage'] },
        httpRequest: { params: { articleCode: 'source-story' }, headers: { authorization: 'Bearer original-synthetic', 'idempotency-key': 'original-key' },
            body: { publishAt: '2027-01-03T12:00:00Z', revision: 4 } }
    };
    global.fetch = async (url, options) => {
        calls.push({url, options});
        return { ok: true, status: 200, text: async () => JSON.stringify({ code: 'SUC_PROCESS_00010', data: options.body === undefined ? {} : JSON.parse(options.body) }) };
    };
    return { raw, settings, receipts, effects, calls, request, article, site };
}

test('the local native trigger facade admits and binds the original keyed command and unkeyed creation', async t => {
    const f = fixture(t, true);
    const response = await controller.schedule(f.request);
    assert.equal(response.code, 'SUC_PROCESS_00010');
    assert.equal(f.effects[0].body.context, undefined);
    assert.deepEqual(response.data.schedule.subject, { articleCode: 'source-story', articleRevision: 4,
        reviewInstanceCode: 'editorial-source-story-r4', enterpriseCode: 'enterpriseA' });
    assert.equal(f.effects[0].body.cronJobCode, 'editorial-publish-source-story');
    assert.equal(f.effects[0].auth, f.request.authData);
    assert.equal(f.effects[0].tenant, 'tenant-a');
    assert.equal(f.receipts[0].key, 'original-key');
    assert.equal(f.receipts[0].scope.tenantCode, 'tenant-a');
    assert.equal(f.receipts[0].scope.enterpriseCode, 'enterpriseA');
    assert.equal(f.receipts[0].scope.principalCode, 'editor');
    delete f.request.httpRequest.headers['idempotency-key'];
    await controller.schedule(f.request);
    assert.equal(f.effects.length, 2); assert.equal(f.receipts.length, 1); assert.equal(f.calls.length, 0);
});

for (const [label, mutate, code] of [
    ['Process route denial', f => f.request.authData.permissions.pop(), 'ERR_EDT_00011'],
    ['Process group denial', f => f.request.authData.userGroups.pop(), 'ERR_EDT_00011'],
    ['closed exposure', f => { f.settings.apiExposure.categories.processManagement.enabled = false; }, 'ERR_EDT_00011'],
    ['local owner dispatch override', f => { f.raw.workflow.processOperations.createTrigger.controller = 'OtherController'; }, 'ERR_EDT_00010'],
    ['wrong tenant', f => { f.request.tenant = 'other'; }, 'ERR_AUTH_00003'],
    ['wrong Enterprise', f => { f.request.entCode = 'other'; }, 'ERR_AUTH_00003'],
    ['disagreeing transport Enterprise', f => { f.request.httpRequest.headers['x-enterprise-code'] = 'other'; }, 'ERR_EDT_00011'],
    ['different persisted revision', f => { f.article.revision = 5; }, 'ERR_EDT_00006'],
    ['withdrawn article', f => { f.article.status = 'WITHDRAWN'; }, 'ERR_EDT_00006'],
    ['unbound review', f => { delete f.article.workflowInstanceCode; }, 'ERR_EDT_00006'],
    ['site from another Enterprise', f => { f.site.enterpriseCode = 'enterpriseB'; }, 'ERR_AUTH_00003'],
    ['conflicting article', f => { f.request.httpRequest.body.articleCode = 'another'; }, 'ERR_EDT_00006']
]) test(label + ' stops scheduling before mutation or remote fallback', async t => {
    const f = fixture(t, true); mutate(f);
    await assert.rejects(async () => controller.schedule(f.request), { code });
    assert.deepEqual([f.effects, f.receipts, f.calls], [[], [], []]);
});

test('remote scheduling uses the original signed scope and key, and sends only the trigger command', async t => {
    const f = fixture(t, false);
    f.request.httpRequest.body.authData = { entCode: 'other' };
    const result = await controller.schedule(f.request);
    assert.equal(result.code, 'SUC_PROCESS_00010');
    const [{ url, options }] = f.calls;
    assert.equal(url, 'https://peer.example/nodics/process/v0/triggers');
    assert.equal(options.method, 'POST'); assert.equal(options.redirect, 'error');
    assert.equal(options.headers.authorization, f.request.httpRequest.headers.authorization);
    assert.equal(options.headers.tenant, 'tenant-a'); assert.equal(options.headers['x-enterprise-code'], 'enterpriseA');
    assert.equal(options.headers['idempotency-key'], 'original-key');
    assert.equal(JSON.parse(options.body).authData, undefined);
    assert.equal(f.effects.length, 0);
    delete f.request.httpRequest.headers['idempotency-key'];
    await controller.schedule(f.request);
    assert.equal(Object.hasOwn(f.calls[1].options.headers, 'idempotency-key'), false);
});

test('all five review operations honor their own local route before dispatch', async t => {
    const f = fixture(t, true);
    const invocations = [
        ['startInstance', () => adapter.startProcessInstance(f.request, { instanceCode: 'review' })],
        ['getInstanceDetail', () => adapter.getProcessInstanceDetail(f.request, 'review')],
        ['listTasks', () => adapter.listReviewTasks(f.request, 'review')],
        ['claimTask', () => adapter.claimReviewTask(f.request, 'task')],
        ['completeTask', () => adapter.completeReviewTask(f.request, 'task', 'APPROVE')]
    ];
    f.request.authData.userGroups.push('userGroup');
    for (const [name, invoke] of invocations) {
        const route = f.raw.workflow.processOperations[name];
        const original = [...f.request.authData.permissions];
        await assert.rejects(invoke(), { code: 'ERR_EDT_00011' });
        f.request.authData.permissions.push(route.permission);
        let dispatched = 0;
        global.FACADE.DefaultProcessOperationsFacade = {
            [name]: async request => { dispatched++; assert.equal(request.authData, f.request.authData); return { accepted: true }; }
        };
        assert.deepEqual(await invoke(), { accepted: true });
        assert.equal(dispatched, 1);
        route.active = false;
        await assert.rejects(invoke(), { code: 'ERR_EDT_00010' });
        assert.equal(dispatched, 1);
        f.request.authData.permissions = original;
    }
    assert.equal(f.calls.length, 0);
});

test('only remote review mutations carry the original command key', async t => {
    const f = fixture(t, false);
    await adapter.startProcessInstance(f.request, { instanceCode: 'review' });
    await adapter.claimReviewTask(f.request, 'task');
    await adapter.completeReviewTask(f.request, 'task', 'APPROVE');
    await adapter.getProcessInstanceDetail(f.request, 'review');
    await adapter.listReviewTasks(f.request, 'review');
    assert.deepEqual(f.calls.map(call => call.options.headers['idempotency-key']), [
        'original-key', 'original-key', 'original-key', undefined, undefined
    ]);
});

for (const [label, response, code] of [
    ['denied', { ok: false, status: 403 }, 'ERR_EDT_00011'],
    ['expired', { ok: false, status: 401 }, 'ERR_EDT_00012'],
    ['unconfirmed', { ok: true, status: 200, text: async () => '{}' }, 'ERR_EDT_00010'],
    ['transport lost', undefined, 'ERR_EDT_00010']
]) test(label + ' remote response never retries the command', async t => {
    const f = fixture(t, false); let attempts = 0;
    global.fetch = async () => { attempts++; if (!response) throw new Error('unconfirmed'); return response; };
    await assert.rejects(controller.schedule(f.request), { code });
    assert.equal(attempts, 1); assert.equal(f.effects.length, 0);
});

test('the owner derives an omitted revision and rejects a Process response that lost its subject', async t => {
    const f = fixture(t, false);
    delete f.request.httpRequest.body.revision;
    const created = await controller.schedule(f.request);
    assert.equal(created.data.schedule.subject.articleRevision, 4);
    global.fetch = async (url, options) => {
        const trigger = JSON.parse(options.body);
        delete trigger.schedule.subject;
        return { ok: true, status: 200, text: async () => JSON.stringify({ code: 'SUC_PROCESS_00010', data: trigger }) };
    };
    await assert.rejects(controller.schedule(f.request), { code: 'ERR_EDT_00010' });
});
