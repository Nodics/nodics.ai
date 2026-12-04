/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/** @module customerFeedback/src/service/defaultCustomerFeedbackInsightService @description Creates advisory traceable insights with correction and deletion propagation. @layer service @owner customerFeedback @override Rules or AI adapters may propose values but cannot remove source traceability or human control. */
const ownerDefaults = require('../../config/properties').customerFeedback;
const policyValues = require('../../../engagementCore/src/utils/engagementPolicyValues');

module.exports = {
    /** An explicit deployment denial affects only fresh advisory generation. */
    assertEnabled: function (policy) {
        if (policy?.enabled !== undefined && policy.enabled !== true)
            throw SERVICE.DefaultCustomerFeedbackGovernanceService.error('ERR_FEEDBACK_00008', 'feedback insights are disabled');
    },
    /** Creates an advisory insight from all its visible sources in the command tenant. */
    derive: function (sourceFeedback, command, policy) {
        this.assertEnabled(policy);
        if (!command.tenant || !Array.isArray(sourceFeedback) || !sourceFeedback.length ||
            sourceFeedback.some(item => !item?.code || item.tenant !== command.tenant || item.anonymizedAt || item.ownerId === 'ANONYMIZED'))
            throw SERVICE.DefaultCustomerFeedbackGovernanceService.error('ERR_FEEDBACK_00001', 'feedback source unavailable');
        const confidence = policyValues.fraction(command.confidence, 0, 'confidence');
        const minimum = policyValues.fraction(policy?.minimumConfidence, ownerDefaults.insight.minimumConfidence, 'minimumConfidence');
        return {
            tenant: command.tenant, insightType: command.insightType, sourceFeedbackCodes: sourceFeedback.map(item => item.code),
            value: command.value, confidence, source: command.source || 'RULE',
            policyVersion: policyValues.text(policy?.policyVersion, ownerDefaults.insight.policyVersion, 'policyVersion'),
            modelReference: command.modelReference, promptVersion: command.promptVersion,
            status: confidence >= minimum ? 'PROPOSED' : 'REJECTED', generatedAt: command.now || new Date(),
            correlationId: command.correlationId,
        };
    },
    /** Applies an auditable human correction. */ correct: function (insight, command) { if (insight.status === 'DELETED') throw SERVICE.DefaultCustomerFeedbackGovernanceService.error('ERR_FEEDBACK_00001', 'feedback source unavailable'); return Object.assign({}, insight, { value: command.value, status: 'CORRECTED', correctedBy: command.actorId, correctionReason: command.reason }); },
    /** Marks every insight referencing deleted source evidence as deleted. */ propagateDeletion: function (feedbackCode, insights, now) { return (insights || []).filter(item => (item.sourceFeedbackCodes || []).includes(feedbackCode)).map(item => Object.assign({}, item, { status: 'DELETED', deletedAt: now || new Date() })); },
    /** Returns deterministic fallback capability when AI is unavailable. */ availability: function (adapter) { return { aiAvailable: Boolean(adapter), deterministicFallback: true, directActionAllowed: false }; }
};
