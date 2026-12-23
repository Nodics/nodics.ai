/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module editorial/src/utils/utils
 * @description Utility function registry for this boundary.
 * @layer module
 * @owner editorial
 * @override Later active modules may extend or replace this registry through Nodics layering.
 */
const { serviceClient } = require("../../../../../nodics.foundation/modules/nService/src/utils/utils");

module.exports = {
    /** Consume only the matching action claim, independently of Workflow start authority. */
    editorialActionClaim: serviceClient(() => require("../../../../../nodics.process/modules/workflow/src/utils/utils").workflowActionClaim(), {
        on: 'STAGED', authority: 'editorial.workflow.actionAuthority',
        when: d => d.callback('editorial'),
    }),
};
