/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
'use strict';
/**
 * @module media/interceptors/interceptors
 * @description Protects private upload controls and historical receiver decisions from generic operations.
 * @layer interceptor
 * @owner media
 * @override A later active module can contribute interceptor declarations at src/interceptors/interceptors.js and retain their pipeline ordering.
 */
module.exports = {};

for (const item of ['mediaRuntimeReceiverApproval', 'mediaOperationControl']) {
    for (const [trigger, guard] of [
        ['preGet', 'guardRead'], ['preSave', 'guardSave'], ['preUpdate', 'guardUpdate'], ['preRemove', 'fail'],
    ]) {
        module.exports[item + trigger] = {
            type: 'schema', item, trigger, active: 'true', index: -80,
            handler: 'DefaultRuntimeReceiverApprovalService.' + guard,
        };
    }
}
