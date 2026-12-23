/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module customerFeedback/config/properties
 * @description Defines Feedback intake, transitions, follow-up limits, advisory insight and retention defaults.
 * @layer config
 * @owner customerFeedback
 * @override Project, environment, server, node, tenant, or customer layers may override these defaults through Nodics configuration layering.
 * @property {Object} dataResetProvider Lists customerFeedback resources for an explicitly authorized reset. This inventory cannot enable reset.
 * @property {Object} schemaPolicies Supplies named customerFeedback policy fragments that nDatabase merges before schema inheritance.
 * @property {Object} customerFeedback Controls feedback intake, follow-up and retention across the feedback lifecycle.
 */
module.exports = {
    // Inert inventory; an allowed local server must explicitly select this capability.
    dataResetProvider: {
        "contributions": {
            "customerFeedback": {
                "serviceNames": {
                    "DefaultCustomerFeedbackClassificationService": true,
                    "DefaultCustomerFeedbackFollowUpService": true,
                    "DefaultCustomerFeedbackHandoffService": true,
                    "DefaultCustomerFeedbackInsightService": true,
                    "DefaultCustomerFeedbackResolutionService": true,
                    "DefaultCustomerFeedbackService": true
                }
            }
        }
    },

    schemaPolicies: { customerFeedback: {
        customerOwned: { accessGroups: { adminGroup: 10, serviceAccountUserGroup: 10, employeeUserGroup: 10, customerUserGroup: 10 }, ownership: { enabled: true, ownerProperty: 'ownerId', bypassGroups: { adminGroup: true, serviceAccountUserGroup: true, employeeUserGroup: true }, subjectGroups: { customerUserGroup: true }, principalTypes: { customer: true } } },
        operational: { accessGroups: { adminGroup: 10, serviceAccountUserGroup: 10, employeeUserGroup: 10 } }
    } },
    customerFeedback: {
        intake: { types: ['SUGGESTION', 'COMPLAINT', 'EXPERIENCE', 'SURVEY_RESPONSE', 'PRAISE', 'OTHER'], anonymousAllowed: true, maximumAttachments: 5, defaultPriority: 'NORMAL' },
        lifecycle: { transitions: { RECEIVED: { TRIAGE: 'TRIAGED', REJECT: 'REJECTED' }, TRIAGED: { ASSIGN: 'ASSIGNED', ESCALATE: 'ESCALATED', REJECT: 'REJECTED' }, ASSIGNED: { START: 'IN_PROGRESS', ESCALATE: 'ESCALATED' }, IN_PROGRESS: { REQUEST_INFORMATION: 'WAITING_CUSTOMER', HANDOFF: 'WAITING_INTERNAL', RESOLVE: 'RESOLVED', ESCALATE: 'ESCALATED' }, WAITING_CUSTOMER: { RECEIVE_INFORMATION: 'IN_PROGRESS', RESOLVE: 'RESOLVED' }, WAITING_INTERNAL: { RESUME: 'IN_PROGRESS', RESOLVE: 'RESOLVED' }, ESCALATED: { ASSIGN: 'ASSIGNED', START: 'IN_PROGRESS', RESOLVE: 'RESOLVED' }, RESOLVED: { CONFIRM: 'CLOSED', REOPEN: 'IN_PROGRESS' }, CLOSED: { REOPEN: 'IN_PROGRESS' }, REJECTED: {} } },
        followUp: { channels: ['SAME', 'PREFERRED', 'EMAIL', 'SMS', 'PHONE', 'IN_APP'], maximumAttempts: 3 },
        insight: { policyVersion: '1', minimumConfidence: 0.6 },
        retention: { policyCode: 'customer-feedback-default' }
    },
};
