/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module rulesEvaluation/nodics @description Declares the rulesEvaluation capability boundary. @layer module @owner rulesEvaluation @override Later active modules may extend behavior through standard Nodics layering. */
module.exports = {
    /**
     * Acknowledges initialization of rulesEvaluation without performing startup work.
     * @param {Object} options Startup context supplied by the loader. This hook does not read it.
     * @returns {Promise<boolean>} Resolves to true without changing runtime state.
     */
    init: function (options) { return Promise.resolve(true); },
    /**
     * Acknowledges post-initialization of rulesEvaluation without performing startup work.
     * @param {Object} options Startup context supplied by the loader. This hook does not read it.
     * @returns {Promise<boolean>} Resolves to true without changing runtime state.
     */
    postInit: function (options) { return Promise.resolve(true); }
};
