/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module fulfillmentCore/nodics
 * @description Declares the Fulfillment Core capability lifecycle.
 * @layer module
 * @owner fulfillmentCore
 * @override A project module can implement its own lifecycle hooks through nConfig.
 */
module.exports = {
    /**
     * Acknowledges initialization of fulfillmentCore without performing startup work.
     * @returns {Promise<boolean>} Resolves to true without changing runtime state.
     */
    init: function () { return Promise.resolve(true); },
    /**
     * Acknowledges post-initialization of fulfillmentCore without performing startup work.
     * @returns {Promise<boolean>} Resolves to true without changing runtime state.
     */
    postInit: function () { return Promise.resolve(true); }
};
