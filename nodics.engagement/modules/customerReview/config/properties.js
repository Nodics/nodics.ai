/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module customerReview/config/properties
 * @description Defines review validation, moderation, authenticity, response, abuse, and CRES migration defaults.
 * @layer config
 * @owner customerReview
 * @override Project, environment, server, node, tenant, or customer layers may override these defaults through Nodics configuration layering.
 * @property {Object} dataResetProvider Lists customerReview resources for an explicitly authorized reset. This inventory cannot enable reset.
 * @property {Object} schemaPolicies Supplies named customerReview policy fragments that nDatabase merges before schema inheritance.
 * @property {Object} customerReview Defines review moderation, responses and publication to customer channels.
 */
module.exports = {
    // Inert inventory; an allowed local server must explicitly select this capability.
    dataResetProvider: {
        "contributions": {
            "customerReview": {
                "serviceNames": {
                    "DefaultCustomerReviewAbuseReportService": true,
                    "DefaultCustomerReviewAcquisitionEventService": true,
                    "DefaultCustomerReviewAggregateService": true,
                    "DefaultCustomerReviewAppealService": true,
                    "DefaultCustomerReviewAuthenticityEvidenceService": true,
                    "DefaultCustomerReviewHelpfulnessService": true,
                    "DefaultCustomerReviewMigrationService": true,
                    "DefaultCustomerReviewModerationService": true,
                    "DefaultCustomerReviewProjectionService": true,
                    "DefaultCustomerReviewRequestService": true,
                    "DefaultCustomerReviewResponseService": true,
                    "DefaultCustomerReviewService": true,
                    "DefaultCustomerReviewSessionService": true,
                    "DefaultCustomerReviewSyndicationService": true,
                    "DefaultCustomerReviewVersionService": true
                }
            }
        }
    },

    schemaPolicies: { customerReview: {
        customerOwned: { accessGroups: { adminGroup: 10, serviceAccountUserGroup: 10, employeeUserGroup: 10, customerUserGroup: 10 }, ownership: { enabled: true, ownerProperty: 'ownerId', bypassGroups: { adminGroup: true, serviceAccountUserGroup: true, employeeUserGroup: true }, subjectGroups: { customerUserGroup: true }, principalTypes: { customer: true } } },
        operational: { accessGroups: { adminGroup: 10, serviceAccountUserGroup: 10, employeeUserGroup: 10 } }
    } },
    customerReview: {
        review: { targetTypes: ['PRODUCT', 'CATEGORY', 'ORDER', 'ORDER_ENTRY', 'SERVICE', 'STORE', 'SELLER', 'CONTENT', 'EVENT', 'LOCATION', 'CUSTOM'], ratingMinimum: 1, ratingMaximum: 5, allowRatingOnly: true, allowTextOnly: true },
        moderation: { mode: 'PRE', transitions: {
            DRAFT: { SUBMIT: 'PENDING_MODERATION', WITHDRAW: 'WITHDRAWN' }, SUBMITTED: { APPROVE: 'APPROVED', QUARANTINE: 'QUARANTINED', REJECT: 'REJECTED' }, PENDING_MODERATION: { APPROVE: 'APPROVED', QUARANTINE: 'QUARANTINED', MARK_SPAM: 'QUARANTINED', REJECT: 'REJECTED', REQUEST_CORRECTION: 'DRAFT', WITHDRAW: 'WITHDRAWN' },
            APPROVED: { HIDE: 'HIDDEN', WITHDRAW: 'WITHDRAWN', ARCHIVE: 'ARCHIVED', ESCALATE: 'QUARANTINED' }, QUARANTINED: { APPROVE: 'APPROVED', REJECT: 'REJECTED', RESTORE: 'PENDING_MODERATION', ARCHIVE: 'ARCHIVED' }, REJECTED: { RESTORE: 'PENDING_MODERATION', ARCHIVE: 'ARCHIVED' }, HIDDEN: { RESTORE: 'APPROVED', ARCHIVE: 'ARCHIVED' }, WITHDRAWN: { RESTORE: 'PENDING_MODERATION', ARCHIVE: 'ARCHIVED' }, ARCHIVED: {}
        } },
        response: { requireApproval: true },
        migration: { mappingVersion: '1' },
        publicExperience: { pageSize: 20, maximumPageSize: 100, sortModes: ['RECENT', 'HELPFUL', 'RATING_HIGH', 'RATING_LOW'], aggregatePolicyVersion: '1', calculationVersion: '1', maximumGalleryItems: 12 },
        solicitation: { enabled: false, policyVersion: '1', delayAfterFulfillmentHours: 24, requestExpiryDays: 30, maximumReminders: 1, reminderDelayHours: 168, quietPeriodStartHour: 21, quietPeriodEndHour: 8, allowedChannels: ['EMAIL', 'SMS', 'ACCOUNT', 'QR', 'IN_APP'] },
        syndication: { enabled: false, mappingVersion: '1', providers: { googleCustomerReviews: { enabled: false, mode: 'REFERENCE_ONLY' } } }
    },
};
