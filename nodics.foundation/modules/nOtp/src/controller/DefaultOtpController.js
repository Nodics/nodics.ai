/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */


/**
 * @module nodics.foundation/modules/nOtp/src/controller/DefaultOtpController
 * @description Exposes request handlers for nOtp default otp controller operations.
 * @layer controller
 * @owner otp
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = {
    /**
     * Initializes  behavior for the module runtime.
     *
     * @param {*} options Method input.
     * @returns {*} Method result.
     */
    init: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },
    /**
     * Runs post-initialization behavior after the module runtime is available.
     *
     * @param {*} options Method input.
     * @returns {*} Method result.
     */
    postInit: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },
    /**
     * Executes generate otp behavior.
     *
     * @param {*} request Method input.
     * @param {*} callback Method input.
     * @returns {*} Method result.
     */
    generateOtp: function (request, callback) {
        const { key, ops, limit, singleUseToken } = request.httpRequest.body || {};
        request.model = { key, ops };
        if (limit !== undefined) request.model.limit = limit;
        if (singleUseToken !== undefined) request.model.singleUseToken = singleUseToken;
        if (callback) {
            return FACADE.DefaultOtpFacade.generateOtp(request).then(success => callback(null, success), callback);
        } else {
            return FACADE.DefaultOtpFacade.generateOtp(request);
        }
    },
    /**
     * Validates otp rules.
     *
     * @param {*} request Method input.
     * @param {*} callback Method input.
     * @returns {*} Method result.
     */
    validateOtp: function (request, callback) {
        const { key, ops, value } = request.httpRequest.body || {};
        request.model = { key, ops, value };
        if (callback) {
            return FACADE.DefaultOtpFacade.validateOtp(request).then(success => callback(null, success), callback);
        } else {
            return FACADE.DefaultOtpFacade.validateOtp(request);
        }
    }
};
