/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module editorial/data/EditorialEmployeeReviewDefinitionData
 * @description Employee article review definition for an Enterprise-scoped, owner-verified Editorial decision.
 * @layer data
 * @owner editorial
 * @override Extend this review through an owner-authored definition and retain previous task and source receipts.
 */
module.exports = {
    definitions: [
        {
            code: 'editorialEmployeeApproval',
            name: 'Editorial Approval',
            description: 'Default News and Blog business review.',
            category: 'content',
            ownerModule: 'editorial',
            policy: { requireReasonOnReject: true, actorPolicy: {
                permission: 'editorial.workflow.submit', enterpriseContextField: 'enterpriseCode', requesterContextField: 'requestedBy'
            } },
            graph: {
                nodes: [
                    { code: 'start', type: 'START', name: 'Start' },
                    { code: 'editorialReview', type: 'TASK', name: 'Editorial Review' },
                    { code: 'approvalDecision', type: 'DECISION', name: 'Approval Decision' },
                    { code: 'applyDecision', type: 'ACTION', name: 'Apply Editorial Decision', action: { moduleName: 'editorial', operation: 'applyDecision' } },
                    { code: 'end', type: 'END', name: 'End' }
                ],
                transitions: [
                    { code: 'start_to_review', source: 'start', target: 'editorialReview' },
                    { code: 'review_to_decision', source: 'editorialReview', target: 'approvalDecision' },
                    { code: 'decision_approved_to_apply', source: 'approvalDecision', target: 'applyDecision', condition: { field: 'approved', equals: true } },
                    { code: 'decision_rejected_to_apply', source: 'approvalDecision', target: 'applyDecision', default: true },
                    { code: 'apply_to_end', source: 'applyDecision', target: 'end' }
                ]
            }
        }
    ]
};
