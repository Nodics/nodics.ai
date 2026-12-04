/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module bidding/nodics
 * @description Declares the Bidding capability lifecycle.
 * @layer module
 * @owner bidding
 * @override A project module can implement its own lifecycle hooks through nConfig.
 */
module.exports = {
  /**
   * Completes initialization without opening an additional resource.
   * @returns {Promise<boolean>} Resolves to true without changing runtime state.
   */
  init: function () { return Promise.resolve(true); },
  /**
   * Completes post-initialization after dependencies are available.
   * @returns {Promise<boolean>} Resolves to true without changing runtime state.
   */
  postInit: function () { return Promise.resolve(true); },
};
