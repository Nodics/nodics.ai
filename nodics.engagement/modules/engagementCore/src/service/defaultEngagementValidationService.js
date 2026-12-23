/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const ENUMS = require('../utils/enums');
const UTILS = require('../utils/utils');

/**
 * @module engagementCore/src/service/defaultEngagementValidationService
 * @description Validates provider-neutral intake invariants.
 * @layer service
 * @owner engagementCore
 * @override Later modules may add stricter validation but may not remove tenant, correlation, idempotency, or retention checks.
 */
const ownerDefaults = require('../../config/properties').engagementCore;
const policyValues = require('../utils/engagementPolicyValues');

module.exports = {
    /**
     * Raise the supplied Engagement error code with caller-facing context.
     * @param {string} code Owner identifier.
     * @param {string} message Diagnostic for the caller.
     * @returns {never}
     */
    fail: function (code, message) {
        let error =
            typeof CLASSES !== 'undefined' && CLASSES.NodicsError
                ? new CLASSES.NodicsError(code, message)
                : new Error(message);
        error.code = code;
        throw error;
    },

    /**
     * Validate the intake envelope and normalize its tenant and correlation fields.
     * @param {Object} request Caller context with tenant, correlationId, idempotencyKey, channel, submissionType.
     * @param {Object} configuration Effective tenant settings.
     * @returns {Object}
     */
    validate: function (request, configuration) {
        request = request || {};
        configuration = configuration || {};
        let validation = configuration.validation || {};
        let tenant = UTILS.normalizeString(request.tenant);
        let correlationId = UTILS.normalizeString(request.correlationId);
        let idempotencyKey = UTILS.normalizeString(request.idempotencyKey);
        const channel = UTILS.normalizeString(request.channel).toUpperCase() || 'API';
        if (!tenant) this.fail('ERR_ENG_00001', 'tenant is required');
        if (!correlationId) this.fail('ERR_ENG_00002', 'correlationId is required');
        if (!idempotencyKey) this.fail('ERR_ENG_00006', 'idempotencyKey is required');
        if (!UTILS.normalizeString(request.submissionType)) this.fail('ERR_ENG_00006', 'submissionType is required');
        if (!UTILS.normalizeString(request.retentionPolicyCode)) {
            this.fail('ERR_ENG_00011', 'retentionPolicyCode is required');
        }
        const allowedChannels =
            validation.allowedChannels === undefined ? ENUMS.EngagementChannel.definition : validation.allowedChannels;
        if (!Array.isArray(allowedChannels) || !allowedChannels.includes(channel)) {
            this.fail('ERR_ENG_00006', 'channel is not allowed');
        }
        let payloadBytes = Buffer.byteLength(JSON.stringify(request.payload || {}), 'utf8');
        if (
            payloadBytes >
            policyValues.integer(
                validation.maximumPayloadBytes,
                ownerDefaults.validation.maximumPayloadBytes,
                'maximumPayloadBytes',
                0
            )
        )
            this.fail('ERR_ENG_00006', 'payload exceeds configured maximum');
        return Object.assign({}, request, {
            tenant: tenant,
            correlationId: correlationId,
            idempotencyKey: idempotencyKey,
            channel: channel,
        });
    },

    /**
     * Reject reuse of an idempotency key for a different request hash.
     * @param {*} existing Prior submission.
     * @param {*} requestHash Fingerprint of the incoming request.
     * @returns {Object}
     */
    assertReplay: function (existing, requestHash) {
        if (existing && existing.requestHash !== requestHash)
            this.fail('ERR_ENG_00003', 'idempotency key was reused with different content');
        return existing;
    },
};
