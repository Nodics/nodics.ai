/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module commsApi/utils/utils
 * @description Binds Communication clients to the exact internal delivery and verification methods.
 * @layer module
 * @owner commsApi
 * @override Later layers may contribute values through the standard module merge.
 */
const { servicePost } = require("../../../../../nodics.foundation/modules/nService/src/utils/utils");

module.exports = {
    /** Select the Communication intent command without enabling a provider. */
    communicationRequest: function () {
        return servicePost("commsApi", require("../router/routers").commsApi.internal.requestCommunication);
    },
    /** Verification has a separate permission and receiver selection. */
    verificationRequest: function () {
        return servicePost("commsApi", require("../router/routers").commsApi.internal.executeVerification);
    },
};
