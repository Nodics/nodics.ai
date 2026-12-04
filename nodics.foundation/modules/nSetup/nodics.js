/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/*
    Nodics - Enterprise Micro-Services Management Framework

    nSetup is intentionally module-shaped for repository consistency, but it is
    excluded from runtime module loading by package metadata.
 */

/**
 * @module modules/nSetup/nodics
 * @description Provides the nSetup lifecycle hooks. Both resolve without adding startup work.
 * @layer module
 * @owner nSetup
 * @override Projects may override lifecycle behavior through later active modules instead of modifying this module directly.
 */
module.exports = {
    /**
     * Initializes  behavior for the module runtime.
     * @returns {Promise<boolean>} Resolves to true without changing runtime state.
     */
    init: function () {
        return Promise.resolve(true);
    },

    /**
     * Runs post-initialization behavior after the module runtime is available.
     * @returns {Promise<boolean>} Resolves to true without changing runtime state.
     */

    postInit: function () {
        return Promise.resolve(true);
    }
};
