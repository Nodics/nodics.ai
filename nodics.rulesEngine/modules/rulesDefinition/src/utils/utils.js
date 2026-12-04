/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module rulesDefinition/src/utils/utils
 * @description Generic definition utility extension surface.
 * @layer module
 * @owner rulesDefinition
 * @override A later active module can contribute utility functions at the same registry path.
 */
module.exports = {
    /** Returns the generated owner's result only for a successful write of the requested operation. */
    confirmedRuleWrite: function (response, expectedCode) {
        const result = response?.result;
        if (response?.code !== undefined && response.code !== expectedCode) return undefined;
        if ([response, result].some(value => !value || typeof value !== 'object' || Array.isArray(value) ||
            value.error || value.failed === true || value.success === false || value.acknowledged === false ||
            (value.errors !== undefined && (!Array.isArray(value.errors) || value.errors.length)))) return undefined;
        return result;
    },

    /** Validates either open end and the ordering of the immutable policy's effective interval. */
    validEffectiveWindow: function (start, end) {
        const valid = value => value == null || ((typeof value === 'string' || typeof value === 'number' ||
            value instanceof Date) && Number.isFinite(new Date(value).getTime()));
        return valid(start) && valid(end) && (start == null || end == null || new Date(start) < new Date(end));
    },
};
