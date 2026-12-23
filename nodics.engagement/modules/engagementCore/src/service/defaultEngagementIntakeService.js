/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
const crypto = require('crypto');
const UTILS = require('../utils/utils');
const submissionDefinition = require('../schemas/schemas').engagementCore.engagementSubmission.definition;

/**
 * @module engagementCore/src/service/defaultEngagementIntakeService
 * @description Coordinates validation, protection, idempotent persistence, and auditable acceptance.
 * @layer service
 * @owner engagementCore
 * @override Later modules may decorate intake while preserving ordering and fail-closed controls.
 */
module.exports = {
    /**
     * Validate intake and create the submission through the supplied repository and workflow context.
     * @param {Object} request Engagement request in the caller’s scope.
     * @param {Object} context Owner dependencies and caller scope.
     * @returns {Promise}
     * @throws {TypeError} Invalid domain intake digest.
     */
    submit: async function (request, context) {
        context = context || {};
        let validated = context.validationService.validate(request, context.configuration || {});
        // A Contact reconstruction must bind the complete validated form. Risk filtering still owns external evidence.
        const digestPayload = payload =>
            crypto
                .createHash('sha256')
                .update(JSON.stringify(payload || {}))
                .digest('hex');
        const domainInputHash = context.domainDecisionHash ? digestPayload(validated.payload) : undefined;
        let protectedResult = await context.protectionService.protect(
            validated,
            (context.configuration || {}).protection || {},
            context.riskAdapter
        );
        let normalized = protectedResult.request;
        const riskEvidenceHash = digestPayload(normalized.payload);
        let existing = await context.repository.findByIdempotencyKey(normalized.tenant, normalized.idempotencyKey);
        const ownerId = normalized.ownerId || UTILS.resolvePrincipalId(normalized);
        const referenceCode = value => (value && typeof value === 'object' ? value.code : value);
        const suppliedEnterprise = referenceCode(normalized.enterprise);
        const signedEnterprise = normalized.authData?.enterpriseCode ?? normalized.authData?.entCode;
        if (
            signedEnterprise !== undefined &&
            [suppliedEnterprise, normalized.authData?.entCode].some(
                value => value != null && value !== signedEnterprise
            )
        )
            throw Object.assign(new Error('Engagement Enterprise scope differs'), { code: 'ERR_ENG_00003' });
        const enterprise = suppliedEnterprise ?? signedEnterprise;
        const replay = existing => {
            const scope = {
                tenant: normalized.tenant,
                idempotencyKey: normalized.idempotencyKey,
                ownerId,
                // A retry can use only the original persisted Enterprise, including the unbound guest scope.
                enterprise,
                site: referenceCode(normalized.site),
                domainType: normalized.domainType,
                source: normalized.source,
                channel: normalized.channel,
            };
            if (!Object.entries(scope).every(([key, value]) => (existing[key] ?? null) === (value ?? null)))
                throw Object.assign(new Error('Engagement submission replay scope differs'), { code: 'ERR_ENG_00003' });
            return {
                submission: context.validationService.assertReplay(
                    existing,
                    existing.domainDecisionHash ? domainInputHash : riskEvidenceHash
                ),
                duplicate: true,
                reasonCode: 'ENG_DUPLICATE',
            };
        };
        if (existing) return replay(existing);
        // Domain admission runs only for new work. Exact prior receipts retain the original validated input digest.
        if (context.beforeFirstSubmission) await context.beforeFirstSubmission();
        let timestamp = UTILS.now(normalized);
        let submission = [
            'tenant',
            'enterprise',
            'site',
            'channel',
            'locale',
            'source',
            'domainType',
            'domainCode',
            'correlationId',
            'idempotencyKey',
            'processDefinitionCode',
            'processInstanceCode',
            'processTaskCode',
            'retentionPolicyCode',
            'legalHold',
            'closedAt',
        ].reduce((model, key) => {
            if (normalized[key] !== undefined) model[key] = normalized[key];
            return model;
        }, {});
        ['enterprise', 'site'].forEach(key => {
            if (submission[key] !== undefined) submission[key] = referenceCode(submission[key]);
        });
        if (enterprise != null) submission.enterprise = enterprise;
        Object.assign(submission, {
            ownerId,
            processingStatus: submissionDefinition.processingStatus.default,
            revision: submissionDefinition.revision.default,
            requestHash: domainInputHash ?? riskEvidenceHash,
            receivedAt: timestamp,
        });
        if (context.domainDecisionHash) {
            const digest = context.domainDecisionHash(submission);
            if (typeof digest !== 'string' || !/^[a-f0-9]{64}$/.test(digest))
                throw new TypeError('Invalid domain intake digest');
            submission.domainDecisionHash = digest;
        }
        try {
            submission = await context.repository.create(submission);
        } catch (error) {
            const winner = await context.repository.findByIdempotencyKey(normalized.tenant, normalized.idempotencyKey);
            if (!winner) throw error;
            return replay(winner);
        }
        replay(submission);
        return {
            submission: submission,
            duplicate: false,
            reasonCode: 'ENG_ACCEPTED',
            risk: protectedResult.risk,
            event: {
                type: 'engagement.submission.accepted',
                tenant: submission.tenant,
                aggregateCode: submission.code,
                correlationId: submission.correlationId,
            },
        };
    },
};
