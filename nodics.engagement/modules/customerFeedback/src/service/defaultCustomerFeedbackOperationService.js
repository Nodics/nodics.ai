/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/** @module customerFeedback/src/service/defaultCustomerFeedbackOperationService @description Implements bounded public, customer, and operator feedback use cases. @layer service @owner customerFeedback @override Later modules may extend actions through secured engagement gateway contracts. */
const engagement = require('../../../engagementCore/src/utils/utils');
const ownerPolicy = require('../../config/properties').customerFeedback;
const policyValues = require('../../../engagementCore/src/utils/engagementPolicyValues');

module.exports = {
    /** Enforces the domain owner's rollout decision independently of operation authorization. */
    assertEnabled: async function (request, publicOperation) {
        const activation = SERVICE.DefaultEngagementCapabilityActivationService;
        const deploymentSelection = CONFIG.get('engagement')?.capabilities?.customerFeedback;
        const scopedSelection = CONFIG.get('engagement', request.tenant)?.capabilities?.customerFeedback;
        const selected = scopedSelection === false ? false : deploymentSelection;
        const enabled = activation
            ? await activation.enabled(request, "customerFeedback", publicOperation, selected)
            : typeof NODICS === 'undefined' && selected === true;
        if (!enabled)
            throw SERVICE.DefaultCustomerFeedbackGovernanceService.error('ERR_FEEDBACK_00008', 'customer feedback is disabled');
    },
    /** Resolves the authenticated principal when available. */ principal: function (request) { let auth = request.authData || {}; if (auth.tenant !== undefined && auth.tenant !== request.tenant)
            throw SERVICE.DefaultCustomerFeedbackGovernanceService.error('ERR_FEEDBACK_00002', 'feedback scope mismatch');
        return auth.principalId || auth.code || auth.loginId; },
    /** Records the effective retention policy alongside a fresh submission's tenant and owner. */
    submit: async function (request) {
        await this.assertEnabled(request, request.authData?.tokenType ? undefined : "submitFeedback");
        const configuration = CONFIG.get('customerFeedback', request.tenant) || {};
        const principal = this.principal(request);
        const inputFields = ['type', 'targetType', 'targetCode', 'subject', 'message', 'structuredAnswers', 'scores', 'desiredOutcome',
            'attachmentCodes', 'preferredChannel', 'formDefinitionCode', 'formVersion'];
        const anonymous = request.payload.anonymous === true || !principal;
        const customerFields = Object.fromEntries(inputFields.filter(field => Object.hasOwn(request.payload, field)).map(field => [field, request.payload[field]]));
        const input = Object.assign(customerFields, {
            tenant: request.tenant, enterpriseCode: engagement.enterpriseCode(request), ownerId: anonymous ? undefined : principal, anonymous,
            retentionPolicyCode: policyValues.text(configuration.retention?.policyCode, ownerPolicy.retention.policyCode, 'retention.policyCode'),
            correlationId: request.correlationId || request.requestId,
        });
        const value = SERVICE.DefaultCustomerFeedbackGovernanceService.validate(input, configuration.intake);
        return SERVICE.DefaultCustomerFeedbackRepositoryService.save('customerFeedback', request.tenant, value, principal ? request.authData : undefined);
    },
    /** Lists only feedback attached to a known authenticated owner. */
    listOwn: async function (request) {
        await this.assertEnabled(request);
        const ownerId = this.principal(request);
        if (!ownerId) throw SERVICE.DefaultCustomerFeedbackGovernanceService.error('ERR_FEEDBACK_00007', 'feedback owner is required');
        return SERVICE.DefaultCustomerFeedbackRepositoryService.list('customerFeedback', request.tenant, { ownerId }, request.authData, request.query?.limit);
    },
    /** Removes transport pagination controls before a query reaches persistence. */ filters: function (query) { let value = Object.assign({}, query || {}); ['limit', 'offset', 'page', 'pageSize', 'sort'].forEach(key => delete value[key]); return value; },
    /** Lists operator-scoped feedback. */ list: async function (request) { await this.assertEnabled(request); return SERVICE.DefaultCustomerFeedbackRepositoryService.list('customerFeedback', request.tenant, this.filters(request.query), request.authData, request.query && request.query.limit); },
    /** Executes one governed lifecycle action. */ act: async function (request) { await this.assertEnabled(request); let repository = SERVICE.DefaultCustomerFeedbackRepositoryService; let current = await repository.get('customerFeedback', request.tenant, request.feedbackCode, request.authData); if (!current) throw SERVICE.DefaultCustomerFeedbackGovernanceService.error('ERR_FEEDBACK_00001', 'feedback not found'); let value = SERVICE.DefaultCustomerFeedbackLifecycleService.transition(current, Object.assign({}, request.payload, { action: request.actionCode, actorId: this.principal(request) }), CONFIG.get('customerFeedback', request.tenant) || {}); const changes = { status: value.status, revision: value.revision };
        if (value.status === 'ASSIGNED') {
            const actor = this.principal(request);
            if (typeof actor !== 'string' || !actor.trim() || request.authData?.tokenType !== 'access' ||
                request.authData.tenant !== request.tenant || request.authData.isSystem ||
                request.authData.principalType !== 'human' || request.authData.runtimeScope ||
                (request.payload.assigneeId !== undefined && request.payload.assigneeId !== actor))
                throw SERVICE.DefaultCustomerFeedbackGovernanceService.error('ERR_FEEDBACK_00002', 'Only the current operator can claim feedback');
            changes.assigneeId = actor;
        }

        if (current.assigneeId && ['START', 'RESOLVE'].includes(request.actionCode) &&
            (current.assigneeId !== this.principal(request) || request.authData?.principalType !== 'human' ||
             request.authData.tokenType !== 'access' || request.authData.tenant !== request.tenant ||
             request.authData.isSystem || request.authData.runtimeScope))
            throw SERVICE.DefaultCustomerFeedbackGovernanceService.error('ERR_FEEDBACK_00002', 'The assigned operator must perform this step');
        if (value.status === 'RESOLVED') changes.resolvedAt = new Date();

        if (value.status === 'CLOSED') changes.closedAt = new Date();
        return repository.updateFeedback(request, current, { $set: changes });
    },
    /** Corrections can reference only a classification on the same case and Enterprise. */
    classify: async function (request) {
        await this.assertEnabled(request);
        const repository = SERVICE.DefaultCustomerFeedbackRepositoryService;
        const { tenant, authData, feedbackCode, payload } = request;
        const feedback = await repository.get('customerFeedback', tenant, feedbackCode, authData);
        const fields = ['category', 'topic', 'sentiment', 'priority', 'severity', 'source',
            'confidence', 'policyVersion', 'modelReference', 'correctedFromCode', 'evidence'];
        if (!feedback || !payload || Object.keys(payload).some(key => !fields.includes(key)))
            throw SERVICE.DefaultCustomerFeedbackGovernanceService.error('ERR_FEEDBACK_00001', 'feedback or classification unavailable');
        if (payload.correctedFromCode !== undefined) {
            const prior = await repository.get('customerFeedbackClassification', tenant, payload.correctedFromCode, authData);
            if (!prior || prior.feedbackCode !== feedbackCode)
                throw SERVICE.DefaultCustomerFeedbackGovernanceService.error('ERR_FEEDBACK_00001', 'classification unavailable');
        }
        return repository.save('customerFeedbackClassification', tenant, {
            ...payload, tenant, feedbackCode, source: payload.source || 'OPERATOR',
            confidence: policyValues.fraction(payload.confidence, 1, 'confidence'),
            policyVersion: payload.policyVersion || '1', correctedBy: this.principal(request),
            classifiedAt: new Date(), correlationId: feedback.correlationId,
        }, authData);
    },
    /** Uses the complete signed set of visible, same-tenant sources for a new advisory insight. */
    deriveInsight: async function (request) {
        await this.assertEnabled(request);
        const owner = SERVICE.DefaultCustomerFeedbackInsightService;
        const policy = CONFIG.get('customerFeedback', request.tenant)?.insight;
        owner.assertEnabled(policy);
        const repository = SERVICE.DefaultCustomerFeedbackRepositoryService;
        const codes = request.payload.feedbackCodes || [];
        const readSources = async () => {
            const rows = await Promise.all(codes.map(code => repository.get('customerFeedback', request.tenant, code, request.authData)));
            if (rows.some((source, index) => source?.code !== codes[index]))
                throw SERVICE.DefaultCustomerFeedbackGovernanceService.error('ERR_FEEDBACK_00001', 'feedback source unavailable');
            return rows;
        };
        const command = Object.assign({}, request.payload, { tenant: request.tenant, correlationId: request.correlationId || request.requestId });
        const insight = owner.derive(await readSources(), command, policy);
        // An interrupted generation contains no advisory value. Concurrent privacy can close this row before release.
        const provisional = await repository.save('customerFeedbackInsight', request.tenant,
            Object.assign({}, insight, { value: {}, status: 'DELETED', active: false }), request.authData);
        await this.assertEnabled(request);
        const verified = owner.derive(await readSources(), command, CONFIG.get('customerFeedback', request.tenant)?.insight);
        return repository.completeInsight(request, provisional, verified);
    },
    /** Executes a purpose-bound export or redaction against the signed tenant and original item revision. */
    privacy: async function (request) {
        const repository = SERVICE.DefaultCustomerFeedbackRepositoryService;
        const record = await repository.get('customerFeedback', request.tenant, request.domainCode, request.authData);
        if (!record || record.tenant !== request.tenant || record.enterpriseCode !== engagement.enterpriseCode(request))
            throw SERVICE.DefaultCustomerFeedbackGovernanceService.error('ERR_FEEDBACK_00001', 'feedback not found');
        if (!['EXPORT', 'ANONYMIZE'].includes(request.payload.operation))
            throw SERVICE.DefaultCustomerFeedbackGovernanceService.error('ERR_FEEDBACK_00002', 'unsupported privacy operation');
        const output = await SERVICE.DefaultEngagementPrivacyService.applyToOwner(request, record, {
            exportFields: ['code', 'type', 'targetType', 'targetCode', 'subject', 'message', 'structuredAnswers', 'scores', 'status', 'submittedAt', 'resolvedAt', 'closedAt'],
            redactFields: ['message', 'subject', 'desiredOutcome'], clearArrayFields: ['attachmentCodes'],
            removeFields: ['structuredAnswers', 'scores'],
        }, change => repository.updatePrivacy(change), 'ERR_FEEDBACK_00004');
        if (request.payload.operation === 'ANONYMIZE' && output.result.status === 'COMPLETED') {
            // A retry finishes retiring derived rows even when the original is already confirmed private.
            await repository.retireInsights(request, output.result.record, output.result.record.anonymizedAt);
        }
        return output;
    },
};
