/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cms/test/cmsPublicationBaselineService.test
 * @description Checks CMS baseline initiation and its sequence of permission-scoped owner operations.
 * @layer test
 * @owner cms
 * @override Extend the cms test fixtures and expectations when this owner contract changes.
 */

/** Validates exact Axis release installation and one site-level normal approval submission without automatic approval. */
const assert = require('assert');
class NodicsError extends Error { constructor(code, message) { super(message || code); this.code = code; } }
global.CLASSES = { NodicsError: NodicsError };
const publication = { runtimeRole: 'STAGED', baselines: { axis: { releaseCode: 'axis:axisBaseline',
    releaseVersion: '0.0.0', rootType: 'site', rootCode: 'axisCmsSite', sourceVersion: '0' } } };
global.CONFIG = { get: key => key === 'cms' ? { publication: publication } : undefined };

let releaseStatus = 'NOT_INSTALLED';
let releaseVersion = '0.0.0';
let lifecycle;
let targetLineage;
let targetLineageError;
let operations = [];
global.SERVICE = {
    DefaultCmsPublicationWorkflowService: {
        reference: value => 'workflow-' + value.code + '-' + value.revision,
        diagnoseApproval: async value => ({ data: { source: 'PUBLICATION_APPROVAL', status: 'WAITING_REVIEWER',
            publicationCode: value.code, publicationRevision: value.revision, publicationState: value.state,
            workflowRef: 'workflow-' + value.code + '-' + value.revision, taskCode: 'approval-task',
            taskStatus: 'OPEN', queue: 'publication-reviewers', message: 'Publication is waiting for reviewer decision.',
            suggestedAction: 'Review approval queue', disabledReason: 'Waiting for reviewer.' } })
    },
    DefaultCmsPublicationVersionProviderService: {
        getLineage: async () => {
            if (targetLineageError) throw targetLineageError;
            return targetLineage;
        }
    },
    DefaultDataReleaseService: {
        getCatalogue: async () => ({ data: [{ releaseCode: 'axis:axisBaseline', version: releaseVersion,
            destinationRole: 'WCMS_STAGED', lifecycle: 'PUBLISHABLE', initialPublicationPolicy: 'ADMIN_INITIATED',
            checksum: 'release-checksum', publicationReview: {
                title: 'Publish Axis', summary: 'Review Axis', sourceRole: 'WCMS_STAGED', targetRole: 'WCMS_ONLINE',
                siteCode: 'axisCmsSite', catalogCode: 'axisContentCatalog', impactMessage: 'Axis becomes available.',
                rollbackMessage: 'Restore the prior release when available.', entities: [{ type: 'page', label: 'Pages',
                    total: 1, added: 1, updated: 0, unchanged: 0, removed: 0 }],
                postPublicationCapabilities: [{ title: 'Open Axis', description: 'Use Axis.' }]
            },
            status: releaseStatus }] }),
        execute: async request => { operations.push(['install', request.releaseRequest]); releaseStatus = 'CURRENT'; return {}; }
    },
    DefaultPublicationLifecycleService: {
        get: async () => { if (!lifecycle) throw new NodicsError('ERR_PUB_00000', 'not found'); return lifecycle; },
        create: async request => {
            operations.push(['create', request.publication, request.authData]);
            lifecycle = lifecycle || Object.assign({}, request.publication, { state: 'STAGED', revision: 0,
                correlationId: request.correlationId });
            return lifecycle;
        },
        validate: async request => { operations.push(['validate', request.expectedRevision]);
            lifecycle = Object.assign({}, lifecycle, { state: 'VALIDATED', revision: 1 }); return lifecycle; },
        retry: async request => { operations.push(['retry', request.expectedRevision]);
            lifecycle = Object.assign({}, lifecycle, { state: 'VALIDATED', revision: request.expectedRevision + 1 }); return lifecycle; },
        requestApproval: async request => { operations.push(['requestApproval', request.expectedRevision]);
            lifecycle = Object.assign({}, lifecycle, { state: 'PENDING_APPROVAL', revision: 2 }); return lifecycle; }
    }
};

const signedOperator = require('./helpers/signedBaselineOperator');
const service = require('../src/service/publication/defaultCmsPublicationBaselineService');
const request = { tenant: 'default', authData: { principalId: 'platform-service', tokenType: 'service' },
    baseline: { requestedBy: 'admin', correlationId: 'axis-baseline-1',
        mediaCodes: ['product-extra-media', '../rejected-media-code'] } };

(async () => {
    await signedOperator(request);
    const initiated = await service.initiate('axis', request);
    assert.strictEqual(initiated.releaseCode, 'axis:axisBaseline');
    assert.strictEqual(initiated.publication.state, 'PENDING_APPROVAL');
    assert.strictEqual(initiated.review.releaseChecksum, 'release-checksum');
    assert.strictEqual(initiated.review.publicationCode, 'cmsBaseline_axis_0_0_0');
    assert.strictEqual(initiated.review.validation.status, 'PASSED');
    assert.deepStrictEqual(operations.map(item => item[0]), ['install', 'create', 'validate', 'requestApproval']);
    assert.strictEqual(operations[1][1].rootType, 'site');
    assert.strictEqual(operations[1][1].rootCode, 'axisCmsSite');
    assert.deepStrictEqual(operations[1][1].mediaCodes, ['product-extra-media']);
    assert.strictEqual(operations[1][2].principalId, 'employee-id');
    assert.deepStrictEqual(operations[1][2].userGroups, ['nativeAuthorGroup']);
    assert(operations[1][2].permissions.includes('publish.lifecycle.create'));
    assert(operations[1][2].permissions.includes('publish.lifecycle.requestApproval'));
    assert(!operations.some(item => item[0] === 'approve' || item[0] === 'activate'),
        'baseline initiation must never approve or deploy Online');
    const replay = await service.initiate('axis', request);
    assert.strictEqual(replay.publication.state, 'PENDING_APPROVAL');
    assert.strictEqual(replay.publication.workflowRef, 'workflow-cmsBaseline_axis_0_0_0-2');
    assert.strictEqual(operations.filter(item => item[0] === 'install').length, 1);
    assert.strictEqual(operations.filter(item => item[0] === 'requestApproval').length, 1);
    lifecycle = Object.assign({}, lifecycle, { state: 'FAILED', revision: 3 });
    const retried = await service.initiate('axis', request);
    assert.strictEqual(retried.publication.state, 'PENDING_APPROVAL');
    assert.strictEqual(operations.filter(item => item[0] === 'retry').length, 1);
    assert.strictEqual(operations.filter(item => item[0] === 'requestApproval').length, 2);
    releaseStatus = 'UPDATE_AVAILABLE';
    lifecycle = Object.assign({}, lifecycle, { state: 'ONLINE', revision: 5, targetVersion: 'previous-online' });
    targetLineage = { status: 'CONSISTENT', manifest: { code: lifecycle.targetVersion } };
    const refresh = await service.initiate('axis', request);
    assert.strictEqual(refresh.publication.state, 'PENDING_APPROVAL');
    assert.strictEqual(operations.filter(item => item[0] === 'install').length, 2);
    assert.strictEqual(operations.filter(item => item[0] === 'validate').length, 2);
    assert.strictEqual(operations.filter(item => item[0] === 'requestApproval').length, 3);
    const status = await service.status('axis', request);
    assert.strictEqual(status.readiness, 'PUBLICATION_PENDING');
    assert.strictEqual(status.publicationDiagnostic.status, 'PUBLICATION_APPROVAL_PENDING');
    assert.strictEqual(status.publicationDependencyGraph.nodes.some(node => node.kind === 'PROCESS_WORKFLOW'), true);
    assert.strictEqual(status.publication.approvalDiagnostic.status, 'WAITING_REVIEWER');
    assert.strictEqual(status.publication.approvalTask.code, 'approval-task');
    assert.strictEqual(status.publication.approvalTask.queue, 'publication-reviewers');
    lifecycle = Object.assign({}, lifecycle, { state: 'FAILED', revision: 7, auditTrail: [
        { revision: 6, toState: 'VALIDATING' },
        { revision: 7, toState: 'FAILED', details: { failureCode: 'VALIDATION_FAILED' } }
    ] });
    const failed = await service.status('axis', request);
    assert.strictEqual(failed.publicationDiagnostic.status, 'PUBLICATION_FAILED');
    assert.strictEqual(failed.publicationDiagnostic.failureCode, 'VALIDATION_FAILED');
    lifecycle = Object.assign({}, lifecycle, { state: 'REJECTED', revision: 8, auditTrail: [
        { revision: 8, toState: 'REJECTED' }
    ] });
    const rejected = await service.status('axis', request);
    assert.strictEqual(rejected.publicationDiagnostic.status, 'PUBLICATION_APPROVAL_REJECTED');
    lifecycle = Object.assign({}, lifecycle, { state: 'ROLLED_BACK', revision: 9, targetVersion: 'axis-manifest-1',
        previousOnlineVersion: 'axis-manifest-0' });
    const rolledBack = await service.status('axis', request);
    assert.strictEqual(rolledBack.publicationDiagnostic.status, 'PUBLICATION_ROLLED_BACK');
    lifecycle = Object.assign({}, lifecycle, { state: 'WITHDRAWN', revision: 10, targetVersion: 'axis-manifest-1' });
    const withdrawn = await service.status('axis', request);
    assert.strictEqual(withdrawn.publicationDiagnostic.status, 'PUBLICATION_WITHDRAWN');
    lifecycle = Object.assign({}, lifecycle, { state: 'ONLINE', revision: 8, targetVersion: 'axis-manifest-1',
        previousOnlineVersion: 'axis-manifest-0' });
    targetLineageError = new NodicsError('TARGET_RECEIPT_MISSING', 'target evidence missing');
    const receiptMissing = await service.status('axis', request);
    assert.strictEqual(receiptMissing.publicationDiagnostic.status, 'ONLINE_EVIDENCE_UNAVAILABLE');
    assert.strictEqual(receiptMissing.readiness, 'BLOCKED');
    targetLineageError = undefined;
    const operationsBeforeHold = operations.length;
    for (const [evidence, expected] of [
        [undefined, 'ONLINE_EVIDENCE_UNAVAILABLE'],
        [{ status: 'MANIFEST_MISSING' }, 'ONLINE_PAYLOAD_UNAVAILABLE'],
        [{ status: 'PAYLOAD_UNAVAILABLE' }, 'ONLINE_PAYLOAD_UNAVAILABLE'],
        [{ status: 'RECEIPT_MISMATCH' }, 'ONLINE_EVIDENCE_CONFLICT'],
        [{ status: 'EVIDENCE_GAP' }, 'ONLINE_RECEIPT_MISSING'],
        [{ status: 'CONSISTENT', manifest: { code: 'another-route' } }, 'ONLINE_EVIDENCE_UNAVAILABLE']
    ]) {
        targetLineage = evidence;
        const blocked = await service.status('axis', request);
        assert.strictEqual(blocked.readiness, 'BLOCKED');
        assert.strictEqual(blocked.publicationDiagnostic.status, expected);
        assert.strictEqual((await service.initiate('axis', request)).readiness, 'BLOCKED');
        assert.strictEqual(operations.length, operationsBeforeHold);
    }
    targetLineage = { status: 'POINTER_DRIFT', drift: [{state:'DIFFERENT_MANIFEST'}], manifest: { code: 'axis-manifest-2' } };
    const pointerDrift = await service.status('axis', request);
    assert.strictEqual(pointerDrift.publicationDiagnostic.status, 'ONLINE_POINTER_STALE');
    assert.strictEqual(pointerDrift.readiness, 'BLOCKED');
    assert.match(pointerDrift.publicationDiagnostic.message, /different publication is active/);
    assert.strictEqual(pointerDrift.publicationDiagnostic.repair.available, false);
    targetLineage = { status: 'CONSISTENT', manifest: { code: 'axis-manifest-1' } };
    const online = await service.status('axis', request);
    assert.strictEqual(online.publicationDiagnostic.status, 'PUBLICATION_ONLINE');
    lifecycle = undefined;
    releaseStatus = 'RUNNING';
    const importing = await service.status('axis', request);
    assert.strictEqual(importing.readiness, 'IMPORTING');
    assert.strictEqual(importing.releaseStatus, 'RUNNING');
    assert.strictEqual(importing.publicationDiagnostic.status, 'STAGED_SOURCE_IMPORTING');
    releaseStatus = 'CURRENT';
    const missingPublication = await service.status('axis', request);
    assert.strictEqual(missingPublication.publicationDiagnostic.status, 'PUBLICATION_NOT_CREATED');
    releaseVersion = '9.9.9';
    const invalidRelease = await service.status('axis', request);
    assert.strictEqual(invalidRelease.readiness, 'BLOCKED');
    assert.strictEqual(invalidRelease.releaseStatus, 'INVALID_RELEASE');
    assert.strictEqual(invalidRelease.publicationDiagnostic.status, 'STAGED_SOURCE_INVALID_RELEASE');
    releaseVersion = '0.0.0';
    lifecycle = { code: 'cmsBaseline_axis_0_0_0', state: 'PENDING_APPROVAL', revision: 2,
        workflowRef: 'workflow-cmsBaseline_axis_0_0_0-2', sourceVersion: '0' };
    const retained = JSON.stringify(lifecycle);
    const repairRequest = { ...request, baseline: { requestedBy: 'admin', approvalRepairBinding: {
        source: 'PUBLICATION_APPROVAL', publicationCode: lifecycle.code, publicationRevision: 2,
        workflowRef: lifecycle.workflowRef } } };
    await signedOperator(repairRequest, 'reconcileApproval');
    let diagnosticStatus = 'TASK_REFERENCE_MISSING';
    SERVICE.DefaultCmsPublicationWorkflowService.diagnoseApproval = async value => ({ data: { source: 'PUBLICATION_APPROVAL',
        status: diagnosticStatus, publicationCode: value.code, publicationRevision: value.revision, workflowRef: value.workflowRef } });
    SERVICE.DefaultPublicationLifecycleService.requestApproval = async input => {
        operations.push(['recoverApproval', input.publicationCode, input.expectedRevision]);
        diagnosticStatus = 'WAITING_REVIEWER';
        return lifecycle;
    };
    operations = [];
    const diagnose = SERVICE.DefaultCmsPublicationWorkflowService.diagnoseApproval;
    for (const mismatch of [{workflowRef:'another'}, {publicationRevision:12}, {publicationCode:'another'},
        {source:'other'}, {status:'DECISION_CALLBACK_PENDING'}, {status:'DECISION_EVIDENCE_MISSING'}]) {
        SERVICE.DefaultCmsPublicationWorkflowService.diagnoseApproval = async value =>
            ({ data: { ...(await diagnose(value)).data, ...mismatch } });
        await assert.rejects(service.reconcileApproval('axis', repairRequest), /not eligible/);
    }
    SERVICE.DefaultCmsPublicationWorkflowService.diagnoseApproval = async () => { throw new Error('private endpoint'); };
    const unavailable = await service.initiate('axis', await signedOperator({...repairRequest}));
    assert.strictEqual(unavailable.publication.approvalDiagnostic.status, 'PROVIDER_UNAVAILABLE');
    assert(!JSON.stringify(unavailable).includes('private endpoint'));
    await assert.rejects(service.reconcileApproval('axis', repairRequest), /not eligible/);
    assert.deepStrictEqual(operations, []);
    SERVICE.DefaultCmsPublicationWorkflowService.diagnoseApproval = diagnose;
    await service.reconcileApproval('axis', repairRequest);
    assert.deepStrictEqual(operations, [['recoverApproval', lifecycle.code, 2]]);
    assert.strictEqual(JSON.stringify(lifecycle), retained, 'Recovery preserves the retained publication');
    await service.reconcileApproval('axis', repairRequest);
    assert.strictEqual(operations.length, 1, 'An already actionable task is read-only');
    for (const status of ['PROVIDER_UNAVAILABLE', 'TASK_NOT_ACTIONABLE', 'TASK_ASSIGNEE_MISSING']) {
        diagnosticStatus = status;
        await assert.rejects(service.reconcileApproval('axis', repairRequest), /not eligible/);
    }
    diagnosticStatus = 'TASK_REFERENCE_MISSING';
    for (const binding of [undefined, { ...repairRequest.baseline.approvalRepairBinding, workflowRef: undefined },
        { ...repairRequest.baseline.approvalRepairBinding, publicationRevision: 1 },
        { ...repairRequest.baseline.approvalRepairBinding, publicationCode: 'foreign' },
        { ...repairRequest.baseline.approvalRepairBinding, workflowRef: 'foreign' }]) {
        const changed = await signedOperator({ ...repairRequest,
            baseline: { ...repairRequest.baseline, approvalRepairBinding: binding } }, 'reconcileApproval');
        await assert.rejects(service.reconcileApproval('axis', changed), /identity changed/);
    }
    lifecycle.state = 'ONLINE';
    await assert.rejects(service.reconcileApproval('axis', repairRequest), /identity changed/);
    lifecycle = undefined;
    await assert.rejects(service.reconcileApproval('axis', repairRequest), /identity changed/);
    assert.strictEqual(operations.length, 1, 'Rejected recovery never imports or mutates publication');
    publication.runtimeRole = 'ONLINE';
    await assert.rejects(service.reconcileApproval('axis', repairRequest), error => error.code === 'CMS_BASELINE_SOURCE_ROLE_INVALID');
    await assert.rejects(service.status('axis', request), error => error.code === 'CMS_BASELINE_SOURCE_ROLE_INVALID');
    console.log('CMS publication baseline service validated');
})().catch(error => { console.error(error); process.exit(1); });
