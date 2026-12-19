/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module editorial/test/editorialWorkflowAdapter.test
 * @description Exercises Editorial workflow submission, decision application and notification against the
 *   admitted article.
 * @layer test
 * @owner editorial
 * @override Extend the editorial test fixtures and expectations when this owner contract changes.
 */

const assert = require('assert');
class NodicsError extends Error {}
global.CLASSES = { NodicsError };
global.CONFIG = { get: name => name === 'editorial' ? { publication: { runtimeRole: 'STAGED', maximumDependencies: 500 }, workflow: { definitionCode: 'editorialApproval', processBaseUrl: 'https://process.local/' } } : {} };
let articleUpdates = [];
global.SERVICE = {
        ...require('./helpers/editorialOwnerServices.js'),
    DefaultEditorialDraftCommandService: require('../src/service/defaultEditorialDraftCommandService'),
    DefaultSecuredRequestPipelineService: {
        getEffectiveUserGroupCodes: groups => groups, getGrantedPermissions: req => req.authData.permissions,
        isPermissionGranted: (permission, grants) => grants.includes(permission)
    },
    DefaultCmsSiteService: { get: async req => ({ code: 'SUC_FIND_00000', result: [
        { code: 'newsSite', tenant: req.tenant, enterpriseCode: req.authData.entCode, active: true }
    ] }) },
    DefaultEditorialReadinessService: { evaluate: () => ({ ready: true }) },
    DefaultEditorialArticleAuthoringService: require('../src/service/defaultEditorialArticleAuthoringService'),
    DefaultModelsUpdateInitializerService: require('../../../../nodics.foundation/modules/nDatabase/database/src/service/procs/update/defaultModelsUpdateInitializerService'),
    DefaultEditorialAuthorService: { get: async () => ({ code: 'SUC_FIND_00000', result: [{ code: 'writer', displayName: 'Article Writer', active: true, status: 'ACTIVE' }] }) },
    DefaultEditorialArticleService: {
        get: async () => ({ code: 'SUC_FIND_00000', result: [{ code: 'article', internalName: 'Article', contentTypeCode: 'NEWS', status: 'READY', revision: 3, siteCodes: ['newsSite'], authorCodes: ['writer'] }] }),
        update: request => { articleUpdates.push(request); return Promise.resolve({ code: 'SUC_UPD_00000', result: { acknowledged: true, matchedCount: 1, modifiedCount: 1 } }); }
    },
    DefaultEditorialArticleLocalizationService: { get: async () => ({ code: 'SUC_FIND_00000', result: [] }) },
    DefaultEditorialContentTypeService: { get: async () => ({ code: 'SUC_FIND_00000', result: [{ code: 'NEWS', active: true }] }) },
    DefaultProcessRuntimeLifecycleService: { startInstance: request => Promise.resolve({ data: { instance: { code: request.runtimeOperation.instanceCode, definitionCode: request.runtimeOperation.definitionCode, version: 1, context: request.runtimeOperation.context } } }) }
};
const adapter = require('../src/service/defaultEditorialWorkflowAdapterService');
const selectWorkflow = require('./helpers/editorialWorkflowPlacement');
selectWorkflow(true);
(async () => {
    let request = { tenant: 'default', httpRequest: { headers: { authorization: 'Bearer actor' } }, authData: { loginId: 'writer', userGroups: ['employeeUserGroup'], permissions: ['editorial.workflow.submit'], tenant: 'default', entCode: 'default', tokenType: 'access', principalType: 'human' }, editorial: { article: { code: 'article', internalName: 'Article', contentTypeCode: 'NEWS', status: 'READY', revision: 3, siteCodes: ['newsSite'], authorCodes: ['writer'] }, localizations: [] }, requestId: 'request' };
    let result = await adapter.submit(request);
    assert.deepEqual(result.article.decisionEvidence.reviewScope, { tenant: 'default', enterpriseCode: 'default', requestedBy: 'writer',
        definitionCode: 'editorialEmployeeApproval', version: 1, siteCodes: ['newsSite'] });
    const originalOutput = SERVICE.DefaultEditorialPublicationService;
    const saved = { ...result.article, status: 'APPROVED', decisionEvidence: { ...result.article.decisionEvidence,
        workflowInstanceCode: result.workflowInstanceCode, nodeCode: 'applyDecision', action: 'APPROVE' } };
    SERVICE.DefaultEditorialPublicationService = { savedSource: async () => saved };
    const execution = { instance: result.processResult.instance, actor: 'reviewer', nodeCode: 'applyDecision', taskCode: 'review-1',
        decision: { approved: true }, reviewedSubject: { tenant: 'default', enterpriseCode: 'default', actor: 'reviewer', taskCode: 'review-1' } };
    assert.equal((await adapter.applyProcessDecision(request, execution)).status, 'COMPLETED');
    for (const diff of [{ tenant: 'other' }, { enterpriseCode: 'other' }, { taskCode: 'other' }, { actor: 'other' }])
        await assert.rejects(adapter.applyProcessDecision(request, { ...execution, reviewedSubject: { ...execution.reviewedSubject, ...diff } }));
    const sites = SERVICE.DefaultCmsSiteService;
    SERVICE.DefaultCmsSiteService = { get: async () => ({ code: 'SUC_FIND_00000', result: [{ code: 'newsSite', enterpriseCode: 'other', active: true }] }) };
    await assert.rejects(adapter.applyProcessDecision(request, execution));
    await assert.rejects(adapter.submit(request));
    SERVICE.DefaultCmsSiteService = sites;
    SERVICE.DefaultEditorialPublicationService = originalOutput;
    assert.equal(result.workflowInstanceCode, 'editorial-article-r3');
    assert.equal(result.articleRevision, 3);
    assert.equal(result.article.status, 'IN_REVIEW');
    assert.equal(result.article.publicationCode, undefined);
    assert.equal(articleUpdates[0].model.$set.status, 'IN_REVIEW');
    assert.equal(articleUpdates[0].model.$set.workflowInstanceCode, 'editorial-article-r3');
    assert.equal(articleUpdates[0].model.$unset, undefined, 'review submission never clears retained publication ownership');
    assert.equal(adapter.applyDecision({ code: 'article', revision: 3 }, { articleRevision: 3, action: 'APPROVE' }).status, 'APPROVED');
    assert.equal(adapter.applyDecision({ code: 'article', revision: 3 }, { articleRevision: 3, action: 'REJECT', reason: '  Clarify the scope.  ' }).decisionEvidence.reason, 'Clarify the scope.');
    assert.throws(() => adapter.applyDecision({ code: 'article', revision: 4 }, { articleRevision: 3, action: 'APPROVE' }));

    const update = SERVICE.DefaultEditorialArticleService.update;
    for (const failed of [{ modifiedCount: 1 }, { code: 'SUC_UPD_00000', result: { acknowledged: false, modifiedCount: 1 } },
        { code: 'SUC_UPD_00000', failed: true, result: { acknowledged: true, matchedCount: 1, modifiedCount: 1 } }]) {
        SERVICE.DefaultEditorialArticleService.update = async () => failed;
        await assert.rejects(adapter.submit(request), /ERR_EDT_00002/);
    }
    SERVICE.DefaultEditorialArticleService.update = update;

    const notifications = [];
    global.SERVICE.DefaultCommunicationRequestService = { request: async command => { notifications.push(command); } };
    for (const channel of [undefined, 'EMAIL']) {
        await adapter.submit({ ...request, communicationPorts: {}, editorial: { ...request.editorial, notification: {
            templateCode: 'workflow', recipientId: 'reviewer', ...(channel ? { channel } : {})
        } } });
    }
    assert.deepEqual(notifications.map(item => item.channel), ['IN_APP', 'EMAIL']);
    assert(notifications.every(item => item.tenant === request.tenant && item.idempotencyKey === 'editorial-article-r3:created'));

    let reviewCalls = [];
    global.SERVICE.DefaultProcessOperationsInspectionService = {
        listTasks: () => Promise.resolve([{ code: 'task-1', instanceCode: 'editorial-article-r3', status: 'OPEN' }])
    };
    global.SERVICE.DefaultProcessRuntimeLifecycleService.claimTask = request => {
        reviewCalls.push({ operation: 'claim', taskCode: request.taskCode });
        return Promise.resolve({ taskCode: request.taskCode });
    };
    const inReview = { code: 'article', contentTypeCode: 'NEWS', status: 'IN_REVIEW', revision: 3, workflowInstanceCode: 'editorial-article-r3' };
    let ownerRow = inReview;
    let confirmed = false;
    global.SERVICE.DefaultProcessRuntimeLifecycleService.completeTask = request => {
        const decision = request.httpRequest.body.decision;
        reviewCalls.push({ operation: 'complete', taskCode: request.taskCode });
        if (confirmed) ownerRow = { ...inReview, status: decision.approved ? 'APPROVED' : 'CHANGES_REQUESTED',
            decisionEvidence: { action: decision.action, workflowInstanceCode: inReview.workflowInstanceCode } };
        return Promise.resolve({ taskCode: request.taskCode, status: 'COMPLETED' });
    };
    const readyArticle = global.SERVICE.DefaultEditorialArticleService.get;
    global.SERVICE.DefaultEditorialPublicationService = require('../src/service/defaultEditorialPublicationService');
    global.SERVICE.DefaultEditorialArticleService.get = async () => ({ code: 'SUC_FIND_00000', result: [ownerRow] });
    const review = { ...request, editorial: { article: inReview }, httpRequest: { body: {} } };
    await assert.rejects(adapter.decideReview(review, 'APPROVE'), /ERR_EDT_00008/);
    confirmed = true;
    for (const action of ['APPROVE', 'REJECT']) {
        ownerRow = inReview;
        const result = await adapter.decideReview(review, action);
        assert.deepEqual(result.article, ownerRow);
        assert.equal(result.article.decisionEvidence.action, action);
    }
    assert.deepEqual(reviewCalls.map(item => item.operation), ['claim', 'complete', 'claim', 'complete', 'claim', 'complete']);
    await assert.rejects(adapter.decideReview({ ...review, editorial: { article: { ...inReview, revision: 2 } } }, 'APPROVE'));
    assert.equal(reviewCalls.length, 6);
    global.SERVICE.DefaultEditorialArticleService.get = readyArticle;

    let calls = [];
    let originalFetch = global.fetch;
    global.fetch = async (url, options) => {
        calls.push({ url, options });
        return { ok: true, text: async () => JSON.stringify({ data: { instance: { code: 'editorial-article-r3', definitionCode: JSON.parse(options.body).definitionCode, version: 1, context: JSON.parse(options.body).context } } }) };
    };
    selectWorkflow(false);
    delete global.SERVICE.DefaultProcessRuntimeLifecycleService;
    let remoteResult = await adapter.submit(Object.assign({}, request, {
        httpRequest: { headers: { authorization: 'Bearer token', tenant: 'default', 'x-enterprise-code': 'default' } }
    }));
    assert.equal(remoteResult.workflowInstanceCode, 'editorial-article-r3');
    assert.equal(calls[0].url, 'https://process.local/nodics/process/v0/instances');
    assert.equal(calls[0].options.headers.authorization, 'Bearer token');
    assert.equal(JSON.parse(calls[0].options.body).definitionCode, 'editorialEmployeeApproval');
    global.fetch = originalFetch;
})().catch(error => { console.error(error); process.exitCode = 1; });
