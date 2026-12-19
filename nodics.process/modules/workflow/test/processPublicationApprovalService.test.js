/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module workflow/test/processPublicationApprovalService.test
 * @description Exercises publication approval startup, instance identity, definition selection and
 *   diagnostics.
 * @layer test
 * @owner workflow
 * @override Extend the workflow test fixtures and expectations when this owner contract changes.
 */

/** Validates fixed workflow binding, bounded context, deterministic identity, and replay behavior. */
const assert = require('assert');
class NodicsError extends Error { constructor(code, message) { super(message); this.code = code; } }
global.CLASSES = { NodicsError: NodicsError };
let existing;
let startRequest;
let definition = { code: 'cmsPublicationApproval', status: 'PUBLISHED' };
let definitionInstallCount = 0;
let releaseVersion = require('../../../../nodics.wcms/modules/cms/data/manifest.json').sections.cmsPublicationApproval.version;
let catalogue;
let catalogueRequest;
let installError;
let installRequest;
let tasks = [{ code: 'approval-task', status: 'OPEN' }];
global.SERVICE = {
    DefaultProcessDefinitionService: { get: async () => ({ code: 'SUC_FIND_00000', result: definition ? [definition] : [] }) },
    DefaultDataReleaseService: {
        getCatalogue: async request => { catalogueRequest = request;
            return catalogue || { data: [{ releaseCode: 'cms:cmsPublicationApproval', version: releaseVersion }] }; },
        execute: async request => { installRequest = request;
            if (installError) throw installError;
            definitionInstallCount++; definition = { code: 'cmsPublicationApproval', status: 'PUBLISHED' }; }
    },
    DefaultProcessTaskService: { get: async request => {
        let query = request.query || {};
        let values = [].concat(tasks || []).filter(task => !query.status || !query.status.$in ||
            query.status.$in.includes(task.status));
        return { code: 'SUC_FIND_00000', result: values.map(task => ({ instanceCode: query.instanceCode, ...task })) };
    } },
    DefaultProcessInstanceService: { get: async () => ({ code: 'SUC_FIND_00000', result: existing ? [existing] : [] }) },
    DefaultProcessRuntimeLifecycleService: { requireVersion: async (_request, definitionCode, version) => ({definitionCode, version, policy: {taskPermission: 'cms.publication.approve'}}), startInstance: async request => { startRequest = request;
        return { data: { instance: { code: request.runtimeOperation.instanceCode } } }; } }
};
const service = require('../src/service/operation/defaultProcessPublicationApprovalService');
const request = { tenant: 'default', publicationApproval: { publicationCode: 'home-v2', publicationRevision: 4,
    sourceVersion: '0', tenantCode: 'default', enterpriseCode: 'enterprise-a', environmentCode: 'local',
    profileCode: 'nexus', siteCode: 'site', catalogCode: 'catalog', requestedBy: 'creator-a',
    correlationId: 'correlation-1' } };
(async () => {
    let result = await service.start(request);
    assert.strictEqual(result.data.instance.code, service.instanceCode('home-v2', 4));
    assert.strictEqual(startRequest.runtimeOperation.definitionCode, 'cmsPublicationApproval');
    assert.deepStrictEqual(Object.keys(startRequest.runtimeOperation.context).sort(), ['catalogCode', 'correlationId',
        'enterpriseCode', 'environmentCode', 'profileCode', 'publicationCode', 'publicationRevision', 'requestedBy',
        'siteCode', 'sourceVersion', 'tenantCode'].sort());
    assert.strictEqual(startRequest.runtimeOperation.context.tenantCode, 'default');
    assert.strictEqual(startRequest.runtimeOperation.context.enterpriseCode, 'enterprise-a');
    definition = undefined;
    await service.ensureDefinition(request);
    assert.strictEqual(definitionInstallCount, 1, 'missing mandatory definition must install through nImport');
    assert.strictEqual(catalogueRequest.tenant, request.tenant);
    assert.strictEqual(catalogueRequest.dataType, 'init');
    assert.deepStrictEqual(installRequest.releaseRequest.expectedReleases, { 'cms:cmsPublicationApproval': releaseVersion });
    definition = undefined;
    releaseVersion = '2.3.4';
    await service.ensureDefinition(request);
    assert.strictEqual(installRequest.releaseRequest.expectedReleases['cms:cmsPublicationApproval'], '2.3.4',
        'later manifests must not require another source pin change');
    for (const data of [[], [{ releaseCode: 'other:approval', version: '0.0.1' }],
        [{ releaseCode: 'cms:cmsPublicationApproval' }],
        [{ releaseCode: 'cms:cmsPublicationApproval', version: '0.0.1' },
            { releaseCode: 'cms:cmsPublicationApproval', version: '0.0.2' }]]) {
        definition = undefined;
        catalogue = { data };
        await assert.rejects(service.ensureDefinition(request), /release is unavailable/);
        assert.strictEqual(definitionInstallCount, 2, 'unavailable or ambiguous releases must not execute');
    }
    catalogue = undefined;
    installError = new NodicsError('ERR_IMP_00003', 'Data release changed after selection');
    await assert.rejects(service.ensureDefinition(request), error => error === installError);
    assert.strictEqual(definition, undefined, 'release drift must not be bypassed');
    installError = undefined;
    await service.ensureDefinition(request);
    existing = { code: service.instanceCode('home-v2', 4), status: 'WAITING', definitionCode: 'cmsPublicationApproval', version: 1, context: { publicationCode: 'home-v2', publicationRevision: 4 } };
    let replay = await service.start(request);
    assert.strictEqual(replay.data.replay, true);
    let diagnostic = await service.diagnose({ tenant: 'default', authData: {}, runtimeOperation: {
        publicationCode: 'home-v2', publicationRevision: 4 } });
    assert.strictEqual(diagnostic.data.status, 'WAITING_REVIEWER');
    assert.strictEqual(diagnostic.data.workflowRef, service.instanceCode('home-v2', 4));
    tasks = [{ code: 'approval-task', status: 'OPEN', requiresAssignee: true }];
    diagnostic = await service.diagnose({ tenant: 'default', authData: {}, runtimeOperation: {
        workflowRef: service.instanceCode('home-v2', 4) } });
    assert.strictEqual(diagnostic.data.status, 'TASK_ASSIGNEE_MISSING');
    tasks = [{ code: 'approval-task', status: 'COMPLETED' }];
    diagnostic = await service.diagnose({ tenant: 'default', authData: {}, runtimeOperation: {
        publicationCode: 'home-v2', publicationRevision: 4 } });
    assert.strictEqual(diagnostic.data.status, 'DECISION_EVIDENCE_MISSING');
    for (const approved of [true, false]) {
        tasks = [{ code: 'approval-task', status: 'COMPLETED', decision: { approved } }];
        for (const status of ['FAILED', 'WAITING', 'RUNNING', 'COMPLETED']) {
            existing.status = status;
            diagnostic = await service.diagnose({ tenant: 'default', runtimeOperation: { workflowRef: existing.code } });
            assert.strictEqual(diagnostic.data.status, status === 'COMPLETED' ? (approved ? 'APPROVED' : 'REJECTED') : 'DECISION_CALLBACK_PENDING');
        }
    }
    await assert.rejects(service.diagnose({ tenant: 'default', runtimeOperation: {
        workflowRef: existing.code, publicationCode: 'different' } }), /identity does not match/);
    existing.status = 'WAITING';
    tasks = [];
    diagnostic = await service.diagnose({ tenant: 'default', authData: {}, runtimeOperation: {
        publicationCode: 'home-v2', publicationRevision: 4 } });
    assert.strictEqual(diagnostic.data.status, 'TASK_REFERENCE_MISSING');
    existing = { ...existing, currentNode: 'review', definitionCode: 'cmsPublicationApproval', version: 1 };
    let repairedTaskCount = 0;
    const beforeRepairInstallCount = definitionInstallCount;
    SERVICE.DefaultProcessRuntimeLifecycleService.requireVersion = async () => ({ definitionCode: 'cmsPublicationApproval', version: 1, graph: {} });
    SERVICE.DefaultProcessRuntimeLifecycleService.findNode = () => ({ code: 'review', type: 'TASK' });
    SERVICE.DefaultProcessRuntimeLifecycleService.createTaskForNode = async (input, instance, node, options, pinned) => {
        assert.equal(pinned.version, instance.version);
        assert.equal(pinned.definitionCode, instance.definitionCode);
        repairedTaskCount++;
        assert.strictEqual(instance, existing);
        assert.strictEqual(options.taskCode, existing.code + '-review');
        tasks = [{ code: options.taskCode, status: 'OPEN' }];
        return tasks[0];
    };
    startRequest = undefined;
    const readTask = SERVICE.DefaultProcessTaskService.get;
    const lookup = { tenant:'default', runtimeOperation:{ workflowRef:existing.code } };
    for (const invalid of [{}, {code:'SUC_FIND_00000', result:[], count:1}, {code:'ERR_PROCESS_00001', result:[]},
        {code:'SUC_FIND_00000', result:[{code:'foreign',instanceCode:'another'}]},
        {code:'SUC_FIND_00000', result:[{code:'first',instanceCode:existing.code},{code:'second',instanceCode:existing.code}]}]) {
        SERVICE.DefaultProcessTaskService.get = async () => invalid;
        await assert.rejects(service.diagnose(lookup), {code:'ERR_PROCESS_00028'});
        await assert.rejects(service.start(request), {code:'ERR_PROCESS_00028'});
    }
    SERVICE.DefaultProcessTaskService.get = readTask;
    tasks = [{code:'completed', status:'COMPLETED', decision:{approved:true}}];
    assert.equal((await service.start(request)).data.task.code, 'completed');
    assert.equal((await service.diagnose(lookup)).data.status, 'DECISION_CALLBACK_PENDING');
    assert.equal(repairedTaskCount, 0);
    tasks = [];
    const repaired = await service.start(request);
    assert.strictEqual(repaired.data.instance, existing);
    assert.strictEqual(repaired.data.replay, true);
    await service.start(request);
    assert.strictEqual(repairedTaskCount, 1);
    assert.strictEqual(startRequest, undefined, 'Task recovery must not start a replacement instance');
    assert.strictEqual(definitionInstallCount, beforeRepairInstallCount, 'Installed definition must not replay data');
    existing = undefined;
    diagnostic = await service.diagnose({ tenant: 'default', authData: {}, runtimeOperation: {
        publicationCode: 'home-v2', publicationRevision: 4 } });
    assert.strictEqual(diagnostic.data.status, 'TASK_REFERENCE_MISSING');
    definition = undefined;
    diagnostic = await service.diagnose({ tenant: 'default', authData: {}, runtimeOperation: {
        publicationCode: 'home-v2', publicationRevision: 4 } });
    assert.strictEqual(diagnostic.data.status, 'WORKFLOW_DEFINITION_MISSING');
    assert.notStrictEqual(service.instanceCode('home-v2', 4), service.instanceCode('home-v2', 8),
        'a governed resubmission revision must create a distinct approval attempt');
    await assert.rejects(service.start({ publicationApproval: { publicationCode: 'bad code' } }), /request is invalid/);
    console.log('Process publication approval startup validated');
})().catch(error => { console.error(error); process.exit(1); });
