/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.platform/modules/profile/src/service/interceptors/defaultCustomerLoginIdInterceptorService
 * @description Implements profile default customer login id interceptor service business behavior and extension logic.
 * @layer service
 * @owner profile
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = {
    /**
     * Validates login id rules.
     *
     * @param {*} request Method input.
     * @param {*} response Method input.
     * @returns {*} Method result.
     */
    validateLoginId: function (request, response) {
        const policy = CONFIG.get('profile', request.tenant);
        const validators = policy.loginIdFormatValidators || {};
        const serviceName = Object.hasOwn(validators, policy.loginIdFormat) && validators[policy.loginIdFormat];
        if (!serviceName) return Promise.resolve(true);
        const validator = SERVICE[serviceName];
        if (typeof validator?.validateLoginId !== 'function')
            return Promise.reject(new Error('Customer login format validator is unavailable'));
        return validator.validateLoginId(request, response);
    }
};
