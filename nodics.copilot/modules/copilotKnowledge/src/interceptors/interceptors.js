/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module copilotKnowledge/src/interceptors/interceptors
 * @description Preserves the signed owner path for Knowledge workflow refresh approvals.
 * @layer interceptor
 * @owner copilotKnowledge
 * @override Preserve the private receiver approval lifecycle.
 */
module.exports = Object.fromEntries([
    ['preGet', 'guardRead'], ['preSave', 'guardSave'], ['preUpdate', 'guardUpdate'], ['preRemove', 'fail'],
].map(([trigger, guard]) => ['copilotKnowledgeRuntimeReceiverApproval' + trigger, {
    type: 'schema', item: 'copilotKnowledgeRuntimeReceiverApproval', trigger, active: 'true', index: -80,
    handler: 'DefaultRuntimeReceiverApprovalService.' + guard,
}]));

for (const [trigger, guard] of [
    ['preGet', 'guardRead'], ['preSave', 'guardSave'], ['preUpdate', 'guardUpdate'], ['preRemove', 'fail'],
]) {
    module.exports['copilotKnowledgeDelegationControl' + trigger] = {
        type: 'schema', item: 'copilotKnowledgeDelegationControl', trigger, active: 'true', index: -80,
        handler: 'DefaultRuntimeReceiverApprovalService.' + guard,
    };
}
