/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module order/utils/utils
 * @description Validates acknowledgements from Order owners before reading persisted outcomes.
 * @layer module
 * @owner order
 * @override Later modules may contribute definitions through the standard module hierarchy.
 */
module.exports = {
    /** Checks explicit error indicators before an Order consumer interprets a read, review or financial phase. */
    affirmative: function (value) {
        return !!value && typeof value === 'object' && !Array.isArray(value) && !value.error &&
            value.success !== false && value.failed !== true && value.acknowledged !== false &&
            (value.code === undefined || typeof value.code === 'string' && !value.code.startsWith('ERR_')) &&
            (value.errors === undefined || Array.isArray(value.errors) && value.errors.length === 0);
    }
};
