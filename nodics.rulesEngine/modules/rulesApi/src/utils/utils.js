/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module rulesApi/src/utils/utils
 * @description Build the claim for an admitted Rules review.
 * @layer module
 * @owner rulesApi
 * @override A later active module can contribute utility functions at the same registry path.
 */
const { serviceClient } = require("../../../../../nodics.foundation/modules/nService/src/utils/utils");

module.exports = {
    /** Consume only the matching action claim, independently of Workflow start authority. */
    rulesApiActionClaim: serviceClient(() => require("../../../../../nodics.process/modules/workflow/src/utils/utils").workflowActionClaim(), {
        authority: 'rulesEngine.approval.actionAuthority',
        when: d => d.callback('rulesApi'),
    }),
};
