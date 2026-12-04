/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
'use strict';
const crypto = require('crypto');
/** @module localCommsProvider/src/service/defaultLocalCommunicationProviderService @description Provides deterministic development delivery evidence without sending content externally. @layer service @owner localCommsProvider @override Production provider modules implement the same bounded transport port. */
module.exports = {
    /** Returns content-free local evidence for the retained intent or a directly supplied delivery command. */
    deliver: async function (request) {
        const intentCode = request?.intent === undefined ? request?.intentCode : request.intent?.code;
        const idempotencyKey = request?.intent === undefined ? request?.idempotencyKey : request.intent?.idempotencyKey;
        if (typeof intentCode !== 'string' || !intentCode || typeof idempotencyKey !== 'string' || !idempotencyKey) {
            throw new Error('COMMUNICATION_LOCAL_INTENT_REQUIRED');
        }
        const digest = crypto.createHash('sha256').update(intentCode + ':' + idempotencyKey).digest('hex');
        return { status: 'DELIVERED', providerReference: 'local-' + digest.slice(0, 16), responseCode: 'LOCAL_ACCEPTED' };
    },
};
