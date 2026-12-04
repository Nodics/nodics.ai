/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module loyaltyReservation @description Declares the lifecycle boundary for loyaltyReservation. @layer module @owner loyaltyReservation @override Later active modules may override lifecycle behavior without modifying this boundary. */
module.exports = {
    /**
     * Completes the module initialization hook without creating business records.
     * @param {Object} options Startup context supplied by the loader. This hook does not read it.
     * @returns {Promise<boolean>} Resolves to true without changing runtime state.
     */
    init: function (options) {
        return Promise.resolve(true);
    },
    /**
     * Completes the post-initialization hook without starting an independent runtime.
     * @param {Object} options Startup context supplied by the loader. This hook does not read it.
     * @returns {Promise<boolean>} Resolves to true without changing runtime state.
     */
    postInit: function (options) {
        return Promise.resolve(true);
    }
};
