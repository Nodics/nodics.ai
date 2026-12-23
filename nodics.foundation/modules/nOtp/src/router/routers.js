/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nOtp/src/router/routers
 * @description Defines nOtp route registration and HTTP exposure metadata.
 * @layer router
 * @owner otp
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = {

    otp: {
        generateOTP: {
            generateOtp: {
                secured: true,
                accessGroups: ['userGroup'],
                key: '/generate',
                method: 'POST',
                controller: 'DefaultOtpController',
                operation: 'generateOtp',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                    body: {
                        key: 'Identifier used when the code is issued',
                        ops: 'Operation associated with the code',
                        limit: 'Optional positive attempt count up to the effective OTP limit',
                        singleUseToken: 'Optional boolean that retires the code after successful verification'
                    }
                }
            },
        },

        validateOTP: {
            validateOtp: {
                secured: true,
                accessGroups: ['userGroup'],
                key: '/validate',
                method: 'POST',
                controller: 'DefaultOtpController',
                operation: 'validateOtp',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                    body: {
                        key: 'Identifier used when the code is issued',
                        ops: 'Operation associated with the code',
                        value: 'Issued one-time code'
                    }
                }
            },
        }

    }
};
