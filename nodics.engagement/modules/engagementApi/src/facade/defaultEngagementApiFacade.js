/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
'use strict';
/**
 * @module engagementApi/src/facade/defaultEngagementApiFacade
 * @description Governs domain gateway calls through policy checks and DTO projection.
 * @layer facade
 * @owner engagementApi
 * @override Later facades may enrich DTOs without bypassing policy or directly accessing persistence.
 */
module.exports = {
    /**
     * Dispatch the secured approveTestimonial command through the Testimonial owner.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Promise} Response projected for the authorized audience.
     */
    approveTestimonial: function (request) {
        return this.invoke('approveTestimonial', request, 'testimonialEdition', 'operator');
    },
    /**
     * Dispatch the secured proposeTestimonial command through the Testimonial owner.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Promise} Response projected for the authorized audience.
     */
    proposeTestimonial: function (request) {
        return this.invoke('proposeTestimonial', request, 'testimonialEdition', 'operator');
    },
    /**
     * Dispatch the secured inspectTestimonial command through the Testimonial owner.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Promise} Response projected for the authorized audience.
     */
    inspectTestimonial: function (request) {
        return this.invoke('inspectTestimonial', request, 'testimonialEdition', 'operator');
    },
    /**
     * Dispatch the secured selectTestimonials command through the Testimonial owner.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Promise} Response projected for the authorized audience.
     */
    selectTestimonials: function (request) {
        return this.invoke('selectTestimonials', request, 'testimonialSelection', 'operator');
    },
    /**
     * Dispatch the secured decideOwnTestimonial command through the Testimonial owner.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Promise} Response projected for the authorized audience.
     */
    decideOwnTestimonial: function (request) {
        return this.invoke('decideOwnTestimonial', request, 'testimonialEdition', 'customer');
    },
    /**
     * Dispatch the secured inspectOwnTestimonial command through the Testimonial owner.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Promise} Response projected for the authorized audience.
     */
    inspectOwnTestimonial: function (request) {
        return this.invoke('inspectOwnTestimonial', request, 'testimonialEdition', 'customer');
    },
    /**
     * Dispatch the secured submitOwnTestimonial command through the Testimonial owner.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Promise} Response projected for the authorized audience.
     */
    submitOwnTestimonial: function (request) {
        return this.invoke('submitOwnTestimonial', request, 'testimonialAcknowledgement', 'customer');
    },

    /**
     * Resolve tenant API configuration, policy, domain gateway and response projection.
     * @param {Object} request Caller context with tenant, authData.
     * @returns {Object}
     */
    context: function (request) {
        let configuration = CONFIG.get('engagementApi', request?.tenant || request?.authData?.tenant) || {};
        return {
            configuration: configuration,
            policy: SERVICE.DefaultEngagementApiPolicyService,
            projection: SERVICE.DefaultEngagementApiProjectionService,
            gateway: SERVICE.DefaultEngagementDomainGatewayService,
        };
    },

    /**
     * Prepare the caller, invoke the domain operation and project authorized response fields.
     * @param {string} operation Selected operation name.
     * @param {Object} request Caller context with payload.
     * @param {string} projectionName Approved response projection.
     * @param {string} mode Invocation mode.
     * @returns {Promise} Fields allowed by the selected API projection.
     */
    invoke: async function (operation, request, projectionName, mode) {
        let context = this.context(request);
        request = context.policy.prepare(request, context.configuration);
        if (mode === 'integration') {
            context.policy.assertService(request);
            context.policy.assertPayload(request.payload, context.configuration);
        }
        let value = await context.gateway[operation](request);
        if (mode === 'customer')
            value = Array.isArray(value)
                ? value.map(record => context.policy.assertOwner(record, request))
                : context.policy.assertOwner(value, request);
        if (mode === 'operator')
            value = Array.isArray(value)
                ? value.map(record => context.policy.assertTenant(record, request))
                : context.policy.assertTenant(value, request);
        let fields = context.configuration.projections[projectionName];
        return Array.isArray(value)
            ? context.projection.projectMany(value, fields)
            : context.projection.project(value, fields);
    },

    /**
     * Require the configured public route before delegating an unauthenticated operation.
     * @param {string} operation Selected operation name.
     * @param {Object} request Engagement request in the caller’s scope.
     * @param {string} projectionName Approved response projection.
     * @returns {Promise} Fields allowed by the selected API projection.
     */
    anonymous: function (operation, request, projectionName) {
        let context = this.context(request);
        context.policy.assertAnonymousAllowed(operation, request, context.configuration);
        return this.invoke(operation, request, projectionName);
    },

    /**
     * Read the active contact form through the API projection.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Promise} Fields allowed by the selected API projection.
     */
    getActiveForm: function (request) {
        return this.anonymous('getActiveForm', request, 'publicForm');
    },

    /**
     * Submit a contact request with its idempotency key through the API projection.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Promise} Fields allowed by the selected API projection.
     */
    submitContact: function (request) {
        return this.anonymous('submitContact', request, 'contactAcknowledgement');
    },
    /**
     * Lists safe published testimonial DTOs.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Promise} Response projected for the authorized audience.
     */
    listTestimonials: function (request) {
        return this.anonymous('listTestimonials', request, 'publicTestimonial');
    },
    /**
     * Accepts a public testimonial candidate without publishing it.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Promise} Response projected for the authorized audience.
     */
    submitTestimonialCandidate: function (request) {
        return this.anonymous('submitTestimonialCandidate', request, 'testimonialAcknowledgement');
    },

    /**
     * List the signed customer’s contact submissions through the API projection.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Promise} Fields allowed by the selected API projection.
     */
    listOwnSubmissions: function (request) {
        return this.invoke('listOwnSubmissions', request, 'customerSubmission', 'customer');
    },

    /**
     * Read one submission owned by the signed customer through the API projection.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Promise} Fields allowed by the selected API projection.
     */
    getOwnSubmission: function (request) {
        return this.invoke('getOwnSubmission', request, 'customerSubmission', 'customer');
    },

    /**
     * List contact submissions for operator review through the API projection.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Promise} Fields allowed by the selected API projection.
     */
    listSubmissions: function (request) {
        return this.invoke('listSubmissions', request, 'operatorSubmission', 'operator');
    },

    /**
     * Read the selected submission for operator review through the API projection.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Promise} Fields allowed by the selected API projection.
     */
    getSubmission: function (request) {
        return this.invoke('getSubmission', request, 'operatorSubmission', 'operator');
    },

    /**
     * Apply an operator command to a contact through the API projection.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Promise} Fields allowed by the selected API projection.
     */
    actOnContact: function (request) {
        return this.invoke('actOnContact', request, 'operatorSubmission', 'operator');
    },

    /**
     * Run recovery for eligible contact handoffs through the API projection.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Promise} Fields allowed by the selected API projection.
     */
    runHandoffRecovery: function (request) {
        return this.invoke('runHandoffRecovery', request, 'handoffRecovery');
    },

    /**
     * Retry the selected contact handoff through the API projection.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Promise} Fields allowed by the selected API projection.
     */
    retryHandoff: function (request) {
        return this.invoke('retryHandoff', request, 'handoffRecovery');
    },

    /**
     * Reconcile one handoff against the delivery evidence through the API projection.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Promise} Fields allowed by the selected API projection.
     */
    reconcileHandoff: function (request) {
        return this.invoke('reconcileHandoff', request, 'handoffRecovery');
    },
    /**
     * Gets one customer-owned testimonial consent DTO.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Promise} Response projected for the authorized audience.
     */
    getOwnTestimonialConsent: function (request) {
        return this.invoke('getOwnTestimonialConsent', request, 'testimonialConsent', 'customer');
    },
    /**
     * Withdraws one customer-owned testimonial consent.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Promise} Response projected for the authorized audience.
     */
    withdrawOwnTestimonialConsent: function (request) {
        return this.invoke('withdrawOwnTestimonialConsent', request, 'testimonialAction', 'customer');
    },
    /**
     * Executes one secured testimonial operator action.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Promise} Response projected for the authorized audience.
     */
    actOnTestimonial: function (request) {
        return this.invoke('actOnTestimonial', request, 'testimonialAction', 'operator');
    },
    /**
     * Submits one customer review.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Promise} Response projected for the authorized audience.
     */
    submitReview: function (request) {
        return this.invoke('submitReview', request, 'customerReview', 'customer');
    },
    /**
     * Lists customer-owned reviews.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Promise} Response projected for the authorized audience.
     */
    listOwnReviews: function (request) {
        return this.invoke('listOwnReviews', request, 'customerReview', 'customer');
    },
    /**
     * Gets one customer-owned review.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Promise} Response projected for the authorized audience.
     */
    getOwnReview: function (request) {
        return this.invoke('getOwnReview', request, 'customerReview', 'customer');
    },
    /**
     * Withdraws one customer-owned review.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Promise} Response projected for the authorized audience.
     */
    withdrawOwnReview: function (request) {
        return this.invoke('withdrawOwnReview', request, 'customerReview', 'customer');
    },
    /**
     * Reports review abuse.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Promise} Response projected for the authorized audience.
     */
    reportReviewAbuse: function (request) {
        return this.invoke('reportReviewAbuse', request, 'reviewAbuseReport');
    },
    /**
     * Executes one operator moderation action.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Promise} Response projected for the authorized audience.
     */
    moderateReview: function (request) {
        return this.invoke('moderateReview', request, 'customerReview', 'operator');
    },
    /**
     * Previews one CRES migration mapping.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Promise} Response projected for the authorized audience.
     */
    previewCresMigration: function (request) {
        return this.invoke('previewCresMigration', request, 'cresMigrationPreview');
    },
    /**
     * Lists published and sanitized review projections.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Promise} Response projected for the authorized audience.
     */
    listReviews: function (request) {
        return this.anonymous('listReviews', request, 'publicReviewPage');
    },
    /**
     * Gets one public rating aggregate.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Promise} Response projected for the authorized audience.
     */
    getReviewAggregate: function (request) {
        return this.anonymous('getReviewAggregate', request, 'publicReviewAggregate');
    },
    /**
     * Creates or replaces the authenticated customer's helpfulness vote.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Promise} Response projected for the authorized audience.
     */
    voteReviewHelpfulness: function (request) {
        return this.invoke('voteReviewHelpfulness', request, 'reviewHelpfulness', 'customer');
    },
    /**
     * Gets one customer-owned solicitation request.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Promise} Response projected for the authorized audience.
     */
    getOwnReviewRequest: function (request) {
        return this.invoke('getOwnReviewRequest', request, 'reviewRequest', 'customer');
    },
    /**
     * Starts one customer-owned multi-target review session.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Promise} Response projected for the authorized audience.
     */
    startReviewSession: function (request) {
        return this.invoke('startReviewSession', request, 'reviewSession', 'customer');
    },
    /**
     * Accepts one service-authenticated eligibility decision.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Promise} Response projected for the authorized audience.
     */
    createReviewRequest: function (request) {
        return this.invoke('createReviewRequest', request, 'reviewRequest', 'integration');
    },
    /**
     * Accepts one service-authenticated syndication record.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Promise} Response projected for the authorized audience.
     */
    importSyndicatedReview: function (request) {
        return this.invoke('importSyndicatedReview', request, 'reviewSyndication', 'integration');
    },
    /**
     * Accepts one public feedback submission.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Promise} Response projected for the authorized audience.
     */
    submitFeedback: function (request) {
        return this.anonymous('submitFeedback', request, 'feedbackAcknowledgement');
    },
    /**
     * Lists customer-owned feedback.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Promise} Response projected for the authorized audience.
     */
    listOwnFeedback: function (request) {
        return this.invoke('listOwnFeedback', request, 'customerFeedback', 'customer');
    },
    /**
     * Lists tenant-scoped feedback for operators.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Promise} Response projected for the authorized audience.
     */
    listFeedback: function (request) {
        return this.invoke('listFeedback', request, 'customerFeedback', 'operator');
    },
    /**
     * Applies one feedback lifecycle action.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Promise} Response projected for the authorized audience.
     */
    actOnFeedback: function (request) {
        return this.invoke('actOnFeedback', request, 'customerFeedback', 'operator');
    },
    /**
     * Records one feedback classification.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Promise} Response projected for the authorized audience.
     */
    classifyFeedback: function (request) {
        return this.invoke('classifyFeedback', request, 'feedbackClassification', 'operator');
    },
    /**
     * Derives one advisory source-traceable insight.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Promise} Response projected for the authorized audience.
     */
    deriveFeedbackInsight: function (request) {
        return this.invoke('deriveFeedbackInsight', request, 'feedbackInsight', 'operator');
    },
    /**
     * Lists the rebuildable unified queue.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Promise} Response projected for the authorized audience.
     */
    listUnifiedQueue: function (request) {
        return this.invoke('listUnifiedQueue', request, 'unifiedQueue', 'operator');
    },
    /**
     * Gets one calculated engagement dashboard.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Promise} Response projected for the authorized audience.
     */
    getEngagementDashboard: function (request) {
        return this.invoke('getEngagementDashboard', request, 'engagementDashboard', 'operator');
    },
    /**
     * Previews domain-routed batch commands.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Promise} Response projected for the authorized audience.
     */
    previewEngagementBatch: function (request) {
        return this.invoke('previewEngagementBatch', request, 'engagementBatchPreview', 'operator');
    },
    /**
     * Previews a purpose-bound masked export.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Promise} Response projected for the authorized audience.
     */
    previewEngagementExport: function (request) {
        return this.invoke('previewEngagementExport', request, 'engagementExportPreview', 'operator');
    },
    /**
     * Previews one governed repair.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Promise} Response projected for the authorized audience.
     */
    previewEngagementRepair: function (request) {
        return this.invoke('previewEngagementRepair', request, 'engagementRepairPreview', 'operator');
    },
    /**
     * Executes one approved batch.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Promise} Response projected for the authorized audience.
     */
    executeEngagementBatch: function (request) {
        return this.invoke('executeEngagementBatch', request, 'engagementBatchRun', 'operator');
    },
    /**
     * Executes one approved export.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Promise} Response projected for the authorized audience.
     */
    executeEngagementExport: function (request) {
        return this.invoke('executeEngagementExport', request, 'engagementExportResult', 'operator');
    },
    /**
     * Executes one approved repair.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Promise} Response projected for the authorized audience.
     */
    executeEngagementRepair: function (request) {
        return this.invoke('executeEngagementRepair', request, 'engagementRepairResult', 'operator');
    },
    /**
     * Executes one purpose-bound privacy action.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Promise} Response projected for the authorized audience.
     */
    executeEngagementPrivacy: function (request) {
        return this.invoke('executeEngagementPrivacy', request, 'engagementPrivacyResult', 'operator');
    },

    /**
     * Receive an authenticated integration callback through the API projection.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Promise} Fields allowed by the selected API projection.
     */
    receiveCallback: function (request) {
        return this.invoke('receiveCallback', request, 'integrationReceipt', 'integration');
    },
};
