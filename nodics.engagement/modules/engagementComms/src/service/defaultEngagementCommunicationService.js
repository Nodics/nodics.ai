/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
'use strict';
/** @module engagementComms/src/service/defaultEngagementCommunicationService @description Translates bounded Engagement scenarios into the one-way provider-neutral Communication request port. @layer service @owner engagementComms @override Projects may map additional scenarios without taking template or transport authority. */
module.exports = {
    /** Identifies the contributing Engagement capability for correlation. */
    sourceModule: function (domainType) {
        const sources = { CONTACT: 'contactSubmission', FEEDBACK: 'customerFeedback', REVIEW: 'customerReview', TESTIMONIAL: 'testimonial' };
        return Object.hasOwn(sources, domainType) ? sources[domainType] : 'engagementCore';
    },

    /** Delegates one explicitly selected scenario to the caller's Communication port. */
    request: async function (context, port, policy) {
        if (policy?.enabled !== true)
            return { status: 'DEFERRED', reason: 'BRIDGE_DISABLED', domainStateChanged: false, correlationId: context.correlationId };
        const templates = policy.acknowledgementTemplates;
        const templateCode = context.templateCode || (templates && Object.hasOwn(templates, context.domainType)
            ? templates[context.domainType] : undefined);
        if (typeof templateCode !== 'string' || !templateCode.trim())
            throw new Error('engagement communication scenario is not mapped');
        const purpose = context.purpose || 'TRANSACTIONAL';
        if (!Array.isArray(policy.allowedPurposes) || typeof purpose !== 'string' || !policy.allowedPurposes.includes(purpose))
            throw new Error('engagement communication purpose is not allowed');
        if (typeof context.tenant !== 'string' || !context.tenant.trim())
            throw new Error('engagement communication tenant is required');
        const command = {
            tenant: context.tenant, sourceModule: this.sourceModule(context.domainType),
            sourceType: context.domainType, sourceCode: context.domainCode, templateCode,
            recipientId: context.recipientId, recipientAddressReference: context.recipientAddressReference,
            purpose, channel: context.channel || policy.defaultChannel, locale: context.locale || 'en',
            variables: context.variables || {}, idempotencyKey: context.idempotencyKey ||
                ['engagement', context.domainType, context.domainCode, templateCode].join(':'),
            expiresAt: context.expiresAt, correlationId: context.correlationId,
        };
        try {
            const result = await port.request(command);
            return { intentCode: result.intentCode, status: result.status, providerReference: result.providerReference, correlationId: result.correlationId };
        } catch (error) {
            return { status: 'DEFERRED', reason: 'COMMUNICATION_UNAVAILABLE', errorCode: error?.code, domainStateChanged: false, correlationId: context.correlationId };
        }
    },
};
