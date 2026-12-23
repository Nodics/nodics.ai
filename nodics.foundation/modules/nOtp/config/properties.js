/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nOtp/config/properties
 * @description Defines default nOtp configuration used during module startup and layering.
 * @layer config
 * @owner otp
 * @override Project, environment, server, node, tenant, or customer layers may override these defaults through Nodics configuration layering.
 * @property {Object} token Sets the numeric range and generation options for one-time passwords.
 */
module.exports = {

    token: {
        OTP: {
            rangeStart: 1000,
            rangeEnd: 9000,
            validUpTo: 300, // seconds
            attemptLimit: 5,
            tokenHandler: 'DefaultOtpHandlerService'
        }
    }
};
