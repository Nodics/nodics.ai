/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module engagementCore/utils/engagementPolicyValues
 * @description Validates technical limits from an Engagement capability's effective owner policy.
 * @owner engagementCore
 * @layer module
 * @override This helper is imported by its owner. Customize the calling capability through its supported extension point.
 */
'use strict';

module.exports = {
    /** Resolves an integer limit in the caller-specified range. */
    integer: function (value, fallback, field, min = 1, max = Number.MAX_SAFE_INTEGER) {
        const input = value === undefined ? fallback : value;
        const result = typeof input === 'string' && input.trim() ? Number(input) : input;
        if (!Number.isSafeInteger(result) || result < min || result > max)
            throw new RangeError('Invalid Engagement policy ' + field);
        return result;
    },
    /** Resolves an inclusive probability or confidence threshold. */
    fraction: function (value, fallback, field) {
        const input = value === undefined ? fallback : value;
        const result = typeof input === 'string' && input.trim() ? Number(input) : input;
        if (!Number.isFinite(result) || result < 0 || result > 1)
            throw new RangeError('Invalid Engagement policy ' + field);
        return result;
    },
    /** Preserves the exact nonblank identifier a capability selected. */
    text: function (value, fallback, field) {
        const result = value === undefined ? fallback : value;
        if (typeof result !== 'string' || !result.trim())
            throw new TypeError('Invalid Engagement policy ' + field);
        return result;
    }
};
