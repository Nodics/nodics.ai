/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/** @module workflow/service/DefaultProcessRemoteActionAdapterService @description Dispatches allowed actions using scoped runtime identity and a single-claim execution in the existing Process instance. @layer service @owner workflow @override Select connections and bounded timeouts; preserve authoritative execution, tenant scope and claim atomicity. */
const { isConfirmedGeneratedRevisionUpdate } = require("../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils");

module.exports = {
    /** Returns the existing remote action policy. */
    getPolicy: function () {
        return (CONFIG.get('process') || {}).remoteActions || {};
    },

    /** Retains generated-model tenant and actor boundaries. */
    serviceRequest: function (request, additions) {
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
        const enterpriseSelection = this.getPolicy().runtimeEnterpriseScope?.enabled;
        const contextEnterprise = execution && execution.instance &&
            execution.instance.context && execution.instance.context.enterpriseCode;
        let enterpriseApproval;
        const owner = SERVICE.DefaultRuntimeReceiverApprovalService;
        if (crossEnterprise && (enterpriseSelection === undefined || enterpriseSelection === true) &&
            contextEnterprise === callerEnterprise && owner?.open && owner?.assertCurrent) {
            enterpriseApproval = await owner.open(
                request, 'workflow', 'remoteActionEnterprises', { requireAdopted: enterpriseSelection !== true });
        }
        const selectedEnterprises = enterpriseApproval?.entries;
        const crossEnterpriseAdmitted = Array.isArray(selectedEnterprises) && selectedEnterprises.length > 0 &&
            selectedEnterprises.length <= 100 && new Set(selectedEnterprises).size === selectedEnterprises.length &&
            selectedEnterprises.every(code => typeof code === 'string' &&
                /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,191}$/.test(code)) &&
            selectedEnterprises.includes(callerEnterprise);
        if (
            auth.runtimeInstanceId !== SERVICE.DefaultModuleRegistrationAgentService.getInstanceId() ||
            auth.runtimeScope.projectCode !== NODICS.getEnvironmentName() ||
            auth.runtimeScope.environmentCode !== NODICS.getSelectedEnvironmentName() ||
            auth.runtimeScope.serverCode !== NODICS.getServerName() ||
            (crossEnterprise && !crossEnterpriseAdmitted)
        ) {
            throw new CLASSES.NodicsError(
                'ERR_PROCESS_00019',
                'Process runtime credential belongs to another deployment or enterprise',
            );
        }
        return { token, auth, enterpriseApproval, enterpriseSelection, callerEnterprise };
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
        const allowed = approvals.action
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
            const result = await lifecycle.taskService().get(
                this.serviceRequest(request, {
                    query: query,
                    searchOptions: { pageSize: 1, pageNumber: 1, sort: { completedAt: -1 } },
                }),
            );
            task = result && result.result && result.result[0];
            if (!task || !task.completedAt || !task.completedBy) {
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
            journaled: allowed.remote.recordAttempts === true,
        };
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
        if (approvals.deployed)
            await owner.assertCurrent(approvals.deployed, request, 'workflow', 'deployedActionAdapters');
        if (approvals.enterprise) {
            const currentSelection = () => this.getPolicy().runtimeEnterpriseScope?.enabled;
            if (currentSelection() !== approvals.enterpriseSelection ||
                await owner.assertCurrent(approvals.enterprise, request, 'workflow', 'remoteActionEnterprises') !== true ||
                currentSelection() !== approvals.enterpriseSelection)
                throw new CLASSES.NodicsError('ERR_PROCESS_00019', 'Process business enterprise is no longer selected');
        }
    },

    /** Sends one authenticated callback; success and failure retire its handle before a governed retry. */
    execute: async function (request, execution, declaration, actionApproval, deployedApproval) {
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
            enterpriseSelection: authorization.enterpriseSelection, callerEnterprise: authorization.callerEnterprise };
        const started = await this.begin(request, execution, declaration, authorization.auth, approvals);
        const handle = started.active;
        let status = 'FAILED';
        try {
            await this.assertCurrentApprovals(request, approvals);
            const result = await SERVICE.DefaultModuleService.invokeModule({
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
                responseSelector: (response) => (response && (response.result || response.data)) || response,
            });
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
                        model: { $set: { 'activeRemoteAction.status': status } },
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
            if (!registry.findDeployedAction({ moduleName: active.moduleName, operation }, approval)?.remote)
                throw new CLASSES.NodicsError('ERR_PROCESS_00019', 'Process action is no longer approved');
            await owner.assertCurrent(approval, request, 'workflow', 'deployedActionAdapters');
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
                nodeCode: active.nodeCode,
                executionCode: active.code,
                attemptRecorded: active.journaled === true,
                taskCode: active.taskCode,
                actor: active.actor,
                body: { decision: active.decision },
            },
        };
    },
};
