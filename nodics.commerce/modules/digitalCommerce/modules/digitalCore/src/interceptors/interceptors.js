/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module digitalCore/interceptors/interceptors
 * @description Keeps Enterprise participation records private to admitted owner transactions.
 * @layer interceptor
 * @owner digitalCore
 * @override A later active module can contribute interceptor declarations at src/interceptors/interceptors.js and retain their pipeline ordering.
 */
module.exports = {};
for (const item of ['digitalBundleOwnerPolicy', 'digitalParticipationCommand']) {
    for (const trigger of ['preSave', 'preUpdate', 'preRemove']) module.exports[item + trigger] = {
        type: 'schema', item, trigger, active: 'true', index: -70,
        handler: 'DefaultDigitalParticipationService.protect',
    };
}

for (const [trigger, guard] of [
    ['preGet', 'guardRead'], ['preSave', 'guardSave'], ['preUpdate', 'guardUpdate'], ['preRemove', 'fail'],
]) {
    module.exports['digitalCoreOperationControl' + trigger] = {
        type: 'schema', item: 'digitalCoreOperationControl', trigger, active: 'true', index: -80,
        handler: 'DefaultRuntimeReceiverApprovalService.' + guard,
    };
    module.exports['digitalCoreRuntimeReceiverApproval' + trigger] = {
        type: 'schema', item: 'digitalCoreRuntimeReceiverApproval', trigger, active: 'true', index: -80,
        handler: 'DefaultRuntimeReceiverApprovalService.' + guard,
    };
}

for (const [trigger, guard] of [
    ['preGet', 'guardRead'], ['preSave', 'guardSave'], ['preUpdate', 'guardUpdate'], ['preRemove', 'fail'],
]) {
    module.exports['digitalCoreDelegationControl' + trigger] = {
        type: 'schema', item: 'digitalCoreDelegationControl', trigger, active: 'true', index: -80,
        handler: 'DefaultRuntimeReceiverApprovalService.' + guard,
    };
}
