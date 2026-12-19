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
 * @module commsSchema/interceptors/interceptors
 * @description Protects nAuth receiver approvals and Communication tenant-bound template writes.
 * @layer interceptor
 * @owner commsSchema
 * @override A later active module can contribute interceptor declarations at src/interceptors/interceptors.js and retain their pipeline ordering.
 */
module.exports = {};
for (const [trigger, guard] of [
    ['preGet', 'guardRead'], ['preSave', 'guardSave'], ['preUpdate', 'guardUpdate'], ['preRemove', 'fail'],
]) {
    module.exports['commsSchemaRuntimeReceiverApproval' + trigger] = {
        type: 'schema', item: 'commsSchemaRuntimeReceiverApproval', trigger, active: 'true', index: -80,
        handler: 'DefaultRuntimeReceiverApprovalService.' + guard,
    };
}

for (const item of ['commsTemplate', 'commsTemplateVersion']) {
    module.exports[item + 'ImportScope'] = {
        type: 'import', item, trigger: 'import', active: true, index: -80,
        handler: 'DefaultCommunicationTemplateImportScopeService.selectDirect',
    };
    module.exports[item + 'WriteScope'] = {
        type: 'schema', item, trigger: 'preSave', active: true, index: -80,
        handler: 'DefaultCommunicationTemplateImportScopeService.guardSave',
    };
}

for (const [trigger, guard] of [
    ['preGet', 'guardRead'], ['preSave', 'guardSave'], ['preUpdate', 'guardUpdate'], ['preRemove', 'fail'],
]) {
    module.exports['commsSchemaDelegationControl' + trigger] = {
        type: 'schema', item: 'commsSchemaDelegationControl', trigger, active: 'true', index: -80,
        handler: 'DefaultRuntimeReceiverApprovalService.' + guard,
    };
}

for (const [trigger, guard] of [
    ['preGet', 'DefaultCommunicationRuntimeService.guardSettingRead'],
    ['preSave', 'DefaultRuntimeReceiverApprovalService.guardSave'],
    ['preUpdate', 'DefaultRuntimeReceiverApprovalService.guardUpdate'],
    ['preRemove', 'DefaultRuntimeReceiverApprovalService.fail'],
]) {
    module.exports['commsSchemaOperationControl' + trigger] = {
        type: 'schema', item: 'commsSchemaOperationControl', trigger, active: 'true', index: -80, handler: guard,
    };
}
