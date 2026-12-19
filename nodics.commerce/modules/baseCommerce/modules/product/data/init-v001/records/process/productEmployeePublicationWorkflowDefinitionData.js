/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module product/data/init/process/productEmployeePublicationWorkflowDefinitionData
 * @description Defines the signed employee review for a product publication and its exact decision callback.
 * @layer data
 * @owner product
 * @override Customize this owner definition through the Workflow contribution lifecycle.
 */
module.exports = {
    definitions: [{
        code: 'productEmployeePublicationApproval',
        name: 'Product Publication Employee Review',
        category: 'commerce',
        ownerModule: 'product',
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
                { code: 'productReview', type: 'TASK', name: 'Review Product Publication',
                    policy: { decisionContract: {
                        contractVersion: 1, kind: 'APPROVAL', approveLabel: 'Approve', rejectLabel: 'Reject',
                        reasonLabel: 'Reason', rejectionReasonRequired: true, maximumReasonLength: 1000,
                    } } },
                { code: 'applyDecision', type: 'ACTION', name: 'Apply Product Publication Decision',
                    action: { moduleName: 'product', operation: 'applyPublicationDecision' } },
                { code: 'end', type: 'END', name: 'End' },
            ],
            transitions: [
                { code: 'start_to_review', source: 'start', target: 'productReview' },
                { code: 'review_to_apply', source: 'productReview', target: 'applyDecision' },
                { code: 'apply_to_end', source: 'applyDecision', target: 'end' },
            ],
        },
    }],
};
