/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module common/service/promise/DefaultNodicsPromiseService
 * @description Ordered promise collector for Nodics batch operations. It observes all submitted
 * operations immediately and collects their outcomes in submission order.
 * @layer service
 * @owner nCommon
 * @override Project modules may override this service to customize batch execution
 * strategy, but should preserve aggregated success/error response shape.
 *
 * @property {Object[]} response.success Collected successful promise results.
 * @property {Object[]} response.errors Collected rejected promise errors.
 */
module.exports = {
    /**
     * Initializes the promise service.
     *
     * @param {Object} options Startup options.
     * @returns {Promise<boolean>} Resolves when initialization is complete.
     */
    init: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * Finalizes the promise service.
     *
     * @param {Object} options Startup options.
     * @returns {Promise<boolean>} Resolves when post-initialization is complete.
     */
    postInit: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * Observes the submitted promises and aggregates their successes and errors in input order.
     *
     * @param {Promise[]} promises Promise list to execute.
     * @param {Object} [response] Existing response accumulator.
     * @returns {Promise<Object>} Aggregated response containing `success` and/or `errors`.
     */
    all: async function (promises, response = {}) {
        const pending = promises?.splice(0) || [];
        for (const outcome of await Promise.allSettled(pending)) {
            if (outcome.status === 'fulfilled') {
                (response.success ||= []).push(outcome.value);
            } else {
                response.errors = (response.errors || []).concat(outcome.reason);
            }
        }
        return response;
    }
};
