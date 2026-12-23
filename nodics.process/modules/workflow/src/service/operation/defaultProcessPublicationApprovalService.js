/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

const crypto = require('crypto');
const { isCompleteGeneratedFind } = require('../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils');
const fixedStartRequests = new WeakMap();
const employeeStartCredentials = new WeakMap();

/**
 * @module workflow/service/operation/DefaultProcessPublicationApprovalService
 * @description Starts the fixed CMS publication approval workflow from bounded service-authenticated context.
 * @layer service
 * @owner workflow
 * @override A later active module can extend DefaultProcessPublicationApprovalService through the service loader using the same artifact name.
 */
module.exports = {
    /**
     * Takes the employee proof only from the private fixed POST before the controller creates the business operation.
     * The native runtime authentication on the request stays independent. The captured credential never becomes a DTO field.
     */
    withPrivateStartInput: async function (request, proceed) {
        SERVICE.DefaultLoggerService.assertSensitiveRequest(request);
        const http = request.httpRequest;
        const body = http?.body;
        if (!body || typeof body !== 'object' || Array.isArray(body)) throw new CLASSES.NodicsError('ERR_PROCESS_00028');
        const supplied = Object.hasOwn(body, 'authToken');
        const proof = supplied ? body.authToken : undefined;
        delete body.authToken;
        let conflicting = false;
        for (const projection of [request.body, request.runtimeOperation, request.publicationApproval]) {
            if (projection && projection !== body && Object.hasOwn(projection, 'authToken')) {
                delete projection.authToken;
                conflicting = true;
            }
        }
        if (conflicting || Object.keys(http.headers || {}).some(key => key.toLowerCase() === 'accesstoken') ||
            (supplied && (typeof proof !== 'string' || proof.length > 32768 || !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(proof)))) {
            throw new CLASSES.NodicsError('ERR_PROCESS_00028');
        }
        if (supplied) employeeStartCredentials.set(request, proof);
        try {
            return await proceed();
        } finally {
            employeeStartCredentials.delete(request);
        }
    },
    /** Forbids creating a fixed CMS approval through generic, trigger or arbitrary service starts, even when an older version is selected. */
    assertFixedStart: function (command) {
        if (!fixedStartRequests.has(command)) throw new CLASSES.NodicsError('ERR_PROCESS_00028');
    },
    /** Checks whether this pinned CMS definition requires an original employee for a new instance. */
    requiresEmployeeStart: function (version) {
        return version?.definitionCode === this.approvalIdentity().definitionCode &&
            (version.policy?.actorPolicy !== undefined ||
                version.graph?.nodes?.some(node => node.type === 'TASK' && node.policy?.actorPolicy !== undefined) === true);
    },
    /** Confirms the fixed CMS review instance and its owner permission at continuation. */
    matchesEmployeeDecision: function (version, instance, actor) {
        const context = instance.context;
        return this.requiresEmployeeStart(version) && actor.permission === 'cms.publication.approve' &&
            instance.code === this.instanceCode(context.publicationCode, context.publicationRevision);
    },

    /** Requires the fixed private CMS path, signed Staged owner and live employee scope before Process persists a new governed start. */
    assertEmployeeStart: async function (command) {
        const request = fixedStartRequests.get(command);
        const refuse = () => { throw new CLASSES.NodicsError('ERR_PROCESS_00028'); };
        if (!request) return refuse();
        SERVICE.DefaultLoggerService.assertSensitiveRequest(request);
        const caller = SERVICE.DefaultServiceTokenService.requireRuntimePrincipal(request, 'cms');
        const context = command.runtimeOperation.context;
        const scope = caller.runtimeScope;
        const placements = SERVICE.DefaultDeploymentModuleOwnershipService.runtimeTopology().filter(placement =>
            placement.runtimeRole?.publication === 'STAGED' && placement.modules.includes('cms') && !placement.remoteModules.includes('cms') &&
            ['projectCode', 'environmentCode', 'serverCode', 'instanceCode'].every(key => placement[key] === scope[key]));
        const owned = SERVICE.DefaultDeploymentModuleOwnershipService.functionalModulePlacements('cms').some(owner =>
            owner.publication === 'STAGED' && owner.environment === scope.environmentCode && owner.server === scope.serverCode);
        if (caller.principalType !== 'service' || caller.isSystem || placements.length !== 1 || !owned ||
            request.tenant !== context.tenantCode || !context.requestedBy || !context.enterpriseCode) return refuse();
        const proof = employeeStartCredentials.get(request);
        if (!proof) return refuse();
        const verified = await SERVICE.DefaultAuthorizationProviderService.authorizeToken({authToken: proof});
        const employee = verified?.code === 'SUC_SYS_00000' && verified.result;
        if (!employee || employee.tokenType !== 'access' || employee.principalType !== 'human' || employee.isSystem ||
            employee.serviceId || employee.runtimeScope || employee.tenant !== request.tenant ||
            employee.entCode !== context.enterpriseCode || employee.loginId !== context.requestedBy) return refuse();
    },
    /** Builds a deterministic instance identity so response loss and retries cannot create duplicate approvals. */
    instanceCode: function (publicationCode, publicationRevision) {
        return 'cmsPublicationApproval-' + crypto.createHash('sha256')
            .update(publicationCode + ':' + String(publicationRevision)).digest('hex').slice(0, 24);
    },
    /** Resolves the publication approval diagnostic input without mutating Process runtime state. */
    diagnosticInput: function (request) {
        let input = request.publicationApprovalDiagnostic || request.publicationApproval || request.runtimeOperation || {};
        let workflowRef = input.workflowRef && String(input.workflowRef);
        let publicationCode = input.publicationCode && String(input.publicationCode);
        let publicationRevision = input.publicationRevision !== undefined ? Number(input.publicationRevision) : undefined;
        if (workflowRef && !/^cmsPublicationApproval-[A-Fa-f0-9]{24}$/.test(workflowRef)) {
            throw new CLASSES.NodicsError('ERR_PROCESS_00001', 'Publication approval workflow reference is invalid');
        }
        if (!workflowRef) {
            if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(publicationCode || '') ||
                !Number.isInteger(publicationRevision)) {
                throw new CLASSES.NodicsError('ERR_PROCESS_00001', 'Publication approval diagnostic request is invalid');
            }
            workflowRef = this.instanceCode(publicationCode, publicationRevision);
        }
        return { workflowRef: workflowRef, publicationCode: publicationCode, publicationRevision: publicationRevision };
    },
    /** Builds a stable operator-facing diagnostic payload for publication approval readiness. */
    diagnostic: function (status, input, instance, task, details) {
        details = details || {};
        let taskStatus = task && task.status ? String(task.status) : undefined;
        let assignee = task && task.assignee ? String(task.assignee) : undefined;
        let queue = task && (task.queue || task.candidateGroup || task.assignment)
            ? String(task.queue || task.candidateGroup || task.assignment) : undefined;
        let messages = {
            APPROVED: 'Publication approval is complete.',
            REJECTED: 'Publication approval was rejected.',
            WORKFLOW_DEFINITION_MISSING: 'The CMS publication approval workflow definition is not installed.',
            WORKFLOW_INSTANCE_MISSING: 'The publication approval workflow instance is missing.',
            TASK_REFERENCE_MISSING: 'Publication is pending approval, but no actionable Process task reference is available.',
            TASK_ASSIGNEE_MISSING: 'Publication approval task exists but has no assignee or review queue evidence.',
            TASK_NOT_ACTIONABLE: 'Publication approval workflow exists, but the known task is not open for decision.',
            DECISION_CALLBACK_PENDING: 'The reviewer decision is recorded, but the publication callback has not completed.',
            DECISION_EVIDENCE_MISSING: 'The workflow has no verifiable completed reviewer decision.',
            WAITING_REVIEWER: 'Publication is waiting for reviewer decision.'
        };
        let actions = {
            APPROVED: 'Monitor Online publication',
            REJECTED: 'Resubmit publication approval',
            WORKFLOW_DEFINITION_MISSING: 'Install CMS publication approval workflow definition',
            WORKFLOW_INSTANCE_MISSING: 'Reconcile publication approval workflow instance',
            TASK_REFERENCE_MISSING: 'Reconcile publication approval task',
            TASK_ASSIGNEE_MISSING: 'Assign approval task',
            TASK_NOT_ACTIONABLE: 'Review Process workflow state',
            DECISION_CALLBACK_PENDING: 'Inspect the original Process callback and retry its recorded failure',
            DECISION_EVIDENCE_MISSING: 'Inspect the original Process task evidence',
            WAITING_REVIEWER: 'Review approval queue'
        };
        let disabled = {
            APPROVED: 'The governed Process approval has completed.',
            REJECTED: 'The governed Process approval was rejected; resubmit after correcting the source publication.',
            WORKFLOW_DEFINITION_MISSING: 'The owning Process workflow definition must be installed before approval can continue.',
            WORKFLOW_INSTANCE_MISSING: 'The owning Process workflow instance must be recreated or reconciled before approval can continue.',
            TASK_REFERENCE_MISSING: 'The publication has no actionable Process task reference; reconcile approval before continuing.',
            TASK_ASSIGNEE_MISSING: 'The Process task needs assignee or queue evidence before Axis can present a decision path.',
            TASK_NOT_ACTIONABLE: 'The Process task is not currently open, claimed, or escalated for decision.',
            DECISION_CALLBACK_PENDING: 'Do not create another approval task or claim Online publication before the callback is acknowledged.',
            DECISION_EVIDENCE_MISSING: 'A completed instance alone does not prove approval or rejection.',
            WAITING_REVIEWER: 'The publication is waiting for a governed Process reviewer decision.'
        };
        return {
            source: 'PUBLICATION_APPROVAL',
            status: status,
            publicationCode: input.publicationCode,
            publicationRevision: input.publicationRevision,
            publicationState: details.publicationState,
            workflowRef: input.workflowRef,
            instanceStatus: instance && instance.status ? String(instance.status) : undefined,
            taskCode: task && task.code ? String(task.code) : undefined,
            taskStatus: taskStatus,
            assignee: assignee,
            queue: queue,
            message: messages[status] || 'Publication approval diagnostic is unavailable.',
            suggestedAction: actions[status] || 'Refresh publication approval readiness',
            disabledReason: disabled[status] || 'Process approval evidence is unavailable.',
            owner: 'PROCESS'
        };
    },
    /** Diagnoses an existing publication approval instance and task without repairing or installing anything. */
    diagnose: async function (request) {
        let input = this.diagnosticInput(request);
        const definition = await this.currentDefinition(request);
        if (!definition) return { code: 'SUC_PROCESS_00008',
            data: this.diagnostic('WORKFLOW_DEFINITION_MISSING', input) };
        const instance = await this.approvalRecord(request, SERVICE.DefaultProcessInstanceService, { code: input.workflowRef });
        if (!instance) return { code: 'SUC_PROCESS_00008',
            data: this.diagnostic('TASK_REFERENCE_MISSING', input) };
        const context = instance.context || {};
        if (instance.definitionCode !== this.approvalIdentity().definitionCode ||
            this.instanceCode(context.publicationCode, context.publicationRevision) !== input.workflowRef ||
            input.publicationCode !== undefined && input.publicationCode !== context.publicationCode ||
            input.publicationRevision !== undefined && input.publicationRevision !== context.publicationRevision)
            throw new CLASSES.NodicsError('ERR_PROCESS_00001', 'Publication approval diagnostic identity does not match its workflow');
        input.publicationCode = context.publicationCode;
        input.publicationRevision = context.publicationRevision;
        const task = await this.approvalRecord(request, SERVICE.DefaultProcessTaskService, { instanceCode: instance.code });
        const completedDecision = task?.status === 'COMPLETED' && typeof task.decision?.approved === 'boolean';
        if (['COMPLETED', 'APPROVED', 'REJECTED'].includes(String(instance.status || '').toUpperCase())) {
            const status = completedDecision ? (task.decision.approved ? 'APPROVED' : 'REJECTED') : 'DECISION_EVIDENCE_MISSING';
            return { code: 'SUC_PROCESS_00008', data: this.diagnostic(status, input, instance, task) };
        }
        if (task?.status === 'COMPLETED') return { code: 'SUC_PROCESS_00008',
            data: this.diagnostic(completedDecision ? 'DECISION_CALLBACK_PENDING' : 'DECISION_EVIDENCE_MISSING', input, instance, task) };
        if (!task) return { code: 'SUC_PROCESS_00008',
            data: this.diagnostic('TASK_REFERENCE_MISSING', input, instance) };
        if (!['OPEN', 'CLAIMED', 'ESCALATED'].includes(String(task.status || ''))) {
            return { code: 'SUC_PROCESS_00008', data: this.diagnostic('TASK_NOT_ACTIONABLE', input, instance, task) };
        }
        if (task.requiresAssignee === true && !task.assignee && !task.queue && !task.candidateGroup && !task.assignment) {
            return { code: 'SUC_PROCESS_00008', data: this.diagnostic('TASK_ASSIGNEE_MISSING', input, instance, task) };
        }
        return { code: 'SUC_PROCESS_00008', data: this.diagnostic('WAITING_REVIEWER', input, instance, task) };
    },
    /** Confirm a single fixed-review owner read. Unavailable, foreign or ambiguous results never prove absence. */
    approvalRecord: async function (request, service, query) {
        const result = await service.get({ tenant: request.tenant, authData: request.authData, query,
            options: { recursive: false, skipItemCache: true }, searchOptions: { pageSize: 2, pageNumber: 1 } });
        if (!isCompleteGeneratedFind(result, 1)) throw new CLASSES.NodicsError('ERR_PROCESS_00028');
        const row = result.result[0];
        if (row && (row.active === false || (row.tenant !== undefined && row.tenant !== request.tenant) ||
            Object.keys(query).some(key => row[key] !== query[key]))) throw new CLASSES.NodicsError('ERR_PROCESS_00028');
        return row;
    },
    /** Bind discovery and first use to the same fixed review without pinning its manifest version. */
    approvalIdentity: function () {
        return { definitionCode: 'cmsPublicationApproval', releaseCode: 'cms:cmsPublicationApproval' };
    },
    /** Reads only the fixed CMS definition. */
    currentDefinition: function (request) {
        return this.approvalRecord(request, SERVICE.DefaultProcessDefinitionService, { code: this.approvalIdentity().definitionCode });
    },
    /** Ensures the framework-owned approval definition through the governed nImport contribution installer. */
    ensureDefinition: async function (request) {
        let definition = await this.currentDefinition(request);
        if (definition) return definition;
        const { releaseCode } = this.approvalIdentity();
        let catalogue = await SERVICE.DefaultDataReleaseService.getCatalogue({ tenant: request.tenant,
            authData: request.authData, dataType: 'init' });
        let releases = catalogue && Array.isArray(catalogue.data) ?
            catalogue.data.filter(release => release.releaseCode === releaseCode) : [];
        if (releases.length !== 1 || typeof releases[0].version !== 'string' || !releases[0].version) {
            throw new CLASSES.NodicsError('ERR_PROCESS_00002', 'CMS publication approval release is unavailable');
        }
        await SERVICE.DefaultDataReleaseService.execute({ tenant: request.tenant, authData: request.authData,
            releaseRequest: { dataType: 'init', releaseCodes: [releaseCode],
                expectedReleases: { [releaseCode]: releases[0].version } } });
        definition = await this.currentDefinition(request);
        if (!definition) throw new CLASSES.NodicsError('ERR_PROCESS_00002', 'CMS publication approval definition installation failed');
        return definition;
    },
    /** Repairs only a missing human task for an existing waiting publication instance. */
    repairWaitingTask: async function (request, instance) {
        let lifecycle = SERVICE.DefaultProcessRuntimeLifecycleService;
        // The fixed approval has one human task. A closed task still belongs to this decision.
        const existingTask = await this.approvalRecord(request, SERVICE.DefaultProcessTaskService, { instanceCode: instance.code });
        if (existingTask || instance.status !== 'WAITING' || !instance.currentNode) return existingTask;
        let version = await lifecycle.requireVersion(request, instance.definitionCode, instance.version);
        let node = lifecycle.findNode(version.graph || {}, instance.currentNode);
        if (!node || node.type !== 'TASK') {
            throw new CLASSES.NodicsError('ERR_PROCESS_00013', 'Waiting publication instance is not positioned at a human task');
        }
        return lifecycle.createTaskForNode(request, instance, node, {
            taskCode: (instance.code + '-' + node.code).slice(0, 128)
        }, version);
    },
    /** Starts or returns the existing approval instance for one immutable publication request. */
    start: async function (request) {
        let input = request.publicationApproval || request.runtimeOperation || {};
        if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(input.publicationCode || '') ||
            !Number.isInteger(Number(input.publicationRevision)) || !input.sourceVersion || !input.correlationId) {
            throw new CLASSES.NodicsError('ERR_PROCESS_00001', 'Publication approval request is invalid');
        }
        let instanceCode = this.instanceCode(input.publicationCode, Number(input.publicationRevision));
        const existing = await this.approvalRecord(request, SERVICE.DefaultProcessInstanceService, { code: instanceCode });
        let context = {
            publicationCode: input.publicationCode,
            publicationRevision: Number(input.publicationRevision),
            sourceVersion: String(input.sourceVersion),
            tenantCode: input.tenantCode && String(input.tenantCode),
            enterpriseCode: input.enterpriseCode && String(input.enterpriseCode),
            environmentCode: input.environmentCode && String(input.environmentCode),
            profileCode: input.profileCode && String(input.profileCode),
            siteCode: input.siteCode && String(input.siteCode),
            catalogCode: input.catalogCode && String(input.catalogCode),
            requestedBy: input.requestedBy && String(input.requestedBy),
            correlationId: String(input.correlationId)
        };
        Object.keys(context).forEach(key => context[key] === undefined && delete context[key]);
        if (Buffer.byteLength(JSON.stringify(context), 'utf8') > 65536) {
            throw new CLASSES.NodicsError('ERR_PROCESS_00001', 'Publication approval context exceeds the allowed boundary');
        }
        const lifecycle = SERVICE.DefaultProcessRuntimeLifecycleService;
        const command = Object.assign({}, request, {
            runtimeOperation: { definitionCode: this.approvalIdentity().definitionCode, instanceCode: instanceCode,
                name: 'CMS Publication ' + input.publicationCode, context: context }
        });
        fixedStartRequests.set(command, request);
        try {
            if (existing) {
                if (existing.definitionCode !== this.approvalIdentity().definitionCode || !Number.isSafeInteger(existing.version) || existing.version < 1 ||
                    existing.context?.publicationCode !== context.publicationCode ||
                    existing.context?.publicationRevision !== context.publicationRevision ||
                    (existing.context.sourceVersion !== undefined && existing.context.sourceVersion !== context.sourceVersion) ||
                    (existing.context.tenantCode !== undefined && existing.context.tenantCode !== context.tenantCode) ||
                    (existing.context.enterpriseCode !== undefined && existing.context.enterpriseCode !== context.enterpriseCode))
                    throw new CLASSES.NodicsError('ERR_PROCESS_00028');
                const pinned = await lifecycle.requireVersion(request, existing.definitionCode, existing.version);
                if (!pinned || pinned.definitionCode !== existing.definitionCode || pinned.version !== existing.version)
                    throw new CLASSES.NodicsError('ERR_PROCESS_00028');
                if (this.requiresEmployeeStart(pinned)) {
                    if (existing.context.sourceVersion !== context.sourceVersion || existing.context.tenantCode !== context.tenantCode ||
                        existing.context.enterpriseCode !== context.enterpriseCode || existing.context.requestedBy !== context.requestedBy)
                        throw new CLASSES.NodicsError('ERR_PROCESS_00028');
                    await this.assertEmployeeStart(command);
                }
                const task = await this.repairWaitingTask(request, existing);
                return { code: 'SUC_PROCESS_00007', data: {instance: existing, task, replay: true} };
            }
            const definition = await this.currentDefinition(request);
            if (!definition) {
                // Prove the native signer's scope before the first possible nImport write.
                await this.assertEmployeeStart(command);
                await this.ensureDefinition(request);
            } else if (employeeStartCredentials.has(request)) {
                await this.assertEmployeeStart(command);
            }
            return await lifecycle.startInstance(command);
        } finally {
            fixedStartRequests.delete(command);
        }
    }
};
