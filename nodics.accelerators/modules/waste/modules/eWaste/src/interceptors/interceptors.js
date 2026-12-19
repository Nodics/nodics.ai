/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics. Copyright (c) 2026. Governed by the root LICENSE. */
"use strict";

/**
 * @module eWaste/interceptors/interceptors
 * @description Protects private eWaste receiver approvals at the generated persistence boundary.
 * @layer interceptor
 * @owner eWaste
 * @override A later active module can contribute interceptor declarations at src/interceptors/interceptors.js and retain their pipeline ordering.
 */
module.exports = {
  eWasteRuntimeReceiverApprovalPreGet: {
    type: "schema", item: "eWasteRuntimeReceiverApproval", trigger: "preGet", active: "true", index: -80,
    handler: "DefaultRuntimeReceiverApprovalService.guardRead",
  },
  eWasteRuntimeReceiverApprovalPreSave: {
    type: "schema", item: "eWasteRuntimeReceiverApproval", trigger: "preSave", active: "true", index: -80,
    handler: "DefaultRuntimeReceiverApprovalService.guardSave",
  },
  eWasteRuntimeReceiverApprovalPreUpdate: {
    type: "schema", item: "eWasteRuntimeReceiverApproval", trigger: "preUpdate", active: "true", index: -80,
    handler: "DefaultRuntimeReceiverApprovalService.guardUpdate",
  },
  eWasteRuntimeReceiverApprovalPreRemove: {
    type: "schema", item: "eWasteRuntimeReceiverApproval", trigger: "preRemove", active: "true", index: -80,
    handler: "DefaultRuntimeReceiverApprovalService.fail",
  },
};

for (const [trigger, guard] of [
    ['preGet', 'guardRead'], ['preSave', 'guardSave'], ['preUpdate', 'guardUpdate'], ['preRemove', 'fail'],
]) {
    module.exports['eWasteDelegationControl' + trigger] = {
        type: 'schema', item: 'eWasteDelegationControl', trigger, active: 'true', index: -80,
        handler: 'DefaultRuntimeReceiverApprovalService.' + guard,
    };
}
