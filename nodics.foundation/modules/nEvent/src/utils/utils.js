/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nEvent/src/utils/utils
 * @description Validates the canonical event publication outcome without treating transport receipt or a skipped destination as delivery.
 * @layer module
 * @owner event
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = {
    /** Preserves the remote receiver's delivery outcome before returning the standard event envelope. */
    eventPublicationReceipt: function (response) {
        const result = response?.result;
        const receipt = result && typeof result === 'object' && !Array.isArray(result) ? result : undefined;
        const envelopes = [response, receipt].filter(Boolean);
        const refused = envelopes.some(item => item.error || item.success === false || item.acknowledged === false ||
            item.failed === true || (item.errors !== undefined && (!Array.isArray(item.errors) || item.errors.length)) ||
            (typeof item.code === 'string' && item.code.startsWith('ERR_')));
        const successCode = code => typeof code === 'string' && code.startsWith('SUC_');
        if (!response || typeof response !== 'object' || Array.isArray(response) || refused ||
            (response.code !== undefined && !successCode(response.code)) ||
            !envelopes.some(item => successCode(item.code) || item.acknowledged === true || item.success === true)) {
            throw new CLASSES.NodicsError('ERR_EVNT_00002', 'Remote event acceptance was not confirmed');
        }
        const empty = envelopes.some(item => item.code === 'SUC_EVNT_00002' || item.skipped === true);
        const partial = envelopes.some(item => item.code === 'SUC_EVNT_00001');
        return { code: empty ? 'SUC_EVNT_00002' : partial ? 'SUC_EVNT_00001' : 'SUC_EVNT_00000', result };
    },

};
