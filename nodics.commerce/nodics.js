/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module nodics.commerce/nodics
 * @description Declares the Nodics Commerce composition lifecycle without owning business source.
 * @layer module
 * @owner nodics.commerce
 * @override A project module can implement its own lifecycle hooks through nConfig.
 */
module.exports = {
    /**
     * Initializes the group.
     * @returns {Promise<boolean>} Resolves to true without changing runtime state.
     */ init: function () { return Promise.resolve(true); },
    /**
     * Finalizes the group.
     * @returns {Promise<boolean>} Resolves to true without changing runtime state.
     */ postInit: function () { return Promise.resolve(true); }
};
