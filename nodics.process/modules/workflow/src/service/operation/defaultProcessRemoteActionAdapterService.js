/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/** @module workflow/service/DefaultProcessRemoteActionAdapterService @description Dispatches allowed actions using scoped runtime identity and a single-claim execution in the existing Process instance. @layer service @owner workflow @override Select connections and bounded timeouts; preserve authoritative execution, tenant scope and claim atomicity. */
const { isAcknowledgedModuleResponse } = require('../../../../../../nodics.foundation/modules/nService/src/utils/utils');
const { isConfirmedGeneratedRevisionUpdate } = require("../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils");

module.exports = {
    /** Returns the existing remote action policy. */
    getPolicy: function () {
        return (CONFIG.get('process') || {}).remoteActions || {};
    },

    /** Retains generated-model tenant and actor boundaries. */
    serviceRequest: function (request, additions) {
        if (additions?.model && SERVICE.DefaultProcessRuntimeLifecycleService?.serviceRequest)
            return SERVICE.DefaultProcessRuntimeLifecycleService.serviceRequest(request, additions);
        return Object.assign(
            { tenant: request.tenant, authData: request.authData, options: { recursive: false } },
            additions,
        );
    },

    /** Requires exactly one changed instance using the database owner's adapter normalization. */
    requireChanged: function (result) {
        if (!isConfirmedGeneratedRevisionUpdate(result)) {
            throw new CLASSES.NodicsError(
                'ERR_PROCESS_00019',
                'Process action execution changed or was already claimed',
            );
        }
    },

    /** Revalidates the current service credential without re-admitting an already-running workflow. */
    runtimeAuthorization: async function (request, execution) {
        const token = NODICS.getInternalAuthToken(request.tenant);
        if (!token)
            throw new CLASSES.NodicsError(
                'ERR_PROCESS_00019',
                'Remote process action runtime authentication is unavailable',
            );
        const verified = await SERVICE.DefaultAuthorizationProviderService.authorizeToken({
            authToken: token,
        });
        const auth = SERVICE.DefaultServiceTokenService.requireRuntimePrincipal(
            { tenant: request.tenant, authData: verified && verified.result },
            'workflow',
        );
        const callerEnterprise = request.authData && request.authData.entCode;
        const crossEnterprise = callerEnterprise && callerEnterprise !== auth.entCode;
        const contextEnterprise = execution && execution.instance &&
            execution.instance.context && execution.instance.context.enterpriseCode;
        let delegation;
        if (crossEnterprise && contextEnterprise === callerEnterprise) {
            delegation = await SERVICE.DefaultProcessRuntimeLifecycleService.workflowDelegation(
                request, 'remoteActionEnterprises', callerEnterprise);
        }
        if (
            auth.runtimeInstanceId !== SERVICE.DefaultModuleRegistrationAgentService.getInstanceId() ||
            auth.runtimeScope.projectCode !== NODICS.getEnvironmentName() ||
            auth.runtimeScope.environmentCode !== NODICS.getSelectedEnvironmentName() ||
            auth.runtimeScope.serverCode !== NODICS.getServerName() ||
            (!callerEnterprise || (crossEnterprise && !delegation))
        ) {
            throw new CLASSES.NodicsError(
                'ERR_PROCESS_00019',
                'Process runtime credential belongs to another deployment or enterprise',
            );
        }
        return { token, auth, enterpriseApproval: delegation?.proof, delegation, callerEnterprise };
    },

    /** Persists the exact published action and completed task decision before sending an opaque callback handle. */
    begin: async function (request, execution, declaration, auth, approvals = {}) {
        const lifecycle = SERVICE.DefaultProcessRuntimeLifecycleService;
        const instance = await lifecycle.requireInstance(
            request,
            execution && execution.instance && execution.instance.code,
        );
        const version = await lifecycle.requireVersion(request, instance.definitionCode, instance.version);
        const node = lifecycle.findNode(
            version.graph || {},
            execution && execution.node && execution.node.code,
        );
        const key = SERVICE.DefaultProcessActionAdapterRegistryService.actionKey(node && node.action);
        const registry = SERVICE.DefaultProcessActionAdapterRegistryService;
        const allowed = approvals.scheduledTarget ? registry.scheduledAction(node?.action, approvals.deployed) : approvals.reviewerTarget
            ? registry.publicationDecisionAction(node?.action, approvals.deployed) || registry.businessDecisionAction(node?.action, approvals.deployed)
            : approvals.action
            ? registry.approvedRemoteAction(node?.action, approvals.action)
            : approvals.deployed
                ? registry.findDeployedAction(node?.action, approvals.deployed)
                : registry.findAllowedAction(node?.action);
        if (
            !['RUNNING', 'WAITING'].includes(instance.status) ||
            !node ||
            node.type !== 'ACTION' ||
            !allowed ||
            !allowed.remote ||
            key !== declaration.actionKey ||
            allowed.remote.moduleName !== declaration.moduleName ||
            allowed.remote.target !== declaration.target ||
            allowed.remote.apiName !== declaration.apiName ||
            (approvals.enterprise && instance.context?.enterpriseCode !== approvals.callerEnterprise) ||
            !require("node:util").isDeepStrictEqual(allowed.remote.targetAuthority, declaration.targetAuthority)
        ) {
            throw new CLASSES.NodicsError(
                'ERR_PROCESS_00019',
                'Published Process action execution is unavailable',
            );
        }
        if (approvals.reviewerTarget)
            execution = allowed.remote.reviewedOwnerRecord === true
                ? await registry.reviewedBusinessDecision(request, { instance, version, node }, allowed)
                : await registry.reviewedPublicationDecision(request, { instance, version, node }, allowed);
        if (instance.scheduledFiring)
            execution = await SERVICE.DefaultProcessScheduledActionService.current(request, { instance, version, node }, allowed);
        const previous = instance.activeRemoteAction;
        if (
            previous &&
            (['READY', 'CLAIMED'].includes(previous.status) ||
                (previous.journaled === true &&
                    previous.actionKey === key &&
                    ['FAILED', 'COMPLETED'].includes(previous.status)))
        ) {
            throw new CLASSES.NodicsError(
                'ERR_PROCESS_00019',
                'A Process remote action is already in flight or requires owner reconciliation',
            );
        }
        let decision = execution.decision || (execution.body && execution.body.decision) || {};
        let task;
        if (declaration.requiresCompletedTask) {
            const query =
                execution.completedTask && execution.completedTask.code
                    ? { code: execution.completedTask.code, instanceCode: instance.code, status: 'COMPLETED' }
                    : previous && previous.nodeCode === node.code && previous.taskCode
                    ? { code: previous.taskCode, instanceCode: instance.code, status: 'COMPLETED' }
                    : { instanceCode: instance.code, nodeCode: instance.currentNode, status: 'COMPLETED' };
            task = await lifecycle.readOwnedStartRecord(request, lifecycle.taskService(), query, true);
            if (!task || !task.completedAt || !task.completedBy || (approvals.reviewerTarget &&
                (task.completedBy !== execution.completedTask.completedBy || task.code !== execution.completedTask.code ||
                    !require('node:util').isDeepStrictEqual(task.decision, execution.decision)))) {
                throw new CLASSES.NodicsError(
                    'ERR_PROCESS_00019',
                    'Remote decision requires an authoritative completed Process task',
                );
            }
            // Never let a caller's callback body replace the persisted task decision.
            decision = task.decision || {};
        }
        const lifetime = this.getPolicy().maximumExecutionAgeMs;
        const age = typeof lifetime === 'string' && lifetime.trim() ? Number(lifetime) : lifetime;
        const expiresAt = Number.isSafeInteger(age) ? Date.now() + age : NaN;
        if (age <= 0 || !Number.isSafeInteger(expiresAt))
            throw new CLASSES.NodicsError('ERR_PROCESS_00019', 'Process action lifetime is invalid');
        const active = {
            code: require('node:crypto').randomUUID(),
            status: 'READY',
            nodeCode: node.code,
            actionKey: key,
            moduleName: declaration.moduleName,
            taskCode: task && task.code,
            context: instance.context || {},
            decision: decision,
            actor: (task && task.completedBy) || lifecycle.getActor(request),
            runtimeInstanceId: auth.runtimeInstanceId,
            runtimeScope: auth.runtimeScope,
            enterpriseCode: auth.entCode,
            expiresAt,
            journaled: Boolean(instance.scheduledFiring) || allowed.remote.recordAttempts === true,
        };
        if (approvals.delegation) {
            const { code, revision } = approvals.delegation.control;
            active.enterpriseDelegation = { enterpriseCode: approvals.callerEnterprise, code, revision,
                participationRevision: approvals.delegation.local?.revision ?? 0 };
        }
        if (approvals.reviewerTarget && allowed.remote.reviewedOwnerRecord === true) {
            active.reviewerSession = execution.reviewerSession;
            active.reviewedSubject = { tenant: request.tenant, enterpriseCode: execution.context.enterpriseCode,
                taskCode: task.code, actor: task.completedBy, definitionChecksum: version.checksum,
                contributionChecksum: version.contributionChecksum };
        }
        if (instance.scheduledFiring) {
            active.scheduledTargetAuthority = structuredClone(instance.scheduledFiring.action.receiver);
            active.actor = execution.actor;
        }
        if (approvals.reviewerTarget) active.reviewerTargetAuthority = structuredClone(approvals.reviewerTarget);
        if (approvals.action) active.governedTargetAuthority = structuredClone(declaration.targetAuthority);
        if (approvals.deployed && !approvals.action) active.deployedActionApproval = true;
        await this.assertCurrentApprovals(request, approvals);
        const query = {
            code: instance.code,
            status: instance.status,
            'activeRemoteAction.code': previous ? previous.code : { $exists: false },
        };
        this.requireChanged(
            await lifecycle.instanceService().update(
                this.serviceRequest(request, {
                    query: query,
                    model: { $set: { activeRemoteAction: active } },
                }),
            ),
        );
        if (active.journaled) {
            await SERVICE.DefaultProcessActionAttemptService.begin(request, instance, active);
        }
        return { instance: instance, active: active };
    },

    /** Rechecks the original private approvals before handle creation or dispatch. */
    assertCurrentApprovals: async function (request, approvals) {
        const owner = SERVICE.DefaultRuntimeReceiverApprovalService;
        if (approvals.action)
            await owner.assertCurrent(approvals.action, request, 'workflow', 'additionalActionAdapters');
        if (approvals.scheduledRestrictions)
            await owner.assertCurrent(approvals.scheduledRestrictions, request, 'workflow', 'additionalActionAdapters');
        if (approvals.reviewerRestrictions)
            await owner.assertCurrent(approvals.reviewerRestrictions, request, 'workflow', 'additionalActionAdapters');
        if (approvals.deployed)
            await owner.assertCurrent(approvals.deployed, request, 'workflow', 'deployedActionAdapters');
        if (approvals.enterprise) {
            if (approvals.delegation?.proof !== approvals.enterprise ||
                request.authData?.entCode !== approvals.callerEnterprise)
                throw new CLASSES.NodicsError('ERR_PROCESS_00019', 'Process business enterprise is no longer selected');
            await approvals.delegation.verify();
        }
    },

    /** Sends one authenticated callback; success and failure retire its handle before a governed retry. */
    execute: async function (request, execution, declaration, actionApproval, deployedApproval, reviewerRestrictions, scheduledRestrictions) {
        const policy = this.getPolicy();
        if (!declaration?.apiName) {
            throw new CLASSES.NodicsError('ERR_PROCESS_00019', 'Remote process action target is unavailable');
        }
        const targets = policy.targets || {};
        const target = SERVICE.DefaultProcessActionAdapterRegistryService.resolveRemoteTarget(
            declaration, !actionApproval && Object.hasOwn(targets, declaration.target) ? targets[declaration.target] : {});
        const authorization = await this.runtimeAuthorization(request, execution);
        if (actionApproval) {
            SERVICE.DefaultServiceTokenService.requireRuntimePrincipal(
                { tenant: request.tenant, authData: authorization.auth }, declaration.callerModule || declaration.moduleName);
        }
        const approvals = { action: actionApproval, deployed: deployedApproval, enterprise: authorization.enterpriseApproval,
            delegation: authorization.delegation, callerEnterprise: authorization.callerEnterprise };
        if (scheduledRestrictions) {
            if (actionApproval || deployedApproval?.entries?.length !== 0 || !target.targetAuthority.server ||
                !target.targetAuthority.environment || !require('node:util').isDeepStrictEqual(target.targetAuthority,
                    execution.instance.scheduledFiring?.action.receiver))
                throw new CLASSES.NodicsError('ERR_PROCESS_00019', 'Scheduled receiver is unavailable');
            approvals.scheduledTarget = target.targetAuthority;
            approvals.scheduledRestrictions = scheduledRestrictions;
        }
        if (reviewerRestrictions) {
            approvals.reviewerRestrictions = reviewerRestrictions;
            if (actionApproval || deployedApproval?.entries?.length !== 0 || !target.targetAuthority.server ||
                !target.targetAuthority.environment || (declaration.reviewedOwnerRecord === true
                    ? !['STAGED', 'OPERATIONAL'].includes(target.targetAuthority.publication)
                    : target.targetAuthority.publication !== 'STAGED'))
                throw new CLASSES.NodicsError('ERR_PROCESS_00019', 'Publication reviewer receiver is unavailable');
            approvals.reviewerTarget = target.targetAuthority;
        }
        const started = await this.begin(request, execution, declaration, authorization.auth, approvals);
        const handle = started.active;
        let status = 'FAILED';
        try {
            await this.assertCurrentApprovals(request, approvals);
            const response = await SERVICE.DefaultModuleService.invokeModule({
                moduleName: declaration.moduleName,
                connectionName: target.connectionName,
                connectionType: target.connectionType || policy.connectionType,
                targetAuthority: target.targetAuthority,
                local: false, tenant: request.tenant, followRedirects: false, secureTransport: { required: true },
                methodName: 'POST',
                apiName: declaration.apiName,
                header: {
                    Authorization: 'Bearer ' + authorization.token,
                    tenant: request.tenant,
                    'x-enterprise-code': authorization.auth.entCode,
                },
                timeoutMs: target.timeoutMs === undefined ? policy.timeoutMs : target.timeoutMs,
                maxAttempts: 1,
                requestBody: { instanceCode: started.instance.code, executionCode: handle.code },
            });
            // A one-use claim proves admission only. Keep an uncertain owner reply on the failed attempt.
            if (!isAcknowledgedModuleResponse(response))
                throw new CLASSES.NodicsError('ERR_PROCESS_00019', 'Remote action was not acknowledged');
            const result = Object.hasOwn(response, 'result') ? response.result :
                Object.hasOwn(response, 'data') ? response.data : response;
            if (!isAcknowledgedModuleResponse(result)) {
                throw new CLASSES.NodicsError('ERR_PROCESS_00019', 'Remote action outcome was not confirmed');
            }
            const current = await SERVICE.DefaultProcessRuntimeLifecycleService.requireInstance(
                request,
                started.instance.code,
            );
            if (
                !current.activeRemoteAction ||
                current.activeRemoteAction.code !== handle.code ||
                current.activeRemoteAction.status !== 'CLAIMED'
            ) {
                throw new CLASSES.NodicsError(
                    'ERR_PROCESS_00019',
                    'Remote domain did not claim the Process execution',
                );
            }
            status = 'COMPLETED';
            return result;
        } finally {
            this.requireChanged(
                await SERVICE.DefaultProcessInstanceService.update(
                    this.serviceRequest(request, {
                        query: { code: started.instance.code, 'activeRemoteAction.code': handle.code },
                        model: { $set: { 'activeRemoteAction.status': status },
                            ...(handle.reviewerSession ? { $unset: { 'activeRemoteAction.reviewerSession': '' } } : {}) },
                    }),
                ),
            );
            if (handle.journaled) {
                await SERVICE.DefaultProcessActionAttemptService.advance(
                    request,
                    handle,
                    status === 'COMPLETED' ? ['CLAIMED'] : ['READY', 'CLAIMED'],
                    status,
                );
            }
        }
    },

    /** Atomically grants the target runtime one use of the currently executing action, returning only Process-owned context. */
    claim: async function (request) {
        const body = request.runtimeOperation || (request.httpRequest && request.httpRequest.body) || {};
        const instance = await SERVICE.DefaultProcessRuntimeLifecycleService.requireInstance(
            request,
            request.instanceCode,
        );
        const active = instance.activeRemoteAction;
        if (
            !active ||
            !['RUNNING', 'WAITING'].includes(instance.status) ||
            active.status !== 'READY' ||
            active.code !== body.executionCode ||
            active.actionKey !== body.actionKey ||
            active.runtimeInstanceId !== body.sourceRuntimeInstanceId ||
            !Number.isSafeInteger(active.expiresAt) || active.expiresAt <= Date.now()
        ) {
            throw new CLASSES.NodicsError(
                'ERR_PROCESS_00019',
                'Process action execution is unavailable, expired or already claimed',
            );
        }
        const auth = SERVICE.DefaultServiceTokenService.requireRuntimePrincipal(request, active.moduleName);
        if (
            auth.runtimeScope.projectCode !== active.runtimeScope.projectCode ||
            auth.runtimeScope.environmentCode !== active.runtimeScope.environmentCode ||
            auth.entCode !== active.enterpriseCode
        ) {
            throw new CLASSES.NodicsError('ERR_PROCESS_00019', 'Process action runtime scope does not match');
        }
        if (active.deployedActionApproval === true) {
            const owner = SERVICE.DefaultRuntimeReceiverApprovalService;
            const approval = await owner.open(request, 'workflow', 'deployedActionAdapters');
            const registry = SERVICE.DefaultProcessActionAdapterRegistryService;
            const operation = active.actionKey.slice(active.moduleName.length + 1);
            const action = { moduleName: active.moduleName, operation };
            const allowed = active.scheduledTargetAuthority && approval.entries.length === 0 ?
                registry.scheduledAction(action, approval) || registry.findDeployedAction(action, approval) :
                active.reviewerTargetAuthority && approval.entries.length === 0
                ? (active.reviewedSubject ? registry.businessDecisionAction(action, approval) : registry.publicationDecisionAction(action, approval))
                : registry.findDeployedAction(action, approval);
            if (active.scheduledTargetAuthority && approval.entries.length === 0) {
                const restrictions = await owner.open(request, 'workflow', 'additionalActionAdapters');
                if (!allowed || registry.approvedRemoteAction(action, restrictions) ||
                    auth.runtimeScope.serverCode !== active.scheduledTargetAuthority.server ||
                    auth.runtimeScope.environmentCode !== active.scheduledTargetAuthority.environment ||
                    !require('node:util').isDeepStrictEqual(active.scheduledTargetAuthority, instance.scheduledFiring?.action.receiver) ||
                    !require('node:util').isDeepStrictEqual(active.context, instance.context))
                    throw new CLASSES.NodicsError('ERR_PROCESS_00019', 'Scheduled receiver or action selection changed');
                await owner.assertCurrent(restrictions, request, 'workflow', 'additionalActionAdapters');
            }
            if (active.reviewerTargetAuthority) {
                const restrictions = await owner.open(request, 'workflow', 'additionalActionAdapters');
                if (registry.approvedRemoteAction(action, restrictions))
                    throw new CLASSES.NodicsError('ERR_PROCESS_00019', 'Publication reviewer receiver selection changed');
                await owner.assertCurrent(restrictions, request, 'workflow', 'additionalActionAdapters');
                if (active.reviewedSubject) {
                    const lifecycle = SERVICE.DefaultProcessRuntimeLifecycleService;
                    const version = await lifecycle.requireVersion(request, instance.definitionCode, instance.version);
                    const node = lifecycle.findNode(version.graph, active.nodeCode);
                    const original = await lifecycle.completedDecisionExecution(request, { instance, version, node });
                    const subject = active.reviewedSubject;
                    const session = active.reviewerSession;
                    if (!session || session.tenant !== request.tenant || session.loginId !== subject.actor ||
                        !Number.isSafeInteger(session.exp) || session.exp <= Math.floor(Date.now() / 1000) ||
                        await SERVICE.DefaultAuthenticationProviderService.isTokenRevoked(session.jti) !== false ||
                        await SERVICE.DefaultPrincipalSecurityStampService.validate(session) !== true)
                        throw new CLASSES.NodicsError('ERR_PROCESS_00019', 'The original reviewer session is no longer current');
                    if (!allowed?.remote?.reviewedOwnerRecord || subject.tenant !== request.tenant ||
                        subject.enterpriseCode !== original.context.enterpriseCode || subject.actor !== original.completedTask.completedBy ||
                        subject.taskCode !== original.completedTask.code || subject.definitionChecksum !== version.checksum ||
                        subject.contributionChecksum !== version.contributionChecksum ||
                        !require('node:util').isDeepStrictEqual(active.context, original.context) ||
                        !require('node:util').isDeepStrictEqual(active.decision, original.decision))
                        throw new CLASSES.NodicsError('ERR_PROCESS_00019', 'The original owner review changed before its claim');
                }
                const pinned = active.reviewerTargetAuthority;
                const declaration = allowed?.remote;
                const override = this.getPolicy().targets?.[declaration?.target];
                const target = declaration && registry.resolveRemoteTarget(declaration, override || {});
                if (!target || !require('node:util').isDeepStrictEqual(target.targetAuthority, pinned) ||
                    auth.runtimeScope.serverCode !== pinned.server || auth.runtimeScope.environmentCode !== pinned.environment)
                    throw new CLASSES.NodicsError('ERR_PROCESS_00019', 'Publication reviewer receiver does not match');
            }
            if (!allowed?.remote)
                throw new CLASSES.NodicsError('ERR_PROCESS_00019', 'Process action is no longer approved');
            await owner.assertCurrent(approval, request, 'workflow', 'deployedActionAdapters');
        }
        if (instance.scheduledFiring || active.scheduledTargetAuthority) {
            const registry = SERVICE.DefaultProcessActionAdapterRegistryService;
            const declaration = registry.declaredOwnerAction(active.actionKey);
            const target = active.scheduledTargetAuthority;
            if (!target || !declaration || !require('node:util').isDeepStrictEqual(target, instance.scheduledFiring?.action.receiver) ||
                !require('node:util').isDeepStrictEqual(instance.context, active.context) ||
                auth.runtimeScope.serverCode !== target.server || auth.runtimeScope.environmentCode !== target.environment)
                throw new CLASSES.NodicsError('ERR_PROCESS_00019', 'Scheduled receiver has changed');
            await SERVICE.DefaultProcessScheduledActionService.current(request, { instance, node: { code: active.nodeCode } }, declaration);
        }
        if (active.governedTargetAuthority) {
            const target = active.governedTargetAuthority;
            const registry = SERVICE.DefaultProcessActionAdapterRegistryService;
            if (auth.runtimeScope.serverCode !== target.server ||
                auth.runtimeScope.environmentCode !== target.environment)
                throw new CLASSES.NodicsError('ERR_PROCESS_00019', 'Process action receiver does not match');
            const owner = SERVICE.DefaultRuntimeReceiverApprovalService;
            const approval = await owner.open(request, 'workflow', 'additionalActionAdapters');
            const operation = active.actionKey.slice(active.moduleName.length + 1);
            const allowed = registry.approvedRemoteAction({ moduleName: active.moduleName, operation }, approval);
            if (!allowed || !require("node:util").isDeepStrictEqual(allowed.remote.targetAuthority, target))
                throw new CLASSES.NodicsError('ERR_PROCESS_00019', 'Process action receiver is no longer approved');
            registry.resolveRemoteTarget(allowed.remote);
            await owner.assertCurrent(approval, request, 'workflow', 'additionalActionAdapters');
        }
        // Pin newly issued cross-Enterprise handles through the final one-use claim.
        // Historical handles retain their original evidence and expiry.
        if (active.enterpriseDelegation) {
            const { enterpriseCode, code, revision } = active.enterpriseDelegation;
            if (enterpriseCode !== active.context?.enterpriseCode || enterpriseCode !== instance.context?.enterpriseCode)
                throw new CLASSES.NodicsError('ERR_PROCESS_00019', 'Process business Enterprise changed');
            const delegation = await SERVICE.DefaultProcessRuntimeLifecycleService.workflowDelegation(
                request, 'remoteActionEnterprises', enterpriseCode);
            if (delegation.control.code !== code || delegation.control.revision !== revision ||
                (delegation.local?.revision ?? 0) !== (active.enterpriseDelegation.participationRevision ?? 0))
                throw new CLASSES.NodicsError('ERR_PROCESS_00019', 'Process delegation changed before claim');
            await delegation.verify();
        }
        this.requireChanged(
            await SERVICE.DefaultProcessInstanceService.update(
                this.serviceRequest(request, {
                    query: {
                        code: instance.code,
                        status: instance.status,
                        'activeRemoteAction.code': active.code,
                        'activeRemoteAction.status': 'READY',
                        'activeRemoteAction.expiresAt': { $gt: Date.now() },
                    },
                    model: {
                        $set: {
                            'activeRemoteAction.status': 'CLAIMED',
                            'activeRemoteAction.claimedBy': auth.runtimeInstanceId,
                        },
                    },
                }),
            ),
        );
        if (active.journaled) {
            await SERVICE.DefaultProcessActionAttemptService.advance(request, active, ['READY'], 'CLAIMED');
        }
        return {
            code: 'SUC_PROCESS_00000',
            data: {
                instance: { code: instance.code, definitionCode: instance.definitionCode,
                    version: instance.version, context: active.context },
                ...(active.scheduledTargetAuthority ? { scheduled: true } : {}),
                nodeCode: active.nodeCode,
                executionCode: active.code,
                attemptRecorded: active.journaled === true,
                taskCode: active.taskCode,
                ...(active.reviewedSubject ? { reviewedSubject: active.reviewedSubject } : {}),
                actor: active.actor,
                body: { decision: active.decision },
            },
        };
    },
};
