/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/** @module commsVerification/config/properties @description Defines bounded verification challenge policy and explicit persisted-operation rollout. @layer config @owner commsVerification @override Later owners opt in only after authenticating callers and qualifying the generated store.
 * @property {Object} communicationVerification Bounds verification attempts, challenge lifetime and stored verification material.
 */
module.exports = {
    communicationVerification: {
        enabled: true,
        ttlSeconds: 600,
        maximumAttempts: 5,
        secretBytes: 6,
        stored: {
            enabled: {
              "$config": "env",
              "name": "NODICS_EMPLOYEE_VERIFICATION_STORE_ENABLED",
              "type": "boolean",
              "fallback": false
            },
            proofTtlSeconds: 300,
            resendCooldownSeconds: 60,
            maximumIssues: 3
        }
    }
};
