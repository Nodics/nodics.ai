/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module backoffice/utils/operationBounds
 * @description Checks effective operational bounds before a BackOffice consumer schedules work or admits a result.
 * @layer module @owner backoffice
 * @override This helper is imported by its owner. Customize the calling capability through its supported extension point.
 */
module.exports = {
    /** Accepts only finite, safe whole numeric bounds, including zero when the operation supports it. */
    valid: function (value, minimum = 1) {
        return Number.isSafeInteger(value) && value >= minimum;
    }
};
