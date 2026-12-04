/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/** @module customerFeedback/src/service/defaultCustomerFeedbackLifecycleService @description Applies optimistic feedback transitions, resolutions, follow-up outcomes, and downstream handoff evidence. @layer service @owner customerFeedback @override Later modules may extend configured transitions without weakening audit or owner boundaries. */
const lifecycle = require('../../../engagementCore/src/utils/utils');
const ownerDefaults = require('../../config/properties').customerFeedback;
const policyValues = require('../../../engagementCore/src/utils/engagementPolicyValues');

module.exports = {
    /** Applies an explicitly admitted action to its acknowledged original item revision. */
    transition: function (feedback, command, configuration) {
        const revision = lifecycle.nextRevision(feedback.revision, command.expectedRevision, 'ERR_FEEDBACK_00004');
        const transitions = configuration?.lifecycle?.transitions || {};
        const actions = Object.hasOwn(transitions, feedback.status) ? transitions[feedback.status] : undefined;
        const target = actions && Object.hasOwn(actions, command.action) ? actions[command.action] : undefined;
        if (typeof target !== 'string' || !target.trim())
            throw SERVICE.DefaultCustomerFeedbackGovernanceService.error('ERR_FEEDBACK_00005', 'invalid feedback transition');
        const value = Object.assign({}, feedback, { status: target, revision });
        if (target === 'RESOLVED') value.resolvedAt = command.now || new Date();
        if (target === 'CLOSED') value.closedAt = command.now || new Date();
        return value;
    },
    /** Creates the next immutable-style resolution version. */ resolution: function (feedback, previous, command) { if (!['IN_PROGRESS', 'WAITING_CUSTOMER', 'WAITING_INTERNAL', 'ESCALATED', 'RESOLVED'].includes(feedback.status)) throw SERVICE.DefaultCustomerFeedbackGovernanceService.error('ERR_FEEDBACK_00005', 'feedback is not resolvable'); return { tenant: feedback.tenant, feedbackCode: feedback.code, version: Math.max(0, ...(previous || []).map(item => Number(item.version || 0))) + 1, outcomeCode: command.outcomeCode, summary: command.summary, customerConfirmed: command.customerConfirmed, resolvedBy: command.actorId, resolvedAt: command.now || new Date(), status: command.customerConfirmed === true ? 'ACCEPTED' : 'RESOLVED', correlationId: feedback.correlationId }; },
    /** Records a bounded closed-loop follow-up outcome. */ followUp: function (feedback, previous, command, policy) { let attempt = Math.max(0, ...(previous || []).map(item => Number(item.attempt || 0))) + 1; if (attempt > policyValues.integer((policy || {}).maximumAttempts, ownerDefaults.followUp.maximumAttempts, 'maximumAttempts', 0)) throw SERVICE.DefaultCustomerFeedbackGovernanceService.error('ERR_FEEDBACK_00006', 'follow-up attempt limit reached'); if (!((policy || {}).channels || []).includes(command.channel)) throw SERVICE.DefaultCustomerFeedbackGovernanceService.error('ERR_FEEDBACK_00006', 'follow-up channel is not allowed'); return { tenant: feedback.tenant, feedbackCode: feedback.code, channel: command.channel, status: command.status || 'OFFERED', attempt: attempt, providerReference: command.providerReference, outcomeCode: command.outcomeCode, occurredAt: command.now || new Date(), correlationId: feedback.correlationId }; },
    /** Creates a retryable reference to another domain owner. */ handoff: function (feedback, command) { return { tenant: feedback.tenant, feedbackCode: feedback.code, targetModule: command.targetModule, targetOperation: command.targetOperation, idempotencyKey: command.idempotencyKey, status: 'PENDING', attemptCount: 0, correlationId: feedback.correlationId }; }
};
