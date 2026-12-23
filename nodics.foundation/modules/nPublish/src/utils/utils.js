/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nPublish/utils/utils
 * @description Resolve the publication callback claim for enabled Staged domains.
 * @layer module
 * @owner publish
 * @override Project modules may add later publishing utilities.
 */
const { serviceClient } = require("../../../nService/src/utils/utils");

module.exports = {
    /** Consume only the matching action claim, independently of Workflow start authority. */
    nPublishActionClaim: serviceClient(() => require("../../../../../nodics.process/modules/workflow/src/utils/utils").workflowActionClaim(), {
        on: 'STAGED', authority: 'publish.approvalWorkflow.target',
        when: discovery => {
            const domains = discovery.setting('publish', 'publish', 'approvalWorkflow.domains');
            const workflow = require('../service/defaultPublicationApprovalWorkflowService');
            return Object.entries(domains || {}).some(([name, domain]) => {
                if (!domain || domain.enabled === false || !discovery.callback(name, 'applyPublicationDecision')) return false;
                const policy = workflow.completeDomain(name, domain, parts => discovery.capabilityProperty(name, parts));
                return workflow.validDomain(policy);
            });
        },
    }),
};
