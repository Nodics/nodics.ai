/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module tax/data/init/process/taxEmployeePublicationWorkflowDefinitionData
 * @description Defines the signed employee review for a tax publication and its exact decision callback.
 * @layer data
 * @owner tax
 * @override Customize this owner definition through the Workflow contribution lifecycle.
 */
module.exports = {
    definitions: [{
        code: 'taxEmployeePublicationApproval',
        name: 'Tax Publication Employee Review',
        category: 'commerce',
        ownerModule: 'tax',
        policy: {
            actorPolicy: {
                permission: 'publish.lifecycle.approve',
                enterpriseContextField: 'enterpriseCode',
                requesterContextField: 'requestedBy',
            },
        },
        graph: {
            nodes: [
                { code: 'start', type: 'START', name: 'Start' },
                { code: 'policyReview', type: 'TASK', name: 'Review Tax Publication',
                    policy: { decisionContract: {
                        contractVersion: 1, kind: 'APPROVAL', approveLabel: 'Approve', rejectLabel: 'Reject',
                        reasonLabel: 'Reason', rejectionReasonRequired: true, maximumReasonLength: 1000,
                    } } },
                { code: 'applyDecision', type: 'ACTION', name: 'Apply Tax Publication Decision',
                    action: { moduleName: 'tax', operation: 'applyPublicationDecision' } },
                { code: 'end', type: 'END', name: 'End' },
            ],
            transitions: [
                { code: 'start_to_review', source: 'start', target: 'policyReview' },
                { code: 'review_to_apply', source: 'policyReview', target: 'applyDecision' },
                { code: 'apply_to_end', source: 'applyDecision', target: 'end' },
            ],
        },
    }],
};
