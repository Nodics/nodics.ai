/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
'use strict';
/**
 * @module engagementApi/src/service/defaultEngagementDomainGatewayService
 * @description Fail-closed port replaced by owning domain modules; prevents API-to-persistence coupling.
 * @layer service
 * @owner engagementApi
 * @override Domain modules implement only the operations they own through later loader precedence.
 */
module.exports = {
    /**
     * Dispatch the secured approveTestimonial command through the Testimonial owner.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Object|Promise} Owner result or rejection when the service is unavailable.
     */
    approveTestimonial: function (request) {
        return this.moderation('approve', request, false);
    },
    /**
     * Dispatch the secured proposeTestimonial command through the Testimonial owner.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Object|Promise} Owner result or rejection when the service is unavailable.
     */
    proposeTestimonial: function (request) {
        return this.moderation('propose', request, false);
    },
    /**
     * Dispatch the secured inspectTestimonial command through the Testimonial owner.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Object|Promise} Owner result or rejection when the service is unavailable.
     */
    inspectTestimonial: function (request) {
        return this.moderation('inspect', request, false);
    },
    /**
     * Dispatch the secured selectTestimonials command through the Testimonial owner.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Object|Promise} Owner result or rejection when the service is unavailable.
     */
    selectTestimonials: function (request) {
        return this.moderation('candidates', request, false);
    },
    /**
     * Dispatch the secured decideOwnTestimonial command through the Testimonial owner.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Object|Promise} Owner result or rejection when the service is unavailable.
     */
    decideOwnTestimonial: function (request) {
        return this.moderation('decide', request, true);
    },
    /**
     * Dispatch the secured inspectOwnTestimonial command through the Testimonial owner.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Object|Promise} Owner result or rejection when the service is unavailable.
     */
    inspectOwnTestimonial: function (request) {
        return this.moderation('inspect', request, true);
    },
    /**
     * Dispatch the secured submitOwnTestimonial command through the Testimonial owner.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Object|Promise} Owner result or rejection when the service is unavailable.
     */
    submitOwnTestimonial: function (request) {
        return this.moderation('submit', request, true);
    },
    /**
     * Only explicit secured commands may call Testimonial moderation.
     * @param {*} method Moderation command.
     * @param {Object} request Engagement request with the caller’s scope.
     * @param {boolean} participant Whether the call acts for the participant.
     * @returns {Object|Promise} Owner result or rejection when the service is unavailable.
     */
    moderation: function (method, request, participant) {
        const service = SERVICE.DefaultTestimonialModerationService;
        return service && typeof service[method] === 'function'
            ? service[method](request, participant)
            : this.unavailable();
    },

    /**
     * Dispatch to Contact when its service is available.
     * @param {string} operation Selected operation name.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Object|Promise} The domain response, or a rejection if its service is unavailable.
     */
    contact: function (operation, request) {
        let service = typeof SERVICE !== 'undefined' && SERVICE.DefaultContactSubmissionOperationService;
        return service && typeof service[operation] === 'function' ? service[operation](request) : this.unavailable();
    },
    /**
     * Dispatches one request to the testimonial-owned API service.
     * @param {string} operation Selected operation name.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Object|Promise} Owner result or rejection when the service is unavailable.
     */
    testimonial: function (operation, request) {
        let service = typeof SERVICE !== 'undefined' && SERVICE.DefaultTestimonialOperationService;
        return service && typeof service[operation] === 'function' ? service[operation](request) : this.unavailable();
    },
    /**
     * Dispatches one request to the customerReview-owned API service.
     * @param {string} operation Selected operation name.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Object|Promise} Owner result or rejection when the service is unavailable.
     */
    review: function (operation, request) {
        let service = typeof SERVICE !== 'undefined' && SERVICE.DefaultCustomerReviewOperationService;
        return service && typeof service[operation] === 'function' ? service[operation](request) : this.unavailable();
    },
    /**
     * Dispatches one request to the customerFeedback-owned API service.
     * @param {string} operation Selected operation name.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Object|Promise} Owner result or rejection when the service is unavailable.
     */
    feedback: function (operation, request) {
        let service = typeof SERVICE !== 'undefined' && SERVICE.DefaultCustomerFeedbackOperationService;
        return service && typeof service[operation] === 'function' ? service[operation](request) : this.unavailable();
    },
    /**
     * Dispatches one request to Engagement Core unified operations.
     * @param {string} operation Selected operation name.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Object|Promise} Owner result or rejection when the service is unavailable.
     */
    operations: function (operation, request) {
        let service = typeof SERVICE !== 'undefined' && SERVICE.DefaultEngagementOperationService;
        return service && typeof service[operation] === 'function' ? service[operation](request) : this.unavailable();
    },

    /**
     * Reject requests for unavailable Engagement operations.
     * @returns {Object|Promise} Rejected promise for the unavailable owner.
     */
    unavailable: function () {
        let error = new Error('engagement domain operation is unavailable');
        error.code = 'ERR_ENG_API_00005';
        return Promise.reject(error);
    },

    /**
     * Read the active contact form.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Object|Promise} The domain response, or a rejection if its service is unavailable.
     */
    getActiveForm: function (request) {
        return this.contact('getActiveForm', request);
    },
    /**
     * Submit a contact request with its idempotency key.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Object|Promise} The domain response, or a rejection if its service is unavailable.
     */
    submitContact: function (request) {
        return this.contact('submit', request);
    },

    /**
     * List the signed customer’s contact submissions.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Object|Promise} The domain response, or a rejection if its service is unavailable.
     */
    listOwnSubmissions: function (request) {
        return this.contact('listOwnSubmissions', request);
    },
    /**
     * Read one submission owned by the signed customer.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Object|Promise} The domain response, or a rejection if its service is unavailable.
     */
    getOwnSubmission: function (request) {
        return this.contact('getOwnSubmission', request);
    },

    /**
     * List contact submissions for operator review.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Object|Promise} The domain response, or a rejection if its service is unavailable.
     */
    listSubmissions: function (request) {
        return this.contact('listSubmissions', request);
    },
    /**
     * Read the selected submission for operator review.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Object|Promise} The domain response, or a rejection if its service is unavailable.
     */
    getSubmission: function (request) {
        return this.contact('getSubmission', request);
    },

    /**
     * Apply an operator command to a contact.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Object|Promise} The domain response, or a rejection if its service is unavailable.
     */
    actOnContact: function (request) {
        return this.contact('act', request);
    },
    /**
     * Run recovery for eligible contact handoffs.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Object|Promise} The domain response, or a rejection if its service is unavailable.
     */
    runHandoffRecovery: function (request) {
        return this.contact('runHandoffRecovery', request);
    },
    /**
     * Retry the selected contact handoff.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Object|Promise} The domain response, or a rejection if its service is unavailable.
     */
    retryHandoff: function (request) {
        return this.contact('retryHandoff', request);
    },
    /**
     * Reconcile one handoff against the delivery evidence.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Object|Promise} The domain response, or a rejection if its service is unavailable.
     */
    reconcileHandoff: function (request) {
        return this.contact('reconcileHandoff', request);
    },
    /**
     * Lists published testimonial projections.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Object|Promise} Owner result or rejection when the service is unavailable.
     */
    listTestimonials: function (request) {
        return this.testimonial('listPublished', request);
    },
    /**
     * Submits one testimonial candidate to the testimonial domain.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Object|Promise} Owner result or rejection when the service is unavailable.
     */
    submitTestimonialCandidate: function (request) {
        return this.testimonial('submitCandidate', request);
    },
    /**
     * Gets customer-owned testimonial consent.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Object|Promise} Owner result or rejection when the service is unavailable.
     */
    getOwnTestimonialConsent: function (request) {
        return this.testimonial('getOwnConsent', request);
    },
    /**
     * Withdraws customer-owned testimonial consent.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Object|Promise} Owner result or rejection when the service is unavailable.
     */
    withdrawOwnTestimonialConsent: function (request) {
        return this.testimonial('withdrawOwnConsent', request);
    },
    /**
     * Executes an operator testimonial action.
     * @param {Object} request Engagement request with the caller’s scope.
     * @returns {Object|Promise} Owner result or rejection when the service is unavailable.
     */
    actOnTestimonial: function (request) {
        return this.testimonial('act', request);
    },
    /**
     * Reject callback delivery while the adapter is unavailable.
     * @returns {Promise} Rejected promise for the unavailable owner.
     */
    receiveCallback: function () {
        return this.unavailable();
    },
    /**
     * Submit a review through the Reviews owner.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Object|Promise} The domain response, or a rejection if its service is unavailable.
     */
    submitReview: function (request) {
        return this.review('submit', request);
    },
    /**
     * Read the caller’s review history.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Object|Promise} The domain response, or a rejection if its service is unavailable.
     */
    listOwnReviews: function (request) {
        return this.review('listOwn', request);
    },
    /**
     * Read the caller’s selected review.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Object|Promise} The domain response, or a rejection if its service is unavailable.
     */
    getOwnReview: function (request) {
        return this.review('getOwn', request);
    },
    /**
     * Withdraw the caller’s selected review.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Object|Promise} The domain response, or a rejection if its service is unavailable.
     */
    withdrawOwnReview: function (request) {
        return this.review('withdrawOwn', request);
    },
    /**
     * Report review abuse to the moderation owner.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Object|Promise} The domain response, or a rejection if its service is unavailable.
     */
    reportReviewAbuse: function (request) {
        return this.review('reportAbuse', request);
    },
    /**
     * Route a moderation decision for the selected review.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Object|Promise} The domain response, or a rejection if its service is unavailable.
     */
    moderateReview: function (request) {
        return this.review('moderate', request);
    },
    /**
     * Preview migration of earlier review records.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Object|Promise} The domain response, or a rejection if its service is unavailable.
     */
    previewCresMigration: function (request) {
        return this.review('previewMigration', request);
    },
    /**
     * List reviews visible to the supplied audience.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Object|Promise} The domain response, or a rejection if its service is unavailable.
     */
    listReviews: function (request) {
        return this.review('listPublished', request);
    },
    /**
     * Read the aggregate score for a review subject.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Object|Promise} The domain response, or a rejection if its service is unavailable.
     */
    getReviewAggregate: function (request) {
        return this.review('getAggregate', request);
    },
    /**
     * Record a helpfulness vote on a review.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Object|Promise} The domain response, or a rejection if its service is unavailable.
     */
    voteReviewHelpfulness: function (request) {
        return this.review('voteHelpfulness', request);
    },
    /**
     * Read the caller’s outstanding review invitation.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Object|Promise} The domain response, or a rejection if its service is unavailable.
     */
    getOwnReviewRequest: function (request) {
        return this.review('getOwnRequest', request);
    },
    /**
     * Start the review session associated with the invitation.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Object|Promise} The domain response, or a rejection if its service is unavailable.
     */
    startReviewSession: function (request) {
        return this.review('startSession', request);
    },
    /**
     * Request a review from the selected shopper.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Object|Promise} The domain response, or a rejection if its service is unavailable.
     */
    createReviewRequest: function (request) {
        return this.review('createRequest', request);
    },
    /**
     * Pass a syndicated review to its owner for import.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Object|Promise} The domain response, or a rejection if its service is unavailable.
     */
    importSyndicatedReview: function (request) {
        return this.review('importSyndicated', request);
    },
    /**
     * Submit feedback for the selected subject.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Object|Promise} The domain response, or a rejection if its service is unavailable.
     */
    submitFeedback: function (request) {
        return this.feedback('submit', request);
    },
    /**
     * List the caller’s own feedback.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Object|Promise} The domain response, or a rejection if its service is unavailable.
     */
    listOwnFeedback: function (request) {
        return this.feedback('listOwn', request);
    },
    /**
     * List feedback for operational review.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Object|Promise} The domain response, or a rejection if its service is unavailable.
     */
    listFeedback: function (request) {
        return this.feedback('list', request);
    },
    /**
     * Apply an operator command to the selected feedback.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Object|Promise} The domain response, or a rejection if its service is unavailable.
     */
    actOnFeedback: function (request) {
        return this.feedback('act', request);
    },
    /**
     * Route feedback for classification.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Object|Promise} The domain response, or a rejection if its service is unavailable.
     */
    classifyFeedback: function (request) {
        return this.feedback('classify', request);
    },
    /**
     * Derive an insight from the selected feedback.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Object|Promise} The domain response, or a rejection if its service is unavailable.
     */
    deriveFeedbackInsight: function (request) {
        return this.feedback('deriveInsight', request);
    },
    /**
     * Combine permitted items in the Engagement work queue.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Object|Promise} The domain response, or a rejection if its service is unavailable.
     */
    listUnifiedQueue: function (request) {
        return this.operations('listQueue', request);
    },
    /**
     * Read the Engagement operational overview.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Object|Promise} The domain response, or a rejection if its service is unavailable.
     */
    getEngagementDashboard: function (request) {
        return this.operations('dashboard', request);
    },
    /**
     * Preview the items affected by a batch command.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Object|Promise} The domain response, or a rejection if its service is unavailable.
     */
    previewEngagementBatch: function (request) {
        return this.operations('batchPreview', request);
    },
    /**
     * Preview the export selection without delivering it.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Object|Promise} The domain response, or a rejection if its service is unavailable.
     */
    previewEngagementExport: function (request) {
        return this.operations('exportPreview', request);
    },
    /**
     * Preview repair scope before execution.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Object|Promise} The domain response, or a rejection if its service is unavailable.
     */
    previewEngagementRepair: function (request) {
        return this.operations('repairPreview', request);
    },
    /**
     * Dispatch the approved batch through Engagement operations.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Object|Promise} The domain response, or a rejection if its service is unavailable.
     */
    executeEngagementBatch: function (request) {
        return this.operations('executeBatch', request);
    },
    /**
     * Dispatch the authorized export selection.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Object|Promise} The domain response, or a rejection if its service is unavailable.
     */
    executeEngagementExport: function (request) {
        return this.operations('executeExport', request);
    },
    /**
     * Dispatch an approved repair against its preview.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Object|Promise} The domain response, or a rejection if its service is unavailable.
     */
    executeEngagementRepair: function (request) {
        return this.operations('executeRepair', request);
    },
    /**
     * Delegate the selected privacy operation to its owner.
     * @param {Object} request Engagement request in the caller’s scope.
     * @returns {Object|Promise} The domain response, or a rejection if its service is unavailable.
     */
    executeEngagementPrivacy: function (request) {
        return SERVICE.DefaultEngagementPrivacyOperationsService.execute(request);
    },
};
