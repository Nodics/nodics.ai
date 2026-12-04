/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
'use strict';
const crypto = require('crypto');
/** @module engagementCore/src/service/defaultEngagementAutomationGovernanceService @description Governs optional AI and deterministic automation proposals, evaluation evidence, human review, override, and safe fallback. @layer service @owner engagementCore @override Projects may replace adapters while preserving evidence, evaluation, fallback, and no-direct-action rules. */
const ownerDefaults = require('../../config/properties').engagementCore;
const policyValues = require('../utils/engagementPolicyValues');

module.exports = {
    /** Resolves the installed owner's policy and any operation-specific selection. */
    policy: function (selection) {
        const owner = ownerDefaults.automation;
        const active = global.CONFIG?.get?.('engagementCore')?.automation || {};
        return {
            ...owner, ...active, ...selection,
            evaluation: { ...owner.evaluation, ...active.evaluation, ...selection?.evaluation }
        };
    },

    /** Rejects protected input before either adapter receives it and retains the original JSON hash. */
    evidence: function (record, policy) {
        const active = this.policy(policy);
        const prohibited = new Set([...ownerDefaults.automation.prohibitedInputFields, ...active.prohibitedInputFields]
            .map(key => key.toLowerCase()));
        const serialized = JSON.stringify(record, (key, value) => {
            if (prohibited.has(key.toLowerCase())) throw new Error('automation input contains prohibited fields');
            return value;
        });
        return {
            sourceRevision: Number(record.revision || 0),
            sourceHash: crypto.createHash('sha256').update(serialized).digest('hex')
        };
    },

    /** Creates one advisory proposal and invokes the deterministic fallback at most once. */
    propose: async function (capability, record, context, adapter, fallback, selection) {
        const policy = this.policy(selection);
        if (policy.enabled !== true) throw new Error('Engagement automation is disabled');
        const evidence = this.evidence(record, policy);
        let source = 'RULE';
        let result;
        let fallbackContext = context;
        if (adapter && policy.aiEnabled === true) {
            try {
                result = await adapter.propose(capability, record, context);
                if (![result?.providerCode, result?.modelReference, result?.promptVersion].every(value => typeof value === 'string' && value.trim())) {
                    throw new Error('AI proposal is missing source references');
                }
                source = 'AI';
            } catch (error) {
                if (policy.deterministicFallbackRequired !== true) throw error;
                fallbackContext = { ...context, fallbackReason: error.code || 'PROVIDER_UNAVAILABLE' };
            }
        }
        if (source === 'RULE') result = await fallback(capability, record, fallbackContext);
        const confidenceValue = Number(result.confidence ?? 0);
        if (!Number.isFinite(confidenceValue)) throw new RangeError('Invalid Engagement proposal confidence');
        const confidence = Math.max(0, Math.min(1, confidenceValue));
        const output = result.output || {};
        const core = global.CONFIG?.get?.('engagementCore') || {};
        const limit = policyValues.integer(core.validation?.maximumPayloadBytes, ownerDefaults.validation.maximumPayloadBytes, 'maximumPayloadBytes', 0);
        if (Buffer.byteLength(JSON.stringify(output), 'utf8') > limit) throw new RangeError('Engagement proposal output exceeds the configured maximum');
        const reviewRequired = ownerDefaults.automation.humanReviewCapabilities.includes(capability)
            || policy.humanReviewCapabilities.includes(capability)
            || confidence < policyValues.fraction(policy.minimumConfidence, ownerDefaults.automation.minimumConfidence, 'minimumConfidence');
        return {
            tenant: context.tenant, capability, domainType: context.domainType, domainCode: record.code,
            ...evidence, output, confidence, source,
            providerCode: source === 'AI' ? result.providerCode : undefined,
            modelReference: source === 'AI' ? result.modelReference : undefined,
            promptVersion: source === 'AI' ? result.promptVersion : undefined,
            policyVersion: policyValues.text(policy.policyVersion, ownerDefaults.automation.policyVersion, 'policyVersion'),
            status: reviewRequired ? 'REVIEW_REQUIRED' : 'PROPOSED', explanation: result.explanation,
            decidedAt: context.now || new Date(), correlationId: context.correlationId, directActionAllowed: false
        };
    },
    /** Applies an explicit human disposition without executing a domain action. */ review: function (decision, command) { if (!command.actorId || !command.reason || !['ACCEPTED', 'OVERRIDDEN', 'REJECTED'].includes(command.status)) throw new Error('valid human review actor, reason, and status are required'); return Object.assign({}, decision, { output: command.status === 'OVERRIDDEN' ? command.output : decision.output, status: command.status, reviewedBy: command.actorId, reviewReason: command.reason, reviewedAt: command.now || new Date(), directActionAllowed: false }); },
    /** Evaluates one versioned automation capability against the effective owner thresholds. */
    evaluate: function (command, selection) {
        const policy = this.policy(selection);
        const evaluation = policy.evaluation;
        const minimum = policyValues.integer(evaluation.minimumSampleSize, ownerDefaults.automation.evaluation.minimumSampleSize, 'minimumSampleSize');
        const count = policyValues.integer(command.sampleSize, 0, 'sampleSize', 0);
        if (count < minimum) throw new Error('evaluation sample is below policy minimum');
        const metrics = command.metrics || {};
        const errorRate = policyValues.fraction(metrics.errorRate, undefined, 'errorRate');
        const maximum = policyValues.fraction(evaluation.maximumErrorRate, ownerDefaults.automation.evaluation.maximumErrorRate, 'maximumErrorRate');
        let passed = errorRate <= maximum;
        for (const metric of evaluation.requiredMetrics) {
            if (metrics[metric] === undefined) throw new Error('required evaluation metric missing: ' + metric);
            const numeric = value => typeof value === 'string' && value.trim() ? Number(value) : value;
            const score = numeric(metrics[metric]);
            const threshold = numeric(command.thresholds?.[metric] === undefined ? 0 : command.thresholds[metric]);
            if (!Number.isFinite(score) || !Number.isFinite(threshold)) throw new Error('invalid evaluation metric or threshold: ' + metric);
            if (score < threshold) passed = false;
        }
        return {
            ...command, policyVersion: policyValues.text(policy.policyVersion, ownerDefaults.automation.policyVersion, 'policyVersion'),
            passed, evaluatedAt: command.now || new Date()
        };
    },

    /** Reports whether the current runtime can submit work to an AI adapter. */
    availability: function (adapter, selection) {
        const policy = this.policy(selection);
        return {
            aiConfigured: Boolean(adapter), aiEnabled: Boolean(adapter && policy.enabled === true && policy.aiEnabled === true),
            deterministicFallback: policy.deterministicFallbackRequired === true, directActionAllowed: false
        };
    }
};
