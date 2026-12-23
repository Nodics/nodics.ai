/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module rulesApi/src/controller/defaultRuleDefinitionController
 * @description Maps secured Rules HTTP requests into facade operations while preserving trusted request context.
 * @layer controller
 * @owner rulesApi
 * @override A later active module can extend DefaultRuleDefinitionController through the controller loader using the same artifact name.
 */
module.exports = {
    /**
     * Dispatch the selected Rules operation and route completion to the optional callback.
     * @param {string} operation Selected operation name.
     * @param {Object} request Caller context with httpRequest, authorization, ruleSetCode, bandSetCode, propertyProviderCode.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or completion of the error-first callback.
     */
    invoke: function (operation, request, callback) {
        let httpRequest = request.httpRequest || {};
        // Process admission must receive the original transport credential, never model/query fields.
        if (request.httpRequest)
            request.authorization = httpRequest.headers?.authorization || httpRequest.headers?.Authorization;
        request.ruleSetCode = (httpRequest.params && httpRequest.params.ruleSetCode) || request.ruleSetCode;
        request.bandSetCode = (httpRequest.params && httpRequest.params.bandSetCode) || request.bandSetCode;
        request.propertyProviderCode =
            (httpRequest.params && httpRequest.params.propertyProviderCode) || request.propertyProviderCode;
        request.propertyCode = (httpRequest.params && httpRequest.params.propertyCode) || request.propertyCode;
        request.model = httpRequest.body || request.model || {};
        request.query = httpRequest.query || request.query || {};
        let result = FACADE.DefaultRuleDefinitionFacade[operation](request);
        let promise = Promise.resolve(result);
        if (!callback) return promise;
        return promise.then(result => callback(null, result), callback);
    },

    /**
     * List rule definitions visible in the requested scope.
     * @param {Object} request Rules request in the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or completion of the error-first callback.
     */
    listDefinitions: function (request, callback) {
        return this.invoke('listDefinitions', request, callback);
    },

    /**
     * Read one rule definition and its current draft.
     * @param {Object} request Rules request in the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or completion of the error-first callback.
     */
    getDefinition: function (request, callback) {
        return this.invoke('getDefinition', request, callback);
    },

    /**
     * Create a definition from the selected provider or the supplied model.
     * @param {Object} request Rules request in the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or completion of the error-first callback.
     */
    createDefinition: function (request, callback) {
        return this.invoke('createDefinition', request, callback);
    },

    /**
     * Save changes against the current draft revision.
     * @param {Object} request Rules request in the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or completion of the error-first callback.
     */
    updateDraft: function (request, callback) {
        return this.invoke('updateDraft', request, callback);
    },

    /**
     * Validate the current draft against owner catalogues.
     * @param {Object} request Rules request in the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or completion of the error-first callback.
     */
    validateDraft: function (request, callback) {
        return this.invoke('validateDraft', request, callback);
    },

    /**
     * Simulate the draft without publishing a version.
     * @param {Object} request Rules request in the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or completion of the error-first callback.
     */
    simulateDraft: function (request, callback) {
        return this.invoke('simulateDraft', request, callback);
    },

    /**
     * Prepare an editable draft from the selected rule set.
     * @param {Object} request Rules request in the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or completion of the error-first callback.
     */
    prepareNextDraft: function (request, callback) {
        return this.invoke('prepareNextDraft', request, callback);
    },

    /**
     * Send the selected draft revision for workflow review.
     * @param {Object} request Rules request in the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or completion of the error-first callback.
     */
    submitForApproval: function (request, callback) {
        return this.invoke('submitForApproval', request, callback);
    },

    /**
     * Refuse direct rule publication outside the verified Process action.
     * @param {Object} request Rules request in the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or completion of the error-first callback.
     */
    publishDraft: function (request, callback) {
        return this.invoke('publishDraft', request, callback);
    },

    /**
     * List the selected rule set’s version history.
     * @param {Object} request Rules request in the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or completion of the error-first callback.
     */
    listVersions: function (request, callback) {
        return this.invoke('listVersions', request, callback);
    },

    /**
     * Read the audit history for the selected scope.
     * @param {Object} request Rules request in the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or completion of the error-first callback.
     */
    listAudit: function (request, callback) {
        return this.invoke('listAudit', request, callback);
    },

    /**
     * Read the selected provider’s authoring fields.
     * @param {Object} request Rules request in the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or completion of the error-first callback.
     */
    propertyCatalogue: function (request, callback) {
        return this.invoke('propertyCatalogue', request, callback);
    },

    /**
     * Resolve selectable values for the requested property.
     * @param {Object} request Rules request in the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or completion of the error-first callback.
     */
    propertyValues: function (request, callback) {
        return this.invoke('propertyValues', request, callback);
    },

    /**
     * List score band sets in the requested scope.
     * @param {Object} request Rules request in the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or completion of the error-first callback.
     */
    listBandSets: function (request, callback) {
        return this.invoke('listBandSets', request, callback);
    },

    /**
     * Load the selected score band set.
     * @param {Object} request Rules request in the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or completion of the error-first callback.
     */
    getBandSet: function (request, callback) {
        return this.invoke('getBandSet', request, callback);
    },

    /**
     * Read version history for a score band set.
     * @param {Object} request Rules request in the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or completion of the error-first callback.
     */
    listBandVersions: function (request, callback) {
        return this.invoke('listBandVersions', request, callback);
    },

    /**
     * Create a band set from the provider or the supplied model.
     * @param {Object} request Rules request in the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or completion of the error-first callback.
     */
    createBandSet: function (request, callback) {
        return this.invoke('createBandSet', request, callback);
    },

    /**
     * Save a revised score band draft.
     * @param {Object} request Rules request in the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or completion of the error-first callback.
     */
    updateBandSetDraft: function (request, callback) {
        return this.invoke('updateBandSetDraft', request, callback);
    },

    /**
     * Prepare the next editable score band draft.
     * @param {Object} request Rules request in the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or completion of the error-first callback.
     */
    prepareNextBandSetDraft: function (request, callback) {
        return this.invoke('prepareNextBandSetDraft', request, callback);
    },

    /**
     * Publish a validated version of the score band draft.
     * @param {Object} request Rules request in the caller’s scope.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or completion of the error-first callback.
     */
    publishBandSetDraft: function (request, callback) {
        return this.invoke('publishBandSetDraft', request, callback);
    },
};
