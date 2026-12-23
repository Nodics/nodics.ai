/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
'use strict';
/**
 * @module engagementApi/src/controller/defaultEngagementApiController
 * @description Maps bounded HTTP inputs to the secured Engagement facade.
 * @layer controller
 * @owner engagementApi
 * @override Later modules may add domain mappings while preserving correlation and DTO boundaries.
 */
module.exports = {
    /**
     * Dispatch the secured approveTestimonial command through the Testimonial owner.
     * @param {Object} request Engagement request with the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or callback completion.
     */
    approveTestimonial: function (request, callback) {
        return this.invoke('approveTestimonial', request, callback);
    },
    /**
     * Dispatch the secured proposeTestimonial command through the Testimonial owner.
     * @param {Object} request Engagement request with the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or callback completion.
     */
    proposeTestimonial: function (request, callback) {
        return this.invoke('proposeTestimonial', request, callback);
    },
    /**
     * Dispatch the secured inspectTestimonial command through the Testimonial owner.
     * @param {Object} request Engagement request with the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or callback completion.
     */
    inspectTestimonial: function (request, callback) {
        return this.invoke('inspectTestimonial', request, callback);
    },
    /**
     * Dispatch the secured selectTestimonials command through the Testimonial owner.
     * @param {Object} request Engagement request with the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or callback completion.
     */
    selectTestimonials: function (request, callback) {
        return this.invoke('selectTestimonials', request, callback);
    },
    /**
     * Dispatch the secured decideOwnTestimonial command through the Testimonial owner.
     * @param {Object} request Engagement request with the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or callback completion.
     */
    decideOwnTestimonial: function (request, callback) {
        return this.invoke('decideOwnTestimonial', request, callback);
    },
    /**
     * Dispatch the secured inspectOwnTestimonial command through the Testimonial owner.
     * @param {Object} request Engagement request with the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or callback completion.
     */
    inspectOwnTestimonial: function (request, callback) {
        return this.invoke('inspectOwnTestimonial', request, callback);
    },
    /**
     * Dispatch the secured submitOwnTestimonial command through the Testimonial owner.
     * @param {Object} request Engagement request with the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or callback completion.
     */
    submitOwnTestimonial: function (request, callback) {
        return this.invoke('submitOwnTestimonial', request, callback);
    },

    /**
     * Bind HTTP parameters, payload and idempotency key to the request and wrap the facade result as data.
     * @param {string} operation Selected operation name.
     * @param {Object} request Caller context with httpRequest, definitionCode, submissionCode, handoffCode, providerCode.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or completion of the error-first callback.
     * @sideEffects Sets identifiers, query and payload on the supplied request.
     */
    invoke: function (operation, request, callback) {
        let http = request.httpRequest || {};
        let params = http.params || {};
        request.definitionCode = params.definitionCode || request.definitionCode;
        request.submissionCode = params.submissionCode || request.submissionCode;
        request.handoffCode = params.handoffCode || request.handoffCode;
        request.providerCode = params.providerCode || request.providerCode;
        request.actionCode = params.actionCode || request.actionCode;
        request.consentCode = params.consentCode || request.consentCode;
        request.testimonialCode = params.testimonialCode || request.testimonialCode;
        request.reviewCode = params.reviewCode || request.reviewCode;
        request.requestCode = params.requestCode || request.requestCode;
        request.feedbackCode = params.feedbackCode || request.feedbackCode;
        request.dashboardCode = params.dashboardCode || request.dashboardCode;
        request.itemCode = params.itemCode || request.itemCode;
        request.targetType = params.targetType || request.targetType;
        request.targetCode = params.targetCode || request.targetCode;
        request.domainType = params.domainType || request.domainType;
        request.domainCode = params.domainCode || request.domainCode;
        request.privacyAction = params.privacyAction || request.privacyAction;
        request.query = http.query || request.query || {};
        request.payload = http.body || request.payload || {};
        if (request.privacyAction) request.payload.operation = String(request.privacyAction).toUpperCase();
        request.idempotencyKey = request.idempotencyKey || (http.headers && http.headers['idempotency-key']);
        let promise = FACADE.DefaultEngagementApiFacade[operation](request).then(result => ({ data: result }));
        if (!callback) return promise;
        return promise.then(result => callback(null, result), callback);
    },

    /**
     * Read the active contact form.
     * @param {Object} request Engagement request in the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or completion of the error-first callback.
     */
    getActiveForm: function (request, callback) {
        return this.invoke('getActiveForm', request, callback);
    },

    /**
     * Submit a contact request with its idempotency key.
     * @param {Object} request Engagement request in the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or completion of the error-first callback.
     */
    submitContact: function (request, callback) {
        return this.invoke('submitContact', request, callback);
    },
    /**
     * Lists published testimonials.
     * @param {Object} request Engagement request with the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or callback completion.
     */
    listTestimonials: function (request, callback) {
        return this.invoke('listTestimonials', request, callback);
    },
    /**
     * Submits one public testimonial candidate for governed curation.
     * @param {Object} request Engagement request with the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or callback completion.
     */
    submitTestimonialCandidate: function (request, callback) {
        return this.invoke('submitTestimonialCandidate', request, callback);
    },

    /**
     * List the signed customer’s contact submissions.
     * @param {Object} request Engagement request in the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or completion of the error-first callback.
     */
    listOwnSubmissions: function (request, callback) {
        return this.invoke('listOwnSubmissions', request, callback);
    },

    /**
     * Read one submission owned by the signed customer.
     * @param {Object} request Engagement request in the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or completion of the error-first callback.
     */
    getOwnSubmission: function (request, callback) {
        return this.invoke('getOwnSubmission', request, callback);
    },

    /**
     * List contact submissions for operator review.
     * @param {Object} request Engagement request in the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or completion of the error-first callback.
     */
    listSubmissions: function (request, callback) {
        return this.invoke('listSubmissions', request, callback);
    },

    /**
     * Read the selected submission for operator review.
     * @param {Object} request Engagement request in the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or completion of the error-first callback.
     */
    getSubmission: function (request, callback) {
        return this.invoke('getSubmission', request, callback);
    },

    /**
     * Apply an operator command to a contact.
     * @param {Object} request Engagement request in the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or completion of the error-first callback.
     */
    actOnContact: function (request, callback) {
        return this.invoke('actOnContact', request, callback);
    },

    /**
     * Run recovery for eligible contact handoffs.
     * @param {Object} request Engagement request in the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or completion of the error-first callback.
     */
    runHandoffRecovery: function (request, callback) {
        return this.invoke('runHandoffRecovery', request, callback);
    },

    /**
     * Retry the selected contact handoff.
     * @param {Object} request Engagement request in the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or completion of the error-first callback.
     */
    retryHandoff: function (request, callback) {
        return this.invoke('retryHandoff', request, callback);
    },

    /**
     * Reconcile one handoff against the delivery evidence.
     * @param {Object} request Engagement request in the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or completion of the error-first callback.
     */
    reconcileHandoff: function (request, callback) {
        return this.invoke('reconcileHandoff', request, callback);
    },
    /**
     * Gets customer-owned testimonial consent.
     * @param {Object} request Engagement request with the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or callback completion.
     */
    getOwnTestimonialConsent: function (request, callback) {
        return this.invoke('getOwnTestimonialConsent', request, callback);
    },
    /**
     * Withdraws customer-owned testimonial consent.
     * @param {Object} request Engagement request with the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or callback completion.
     */
    withdrawOwnTestimonialConsent: function (request, callback) {
        return this.invoke('withdrawOwnTestimonialConsent', request, callback);
    },
    /**
     * Executes a testimonial operator action.
     * @param {Object} request Engagement request with the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or callback completion.
     */
    actOnTestimonial: function (request, callback) {
        return this.invoke('actOnTestimonial', request, callback);
    },
    /**
     * Submits a customer review.
     * @param {Object} request Engagement request with the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or callback completion.
     */
    submitReview: function (request, callback) {
        return this.invoke('submitReview', request, callback);
    },
    /**
     * Lists customer-owned reviews.
     * @param {Object} request Engagement request with the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or callback completion.
     */
    listOwnReviews: function (request, callback) {
        return this.invoke('listOwnReviews', request, callback);
    },
    /**
     * Gets a customer-owned review.
     * @param {Object} request Engagement request with the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or callback completion.
     */
    getOwnReview: function (request, callback) {
        return this.invoke('getOwnReview', request, callback);
    },
    /**
     * Withdraws a customer-owned review.
     * @param {Object} request Engagement request with the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or callback completion.
     */
    withdrawOwnReview: function (request, callback) {
        return this.invoke('withdrawOwnReview', request, callback);
    },
    /**
     * Reports review abuse.
     * @param {Object} request Engagement request with the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or callback completion.
     */
    reportReviewAbuse: function (request, callback) {
        return this.invoke('reportReviewAbuse', request, callback);
    },
    /**
     * Executes an operator review action.
     * @param {Object} request Engagement request with the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or callback completion.
     */
    moderateReview: function (request, callback) {
        return this.invoke('moderateReview', request, callback);
    },
    /**
     * Previews CRES migration mapping.
     * @param {Object} request Engagement request with the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or callback completion.
     */
    previewCresMigration: function (request, callback) {
        return this.invoke('previewCresMigration', request, callback);
    },
    /**
     * Lists published reviews.
     * @param {Object} request Engagement request with the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or callback completion.
     */
    listReviews: function (request, callback) {
        return this.invoke('listReviews', request, callback);
    },
    /**
     * Gets a public rating aggregate.
     * @param {Object} request Engagement request with the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or callback completion.
     */
    getReviewAggregate: function (request, callback) {
        return this.invoke('getReviewAggregate', request, callback);
    },
    /**
     * Records one customer helpfulness vote.
     * @param {Object} request Engagement request with the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or callback completion.
     */
    voteReviewHelpfulness: function (request, callback) {
        return this.invoke('voteReviewHelpfulness', request, callback);
    },
    /**
     * Gets one customer review request.
     * @param {Object} request Engagement request with the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or callback completion.
     */
    getOwnReviewRequest: function (request, callback) {
        return this.invoke('getOwnReviewRequest', request, callback);
    },
    /**
     * Starts one review submission session.
     * @param {Object} request Engagement request with the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or callback completion.
     */
    startReviewSession: function (request, callback) {
        return this.invoke('startReviewSession', request, callback);
    },
    /**
     * Creates one review request from service-owned eligibility evidence.
     * @param {Object} request Engagement request with the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or callback completion.
     */
    createReviewRequest: function (request, callback) {
        return this.invoke('createReviewRequest', request, callback);
    },
    /**
     * Imports one licensed syndication record.
     * @param {Object} request Engagement request with the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or callback completion.
     */
    importSyndicatedReview: function (request, callback) {
        return this.invoke('importSyndicatedReview', request, callback);
    },
    /**
     * Submits customer feedback.
     * @param {Object} request Engagement request with the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or callback completion.
     */
    submitFeedback: function (request, callback) {
        return this.invoke('submitFeedback', request, callback);
    },
    /**
     * Lists customer-owned feedback.
     * @param {Object} request Engagement request with the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or callback completion.
     */
    listOwnFeedback: function (request, callback) {
        return this.invoke('listOwnFeedback', request, callback);
    },
    /**
     * Lists operator feedback.
     * @param {Object} request Engagement request with the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or callback completion.
     */
    listFeedback: function (request, callback) {
        return this.invoke('listFeedback', request, callback);
    },
    /**
     * Executes a feedback lifecycle action.
     * @param {Object} request Engagement request with the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or callback completion.
     */
    actOnFeedback: function (request, callback) {
        return this.invoke('actOnFeedback', request, callback);
    },
    /**
     * Records feedback classification.
     * @param {Object} request Engagement request with the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or callback completion.
     */
    classifyFeedback: function (request, callback) {
        return this.invoke('classifyFeedback', request, callback);
    },
    /**
     * Derives a feedback insight.
     * @param {Object} request Engagement request with the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or callback completion.
     */
    deriveFeedbackInsight: function (request, callback) {
        return this.invoke('deriveFeedbackInsight', request, callback);
    },
    /**
     * Lists the unified engagement queue.
     * @param {Object} request Engagement request with the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or callback completion.
     */
    listUnifiedQueue: function (request, callback) {
        return this.invoke('listUnifiedQueue', request, callback);
    },
    /**
     * Gets an engagement dashboard.
     * @param {Object} request Engagement request with the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or callback completion.
     */
    getEngagementDashboard: function (request, callback) {
        return this.invoke('getEngagementDashboard', request, callback);
    },
    /**
     * Previews a batch command.
     * @param {Object} request Engagement request with the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or callback completion.
     */
    previewEngagementBatch: function (request, callback) {
        return this.invoke('previewEngagementBatch', request, callback);
    },
    /**
     * Previews an engagement export.
     * @param {Object} request Engagement request with the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or callback completion.
     */
    previewEngagementExport: function (request, callback) {
        return this.invoke('previewEngagementExport', request, callback);
    },
    /**
     * Previews an engagement repair.
     * @param {Object} request Engagement request with the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or callback completion.
     */
    previewEngagementRepair: function (request, callback) {
        return this.invoke('previewEngagementRepair', request, callback);
    },
    /**
     * Executes an approved engagement batch.
     * @param {Object} request Engagement request with the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or callback completion.
     */
    executeEngagementBatch: function (request, callback) {
        return this.invoke('executeEngagementBatch', request, callback);
    },
    /**
     * Executes an approved engagement export.
     * @param {Object} request Engagement request with the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or callback completion.
     */
    executeEngagementExport: function (request, callback) {
        return this.invoke('executeEngagementExport', request, callback);
    },
    /**
     * Executes an approved engagement repair.
     * @param {Object} request Engagement request with the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or callback completion.
     */
    executeEngagementRepair: function (request, callback) {
        return this.invoke('executeEngagementRepair', request, callback);
    },
    /**
     * Executes a purpose-bound privacy action.
     * @param {Object} request Engagement request with the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or callback completion.
     */
    executeEngagementPrivacy: function (request, callback) {
        return this.invoke('executeEngagementPrivacy', request, callback);
    },

    /**
     * Receive an authenticated integration callback.
     * @param {Object} request Engagement request in the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or completion of the error-first callback.
     */
    receiveCallback: function (request, callback) {
        return this.invoke('receiveCallback', request, callback);
    },
};
