/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module rulesCore/src/utils/utils
 * @description Generic utility extension surface for rulesCore.
 * @layer module
 * @owner rulesCore
 * @override A later active module can contribute utility functions at the same registry path.
 */
module.exports = {
    /** Reads a finite rule number from a numeric value or nonblank numeric string. */
    ruleNumber: function (value) {
        const number = typeof value === 'string' && value.trim() ? Number(value) : value;
        return Number.isFinite(number) ? number : NaN;
    }
};
