/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cronjob/utils/utils
 * @description Reserved cronjob utility contribution point for scheduler helper functions.
 * @layer module
 * @owner cronjob
 * @override Project modules may add cronjob utilities through later utility fragments.
 */
module.exports = {
    /** Returns the timestamp of a declared optional schedule boundary; malformed input is never open-ended. */
    scheduleTime: function (value, absent) {
        if (value == null) return absent;
        if (typeof value !== 'string' && typeof value !== 'number' && !(value instanceof Date)) return NaN;
        return new Date(value).getTime();
    },
};
