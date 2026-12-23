/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nSearch/search/src/controller/defaultSearchController
 * @description Contributes the Search controller lifecycle hooks. The selected server supplies the generated index operations.
 * @layer controller
 * @owner search
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = {
    /**
     * Acknowledges initialization of the Search controller.
     * @param {Object} options Framework lifecycle options.
     * @returns {Promise<boolean>} Resolves to true.
     */
    init: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * Acknowledges completion of the Search controller initialization.
     * @param {Object} options Framework lifecycle options.
     * @returns {Promise<boolean>} Resolves to true.
     */
    postInit: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    }
};
