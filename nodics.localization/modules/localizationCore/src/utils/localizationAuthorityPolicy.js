/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module localizationCore/utils/localizationAuthorityPolicy
 * @description Resolves numeric bounds and admitted translation-memory exposures from the tenant’s Localization authority.
 * @layer module
 * @owner localizationCore
 * @override Use the implementing module's layered authority properties.
 */
module.exports = {
    /** Reuses this tenant's admitted key exposures while keeping internal content out of translation memory. */
    memoryExposures: function (policy) {
        if (!Array.isArray(policy?.allowedExposures)) return [];
        return policy.allowedExposures.filter(exposure => typeof exposure === 'string' && exposure && exposure !== 'INTERNAL');
    },

    /** Resolves a single bound and refuses malformed or missing policy before use. */
    integer: function (policy, field, minimum = 0) {
        const raw = policy?.[field];
        const value = typeof raw === 'string' && raw.trim() ? Number(raw) : raw;
        if (!Number.isSafeInteger(value) || value < minimum) {
            const message = 'Invalid localization authority setting: ' + field;
            const error = global.CLASSES?.NodicsError ?
                new CLASSES.NodicsError('ERR_LOC_00005', message) : new Error(message);
            error.code ||= 'ERR_LOC_00005';
            throw error;
        }
        return value;
    }
};
