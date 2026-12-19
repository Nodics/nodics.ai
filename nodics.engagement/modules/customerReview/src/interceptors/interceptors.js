/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';
/**
 * @module customerReview/interceptors/interceptors
 * @description Keep participation commands private and preserve the signed administration path.
 * @owner customerReview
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
    module.exports['customerReviewOperationControl' + trigger] = {
        type: 'schema', item: 'customerReviewOperationControl', trigger, active: 'true', index: -80, handler: guard,
    };
}

for (const [trigger, guard] of [
    ['preGet', 'guardRead'], ['preSave', 'guardSave'], ['preUpdate', 'guardUpdate'], ['preRemove', 'fail'],
]) {
    module.exports['customerReviewRuntimeReceiverApproval' + trigger] = {
        type: 'schema', item: 'customerReviewRuntimeReceiverApproval', trigger, active: 'true', index: -80,
        handler: 'DefaultRuntimeReceiverApprovalService.' + guard,
    };
}
