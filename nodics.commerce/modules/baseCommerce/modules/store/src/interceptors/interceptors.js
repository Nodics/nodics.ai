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
 * @module store/interceptors/interceptors
 * @description Protects private receiver approval persistence.
 * @layer interceptor
 * @owner store
 * @override A later active module can contribute interceptor declarations at src/interceptors/interceptors.js and retain their pipeline ordering.
 */
module.exports = {};

for (const [trigger, guard] of [
    ['preGet', 'guardRead'], ['preSave', 'guardSave'], ['preUpdate', 'guardUpdate'], ['preRemove', 'fail'],
]) {
    module.exports['storeOperationControl' + trigger] = {
        type: 'schema', item: 'storeOperationControl', trigger, active: 'true', index: -80,
        handler: 'DefaultRuntimeReceiverApprovalService.' + guard,
    };
    module.exports['storeRuntimeReceiverApproval' + trigger] = {
        type: 'schema', item: 'storeRuntimeReceiverApproval', trigger, active: 'true', index: -80,
        handler: 'DefaultRuntimeReceiverApprovalService.' + guard,
    };
}
