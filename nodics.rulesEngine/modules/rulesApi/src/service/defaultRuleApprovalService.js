/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

const crypto = require('node:crypto');

/**
 * @module rulesApi/src/service/defaultRuleApprovalService
 * @description Bridges Rules policy drafts to Process-owned maker-checker tasks while Rules retains policy lifecycle ownership.
 * @layer service
 * @owner rulesApi
 * @override A later active module can extend DefaultRuleApprovalService through the service loader using the same artifact name.
 */
const approvalDefaults = require('../../config/properties').rulesEngine.approval;

module.exports = {
    /**
     * Read the owner’s review process settings.
     * @returns {Object}
     */
    settings: function () {
        return (CONFIG.get('rulesEngine') || {}).approval || {};
    },

    /**
     * Derive a stable workflow identity for one rule set revision.
     * @param {string} ruleSetCode Rule set identifier.
     * @param {number} draftRevision Revision submitted for review.
     * @returns {string}
     */
    instanceCode: function (ruleSetCode, draftRevision) {
        return (
            'rulesPolicyApproval-' +
            crypto
                .createHash('sha256')
                .update(ruleSetCode + ':' + String(draftRevision))
                .digest('hex')
                .slice(0, 24)
        );
    },

    /**
     * Resolve the named Process target and its connection.
     * @param {string} [name] Selection name.
     * @returns {Object}
     * @throws {Error} Rules Process authority is unavailable.
     */
    processTarget: function (name = 'processTarget') {
        const target = this.settings()[name] || {},
            authority = target.targetAuthority;
        if (
            !['processTarget', 'actionAuthority'].includes(name) ||
            Object.hasOwn(target, 'runtimeRole') ||
            !authority ||
            authority.publication !== 'OPERATIONAL' ||
            Object.keys(authority).some(key => !['publication', 'server', 'environment'].includes(key)) ||
            Object.values(authority).some(value => typeof value !== 'string' || !value.trim() || value !== value.trim())
        )
            throw new Error('Rules Process authority is unavailable');
        const connectionName =
            target.connectionName ??
            SERVICE.DefaultDeploymentModuleOwnershipService?.staticModuleReceiver?.('workflow', authority)
                ?.connectionName;
        if (
            typeof connectionName !== 'string' ||
            !connectionName.trim() ||
            connectionName !== connectionName.trim() ||
            ['default', 'options'].includes(connectionName)
        )
            throw new Error('Rules Process authority is unavailable');
        return { ...target, connectionName };
    },

    /**
     * Extract the authenticated identity for the review record.
     * @param {Object} request Caller context with authData.
     * @returns {string|undefined}
     */
    actor: function (request) {
        let auth = (request && request.authData) || {};
        return auth.loginId || auth.code || auth.userId || auth.serviceId;
    },

    /**
     * Invoke Process through the selected runtime operation.
     * @param {Object} request Caller context with authorization, tenant.
     * @param {*} runtimeOperation Process command payload.
     * @returns {Promise}
     * @throws {Error} Rules approval requires the original authenticated requester.
     */
    startProcess: function (request, runtimeOperation) {
        const target = this.processTarget();
        if (typeof request.authorization !== 'string' || !/^Bearer \S+$/.test(request.authorization))
            throw new Error('Rules approval requires the original authenticated requester');
        return SERVICE.DefaultModuleService.invokeModule({
            moduleName: 'workflow',
            connectionName: target.connectionName,
            connectionType: target.connectionType,
            targetAuthority: { ...target.targetAuthority },
            local: false,
            secureTransport: { required: true },
            followRedirects: false,
            tenant: request.tenant,
            methodName: 'POST',
            apiName: '/instances',
            header: request.authorization ? { Authorization: request.authorization } : undefined,
            requestBody: runtimeOperation,
            timeoutMs: target.timeoutMs || 10000,
            maxAttempts: 1,
        });
    },

    /**
     * Start review for the selected draft and record its pending approval.
     * @param {Object} request Caller context with ruleSetCode, authData, correlationId, requestId.
     * @returns {Promise}
     * @throws {Error} Only a draft rule set can be submitted for approval or Revise the rejected rules draft before starting a new review.
     */
    submit: async function (request) {
        let lifecycle = SERVICE.DefaultRuleDefinitionLifecycleService;
        let ruleSet = await lifecycle.requireRuleSet(request, request.ruleSetCode);
        lifecycle.assertExpectedDraft(request, ruleSet);
        if (ruleSet.status !== 'DRAFT') throw new Error('Only a draft rule set can be submitted for approval');
        await lifecycle.validateRuleSetDraft(Object.assign({}, request, { ruleSetCode: ruleSet.code }));
        await lifecycle.assertCurrentSimulation(request, ruleSet);

        let draftRevision = Number(ruleSet.draftRevision || 1);
        let previous = ruleSet.approval || {};
        if (previous.status === 'PENDING' && Number(previous.draftRevision) === draftRevision) {
            return { code: 'RULE_APPROVAL_PENDING', data: previous };
        }

        if (previous.status === 'REJECTED' && Number(previous.draftRevision) === draftRevision)
            throw new Error('Revise the rejected rules draft before starting a new review');
        let instanceCode = this.instanceCode(ruleSet.code, draftRevision);
        let runtimeOperation = {
            definitionCode: this.settings().definitionCode || approvalDefaults.definitionCode,
            instanceCode: instanceCode,
            name: 'Rules policy review: ' + ruleSet.code,
            context: {
                enterpriseCode: request.authData && request.authData.entCode,
                ruleSetCode: ruleSet.code,
                draftRevision: draftRevision,
                consumerModule: ruleSet.consumerModule,
                policyType: ruleSet.policyType,
                scopeType: ruleSet.scopeType,
                scopeCode: ruleSet.scopeCode,
                correlationId: request.correlationId || request.requestId,
                requestedBy: this.actor(request),
            },
        };
        Object.keys(runtimeOperation.context).forEach(
            key => runtimeOperation.context[key] === undefined && delete runtimeOperation.context[key]
        );
        if (Buffer.byteLength(JSON.stringify(runtimeOperation.context), 'utf8') > 65536) {
            throw new Error('Rules approval context exceeds the allowed boundary');
        }
        let result = await this.startProcess(request, runtimeOperation);
        const instance = result?.data?.instance;
        if (
            !['SUC_PROCESS_00007', 'SUC_PROCESS_00000'].includes(result?.code) ||
            [result, result?.data, instance].some(
                value =>
                    !value ||
                    value.error ||
                    value.failed === true ||
                    value.success === false ||
                    value.acknowledged === false ||
                    (value.errors !== undefined && (!Array.isArray(value.errors) || value.errors.length))
            ) ||
            instance.code !== instanceCode ||
            instance.definitionCode !== runtimeOperation.definitionCode ||
            instance.startCompleted !== true ||
            !['RUNNING', 'WAITING'].includes(instance.status) ||
            Object.entries(runtimeOperation.context).some(([key, value]) => instance.context?.[key] !== value)
        )
            throw new Error('Rules approval Process start could not be confirmed');
        const actualInstanceCode = instance.code;
        let approval = {
            status: 'PENDING',
            draftRevision: draftRevision,
            processDefinitionCode: runtimeOperation.definitionCode,
            processInstanceCode: actualInstanceCode,
            enterpriseCode: runtimeOperation.context.enterpriseCode,
            processVersion: instance.version,
            requestedBy: this.actor(request),
            requestedAt: new Date(),
            correlationId: runtimeOperation.context.correlationId,
        };
        lifecycle.assertDraftWrite(
            await SERVICE.DefaultRuleSetService.update(
                lifecycle.serviceRequest(request, {
                    query: {
                        code: ruleSet.code,
                        status: 'DRAFT',
                        draftRevision,
                        'approval.status': previous.status ?? { $exists: false },
                    },
                    model: { $set: { approval } },
                })
            )
        );
        if (SERVICE.DefaultRuleAuditService) {
            await SERVICE.DefaultRuleAuditService.record(request, {
                ruleSetCode: ruleSet.code,
                draftRevision: draftRevision,
                eventType: 'RULE_SET_SUBMITTED_FOR_APPROVAL',
                outcome: 'SUCCESS',
                metadata: {
                    processDefinitionCode: runtimeOperation.definitionCode,
                    processInstanceCode: actualInstanceCode,
                },
            });
        }
        return { code: 'RULE_APPROVAL_PENDING', data: approval };
    },

    /**
     * Apply the claimed decision to the exact pending revision and return workflow evidence.
     * @param {Object} request Caller context with tenant, authData.
     * @param {Object} execution Claimed Workflow execution.
     * @returns {Promise}
     * @throws {Error} Rules Process source context is invalid or Rules approval revision correlation failed.
     */
    applyProcessDecision: async function (request, execution) {
        let instance = (execution && execution.instance) || {};
        let context = instance.context || {};
        let decision =
            (execution && execution.body && execution.body.decision) || (execution && execution.decision) || {};
        if (!context.ruleSetCode || !Number.isInteger(Number(context.draftRevision))) {
            throw new Error('Rules Process source context is invalid');
        }
        let lifecycle = SERVICE.DefaultRuleDefinitionLifecycleService;
        let ruleSet = await lifecycle.requireRuleSet(request, context.ruleSetCode);
        let approval = ruleSet.approval || {};
        if (
            approval.processInstanceCode !== instance.code ||
            Number(approval.draftRevision) !== Number(context.draftRevision)
        ) {
            throw new Error('Rules approval revision correlation failed');
        }
        if (execution.reviewedSubject) {
            const subject = execution.reviewedSubject;
            if (
                !context.enterpriseCode ||
                approval.enterpriseCode !== context.enterpriseCode ||
                subject.enterpriseCode !== approval.enterpriseCode ||
                subject.tenant !== request.tenant ||
                subject.actor !== execution.actor ||
                subject.taskCode !== execution.taskCode ||
                !subject.actor ||
                !subject.taskCode ||
                approval.requestedBy !== context.requestedBy ||
                approval.correlationId !== context.correlationId ||
                !Number.isSafeInteger(approval.processVersion) ||
                approval.processVersion !== instance.version ||
                approval.processDefinitionCode !== instance.definitionCode ||
                this.instanceCode(ruleSet.code, approval.draftRevision) !== instance.code ||
                ruleSet.code !== context.ruleSetCode ||
                ruleSet.draftRevision !== context.draftRevision ||
                ['consumerModule', 'policyType', 'scopeType', 'scopeCode'].some(key => ruleSet[key] !== context[key])
            )
                throw new Error('Rules decision differs from the original reviewed policy revision');
        }
        let approved = decision.approved === true || decision.action === 'APPROVE';
        let rejected = decision.approved === false || decision.action === 'REJECT';
        if (approved === rejected) throw new Error('Rules approval decision is invalid');

        let actor =
            execution.actor ||
            (request.authData && (request.authData.loginId || request.authData.serviceId || request.authData.code));
        let completedAt = new Date();
        if (approval.status === (approved ? 'APPROVED' : 'REJECTED')) {
            return { status: 'COMPLETED', output: { ruleSetCode: ruleSet.code, policyStatus: ruleSet.status } };
        }
        if (approval.status !== 'PENDING' || ruleSet.status !== 'DRAFT') {
            throw new Error('Rules policy is not awaiting this approval decision');
        }

        if (!approved) {
            lifecycle.assertDraftWrite(
                await SERVICE.DefaultRuleSetService.update(
                    lifecycle.serviceRequest(request, {
                        query: {
                            code: ruleSet.code,
                            status: 'DRAFT',
                            draftRevision: Number(context.draftRevision),
                            'approval.status': 'PENDING',
                            'approval.processInstanceCode': instance.code,
                        },
                        model: {
                            $set: {
                                approval: Object.assign({}, approval, {
                                    status: 'REJECTED',
                                    decidedBy: actor,
                                    decidedAt: completedAt,
                                    reason: decision.reason,
                                }),
                            },
                        },
                    })
                )
            );
            if (SERVICE.DefaultRuleAuditService) {
                await SERVICE.DefaultRuleAuditService.record(request, {
                    ruleSetCode: ruleSet.code,
                    draftRevision: Number(context.draftRevision),
                    eventType: 'RULE_SET_APPROVAL_REJECTED',
                    outcome: 'REJECTED',
                    actor: actor,
                    reason: decision.reason,
                    metadata: { processInstanceCode: instance.code },
                });
            }
            return {
                status: 'COMPLETED',
                output: { ruleSetCode: ruleSet.code, policyStatus: 'DRAFT', decision: 'REJECTED' },
            };
        }

        let published = await lifecycle.publishRuleSetDraft(
            Object.assign({}, request, {
                ruleSetCode: ruleSet.code,
                processInstanceCode: instance.code,
                approvedBy: actor,
                approvedAt: completedAt,
                changeReason: decision.reason || 'Approved through Process',
            })
        );
        return {
            status: 'COMPLETED',
            output: {
                ruleSetCode: ruleSet.code,
                policyStatus: published.data.status,
                version: published.data.version,
                decision: 'APPROVED',
            },
        };
    },
};
