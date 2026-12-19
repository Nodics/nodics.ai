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
 * @module product/interceptors/interceptors
 * @description Protects private Product receiver approvals.
 * @layer interceptor
 * @owner product
 * @override A later active module can contribute interceptor declarations at src/interceptors/interceptors.js and retain their pipeline ordering.
 */
module.exports = {};

for (const [trigger, guard] of [
    ['preGet', 'guardRead'], ['preSave', 'guardSave'], ['preUpdate', 'guardUpdate'], ['preRemove', 'fail'],
]) {
    module.exports['productOperationControl' + trigger] = {
        type: 'schema', item: 'productOperationControl', trigger, active: 'true', index: -80,
        handler: 'DefaultRuntimeReceiverApprovalService.' + guard,
    };
    module.exports['productRuntimeReceiverApproval' + trigger] = {
        type: 'schema', item: 'productRuntimeReceiverApproval', trigger, active: 'true', index: -80,
        handler: 'DefaultRuntimeReceiverApprovalService.' + guard,
    };
}

for (const [trigger, guard] of [
    ['preGet', 'guardRead'], ['preSave', 'guardSave'], ['preUpdate', 'guardUpdate'], ['preRemove', 'fail'],
]) {
    module.exports['productDelegationControl' + trigger] = {
        type: 'schema', item: 'productDelegationControl', trigger, active: 'true', index: -80,
        handler: 'DefaultRuntimeReceiverApprovalService.' + guard,
    };
}
