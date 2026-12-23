/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
const UTILS = require('../utils/utils');
const policyValues = require('../../../engagementCore/src/utils/engagementPolicyValues');
const ownerLimits = require('../../config/properties').contactSubmission.limits;
/**
 * @module contactSubmission/src/service/defaultContactValidationService
 * @description Validates and allow-lists contact input before Core protection.
 * @layer service
 * @owner contactSubmission
 * @override Later modules may add stricter fields and validation.
 */
module.exports = {
    /**
     * Validate submitted contact fields and normalize the contact type and reason code.
     * @param {Object} request Caller context with payload.
     * @param {Object} configuration Effective tenant settings.
     * @returns {Object}
     */
    validate: function (request, configuration) {
        request = request || {};
        configuration = configuration || {};
        let payload = request.payload || request;
        (configuration.requiredFields || []).forEach(field => {
            if (!UTILS.text(payload[field])) {
                let error = new Error(field + ' is required');
                error.code = 'ERR_CONTACT_00001';
                throw error;
            }
        });
        let type = UTILS.text(payload.type || 'ENQUIRY').toUpperCase();
        if (!(configuration.types || []).includes(type)) {
            let error = new Error('contact type is invalid');
            error.code = 'ERR_CONTACT_00000';
            throw error;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(UTILS.text(payload.contactEmail))) {
            let error = new Error('contactEmail is invalid');
            error.code = 'ERR_CONTACT_00000';
            throw error;
        }
        const limits = configuration.limits || {};
        const subjectLength = policyValues.integer(limits.subjectLength, ownerLimits.subjectLength, 'subjectLength', 0);
        const messageLength = policyValues.integer(limits.messageLength, ownerLimits.messageLength, 'messageLength', 0);
        if (UTILS.text(payload.subject).length > subjectLength || UTILS.text(payload.message).length > messageLength) {
            let error = new Error('contact content exceeds configured maximum');
            error.code = 'ERR_CONTACT_00000';
            throw error;
        }
        const selection = {};
        if (Object.hasOwn(payload, 'formDefinitionCode') || Object.hasOwn(payload, 'formVersion')) {
            if (
                typeof payload.formDefinitionCode !== 'string' ||
                !/^[A-Za-z0-9][A-Za-z0-9._-]{0,159}$/.test(payload.formDefinitionCode) ||
                !Number.isSafeInteger(payload.formVersion) ||
                payload.formVersion < 1
            )
                throw Object.assign(new Error('Invalid contact form selection'), { code: 'ERR_CONTACT_00000' });
            selection.formDefinitionCode = payload.formDefinitionCode;
            selection.formVersion = payload.formVersion;
        }
        return {
            ...selection,
            type: type,
            reasonCode: UTILS.text(payload.reasonCode),
            subject: UTILS.text(payload.subject),
            message: UTILS.text(payload.message),
            contactEmail: UTILS.text(payload.contactEmail).toLowerCase(),
            contactPhone: UTILS.text(payload.contactPhone),
            preferredChannel: UTILS.text(payload.preferredChannel || 'EMAIL').toUpperCase(),
        };
    },
};
