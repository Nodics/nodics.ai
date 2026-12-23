/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cms/service/publication/DefaultCmsPublicationWorkflowService
 * @description Submits one validated CMS publication request to the fixed Process approval workflow using internal authentication and idempotent correlation.
 * @layer service
 * @owner cms
 * @override Projects may customize Process connection and approval policy while retaining Staged authority and bounded workflow context.
 */
module.exports = {
    /** Returns the Process-owned deterministic instance reference for compatibility projections. */
    reference: function (publicationRequest) {
        let crypto = require('crypto');
        return 'cmsPublicationApproval-' + crypto.createHash('sha256')
            .update(publicationRequest.code + ':' + String(publicationRequest.revision)).digest('hex').slice(0, 24);
    },
    /** Builds and validates the immutable publication approval scope. */
    scope: function (publicationRequest, request) {
        let auth = request && request.authData || {};
        let tenantCode = request && request.tenant;
        if (!tenantCode || publicationRequest.tenantCode && publicationRequest.tenantCode !== tenantCode ||
            auth.tenant && auth.tenant !== tenantCode) {
            throw new CLASSES.NodicsError('CMS_PUBLICATION_SCOPE_INVALID', 'CMS publication tenant scope is invalid');
        }
        let enterpriseCode = publicationRequest.enterpriseCode || auth.entCode || auth.enterpriseCode;
        if (publicationRequest.enterpriseCode && [auth.entCode, auth.enterpriseCode].some(code => code && code !== enterpriseCode)) {
            throw new CLASSES.NodicsError('CMS_PUBLICATION_SCOPE_INVALID', 'CMS publication enterprise scope is invalid');
        }
        return {
            tenantCode: tenantCode,
            enterpriseCode: enterpriseCode,
            environmentCode: publicationRequest.environmentCode || request.environment || request.environmentCode,
            profileCode: publicationRequest.profileCode,
            siteCode: publicationRequest.siteCode,
            catalogCode: publicationRequest.catalogCode
        };
    },
    /** Resolves the configured or installed Process Workflow authority. */
    workflowTarget: function () {
        const target = CONFIG.get('cms')?.publication?.workflow?.target || {};
        if (target.moduleName !== 'workflow' || target.publication !== 'OPERATIONAL') return undefined;
        const targetAuthority = { publication: target.publication };
        const connectionName = target.connectionName ?? SERVICE.DefaultDeploymentModuleOwnershipService
            ?.staticModuleReceiver?.('workflow', targetAuthority)?.connectionName;
        if (typeof connectionName !== 'string' || !connectionName.trim() || ['default', 'options'].includes(connectionName))
            return undefined;
        return { ...target, connectionName, targetAuthority };
    },
    /** Reads the native creator and Enterprise directly from the signed employee context. */
    publicationEmployee: function (publication, request) {
        const actor = request.authData;
        const headers = request.httpRequest?.headers || {};
        const authorization = headers.authorization || headers.Authorization;
        const scope = this.scope(publication, request);
        if (actor?.tokenType !== 'access' || actor.principalType !== 'human' || actor.isSystem || actor.runtimeScope ||
            !scope.tenantCode || actor.tenant !== scope.tenantCode || !actor.entCode || actor.entCode !== scope.enterpriseCode ||
            typeof actor.loginId !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9@._:-]{0,255}$/.test(actor.loginId) ||
            typeof authorization !== 'string' || !/^Bearer [^\s,]+$/.test(authorization) || authorization.length > 32768 ||
            publication.requestedBy !== SERVICE.DefaultPublicationLifecycleService.getActor(request)) {
            throw new CLASSES.NodicsError('ERR_AUTH_00003', 'CMS publication requires the signed native employee');
        }
        return { authorization, identity: { requestedBy: actor.loginId, requestedActor: publication.requestedBy,
            tenantCode: scope.tenantCode, enterpriseCode: scope.enterpriseCode } };
    },
    /** Preserves the verified submission identity in the existing nPublish pending-revision journal. */
    approvalEvidence: function (publication, request) {
        return { cmsEmployee: this.publicationEmployee(publication, request).identity };
    },
    /** Returns the exact signer from this pending revision, preserving legacy instance replay. */
    retainedEmployee: function (publication, request) {
        const journal = publication.auditTrail || [];
        if (!Array.isArray(journal) || journal.length > 10000) throw new CLASSES.NodicsError('ERR_PUB_00004');
        const pending = journal.filter(entry => entry.toState === 'PENDING_APPROVAL' && entry.revision === publication.revision);
        if (pending.length > 1) throw new CLASSES.NodicsError('ERR_PUB_00004');
        const workflow = pending[0]?.details?.workflow;
        if (!workflow || !Object.hasOwn(workflow, 'cmsEmployee')) return undefined;
        const employee = this.publicationEmployee(publication, request);
        if (workflow.instanceCode !== publication.workflowRef ||
            !require('node:util').isDeepStrictEqual(workflow.cmsEmployee, employee.identity)) {
            throw new CLASSES.NodicsError('ERR_PUB_00004', 'CMS publication signer no longer matches this revision');
        }
        return employee;
    },
    /** Starts or replays the Process approval instance for one publication. */
    requestApproval: function (publicationRequest, request) {
        let publication = (CONFIG.get('cms') || {}).publication || {};
        if (publication.runtimeRole !== 'STAGED' || !SERVICE.DefaultModuleService?.isLocalModuleActive('cms') ||
            !SERVICE.DefaultModuleService.isCurrentRuntimeAuthority({ publication: 'STAGED' })) throw new CLASSES.NodicsError('CMS_PUBLICATION_SOURCE_ROLE_INVALID', 'Approval can start only from CMS Staged');
        const target = this.workflowTarget();
        if (!target) {
            throw new CLASSES.NodicsError('CMS_PUBLICATION_WORKFLOW_UNAVAILABLE', 'CMS publication Process target is unavailable');
        }
        let token = NODICS.getInternalAuthToken(request.tenant);
        if (!token) throw new CLASSES.NodicsError('CMS_PUBLICATION_INTERNAL_AUTH_UNAVAILABLE', 'CMS publication workflow authentication is unavailable');
        let scope = this.scope(publicationRequest, request);
        let payload = {
            publicationCode: publicationRequest.code,
            publicationRevision: publicationRequest.revision,
            sourceVersion: publicationRequest.sourceVersion,
            tenantCode: scope.tenantCode,
            enterpriseCode: scope.enterpriseCode,
            environmentCode: scope.environmentCode,
            profileCode: scope.profileCode,
            siteCode: scope.siteCode,
            catalogCode: scope.catalogCode,
            correlationId: publicationRequest.correlationId || request.correlationId || request.requestId
        };
        const employee = this.retainedEmployee(publicationRequest, request);
        let requestedBy = employee?.identity.requestedBy || publicationRequest.requestedBy || request.authData?.loginId;
        if (requestedBy) payload.requestedBy = requestedBy;
        if (employee) payload.authToken = employee.authorization.slice(7);
        return SERVICE.DefaultModuleService.invokeModule({ moduleName: target.moduleName,
            connectionName: target.connectionName, connectionType: target.connectionType,
            targetAuthority: target.targetAuthority, local: false, secureTransport: { required: true }, followRedirects: false,
            methodName: 'POST',
            apiName: require("../../utils/utils").cmsApprovalRequests().start.apiName, requestBody: payload, timeoutMs: target.timeoutMs,
            maxAttempts: target.maxAttempts, idempotencyKey: publicationRequest.code + ':' + publicationRequest.revision,
            header: { Authorization: 'Bearer ' + token },
            responseSelector: response => response && (response.result || response.data || response)
        });
    },
    /** Reads native Process task authority as the original employee, without service-token elevation. */
    readReviewInstance: function (instanceCode, request) {
        const target = this.workflowTarget();
        if (!target) {
            throw new CLASSES.NodicsError('ERR_CMS_00115');
        }
        return SERVICE.DefaultModuleService.invokeModule({
            moduleName: target.moduleName, connectionName: target.connectionName,
            connectionType: target.connectionType,
            targetAuthority: target.targetAuthority, local: false, secureTransport: { required: true }, followRedirects: false,
            tenant: request.tenant, methodName: 'GET',
            apiName: '/instances/' + encodeURIComponent(instanceCode) + '/detail',
            timeoutMs: target.timeoutMs, maxAttempts: 1,
            header: { Authorization: request.authorization, tenant: request.tenant,
                'x-enterprise-code': request.authData.entCode || request.authData.enterpriseCode },
            responseSelector: response => response?.code === 'SUC_PROCESS_00000' ? response.data : undefined
        });
    },
    /** Reads Process-owned approval diagnostics for one CMS publication without repairing runtime state. */
    diagnoseApproval: function (publicationRequest, request) {
        let publication = (CONFIG.get('cms') || {}).publication || {};
        if (publication.runtimeRole !== 'STAGED' || !SERVICE.DefaultModuleService?.isLocalModuleActive('cms') ||
            !SERVICE.DefaultModuleService.isCurrentRuntimeAuthority({ publication: 'STAGED' })) return undefined;
        const target = this.workflowTarget();
        if (!target) return undefined;
        let token = NODICS.getInternalAuthToken(request.tenant);
        if (!token) return undefined;
        let payload = {
            publicationCode: publicationRequest.code,
            publicationRevision: publicationRequest.revision,
            workflowRef: publicationRequest.workflowRef || this.reference(publicationRequest)
        };
        return SERVICE.DefaultModuleService.invokeModule({ moduleName: target.moduleName,
            connectionName: target.connectionName, connectionType: target.connectionType,
            targetAuthority: target.targetAuthority, local: false, secureTransport: { required: true }, followRedirects: false,
            methodName: 'POST',
            apiName: require("../../utils/utils").cmsApprovalRequests().diagnose.apiName, requestBody: payload, timeoutMs: target.timeoutMs,
            maxAttempts: target.maxAttempts, idempotencyKey: payload.workflowRef,
            header: { Authorization: 'Bearer ' + token },
            responseSelector: response => response && (response.result || response.data || response)
        });
    }
};
