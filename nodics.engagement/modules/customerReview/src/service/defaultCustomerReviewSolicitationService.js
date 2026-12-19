/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/** @module customerReview/src/service/defaultCustomerReviewSolicitationService @description Governs sentiment-neutral review eligibility, requests, reminders, sessions, and funnel evidence. @layer service @owner customerReview @override Projects may replace eligibility timing or delivery adapters but cannot select recipients by predicted sentiment. */
const ownerDefaults = require('../../config/properties').customerReview;
const acquisitionEvents = require('../schemas/schemas').customerReview.customerReviewAcquisitionEvent.definition.eventType.enum;
const policyValues = require('../../../engagementCore/src/utils/engagementPolicyValues');

module.exports = {
    /** Rejects sentiment-conditioned acquisition policy and returns eligibility timing. */
    eligible: function (interaction, policy, now) { policy = policy || {}; now = now || new Date(); if (interaction.predictedSentiment !== undefined || interaction.predictedRating !== undefined || interaction.sentimentSegment !== undefined) { let error = new Error('review solicitation cannot select by sentiment or predicted rating'); error.code = 'ERR_REVIEW_00015'; throw error; } if (!interaction.fulfilledAt && !interaction.completedAt) return { eligible: false, reason: 'INTERACTION_NOT_COMPLETED' }; if (interaction.reviewOptOut === true || interaction.suppressed === true) return { eligible: false, reason: 'CUSTOMER_SUPPRESSED' }; let completed = new Date(interaction.fulfilledAt || interaction.completedAt); let eligibleAt = new Date(completed.getTime() + policyValues.integer(policy.delayAfterFulfillmentHours, ownerDefaults.solicitation.delayAfterFulfillmentHours, 'delayAfterFulfillmentHours', 0) * 3600000); return { eligible: eligibleAt <= now, eligibleAt: eligibleAt, reason: eligibleAt <= now ? 'ELIGIBLE' : 'WAITING_PERIOD' }; },
    /** Creates one channel-neutral and idempotent request record. */
    request: function (interaction, command, policy) { policy = policy || {}; let outcome = this.eligible(interaction, policy, command.now); if (!outcome.eligible) { let error = new Error(outcome.reason); error.code = 'ERR_REVIEW_00016'; throw error; } if (!(policy.allowedChannels || []).includes(command.channel)) { let error = new Error('review request channel is not allowed'); error.code = 'ERR_REVIEW_00017'; throw error; } let expiresAt = new Date((command.now || new Date()).getTime() + policyValues.integer(policy.requestExpiryDays, ownerDefaults.solicitation.requestExpiryDays, 'requestExpiryDays') * 86400000); return { tenant: command.tenant, ownerId: interaction.ownerId, eligibilityType: interaction.type || 'PURCHASE', sourceModule: interaction.sourceModule, sourceRecordCode: interaction.code, targetCodes: command.targetCodes, channel: command.channel, status: 'PLANNED', eligibleAt: outcome.eligibleAt, expiresAt: expiresAt, reminderCount: 0, policyVersion: policyValues.text(policy.policyVersion, ownerDefaults.solicitation.policyVersion, 'policyVersion'), idempotencyKey: command.idempotencyKey, correlationId: command.correlationId }; },
    /** Confirms the required original expiry before offering a reminder or issuing a review session. */
    isUnexpired: function (request, now) {
        const expiry = request?.expiresAt;
        if (!(expiry instanceof Date || typeof expiry === 'string' || typeof expiry === 'number')) return false;
        return new Date(expiry).getTime() > now.getTime();
    },
    /** Decides whether a reminder is allowed without inspecting review sentiment. */
    reminder: function (request, policy, now) {
        policy = policy || {};
        now = now || new Date();
        if (!['OFFERED', 'DELIVERED', 'OPENED', 'STARTED'].includes(request?.status) ||
            !this.isUnexpired(request, now) || request.reviewOptOut === true || request.suppressed === true)
            return { allowed: false, reason: 'TERMINAL' };
        const count = request.reminderCount ?? 0;
        if (!Number.isSafeInteger(count) || count < 0 ||
            count >= policyValues.integer(policy.maximumReminders, ownerDefaults.solicitation.maximumReminders, 'maximumReminders', 0))
            return { allowed: false, reason: 'LIMIT_REACHED' };
        if ([request.eligibleAt, request.nextReminderAt].some(date => date != null && !(new Date(date).getTime() <= now.getTime())))
            return { allowed: false, reason: 'NOT_DUE' };
        const hour = now.getUTCHours();
        const start = policyValues.integer(policy.quietPeriodStartHour, ownerDefaults.solicitation.quietPeriodStartHour, 'quietPeriodStartHour', 0, 23);
        const end = policyValues.integer(policy.quietPeriodEndHour, ownerDefaults.solicitation.quietPeriodEndHour, 'quietPeriodEndHour', 0, 23);
        if (start < end ? hour >= start && hour < end : hour >= start || hour < end)
            return { allowed: false, reason: 'QUIET_PERIOD' };
        const delay = policyValues.integer(policy.reminderDelayHours, ownerDefaults.solicitation.reminderDelayHours, 'reminderDelayHours', 0);
        return { allowed: true, next: { ...request, reminderCount: count + 1, nextReminderAt: new Date(now.getTime() + delay * 3600000) } };
    },
    /** Creates one multi-target submission session. */
    session: function (request, now) { if (!request || !['OFFERED', 'DELIVERED', 'OPENED', 'STARTED'].includes(request.status)) { let error = new Error('review request is unavailable'); error.code = 'ERR_REVIEW_00018'; throw error; } now = now || new Date(); if (!this.isUnexpired(request, now)) { let error = new Error('review request expired'); error.code = 'ERR_REVIEW_00018'; throw error; } return { tenant: request.tenant, ownerId: request.ownerId, requestCode: request.code, targetCodes: request.targetCodes, completedTargetCodes: [], status: 'OPEN', startedAt: now, expiresAt: request.expiresAt, revision: 0, correlationId: request.correlationId }; },
    /** Aggregates acquisition funnel counts from content-free events. */
    funnel: function (events) {
        const counts = Object.fromEntries(acquisitionEvents.map(type => [type, 0]));
        for (const event of events || []) {
            if (event && Object.hasOwn(counts, event.eventType)) counts[event.eventType]++;
        }
        return counts;
    }
};
