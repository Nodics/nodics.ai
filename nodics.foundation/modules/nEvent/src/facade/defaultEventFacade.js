/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nEvent/src/facade/defaultEventFacade
 * @description Forward event receipt and publication to the selected nEvent service.
 * @property {Object} SERVICE.DefaultEventService Owns event publication and receipt.
 * @layer facade
 * @owner event
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = {
    /**
     * Complete the entity loader’s initialization hook.
     * @param {Object} [options] Loader options, unused by this implementation.
     * @returns {Promise<boolean>} Resolves to true without allocating resources.
     */
    init: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * Complete the entity loader’s post-initialization hook.
     * @param {Object} [options] Loader options, unused by this implementation.
     * @returns {Promise<boolean>} Resolves to true without allocating resources.
     */
    postInit: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * Handle the received event through the effective Event service.
     * @param {Object} request Original event request, forwarded unchanged.
     * @returns {Promise} Service result or its rejection.
     */
    handleEvent: function (request) {
        return SERVICE.DefaultEventService.handleEvent(request);
    },

    /**
     * Publish the event through the effective Event service.
     * @param {Object} request Original event request, forwarded unchanged.
     * @returns {Promise} Service result or its rejection.
     */
    publish: function (request) {
        return SERVICE.DefaultEventService.publish(request);
    }
};
