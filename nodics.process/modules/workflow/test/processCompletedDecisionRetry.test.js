/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/*
 * Nodics - Enterprise Micro-Services Management Framework
 * Copyright (c) 2026 Nodics. Governed by the root LICENSE.
 */

/**
 * @module workflow/test/processCompletedDecisionRetry
 * @description Exercises real incident retry, adapter selection and CMS callback over isolated owner
 *   records; no runtime, database or remote publication writes.
 * @layer test
 * @owner workflow
 * @override Extend the workflow test fixtures and expectations when this owner contract changes.
 */
const assert = require('assert');
const clone = value => structuredClone(value);
const lifecycle = require('../src/service/operation/defaultProcessRuntimeLifecycleService');
const registry = require('../src/service/operation/defaultProcessActionAdapterRegistryService');
const callback = require('../src/service/operation/defaultProcessPublicationDecisionCallbackService');
const defaults = require('../config/properties').process;
const definition = require('../../../../nodics.wcms/modules/cms/data/init-v001/records/process/cmsPublicationApprovalDefinitionData').definitions[0];
let checks = 0;
function fixture(approved = true) {
    const instance = { code: 'publication-1', definitionCode: definition.code, version: 1,
        status: 'FAILED', currentNode: 'applyDecision', incidentCode: 'incident-1',
        context: { publicationCode: 'baseline-1', publicationRevision: 4, correlationId: 'original-correlation' } };
    const task = { code: 'review-1', instanceCode: instance.code, nodeCode: 'publicationReview',
        status: 'COMPLETED', completedBy: 'original-reviewer', completedAt: '2026-10-01T10:00:00Z',
        decision: { approved, reason: approved ? 'Original approval' : 'Original rejection' } };
    const incident = { code: instance.incidentCode, instanceCode: instance.code, nodeCode: instance.currentNode,
        status: 'OPEN', attempt: 1, maximumAttempts: 3 };
    const version = { code: definition.code + "_v1", definitionCode: definition.code, version: 1, status: 'PUBLISHED', graph: clone(definition.graph) };
    const state = { instance, task, incident, version, taskRows: [task], descriptors: [], audits: [], failure: false };
    const matches = (row, query) => Object.entries(query || {}).every(([key, value]) =>
        value?.$exists === false ? !Object.hasOwn(row, key) : row[key] === value);
    const owner = rows => ({
        get: async request => ({ code: 'SUC_FIND_00000', result: rows().filter(row =>
            matches(row, request.query)).map(clone) }),
        update: async request => {
            let count = 0;
            for (const row of rows()) if (matches(row, request.query)) {
                Object.assign(row, clone(request.model.$set || request.model)); count++;
            }
            return { code: 'SUC_UPD_00000', acknowledged: true, result: { matchedCount: count, modifiedCount: count, acknowledged: true } };
        },
        save: async request => { state.audits.push(clone(request.model)); return { code: 'SUC_SAVE_00000', result: clone(request.model) }; },
    });
    const process = clone(defaults);
    process.actionAdapters.allowedActions = ['cms.applyPublicationDecision'];
    process.publicationDecisionCallback = { target: { connectionName: 'cmsStaged' } };
    state.process = process;
    global.CONFIG = { get: key => key === 'process' ? process : key === 'defaultTenant' ? 'default' : undefined };
    global.CLASSES = { NodicsError: class extends Error { constructor(code, message) { super(message || code); this.code = code; } } };
    global.NODICS = { getInternalAuthToken: () => 'test-runtime-token' };
    global.SERVICE = {
        DefaultModelsUpdateInitializerService: require('../../../../nodics.foundation/modules/nDatabase/database/src/service/procs/update/defaultModelsUpdateInitializerService'),
        DefaultProcessInstanceService: owner(() => [instance]), DefaultProcessTaskService: owner(() => state.taskRows),
        DefaultProcessIncidentService: owner(() => [incident]), DefaultProcessDefinitionVersionService: owner(() => [version]),
        DefaultProcessAuditEventService: owner(() => []), DefaultProcessRuntimeLifecycleService: lifecycle,
        DefaultProcessActionAdapterRegistryService: registry, DefaultProcessPublicationDecisionCallbackService: callback,
        DefaultDeploymentModuleOwnershipService: {
            selectedModuleMetadata: (_, publication) => publication === 'STAGED' ? [{ moduleName: 'cms', value: 'capability' }] : [],
            readSelectedModuleProperty: () => require('../../../../nodics.wcms/modules/cms/config/properties').process.actionAdapters.definitions,
        },
        DefaultModuleService: { invokeModule: async descriptor => {
            state.descriptors.push(clone(descriptor.requestBody));
            if (state.failure) throw new Error('Temporary callback transport failure');
            const request = descriptor.requestBody;
            return descriptor.responseSelector({ code: 'SUC_CMS_00000', result: {
                publicationCode: request.publicationCode,
                state: request.approved ? 'ONLINE' : 'REJECTED',
                revision: request.expectedRevision + (request.approved ? 3 : 1),
                ...(request.approved ? { targetVersion: 'reviewed-version' } : {}),
            } });
        } },
    };
    state.request = { tenant: 'default', authData: { loginId: 'recovery-operator' }, instanceCode: instance.code,
        runtimeOperation: { expectedAttempt: 1, decision: { approved: !approved, reason: 'Forged retry decision' },
            context: { publicationCode: 'wrong-publication' } } };
    return state;
}

function governedRequeue(f, tenant = 'default') {
    const authority = require('../../../../nodics.foundation/modules/nAuth/src/service/identity/defaultRuntimeReceiverApprovalService');
    const releases = require('../../../../nodics.foundation/modules/nData/nImport/import/src/service/release/defaultDataReleaseService');
    const journal = require('../src/service/operation/defaultProcessInstanceCommandReceiptService');
    const schema = require('../src/schemas/schemas').workflow.workflowRuntimeReceiverApproval;
    const receiver = { project: 'reference', environment: 'local', server: 'workflowHost' };
    const role = { code: 'PROCESS', publication: 'OPERATIONAL' };
    const records = new Map();
    f.instance.startEnterpriseCode = 'enterprise';
    const controls = new Map();
    SERVICE.DefaultWorkflowOperationControlService = {
        get(input) {
            authority.guardRead(input);
            const row = controls.get(input.query.code);
            return { code: 'SUC_FIND_00000', count: row ? 1 : 0, result: row ? [clone(row)] : [] };
        },
        save(input) {
            authority.guardSave(input);
            assert.equal(input.options.insertOnly, true);
            assert(!controls.has(input.model.code));
            controls.set(input.model.code, clone(input.model));
            return { code: 'SUC_SAVE_00000', result: clone(input.model) };
        },
        update(input) {
            authority.guardUpdate(input);
            const row = controls.get(input.query.code);
            assert.equal(row.revision, input.query.revision);
            Object.assign(row, clone(input.model.$set));
            return { code: 'SUC_UPD_00000', result: { acknowledged: true, matchedCount: 1, modifiedCount: 1 } };
        },
    };
    const entries = ['deadLetterRequeue'];
    const permission = { granted: true };
    const config = CONFIG.get;
    // Each fixture has an independent authority partition. No token crosses partitions.
    const authorityConfig = { runtimeRole: role, defaultTenant: tenant, defaultEnterprise: 'enterprise',
        identityGovernance: { principalPolicy: { serviceGroup: 'serviceAccountUserGroup' } },
        apiExposure: { categories: { processManagement: { enabled: true } } } };
    CONFIG.get = key => authorityConfig[key] ?? config(key);
    Object.assign(NODICS, {
        getModule: () => ({ rawSchema: { workflowRuntimeReceiverApproval: schema } }),
        getEnvironmentName: () => receiver.project,
        getSelectedEnvironmentName: () => receiver.environment,
        getServerName: () => receiver.server,
    });
    f.request.tenant = tenant;
    f.request.authData = { principalType: 'human', tokenType: 'access', tenant,
        entCode: 'enterprise', loginId: 'recovery-operator', userGroups: ['adminGroup'] };
    f.request.runtimeOperation = { expectedAttempt: 3, requeueDeadLetter: true, incidentCode: f.incident.code, expectedRequeueCount: 0, reason: 'Reviewed repair' };
    f.incident.status = 'DEAD_LETTER';
    f.incident.attempt = 3;
    Object.assign(SERVICE, {
        DefaultRuntimeReceiverApprovalService: authority,
        DefaultProcessCommandCapabilityService: require('../src/service/operation/defaultProcessCommandCapabilityService'),
        DefaultRouterConfigurationService: { getRawRouters: () => require('../src/router/routers') },
        DefaultRequestHandlerPipelineService: { validateApiExposure(request, response, process) {
            if (CONFIG.get('apiExposure').categories[request.router.apiExposure]?.enabled) process.nextSuccess();
            else process.error();
        } },
        DefaultProcessInstanceCommandReceiptService: journal,
        DefaultModelCommandReceiptService: { fail() { throw new CLASSES.NodicsError('DENIED'); } },
        DefaultIdentityGovernanceService: { getSystemAuthData: () => ({ isSystem: true }) },
        DefaultSecuredRequestPipelineService: {
            ...require('../../../../nodics.foundation/modules/nRouter/src/service/request/defaultSecuredRequestPipelineService'),
            getRouteActionAuthorizationConfig: () => ({}),
            isPermissionGranted: code => code !== 'process.instance.retry' || permission.granted,
        },
        DefaultDataReleaseService: { matchesContributionTenant: releases.matchesContributionTenant },
        DefaultWorkflowRuntimeReceiverApprovalService: {
            get: async input => {
                authority.guardRead(input);
                const record = records.get(input.query.code);
                return { code: 'SUC_FIND_00000', result: record ? [clone(record)] : [], count: record ? 1 : 0 };
            },
            save: async input => {
                authority.guardSave(input);
                assert.equal(input.options.insertOnly, true);
                records.set(input.model.code, clone(input.model));
                return { code: 'SUC_SAVE_00000', result: clone(records.get(input.model.code)) };
            },
            update: async input => {
                authority.guardUpdate(input);
                const record = records.get(input.query.code);
                assert.equal(record.tenant, input.tenant);
                assert.equal(record.status, 'APPROVED');
                Object.assign(record, clone(input.model.$set));
                return { code: 'SUC_UPD_00000', result: { acknowledged: true, matchedCount: 1, modifiedCount: 1 } };
            },
        },
    });
    SERVICE.DefaultModuleService.isLocalModuleActive = name => name === 'workflow';
    return {
        receiver, permission, authority,
        install: async (action = 'ADOPT') => {
            const policy = { moduleName: 'workflow', scopeCode: 'operatorDeadLetterRequeue',
                action, digest: authority.digest(entries), ...(action === 'ADOPT' ? { entries } : {}) };
            SERVICE.DefaultDataReleaseService.readContributionPayload = async () => ({
                contractVersion: 1, tenant, receiver, policies: [policy],
            });
            const contribution = { installer: 'RUNTIME_RECEIVER_APPROVALS', dataType: 'sample',
                selectionPolicy: 'EXPLICIT', destinationRole: 'PROCESS', lifecycle: 'REFERENCE', moduleName: 'reference',
                releaseCode: action === 'ADOPT' ? 'reference:adoptRecovery' : 'reference:revokeRecovery', version: '0.0.0',
                checksum: (action === 'ADOPT' ? 'a' : 'b').repeat(64) };
            await authority.installContribution({ ...f.request, authData: { ...f.request.authData,
                authenticationMethod: 'PASSWORD', userGroups: ['platformAdministratorUserGroup'], permissions: ['*'] }, contribution });
        },
    };
}
(async () => {
    for (const approved of [true, false]) {
        const f = fixture(approved);
        f.version.policy = clone(definition.policy);
        f.instance.status = 'WAITING'; f.instance.currentNode = 'publicationReview';
        f.task.status = 'CLAIMED'; f.task.assignee = 'original-reviewer';
        Object.assign(f.instance.context, { enterpriseCode: 'issuer', requestedBy: 'requesting-employee' });
        f.request.authData = { loginId: 'original-reviewer', principalType: 'human', tokenType: 'access',
            tenant: 'default', entCode: 'issuer', permissions: ['cms.publication.approve'] };
        SERVICE.DefaultSecuredRequestPipelineService = {
            getGrantedPermissions: request => request.authData.permissions,
            getRouteActionAuthorizationConfig: () => ({}),
            isPermissionGranted: (permission, granted) => granted.includes(permission),
        };
        f.request.taskCode = f.task.code;
        const decision = { approved, reason: approved ? 'Framework documentation publication approved from Documentation publication center'
                : 'Framework documentation publication rejected from Documentation publication center' };
        f.request.runtimeOperation = { decision: clone(decision) };
        await lifecycle.completeTask(f.request);
        assert.strictEqual(f.instance.status, 'COMPLETED');
        assert.strictEqual(f.task.status, 'COMPLETED');
        assert.strictEqual(f.task.completedBy, 'original-reviewer');
        assert.deepStrictEqual(f.task.decision, decision);
        assert.strictEqual(f.descriptors[0].approved, approved);
        assert.strictEqual(f.descriptors[0].reason, decision.reason);
        assert.strictEqual(Object.hasOwn(f.descriptors[0], 'outcome'), false, 'descriptive outcome is not publication callback authority');
        checks++;
    }
    {
        const f = fixture(), original = clone(f.task);
        f.task.decision.outcome = 'approved-from-documentation-dashboard';
        original.decision.outcome = f.task.decision.outcome;
        f.request.runtimeOperation.decision.outcome = 'forged-retry-outcome';
        await lifecycle.retryInstance(f.request);
        assert.strictEqual(f.instance.status, 'COMPLETED');
        assert.deepStrictEqual(f.task, original);
        assert.strictEqual(f.descriptors[0].approved, true);
        assert.strictEqual(f.descriptors[0].reason, original.decision.reason);
        checks++;
    }
    for (const approved of [true, false]) {
        const f = fixture(approved), original = clone(f.task);
        const result = await lifecycle.retryInstance(f.request);
        assert.strictEqual(result.code, 'SUC_PROCESS_00012');
        assert.strictEqual(f.instance.status, 'COMPLETED');
        assert.strictEqual(f.incident.status, 'RESOLVED');
        assert.strictEqual(f.descriptors[0].approved, approved);
        assert.strictEqual(f.descriptors[0].reason, original.decision.reason);
        assert.strictEqual(f.descriptors[0].publicationCode, 'baseline-1');
        assert.strictEqual(f.descriptors[0].expectedRevision, 4);
        assert.strictEqual(f.descriptors[0].correlationId, 'original-correlation');
        assert.deepStrictEqual(f.task, original);
        assert(f.audits.every(item => item.actor === 'recovery-operator'));
        checks++;
    }
    for (const approved of [true, false]) {
        const f = fixture(approved);
        f.task.decision.action = approved ? 'APPROVE' : 'REJECT';
        const original = clone(f.task);
        await lifecycle.retryInstance(f.request);
        assert.strictEqual(f.instance.status, 'COMPLETED');
        assert.deepStrictEqual(f.task, original);
        assert.strictEqual(f.descriptors[0].approved, approved);
        assert.strictEqual(Object.hasOwn(f.descriptors[0], 'action'), false);
        checks++;
    }
    const invalid = [
        f => { f.task.status = 'CANCELLED'; },
        f => { f.task.instanceCode = 'other-instance'; },
        f => { f.task.completedBy = ''; },
        f => { f.task.completedAt = 'invalid'; },
        f => { f.task.completedAt = null; },
        f => { f.task.decision = {}; },
        f => { f.task.decision.outcome = { approved: true }; },
        f => { f.task.decision.outcome = 'x'.repeat(257); },
        f => { f.task.decision.outcome = ' '; },
        f => { f.task.decision.arbitraryGrant = true; },
        f => { f.task.decision.action = 'REJECT'; },
        f => { f.task.decision.action = 'APPROVE_AND_ACTIVATE'; },
        f => { f.task.decision.action = { approved: true }; },
        f => {
            f.task.decision.action = 'APPROVE';
            f.version.policy = { decisionContract: { contractVersion: 1, kind: 'APPROVAL', approveLabel: 'Approve',
                rejectLabel: 'Reject', reasonLabel: 'Reason', rejectionReasonRequired: true, maximumReasonLength: 1000 } };
        },
        f => {
            f.task.decision.outcome = 'approved-from-documentation-dashboard';
            f.version.policy = { decisionContract: { contractVersion: 1, kind: 'APPROVAL', approveLabel: 'Approve',
                rejectLabel: 'Reject', reasonLabel: 'Reason', rejectionReasonRequired: true, maximumReasonLength: 1000 } };
        },
        f => { f.taskRows.push({ ...clone(f.task), code: 'ambiguous-review' }); },
        f => { f.version.graph.transitions.find(t => t.code === 'review_to_decision').target = 'end'; },
        f => {
            f.version.graph.nodes.push({ code: 'anotherReview', type: 'TASK' });
            f.version.graph.transitions.push({ source: 'anotherReview', target: 'applyDecision' });
        },
    ];
    {
        const f = fixture(), original = clone(f.task);
        f.incident.attempt = 2;
        f.request.runtimeOperation.expectedAttempt = 2;
        await lifecycle.retryInstance(f.request);
        assert.strictEqual(f.incident.attempt, 3);
        assert.strictEqual(f.incident.status, 'RESOLVED');
        assert.strictEqual(f.instance.status, 'COMPLETED');
        assert.deepStrictEqual(f.task, original);
        assert.strictEqual(f.descriptors[0].approved, true);
        checks++;
    }
    for (const mutate of invalid) {
        const f = fixture(); mutate(f);
        await assert.rejects(lifecycle.retryInstance(f.request), error => error.code === 'ERR_PROCESS_00019');
        assert.strictEqual(f.descriptors.length, 0);
        assert.strictEqual(f.instance.status, 'FAILED');
        checks++;
    }
    {
        const f = fixture();
        SERVICE.DefaultProcessTaskService.get = async () => ({ code: 'ERR_DBS_00000', result: [clone(f.task)] });
        await assert.rejects(lifecycle.retryInstance(f.request), error => error.code === 'ERR_PROCESS_00019');
        assert.strictEqual(f.descriptors.length, 0);
        checks++;
    }
    {
        const f = fixture(), original = clone(f.task);
        f.instance.status = 'WAITING'; f.instance.currentNode = 'publicationReview';
        await lifecycle.executeActionNode(f.request, f.instance, f.version,
            lifecycle.findNode(f.version.graph, 'applyDecision'), f.request.runtimeOperation);
        assert.strictEqual(f.descriptors[0].approved, true);
        assert.deepStrictEqual(f.task, original);
        checks++;
    }
    {
        const f = fixture(), original = clone(f.task);
        f.failure = true;
        await assert.rejects(lifecycle.retryInstance(f.request), error => error.code === 'ERR_PROCESS_00030');
        assert.strictEqual(f.instance.status, 'FAILED');
        assert.deepStrictEqual(f.task, original);
        f.failure = false; f.request.runtimeOperation.expectedAttempt = 2;
        await lifecycle.retryInstance(f.request);
        assert.strictEqual(f.instance.status, 'COMPLETED');
        assert.deepStrictEqual(f.descriptors[0], f.descriptors[1]);
        checks++;
    }
    {
        const f = fixture(), original = clone(f.task);
        governedRequeue(f);
        f.incident.status = 'DEAD_LETTER';
        f.incident.attempt = 3;
        f.process.runtime.deadLetterRequeue = { enabled: true, maximumRequeues: 1 };
        f.request.runtimeOperation = {
            expectedAttempt: 3,
            requeueDeadLetter: true, incidentCode: f.incident.code, expectedRequeueCount: 0,
            reason: 'Framework callback defect corrected',
            correlationId: 'support-case-1',
        };
        await lifecycle.retryInstance(f.request);
        assert.strictEqual(f.incident.status, 'RESOLVED');
        assert.strictEqual(f.incident.attempt, 1);
        assert.strictEqual(f.incident.requeueCount, 1);
        assert.strictEqual(f.instance.status, 'COMPLETED');
        assert.deepStrictEqual(f.task, original);
        assert(f.audits.some(item => item.eventType === 'process.incident.requeued' &&
            item.metadata.reason === 'Framework callback defect corrected'));
        checks++;
    }
    {
        const f = fixture();
        governedRequeue(f);
        f.incident.status = 'DEAD_LETTER';
        f.incident.attempt = 3;
        f.process.runtime.deadLetterRequeue = { enabled: true, maximumRequeues: 1 };
        f.request.runtimeOperation = { requeueDeadLetter: true, incidentCode: f.incident.code, expectedRequeueCount: 0, reason: 'Reviewed repair' };
        await assert.rejects(lifecycle.retryInstance(f.request), error => error.code === 'ERR_PROCESS_00024');
        assert.strictEqual(f.incident.status, 'DEAD_LETTER');
        assert.deepStrictEqual(f.audits, []);
        checks++;
    }
    {
        const f = fixture();
        governedRequeue(f);
        f.process.runtime.deadLetterRequeue.enabled = true;
        delete SERVICE.DefaultRuntimeReceiverApprovalService;
        await assert.rejects(lifecycle.retryInstance(f.request), error => error.code === 'ERR_PROCESS_00023');
        assert.equal(f.incident.status, 'DEAD_LETTER');
        assert.deepStrictEqual(f.audits, []);
        checks++;
    }
    {
        const f = fixture();
        governedRequeue(f);
        f.incident.status = 'DEAD_LETTER';
        f.incident.attempt = 3;
        f.incident.requeueCount = 0;
        f.process.runtime.deadLetterRequeue = { enabled: true, maximumRequeues: 1 };
        f.request.runtimeOperation = { expectedAttempt: 3, requeueDeadLetter: true, incidentCode: f.incident.code, expectedRequeueCount: 0, reason: 'Reviewed repair' };
        const originalUpdate = SERVICE.DefaultProcessIncidentService.update;
        SERVICE.DefaultProcessIncidentService.update = request => {
            f.incident.requeueCount = 1;
            return originalUpdate(request);
        };
        await assert.rejects(lifecycle.retryInstance(f.request), error => error.code === 'ERR_PROCESS_00024');
        assert.strictEqual(f.incident.status, 'DEAD_LETTER');
        assert.strictEqual(f.incident.requeueCount, 1);
        assert.deepStrictEqual(f.audits, []);
        checks++;
    }
    {
        const f = fixture();
        governedRequeue(f);
        f.incident.status = 'OPEN';
        f.incident.attempt = 0;
        f.incident.requeueCount = 1;
        f.incident.lastRequeueReason = 'Interrupted response after requeue';
        f.request.runtimeOperation = { expectedAttempt: 0, correlationId: 'support-case-resume' };
        await lifecycle.retryInstance(f.request);
        assert.strictEqual(f.incident.status, 'RESOLVED');
        assert.strictEqual(f.incident.attempt, 1);
        assert(f.audits.some(item => item.eventType === 'process.incident.requeueResumed' &&
            item.metadata.correlationId === 'support-case-resume'));
        checks++;
    }
    for (const mutate of [
        () => {},
        f => { f.process.runtime.deadLetterRequeue = { enabled: true, maximumRequeues: 1 }; f.incident.requeueCount = 1; },
        f => { f.process.runtime.deadLetterRequeue = { enabled: true, maximumRequeues: 1 }; f.request.runtimeOperation.reason = ''; },
    ]) {
        const f = fixture();
        governedRequeue(f);
        f.incident.status = 'DEAD_LETTER';
        f.incident.attempt = 3;
        f.incident.requeueCount = 0;
        f.request.runtimeOperation = { expectedAttempt: 3, requeueDeadLetter: true, incidentCode: f.incident.code, expectedRequeueCount: 0, reason: 'Reviewed repair' };
        mutate(f);
        f.request.runtimeOperation.expectedRequeueCount = f.incident.requeueCount;
        await assert.rejects(lifecycle.retryInstance(f.request), error => error.code === 'ERR_PROCESS_00023');
        assert.strictEqual(f.incident.status, 'DEAD_LETTER');
        checks++;
    }
    for (const tenant of ['default', 'dedicated-tenant']) {
        const f = fixture();
        const approved = governedRequeue(f, tenant);
        const unavailable = error => error.code === 'ERR_PROCESS_00023';
        const originalRead = SERVICE.DefaultProcessInstanceService.get;
        let reads = 0;
        SERVICE.DefaultProcessInstanceService.get = request => {
            reads++;
            return originalRead(request);
        };
        for (const mismatch of [
            { tenant: undefined },
            { tenant: 'foreign-tenant' },
            { tenantCode: 'foreign-tenant' },
            { enterpriseCode: 'foreign-enterprise' },
            { enterprise: 'foreign-enterprise' },
            { enterprise: { code: 'enterprise', tenant: 'foreign-tenant' } },
            { enterprise: { code: 'enterprise', tenant: { code: 'foreign-tenant' } } },
        ]) await assert.rejects(lifecycle.retryInstance({ ...f.request, ...mismatch }), unavailable);
        assert.equal(reads, 0);
        await assert.rejects(lifecycle.retryInstance(f.request), unavailable);
        await approved.install();
        approved.permission.granted = false;
        await assert.rejects(lifecycle.retryInstance(f.request), error => error.code === 'DENIED');
        approved.permission.granted = true;
        f.process.runtime.deadLetterRequeue.enabled = false;
        await assert.rejects(lifecycle.retryInstance(f.request), unavailable);
        f.process.runtime.deadLetterRequeue.enabled = null;
        await assert.rejects(lifecycle.retryInstance({ ...f.request, tenant: 'other-tenant',
            authData: { ...f.request.authData, tenant: 'other-tenant' } }), unavailable);
        const server = approved.receiver.server;
        approved.receiver.server = 'foreign-workflow';
        await assert.rejects(lifecycle.retryInstance(f.request), unavailable);
        approved.receiver.server = server;
        assert.equal(f.descriptors.length, 0);
        const result = await lifecycle.retryInstance(f.request);
        assert.equal(result.code, 'SUC_PROCESS_00012');
        assert.equal(f.incident.requeueCount, 1);
        checks++;
    }
    for (const change of ['permission', 'policy']) {
        const f = fixture();
        const approved = governedRequeue(f);
        await approved.install();
        SERVICE.DefaultRuntimeReceiverApprovalService = {
            ...approved.authority,
            async assertCurrent(...args) {
                const verified = await approved.authority.assertCurrent(...args);
                if (change === 'permission') approved.permission.granted = false;
                if (change === 'policy') f.process.runtime.deadLetterRequeue.enabled = false;
                return verified;
            },
        };
        await assert.rejects(lifecycle.retryInstance(f.request), error =>
            error.code === (change === 'permission' ? 'DENIED' : 'ERR_PROCESS_00023'));
        assert.equal(f.incident.status, 'DEAD_LETTER');
        assert.deepStrictEqual(f.audits, []);
        checks++;
    }
    {
        const f = fixture();
        const approved = governedRequeue(f);
        await approved.install();
        f.process.runtime.deadLetterRequeue.enabled = true;
        const opening = approved.authority.open;
        SERVICE.DefaultRuntimeReceiverApprovalService = {
            ...approved.authority,
            async open(...args) {
                const proof = await opening.call(this, ...args);
                await approved.install('REVOKE');
                return proof;
            },
        };
        await assert.rejects(lifecycle.retryInstance(f.request), error => error.code === 'ERR_AUTH_00003');
        SERVICE.DefaultRuntimeReceiverApprovalService = approved.authority;
        await assert.rejects(lifecycle.retryInstance(f.request), error => error.code === 'ERR_AUTH_00003');
        assert.equal(f.incident.status, 'DEAD_LETTER');
        assert.equal(f.descriptors.length, 0);
        // The initial CAS can already have committed before transport loss.
        Object.assign(f.incident, { status: 'OPEN', attempt: 0, requeueCount: 1,
            lastRequeueReason: 'Previously admitted recovery' });
        f.request.runtimeOperation = { expectedAttempt: 0 };
        const resumed = await lifecycle.retryInstance(f.request);
        assert.equal(resumed.code, 'SUC_PROCESS_00012');
        assert.equal(f.descriptors.length, 1);
        assert(f.audits.some(item => item.eventType === 'process.incident.requeueResumed'));
        checks++;
    }
    {
        const f = fixture();
        governedRequeue(f);
        Object.assign(f.incident, { status: 'OPEN', attempt: 0, requeueCount: 1, lastRequeueReason: 'Interrupted' });
        f.request.runtimeOperation = { expectedAttempt: 0 };
        SERVICE.DefaultProcessIncidentService.update = async () => ({
            code: 'SUC_UPD_00000', result: { acknowledged: true, matchedCount: 0, modifiedCount: 0 },
        });
        await assert.rejects(lifecycle.retryInstance(f.request), error => error.code === 'ERR_PROCESS_00024');
        assert.equal(f.descriptors.length, 0);
        checks++;
    }
    for (const tenant of ['default', 'dedicated']) {
        const f = fixture();
        const owner = governedRequeue(f, tenant);
        const inspect = async () => (await lifecycle.requeueAdmission(f.request)).data;
        const change = (enabled, expectedRevision) => lifecycle.requeueAdmission({
            ...f.request, runtimeOperation: { enabled, expectedRevision, reason: 'Reviewed recovery window' },
        }, true);
        f.request.authData.permissions = ['process.instance.retry'];
        for (const groups of [['adminGroup'], ['employeeUserGroup'], ['platformAdministratorUserGroup'],
            [{ code: 'runtimeConfigAdminUserGroup', active: false }], ['runtimeConfigAdminUserGroup', 'serviceAccountUserGroup']]) {
            f.request.authData.userGroups = groups;
            await assert.rejects(inspect());
            await assert.rejects(change(true, 0));
        }
        f.request.authData.userGroups = ['runtimeConfigAdminUserGroup'];
        const status = await inspect();
        assert.equal(status.enabled, false);
        assert.equal(status.mayManage, false);
        assert.equal(Object.hasOwn(status, 'revision'), false);
        await assert.rejects(change(true, 0));
        Object.assign(f.request.authData, { authenticationMethod: 'PASSWORD', userGroups: ['platformAdministratorUserGroup'], permissions: ['*'] });
        const permission = SERVICE.DefaultSecuredRequestPipelineService.isPermissionGranted;
        SERVICE.DefaultSecuredRequestPipelineService.isPermissionGranted = code =>
            code !== 'import.sample.run' && code !== 'profile.enterpriseAccess.assign' && permission(code);
        assert.equal((await inspect()).revision, 0);
        await change(true, 0);
        await assert.rejects(change(false, 0));
        await change(false, 1);
        await assert.rejects(lifecycle.retryInstance(f.request));
        await change(true, 2);
        for (const bad of [{ incidentCode: 'another' }, { expectedRequeueCount: 1 }])
            await assert.rejects(lifecycle.retryInstance({ ...f.request, runtimeOperation: { ...f.request.runtimeOperation, ...bad } }));
        f.instance.startEnterpriseCode = 'another';
        await assert.rejects(lifecycle.retryInstance(f.request));
        delete f.instance.startEnterpriseCode;
        await assert.rejects(lifecycle.retryInstance(f.request));
        f.instance.startEnterpriseCode = 'enterprise';
        assert.equal(f.incident.status, 'DEAD_LETTER');
        f.request.authData.userGroups = ['employeeUserGroup'];
        f.request.authData.permissions = ['process.instance.retry'];
        await lifecycle.retryInstance(f.request);
        assert.equal(f.incident.requeueCount, 1);
        assert.equal(f.incident.status, 'RESOLVED');
        SERVICE.DefaultSecuredRequestPipelineService.isPermissionGranted = permission;
        Object.assign(f.request.authData, { userGroups: ['platformAdministratorUserGroup'], permissions: ['*'] });
        await owner.install();
        await owner.install('REVOKE');
        await assert.rejects(change(true, 3));
        checks++;
    }
    console.log('Completed decision retry: ' + checks + ' scenarios passed');
})().catch(error => { console.error(error); process.exitCode = 1; });
