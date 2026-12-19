/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module editorial/service/DefaultEditorialWorkflowAdapterService
 * @description Bridges Editorial readiness to Process-owned workflow execution and inspection.
 * @layer service
 * @owner editorial
 * @override A later active module can extend DefaultEditorialWorkflowAdapterService through the service loader using the same artifact name.
 */
const { isDeepStrictEqual } = require('node:util');
const { isAcknowledgedModuleResponse, confirmedModuleResponsePayload } = require('../../../../../nodics.foundation/modules/nService/src/utils/utils');
const { isConfirmedGeneratedRevisionUpdate } = require('../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils');

module.exports = {
    /** Resolves the configured override or the unique operational Workflow owner's HTTPS API base. */
    processBaseUrl: function () {
        const settings = CONFIG.get('editorial')?.workflow || {};
        if (settings.processBaseUrl) return String(settings.processBaseUrl).replace(/\/+$/, '');
        const authority = { publication: 'OPERATIONAL' };
        const topology = SERVICE.DefaultDeploymentModuleOwnershipService;
        const override = settings.processConnectionName;
        const peer = topology?.staticModuleReceiver?.('workflow', authority,
            override == null ? {} : { connectionName: override });
        const connectionName = override ?? peer?.connectionName;
        if (typeof connectionName !== 'string' || !connectionName.trim() ||
            ['default', 'options'].includes(connectionName) || (!peer && topology?.hasStaticPeerConnection?.(connectionName))) return '';
        const router = SERVICE.DefaultRouterService;
        if (!router?.getModulesPool?.()?.isAvailableModuleConfig?.(connectionName)) return '';
        return router.prepareUrl({ moduleName: 'workflow', connectionName, secured: true }, peer) || '';
    },

    /** Preserves the authenticated actor and tenant context when delegating to the Process runtime. */
    delegatedHeaders: function (request) {
        let httpRequest = request.httpRequest || {};
        let headers = httpRequest.headers || {};
        let forwarded = {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        };
        ['authorization', 'tenant', 'x-enterprise-code', 'x-correlation-id'].forEach((name) => {
            let value = headers[name] || headers[name.toLowerCase()];
            if (value) forwarded[name] = value;
        });
        if (!forwarded.tenant && request.tenant) forwarded.tenant = request.tenant;
        if (!forwarded['x-correlation-id'] && (request.correlationId || request.requestId))
            forwarded['x-correlation-id'] = request.correlationId || request.requestId;
        return forwarded;
    },

    /** Calls Process once, preserving denial/setup semantics and holding unconfirmed outcomes. */
    callProcess: async function (request, path, body, method, originalCommand) {
        let response;
        let payload;
        try {
            const base = new URL(this.processBaseUrl());
            const route = /^\/nodics\/process(\/v\d+\/.+)$/.exec(path);
            if (!route || base.protocol !== 'https:' || base.username || base.password || base.search || base.hash ||
                process.env.NODE_TLS_REJECT_UNAUTHORIZED === '0') throw new Error('Secure Workflow endpoint is unavailable');
            const explicitUrl = CONFIG.get('editorial')?.workflow?.processBaseUrl;
            const url = base.toString().replace(/\/+$/, '') + (explicitUrl ? path : route[1]);
            const headers = this.delegatedHeaders(request);
            if (request.authorization) headers.authorization = request.authorization;
            if (request.authData?.tenant) headers.tenant = request.authData.tenant;
            const enterprise = request.authData?.enterpriseCode || request.authData?.entCode;
            if (enterprise) headers['x-enterprise-code'] = enterprise;
            if (originalCommand?.key !== undefined) headers['idempotency-key'] = originalCommand.key;
            response = await fetch(url, {
                method: method || 'POST',
                headers,
                body: body === undefined ? undefined : JSON.stringify(body),
                redirect: 'error',
            });
        } catch (error) {
            // The request may have reached Process. Never replay it or expose transport diagnostics.
            throw new CLASSES.NodicsError('ERR_EDT_00010');
        }
        if (response.status === 401) throw new CLASSES.NodicsError('ERR_EDT_00012');
        if (response.status === 403) throw new CLASSES.NodicsError('ERR_EDT_00011');
        try {
            let text = await response.text();
            payload = text ? JSON.parse(text) : {};
            if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
                throw new Error('Invalid Process response envelope');
            }
        } catch (error) {
            // The request may have reached Process. Never replay it or expose transport diagnostics.
            throw new CLASSES.NodicsError('ERR_EDT_00010');
        }
        if (!response.ok) {
            if (response.status === 404 && payload.code === 'ERR_PROCESS_00002') {
                throw new CLASSES.NodicsError('ERR_EDT_00009');
            }
            if (response.status === 404 && payload.code === 'ERR_PROCESS_00007' && method === 'GET' &&
                /^\/nodics\/process\/v0\/instances\/[^/]+\/detail$/.test(path)) {
                throw new CLASSES.NodicsError('ERR_EDT_00013');
            }
            throw new CLASSES.NodicsError('ERR_EDT_00010');
        }
        if (!isAcknowledgedModuleResponse(payload)) throw new CLASSES.NodicsError('ERR_EDT_00010');
        return originalCommand?.preserveEnvelope ? payload : payload.result || payload.data || payload;
    },

    /** Dispatches through the effective Workflow route and facade locally or its secured typed endpoint remotely. */
    invokeProcess: async function (request, operation, path, { body, params = {}, query, preserveEnvelope = false } = {}) {
        if (typeof NODICS === 'undefined' || typeof NODICS.isModuleActive !== 'function')
            throw new CLASSES.NodicsError('ERR_EDT_00010');
        const auth = request.authData;
        const enterprise = auth?.enterpriseCode || auth?.entCode;
        const originalHeaders = request.httpRequest?.headers || {};
        if (auth?.principalType !== 'human' || auth.tokenType !== 'access' || auth.isSystem || auth.runtimeScope ||
            !auth.tenant || auth.tenant !== request.tenant || !enterprise ||
            [auth.tenantCode, request.tenantCode, originalHeaders.tenant].some(value => value !== undefined && value !== auth.tenant) ||
            [auth.entCode, request.entCode, request.enterpriseCode, originalHeaders['x-enterprise-code']].some(value => value !== undefined && value !== enterprise))
            throw new CLASSES.NodicsError('ERR_EDT_00011');
        let command;
        if (body !== undefined) {
            const headers = request.httpRequest?.headers || request.headers || {};
            const key = request.idempotencyKey !== undefined ? request.idempotencyKey :
                Object.hasOwn(headers, 'idempotency-key') ? headers['idempotency-key'] : headers['Idempotency-Key'];
            // Never normalize an original key into a different receipt or an unkeyed command.
            if (key !== undefined && (typeof key !== 'string' || !key || key.trim() !== key || /[\u0000-\u001f\u007f]/.test(key)))
                throw new CLASSES.NodicsError('ERR_EDT_00001', 'Invalid original workflow command key');
            command = { key, preserveEnvelope };
        }
        if (!NODICS.isModuleActive('workflow'))
            return this.callProcess(request, path, body, command ? 'POST' : 'GET', command);

        const admission = await SERVICE.DefaultProcessCommandCapabilityService?.routeAuthorization?.(request, operation);
        if (admission === 'DENIED') throw new CLASSES.NodicsError('ERR_EDT_00011');
        const facade = typeof FACADE === 'undefined' ? undefined : FACADE.DefaultProcessOperationsFacade;
        if (admission !== 'AUTHORIZED' || typeof facade?.[operation] !== 'function')
            throw new CLASSES.NodicsError('ERR_EDT_00010');
        return facade[operation]({
            ...request, ...params, moduleName: 'workflow', editorial: undefined, runtimeOperation: body, query,
            httpRequest: { ...request.httpRequest, params, query, body }
        });
    },

    /** Creates only the requested Process trigger metadata and requires an exact owner acknowledgement. */
    createProcessTrigger: async function (request, runtimeOperation) {
        const result = await this.invokeProcess(request, 'createTrigger', '/nodics/process/v0/triggers', {
            body: runtimeOperation, preserveEnvelope: true
        });
        const trigger = result?.data ?? result?.result;
        if (result?.code !== 'SUC_PROCESS_00010' || (result.data !== undefined && result.result !== undefined) ||
            !trigger || typeof trigger !== 'object' || trigger.code !== runtimeOperation.code ||
            trigger.definitionCode !== runtimeOperation.definitionCode || trigger.ownerModule !== runtimeOperation.ownerModule ||
            trigger.triggerType !== runtimeOperation.triggerType || trigger.status !== runtimeOperation.status ||
            trigger.cronJobCode !== runtimeOperation.cronJobCode || !isDeepStrictEqual(trigger.schedule, runtimeOperation.schedule) ||
            [result, trigger].some(row => row.error || row.success === false || row.acknowledged === false ||
                (row.errors !== undefined && (!Array.isArray(row.errors) || row.errors.length)))) {
            throw new CLASSES.NodicsError('ERR_EDT_00010');
        }
        return result;
    },

    /** Starts a published definition; missing setup never becomes an article-not-found claim. */
    startProcessInstance: async function (request, runtimeOperation) {
        try {
            return await this.invokeProcess(request, 'startInstance', '/nodics/process/v0/instances', { body: runtimeOperation });
        } catch (error) {
            if (error && error.code === 'ERR_PROCESS_00002') {
                throw new CLASSES.NodicsError('ERR_EDT_00009');
            }
            throw error;
        }
    },

    /** Reads Process instance detail through either same-runtime services or the configured remote Process API. */
    getProcessInstanceDetail: async function (request, instanceCode) {
        try {
            return await this.invokeProcess(request, 'getInstanceDetail',
                '/nodics/process/v0/instances/' + encodeURIComponent(instanceCode) + '/detail', { params: { instanceCode } });
        } catch (error) {
            if (error && error.code === 'ERR_PROCESS_00007') {
                throw new CLASSES.NodicsError('ERR_EDT_00013');
            }
            throw error;
        }
    },

    /** Lists open review tasks through same-runtime Process services or the configured remote Process API. */
    listReviewTasks: function (request, instanceCode) {
        return this.invokeProcess(request, 'listTasks',
            '/nodics/process/v0/tasks?instanceCode=' + encodeURIComponent(instanceCode) + '&limit=20',
            { query: { instanceCode, limit: 20 } });
    },

    /** Claims a review task through same-runtime Process services or the configured remote Process API. */
    claimReviewTask: function (request, taskCode) {
        return this.invokeProcess(request, 'claimTask', '/nodics/process/v0/tasks/' + encodeURIComponent(taskCode) + '/claim',
            { params: { taskCode }, body: {} });
    },

    /** Completes a review task through same-runtime Process services or the configured remote Process API. */
    completeReviewTask: function (request, taskCode, action, reason) {
        const body = { decision: { approved: action === 'APPROVE', action: action, ...(reason ? { reason } : {}) } };
        return this.invokeProcess(request, 'completeTask', '/nodics/process/v0/tasks/' + encodeURIComponent(taskCode) + '/complete',
            { params: { taskCode }, body });
    },

    /** Verifies saved CMS website ownership without changing the authenticated reader. */
    verifyReviewSites: async function (request, article, enterprise) {
        if (!Array.isArray(article.siteCodes) || !article.siteCodes.length || article.siteCodes.length > 20 || !enterprise)
            throw new CLASSES.NodicsError('ERR_EDT_00008', 'A saved Enterprise website is required for this review.');
        const group = SERVICE.DefaultEditorialDraftCommandService.siteGroup(request, article.siteCodes, enterprise);
        await SERVICE.DefaultEditorialDraftCommandService.verifyReferenceGroups(request, [group]);
    },

    /** Starts the configured published Process definition with exact article revision correlation. */
    submit: async function (request) {
        const tenantAtStart = request.tenant, actorAtStart = request.authData?.loginId, enterpriseAtStart = request.authData?.entCode;
        const input = await SERVICE.DefaultEditorialArticleAuthoringService.storedInput(request);
        if (!input.article || input.article.status !== 'READY')
            throw new CLASSES.NodicsError(
                'ERR_EDT_00002',
                'Validate the Editorial article before submitting it for review',
            );
        let readiness = SERVICE.DefaultEditorialReadinessService.evaluate(
            input.article,
            input.localizations,
            input.policy,
            await SERVICE.DefaultEditorialFeaturedMediaService.evaluate(request, input.article),
        );
        if (!readiness.ready)
            throw new CLASSES.NodicsError(
                'ERR_EDT_00002',
                'Editorial article is not ready for workflow submission',
            );
        let settings = (CONFIG.get('editorial', request.tenant) || {}).workflow || {};
        let revision = Number(input.article.revision);
        if (!Number.isInteger(revision) || revision < 1)
            throw new CLASSES.NodicsError('ERR_EDT_00001', 'Editorial revision is required');
        const byline = await SERVICE.DefaultEditorialAuthorPolicyService.capture(request, input.article);
        // Shipped NEWS and BLOG content types retain the earlier built-in name.
        const selected = input.contentType.workflowDefinitionCode || settings.definitionCode;
        const employeeReview = ['editorialApproval', 'editorialEmployeeApproval'].includes(selected);
        const definitionCode = employeeReview ? 'editorialEmployeeApproval' : selected;
        let reviewScope;
        if (employeeReview) {
            SERVICE.DefaultEditorialDraftCommandService.authorize(request, 'editorial.workflow.submit');
            const { tenant, entCode, loginId } = request.authData;
            if (!loginId || !entCode || tenant !== request.tenant || tenant !== tenantAtStart || loginId !== actorAtStart || entCode !== enterpriseAtStart)
                throw new CLASSES.NodicsError('ERR_EDT_00008', 'The original employee and Enterprise are required for review.');
            await this.verifyReviewSites(request, input.article, entCode);
            reviewScope = { enterpriseCode: entCode, requestedBy: loginId };
        }
        const verifySubmitter = () => {
            if (!employeeReview) return;
            SERVICE.DefaultEditorialDraftCommandService.authorize(request, 'editorial.workflow.submit');
            if (request.tenant !== tenantAtStart || request.authData.entCode !== reviewScope.enterpriseCode ||
                request.authData.loginId !== reviewScope.requestedBy)
                throw new CLASSES.NodicsError('ERR_EDT_00008', 'Inspect the original employee review before continuing.');
        };
        verifySubmitter();
        let result = await this.startProcessInstance(request, {
            definitionCode,
            instanceCode: 'editorial-' + input.article.code + '-r' + revision,
            name: 'Editorial review: ' + input.article.internalName,
            context: {
                ownerModule: 'editorial',
                articleCode: input.article.code,
                articleRevision: revision,
                ...reviewScope,
                byline,
                contentTypeCode: input.article.contentTypeCode,
                ...(request.correlationId || request.requestId ? { correlationId: request.correlationId || request.requestId } : {}),
            },
        });
        verifySubmitter();
        const data = confirmedModuleResponsePayload(result, 1);
        if (!data || !isAcknowledgedModuleResponse(data.instance || data)) throw new CLASSES.NodicsError('ERR_EDT_00010');
        let workflowInstanceCode = (data && data.instance && data.instance.code) || (data && data.code);
        if (workflowInstanceCode !== 'editorial-' + input.article.code + '-r' + revision) {
            throw new CLASSES.NodicsError('ERR_EDT_00002',
                'Process submission could not be confirmed for this exact article revision; inspect Process before continuing');
        }
        const instance = data?.instance || data;
        const detail = instance.context?.byline ? undefined : await this.getProcessInstanceDetail(request, workflowInstanceCode);
        const started = detail ? confirmedModuleResponsePayload(detail, 1)?.instance : instance;
        if (!isAcknowledgedModuleResponse(started)) throw new CLASSES.NodicsError('ERR_EDT_00010');
        const original = started?.code === workflowInstanceCode ? started.context : undefined;
        if (employeeReview && (started?.definitionCode !== definitionCode || !Number.isSafeInteger(started.version) || started.version < 1 ||
            original?.enterpriseCode !== reviewScope.enterpriseCode || original.requestedBy !== reviewScope.requestedBy))
            throw new CLASSES.NodicsError('ERR_EDT_00008', 'Inspect the original employee review and Enterprise before continuing.');
        const decisionEvidence = { byline, ...(reviewScope ? { reviewScope: { ...reviewScope, tenant: request.tenant,
            siteCodes: [...input.article.siteCodes], definitionCode, version: started.version } } : {}) };
        if (original?.ownerModule !== 'editorial' || original.articleCode !== input.article.code || original.articleRevision !== revision ||
            original.contentTypeCode !== input.article.contentTypeCode ||
            original.byline?.digest !== byline.digest || !SERVICE.DefaultEditorialAuthorPolicyService.publicAuthorsMatch(input.article.authorCodes, original.byline.authors) ||
            SERVICE.DefaultEditorialAuthorPolicyService.digest(input.article, original.byline.authors) !== byline.digest) {
            throw new CLASSES.NodicsError('ERR_EDT_00008', 'Inspect the original Process review before continuing; the submitted byline could not be confirmed.');
        }
        if (input.notification && SERVICE.DefaultCommunicationRequestService && request.communicationPorts) {
            verifySubmitter();
            await SERVICE.DefaultCommunicationRequestService.request(
                {
                    tenant: request.tenant,
                    sourceModule: 'editorial',
                    sourceType: 'WORKFLOW_TASK',
                    sourceCode: input.article.code,
                    templateCode: input.notification.templateCode,
                    recipientId: input.notification.recipientId,
                    recipientAddressReference: input.notification.recipientAddressReference,
                    purpose: 'TRANSACTIONAL',
                    channel: input.notification.channel || 'IN_APP',
                    locale: input.notification.locale || 'en',
                    variables: {
                        articleCode: input.article.code,
                        workflowInstanceCode: workflowInstanceCode,
                    },
                    idempotencyKey: workflowInstanceCode + ':created',
                    correlationId: request.correlationId || request.requestId,
                    now: new Date(),
                },
                request.communicationPorts,
                CONFIG.get('communication', request.tenant) || {},
            );
        }
        verifySubmitter();
        const updated = await SERVICE.DefaultEditorialArticleService.update({
            tenant: request.tenant,
            authData: request.authData,
            query: { code: input.article.code, revision: revision, status: 'READY' },
            model: {
                $set: { status: 'IN_REVIEW', workflowInstanceCode: workflowInstanceCode, decisionEvidence },
            },
            options: { recursive: false },
        });
        if (!isConfirmedGeneratedRevisionUpdate(updated)) {
            throw new CLASSES.NodicsError('ERR_EDT_00002',
                'Process accepted the review, but the article changed before its status was confirmed; inspect the exact Process instance before continuing');
        }
        return {
            articleCode: input.article.code,
            articleRevision: revision,
            workflowInstanceCode: workflowInstanceCode,
            article: Object.assign({}, input.article, {
                status: 'IN_REVIEW',
                workflowInstanceCode: workflowInstanceCode, decisionEvidence,
            }),
            processResult: data,
        };
    },
    /** Resolves the saved article's review under original employee authority, including uncertain submission recovery. */
    inspect: async function (request) {
        const owner = SERVICE.DefaultEditorialDraftCommandService;
        owner.authorize(request, 'editorial.workflow.read');
        const params = request.httpRequest && request.httpRequest.params || request.params || {};
        const code = params.articleCode;
        if (typeof code !== 'string' || !/^[A-Za-z][A-Za-z0-9._-]{0,127}$/.test(code)) {
            throw new CLASSES.NodicsError('ERR_EDT_00001', 'Select the saved article before inspecting its review');
        }
        const article = await owner.root(request, code);
        if (!Number.isSafeInteger(article.revision) || article.revision < 1) {
            throw new CLASSES.NodicsError('ERR_EDT_00008');
        }
        const expected = 'editorial-' + code + '-r' + article.revision;
        if (article.workflowInstanceCode !== undefined && article.workflowInstanceCode !== expected) {
            throw new CLASSES.NodicsError('ERR_EDT_00008');
        }
        // Process may have accepted submission before the source transition was confirmed.
        // Only the source-derived deterministic identity is eligible for that inquiry.
        const result = await this.getProcessInstanceDetail(request, expected);
        const detail = confirmedModuleResponsePayload(result, 1);
        const instance = detail?.instance;
        if (!isAcknowledgedModuleResponse(instance)) throw new CLASSES.NodicsError('ERR_EDT_00008');
        const context = instance && instance.context;
        if (!instance || instance.code !== expected || !context || context.ownerModule !== 'editorial' ||
            context.articleCode !== code || context.articleRevision !== article.revision) {
            throw new CLASSES.NodicsError('ERR_EDT_00008');
        }
        const byline = article.decisionEvidence?.byline;
        if (byline !== undefined && (!context.byline || !SERVICE.DefaultEditorialAuthorPolicyService.publicAuthorsMatch(article.authorCodes, context.byline.authors) ||
            context.byline.digest !== byline.digest || SERVICE.DefaultEditorialAuthorPolicyService.digest(article, context.byline.authors) !== byline.digest)) {
            throw new CLASSES.NodicsError('ERR_EDT_00008', 'The review does not match the author names retained on this article revision.');
        }
        const current = await owner.root(request, code);
        if (current.revision !== article.revision || current.status !== article.status ||
            current.workflowInstanceCode !== article.workflowInstanceCode) {
            throw new CLASSES.NodicsError('ERR_EDT_00008');
        }
        return result;
    },
    /** Keeps reviewer feedback bounded before copying it into an Editorial receipt. */
    rejectionReason: function (action, reason) {
        return action === 'REJECT' && typeof reason === 'string' ? reason.trim().slice(0, 1000) : '';
    },
    /** Converts a completed Process decision into bounded Editorial status evidence. */
    applyDecision: function (article, decision) {
        if (!article || Number(article.revision) !== Number(decision && decision.articleRevision))
            throw new CLASSES.NodicsError('ERR_EDT_00001', 'Editorial workflow revision correlation failed');
        let statuses = { APPROVE: 'APPROVED', REJECT: 'CHANGES_REQUESTED', CANCEL: 'DRAFT' };
        let status = statuses[decision.action];
        if (!status) throw new CLASSES.NodicsError('ERR_EDT_00001', 'Editorial workflow decision is invalid');
        const reason = this.rejectionReason(decision.action, decision.reason);
        return {
            code: article.code,
            revision: article.revision,
            status: status,
            workflowInstanceCode: decision.workflowInstanceCode,
            decisionEvidence: {
                action: decision.action,
                actor: decision.actor,
                completedAt: decision.completedAt,
                ...(reason ? { reason } : {}),
            },
        };
    },
    /** Applies a Process-owned decision with exact correlation, optimistic mutation and retry evidence. */
    applyProcessDecision: async function (request, execution) {
        const instance = (execution && execution.instance) || {};
        const context = instance.context || {};
        const decision = (execution.body && execution.body.decision) || execution.decision || {};
        const article = await SERVICE.DefaultEditorialPublicationService.savedSource(request, context.articleCode,
            Number(context.articleRevision), 'ERR_EDT_00001', 'Editorial workflow revision correlation failed');
        if (!article || article.workflowInstanceCode !== instance.code) {
            throw new CLASSES.NodicsError('ERR_EDT_00001', 'Editorial workflow revision correlation failed');
        }
        const action =
            decision.action ||
            (decision.approved === true ? 'APPROVE' : decision.approved === false ? 'REJECT' : undefined);
        const nodeCode = execution.nodeCode || (execution.node && execution.node.code);
        const previous = article.decisionEvidence || {};
        if (execution.reviewedSubject) {
            const scope = previous.reviewScope, subject = execution.reviewedSubject;
            if (!scope || scope.tenant !== request.tenant || subject.tenant !== scope.tenant ||
                !subject.enterpriseCode || scope.enterpriseCode !== subject.enterpriseCode || scope.enterpriseCode !== context.enterpriseCode ||
                !scope.requestedBy || scope.requestedBy !== context.requestedBy || scope.version !== instance.version ||
                scope.definitionCode !== instance.definitionCode || !subject.taskCode || subject.taskCode !== execution.taskCode ||
                !subject.actor || subject.actor !== execution.actor || article.contentTypeCode !== context.contentTypeCode ||
                !isDeepStrictEqual(scope.siteCodes, article.siteCodes) || !previous.byline || previous.byline.digest !== context.byline?.digest)
                throw new CLASSES.NodicsError('ERR_EDT_00008', 'The completed employee task differs from the original article and Enterprise.');
            await this.verifyReviewSites(request, article, scope.enterpriseCode);
        }
        if (article.status !== 'IN_REVIEW') {
            if (
                nodeCode &&
                previous.nodeCode === nodeCode &&
                previous.action === action &&
                previous.workflowInstanceCode === instance.code
            ) {
                return {
                    status: 'COMPLETED',
                    output: {
                        articleCode: article.code,
                        articleRevision: article.revision,
                        editorialStatus: article.status,
                    },
                };
            }
            throw new CLASSES.NodicsError(
                'ERR_EDT_00002',
                'Only an in-review Editorial revision can receive a Process decision',
            );
        }
        const byline = previous.byline;
        if (byline !== undefined || context.byline !== undefined) {
            const policy = SERVICE.DefaultEditorialAuthorPolicyService;
            if (!byline || !context.byline || !policy.publicAuthorsMatch(article.authorCodes, context.byline.authors) ||
                policy.digest(article, context.byline.authors) !== byline.digest || context.byline.digest !== byline.digest) {
                throw new CLASSES.NodicsError('ERR_EDT_00008', 'The Process decision does not match the author names on the saved review.');
            }
            if (action === 'APPROVE') await policy.verified(request, article);
        }
        const patch = this.applyDecision(article, {
            articleRevision: context.articleRevision,
            workflowInstanceCode: instance.code,
            action: action,
            reason: decision.reason,
            actor:
                execution.actor ||
                (request.authData && (request.authData.loginId || request.authData.serviceId)),
            completedAt: new Date(),
        });
        Object.assign(patch.decisionEvidence, {
            ...(byline ? { byline } : {}),
            ...(previous.reviewScope ? { reviewScope: previous.reviewScope } : {}),
            workflowInstanceCode: instance.code,
            nodeCode: nodeCode,
            executionCode: execution.executionCode,
        });
        const updated = await SERVICE.DefaultEditorialArticleService.update({
            tenant: request.tenant,
            authData: request.authData,
            query: {
                code: article.code,
                revision: article.revision,
                workflowInstanceCode: instance.code,
                status: 'IN_REVIEW',
            },
            model: patch,
            options: { recursive: false },
        });
        if (!isConfirmedGeneratedRevisionUpdate(updated)) {
            throw new CLASSES.NodicsError(
                'ERR_EDT_00002',
                'Editorial review state changed before applying the decision',
            );
        }
        const saved = await SERVICE.DefaultEditorialPublicationService.savedSource(request, article.code, article.revision);
        if (saved.workflowInstanceCode !== instance.code || saved.status !== patch.status ||
            !Object.entries(patch.decisionEvidence).every(([key, value]) => require('node:util').isDeepStrictEqual(saved.decisionEvidence?.[key], value)))
            throw new CLASSES.NodicsError('ERR_EDT_00002', 'Editorial decision is unconfirmed; inspect the article');
        return {
            status: 'COMPLETED',
            output: {
                articleCode: article.code,
                articleRevision: article.revision,
                editorialStatus: patch.status,
            },
        };
    },
    /** Applies a bounded Axis review decision through Process-owned task APIs when Process is colocated. */
    decideReview: async function (request, action) {
        const input = await SERVICE.DefaultEditorialArticleAuthoringService.storedInput(request);
        if (!input.article || input.article.status !== 'IN_REVIEW' || !input.article.workflowInstanceCode)
            throw new CLASSES.NodicsError(
                'ERR_EDT_00002',
                'Only an in-review Editorial article can receive a review decision',
            );
        if (action === 'APPROVE' && input.article.decisionEvidence?.byline !== undefined)
            await SERVICE.DefaultEditorialAuthorPolicyService.verified(request, input.article);
        let listed = await this.listReviewTasks(request, input.article.workflowInstanceCode);
        let items = Array.isArray(listed)
            ? listed
            : (listed &&
                  (listed.items || listed.result || (listed.data && listed.data.items) || listed.data)) ||
              [];
        let task = (Array.isArray(items) ? items : []).find(
            (item) =>
                item &&
                item.instanceCode === input.article.workflowInstanceCode &&
                ['OPEN', 'CLAIMED', 'ESCALATED'].includes(item.status),
        );
        if (!task) throw new CLASSES.NodicsError('ERR_EDT_00008', 'No open Editorial review task was found');
        if (task.status === 'OPEN') {
            await this.claimReviewTask(request, task.code);
        }
        const reason = this.rejectionReason(action, input.reason);
        let completed = await this.completeReviewTask(request, task.code, action, reason);
        const saved = await SERVICE.DefaultEditorialPublicationService.savedSource(request, input.article.code, input.article.revision);
        const expectedStatus = action === 'APPROVE' ? 'APPROVED' : 'CHANGES_REQUESTED';
        if (saved.status !== expectedStatus || saved.workflowInstanceCode !== task.instanceCode ||
            saved.decisionEvidence?.workflowInstanceCode !== task.instanceCode || saved.decisionEvidence.action !== action) {
            throw new CLASSES.NodicsError('ERR_EDT_00008',
                'Inspect the original review task. Editorial has yet to confirm its decision on this article revision.');
        }
        return {
            articleCode: saved.code,
            articleRevision: saved.revision,
            article: saved,
            processResult: completed,
        };
    },
};
