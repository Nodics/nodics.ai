/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';
/**
 * @module customerFeedback/interceptors/interceptors
 * @description Keep participation commands private and preserve the signed administration path.
 * @owner customerFeedback
 * @layer interceptor
 * @override Retain owner read boundaries and protected conditional writes.
 */
module.exports = {};

for (const [trigger, guard] of [
    ['preGet', 'DefaultEngagementCapabilityActivationService.guardSettingRead'],
    ['preSave', 'DefaultRuntimeReceiverApprovalService.guardSave'],
    ['preUpdate', 'DefaultRuntimeReceiverApprovalService.guardUpdate'],
    ['preRemove', 'DefaultRuntimeReceiverApprovalService.fail'],
]) {
    module.exports['customerFeedbackOperationControl' + trigger] = {
        type: 'schema', item: 'customerFeedbackOperationControl', trigger, active: 'true', index: -80, handler: guard,
    };
}

for (const [trigger, guard] of [
    ['preGet', 'guardRead'], ['preSave', 'guardSave'], ['preUpdate', 'guardUpdate'], ['preRemove', 'fail'],
]) {
    module.exports['customerFeedbackRuntimeReceiverApproval' + trigger] = {
        type: 'schema', item: 'customerFeedbackRuntimeReceiverApproval', trigger, active: 'true', index: -80,
        handler: 'DefaultRuntimeReceiverApprovalService.' + guard,
    };
}
