/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nOtp/src/service/handler/defaultOtpHandlerService
 * @description Implements nOtp default otp handler service business behavior and extension logic.
 * @layer service
 * @owner otp
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
const crypto = require('crypto');

module.exports = {
    /**
     * This function is used to initiate entity loader process. If there is any functionalities, required to be executed on entity loading. 
     * defined it that with Promise way
     * @param {*} options 
     */
    init: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * This function is used to finalize entity loader process. If there is any functionalities, required to be executed after entity loading. 
     * defined it that with Promise way
     * @param {*} options 
     */
    postInit: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**

     * Executes generate token behavior.

     *

     * @param {*} request Model or direct service request.
     * @param {Object} [context] Trusted save context when invoked as a model default.

     * @returns {*} Method result.

     */

    generateToken: function (request, context) {
        let _self = this;
        try {
            let otpConfig = CONFIG.get('token', context ? context.tenant : request.tenant)?.OTP;
            const start = Number(otpConfig.rangeStart), end = Number(otpConfig.rangeEnd);
            if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || end <= start ||
                [otpConfig.rangeStart, otpConfig.rangeEnd].some(v => typeof v !== 'number' && (typeof v !== 'string' || !v.trim())))
                throw new Error('Invalid OTP range');
            let generatedOtp = crypto.randomInt(start, end);
            _self.LOG.debug('Generated OTP using cryptographically secure randomness');
            return generatedOtp;
        } catch (error) {
            throw new CLASSES.NodicsError(error, 'While generating OTP', 'ERR_OTP_00000');
        }
    },
    /**
     * Executes generate expiry behavior.
     *
     * @param {*} request Model or direct service request.
     * @param {Object} [context] Trusted save context when invoked as a model default.
     * @returns {*} Method result.
     */
    generateExpiry: function (request, context) {
        let _self = this;
        try {
            let otpConfig = CONFIG.get('token', context ? context.tenant : request.tenant)?.OTP;
            const seconds = typeof otpConfig.validUpTo === 'string' && otpConfig.validUpTo.trim() ? Number(otpConfig.validUpTo) : otpConfig.validUpTo;
            if (!Number.isSafeInteger(seconds) || seconds < 1) throw new Error('Invalid OTP lifetime');
            const life = new Date(Date.now() + seconds * 1000);
            if (!Number.isFinite(life.getTime())) throw new Error('Invalid OTP lifetime');
            _self.LOG.debug(' Otp Expire at: ', life);
            return life;
        } catch (error) {
            throw new CLASSES.NodicsError(error, 'While generating OTP', 'ERR_OTP_00000');
        }
    }
};
