/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module rulesEvaluation/src/utils/utils
 * @description Generic evaluation utility extension surface.
 * @layer module
 * @owner rulesEvaluation
 * @override A later active module can contribute utility functions at the same registry path.
 */
module.exports = {
    /** Resolves the deterministic evaluation request bound independently of governed definition authoring limits. */
    maximumGroupDepth: function (input = 5) {
        const value = typeof input === 'string' && input.trim() ? Number(input) : input;
        if (!Number.isSafeInteger(value) || value < 0) throw new RangeError('Invalid Rules evaluation group depth');
        return value;
    }
};
