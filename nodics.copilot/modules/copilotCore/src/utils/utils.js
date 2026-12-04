/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module copilotCore/src/utils/utils
 * @description Utility function registry for this boundary.
 * @layer module
 * @owner copilotCore
 * @override Later active modules may extend or replace this registry through Nodics layering.
 */
module.exports = {
  /**
   * Confirms the explicit receiver selection against nService before offering the operation.
   * @param {Object} targetAuthority Publication and any exact deployment pins.
   * @param {string} [publication] Publication required by a domain action.
   * @returns {boolean} Whether the existing module transport accepts the full selector.
   */
  isCopilotModuleTarget: function (targetAuthority, publication) {
    if (!targetAuthority) return false;
    try {
      const selected = SERVICE.DefaultModuleService.normalizeTargetAuthority(targetAuthority);
      return Boolean(selected.publication) && (publication === undefined || selected.publication === publication);
    } catch {
      return false;
    }
  },
};
