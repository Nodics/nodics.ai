/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
'use strict';
/**
 * @module wcmsExperience/controller/defaultWcmsExperienceOnlineIndexController
 * @description Checks the tenant and accepted command fields before passing an Online index operation to WCMS.
 * @layer controller
 * @owner wcmsExperience
 * @override A later active module can extend DefaultWcmsExperienceOnlineIndexController through the controller loader using the same artifact name.
 */
module.exports = {
    /**
     * Reject unrecognized control fields before delegating the Online index command.
     * @param {Object} request Caller context with httpRequest, body, tenant.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or completion of the error-first callback.
     * @throws {NodicsError} ERR_WCMS_EXPERIENCE_INPUT_INVALID.
     */
    execute: function (request, callback) {
        const body = request.httpRequest?.body || request.body || {};
        const promise = Promise.resolve().then(() => {
            if (
                body.tenant !== request.tenant ||
                Object.keys(body).some(
                    key => !['tenant', 'site', 'operation', 'revision', 'pendingGeneration'].includes(key)
                )
            )
                throw new CLASSES.NodicsError('ERR_WCMS_EXPERIENCE_INPUT_INVALID');
            return SERVICE.DefaultWcmsExperienceOnlineIndexControlService.execute({ ...request, body });
        });
        if (!callback) return promise;
        return promise.then(result => callback(null, { code: 'SUC_WCMS_EXPERIENCE_00000', result }), callback);
    },
};
