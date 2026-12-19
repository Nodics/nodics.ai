/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";

/**
 * @module wasteCore/src/interceptors/interceptors
 * @description Restricts private opening controls and historical decisions to the owning commands.
 * @layer interceptor
 * @owner wasteCore
 * @override Preserve bounded owner writes and deny generic mutation.
 */
module.exports = {};

for (const item of ["wasteCoreOperationControl", "wasteCoreRuntimeReceiverApproval"]) {
  for (const [trigger, guard] of [
    ["preGet", "guardRead"], ["preSave", "guardSave"], ["preUpdate", "guardUpdate"], ["preRemove", "fail"],
  ]) {
    module.exports[item + trigger] = {
      type: "schema", item, trigger, active: "true", index: -80,
      handler: "DefaultRuntimeReceiverApprovalService." + guard,
    };
  }
}
