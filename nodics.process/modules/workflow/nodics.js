/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module nodics.process/modules/workflow/nodics
 * @description Provides the workflow lifecycle hooks. Both resolve without adding startup work.
 * @layer module
 * @owner workflow
 * @override Customer process overlays may extend workflow behavior through later active modules instead of modifying this module directly.
 */
module.exports = {
    /**
     * Initializes workflow module behavior.
     *
     * @returns {Promise<boolean>} Resolves when initialization is complete.
     */
    init: function () {
        return Promise.resolve(true);
    },

    /**
     * Runs post-initialization behavior after workflow module artifacts are loaded.
     *
     * @returns {Promise<boolean>} Resolves when post-initialization is complete.
     */
    postInit: function () {
        return Promise.resolve(true);
    }
};
