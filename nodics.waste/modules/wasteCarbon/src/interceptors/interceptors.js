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
 * @module wasteCarbon/interceptors/interceptors
 * @description Protects the private receiver approval store.
 * @layer interceptor
 * @owner wasteCarbon
 * @override A later active module can contribute interceptor declarations at src/interceptors/interceptors.js and retain their pipeline ordering.
 */
module.exports = {
    wasteCarbonRuntimeReceiverApprovalPreGet: {
        type: 'schema', item: 'wasteCarbonRuntimeReceiverApproval', trigger: 'preGet', active: 'true', index: -80,
        handler: 'DefaultRuntimeReceiverApprovalService.guardRead',
    },
    wasteCarbonRuntimeReceiverApprovalPreSave: {
        type: 'schema', item: 'wasteCarbonRuntimeReceiverApproval', trigger: 'preSave', active: 'true', index: -80,
        handler: 'DefaultRuntimeReceiverApprovalService.guardSave',
    },
    wasteCarbonRuntimeReceiverApprovalPreUpdate: {
        type: 'schema', item: 'wasteCarbonRuntimeReceiverApproval', trigger: 'preUpdate', active: 'true', index: -80,
        handler: 'DefaultRuntimeReceiverApprovalService.guardUpdate',
    },
    wasteCarbonRuntimeReceiverApprovalPreRemove: {
        type: 'schema', item: 'wasteCarbonRuntimeReceiverApproval', trigger: 'preRemove', active: 'true', index: -80,
        handler: 'DefaultRuntimeReceiverApprovalService.fail',
    },
};

for (const [trigger, guard] of [
    ['preGet', 'guardRead'], ['preSave', 'guardSave'], ['preUpdate', 'guardUpdate'], ['preRemove', 'fail'],
]) {
    module.exports['wasteCarbonOperationControl' + trigger] = {
        type: 'schema', item: 'wasteCarbonOperationControl', trigger, active: 'true', index: -80,
        handler: 'DefaultRuntimeReceiverApprovalService.' + guard,
    };
}
