/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nEvent/src/lib/eventError
 * @description Use the nEvent default error code while retaining NodicsError normalization and cause.
 * @property {Object} CONFIG Reads defaultErrorCodes.EventError when the caller omits the fallback.
 * @layer module
 * @owner event
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = class EventError extends CLASSES.NodicsError {
    /**
     * Create a EventError with the shared NodicsError code, cause and message rules.
     * @param {Error|string|Object} error Original failure, code or message.
     * @param {string} [message] Additional operation context.
     * @param {string} [defaultCode] Fallback code for an uncoded error.
     */
    constructor(error, message, defaultCode = CONFIG.get('defaultErrorCodes').EventError) {
        super(error, message, defaultCode);
        super.name = 'EventError';
    }
};
