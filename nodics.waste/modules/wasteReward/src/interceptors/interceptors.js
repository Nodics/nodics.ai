/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics. Copyright (c) 2026. Governed by the root LICENSE. */
'use strict';

/**
 * @module wasteReward/interceptors/interceptors
 * @description Protects the private receiver approval store.
 * @layer interceptor
 * @owner wasteReward
 * @override A later active module can contribute interceptor declarations at src/interceptors/interceptors.js and retain their pipeline ordering.
 */
module.exports = {
    wasteRewardRuntimeReceiverApprovalPreGet: {
        type: 'schema', item: 'wasteRewardRuntimeReceiverApproval', trigger: 'preGet', active: 'true', index: -80,
        handler: 'DefaultRuntimeReceiverApprovalService.guardRead',
    },
    wasteRewardRuntimeReceiverApprovalPreSave: {
        type: 'schema', item: 'wasteRewardRuntimeReceiverApproval', trigger: 'preSave', active: 'true', index: -80,
        handler: 'DefaultRuntimeReceiverApprovalService.guardSave',
    },
    wasteRewardRuntimeReceiverApprovalPreUpdate: {
        type: 'schema', item: 'wasteRewardRuntimeReceiverApproval', trigger: 'preUpdate', active: 'true', index: -80,
        handler: 'DefaultRuntimeReceiverApprovalService.guardUpdate',
    },
    wasteRewardRuntimeReceiverApprovalPreRemove: {
        type: 'schema', item: 'wasteRewardRuntimeReceiverApproval', trigger: 'preRemove', active: 'true', index: -80,
        handler: 'DefaultRuntimeReceiverApprovalService.fail',
    },
};

for (const [trigger, guard] of [
    ['preGet', 'guardRead'], ['preSave', 'guardSave'], ['preUpdate', 'guardUpdate'], ['preRemove', 'fail'],
]) {
    module.exports['wasteRewardOperationControl' + trigger] = {
        type: 'schema', item: 'wasteRewardOperationControl', trigger, active: 'true', index: -80,
        handler: 'DefaultRuntimeReceiverApprovalService.' + guard,
    };
}
