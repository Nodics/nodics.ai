/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module rulesApi/src/facade/defaultRuleDefinitionFacade
 * @description Facade boundary for Rules definition lifecycle and simulation APIs.
 * @layer facade
 * @owner rulesApi
 * @override A later active module can extend DefaultRuleDefinitionFacade through the facade loader using the same artifact name.
 */
module.exports = {
    /**
     * List rule definitions visible in the requested scope.
     * @param {Object} request Rules request in the caller’s scope.
     * @returns {Promise} The result exposed by the selected Rules operation.
     */
    listDefinitions: function (request) {
        return SERVICE.DefaultRuleManagementService.listDefinitions(request);
    },

    /**
     * Read one rule definition and its current draft.
     * @param {Object} request Rules request in the caller’s scope.
     * @returns {Promise} The result exposed by the selected Rules operation.
     */
    getDefinition: function (request) {
        return SERVICE.DefaultRuleManagementService.getDefinition(request);
    },

    /**
     * Create a definition from the selected provider or the supplied model.
     * @param {Object} request Caller context with model.
     * @returns {Promise} The result exposed by the selected Rules operation.
     */
    createDefinition: function (request) {
        return request.model && Object.hasOwn(request.model, 'draftProvider')
            ? SERVICE.DefaultRuleManagementService.startDraft(request, false)
            : SERVICE.DefaultRuleDefinitionLifecycleService.createRuleSet(request);
    },

    /**
     * Save changes against the current draft revision.
     * @param {Object} request Rules request in the caller’s scope.
     * @returns {Promise} The result exposed by the selected Rules operation.
     */
    updateDraft: function (request) {
        return SERVICE.DefaultRuleDefinitionLifecycleService.updateRuleSetDraft(request);
    },

    /**
     * Validate the current draft against owner catalogues.
     * @param {Object} request Rules request in the caller’s scope.
     * @returns {Promise} The result exposed by the selected Rules operation.
     */
    validateDraft: function (request) {
        return SERVICE.DefaultRuleDefinitionLifecycleService.validateRuleSetDraft(request);
    },

    /**
     * Simulate the draft without publishing a version.
     * @param {Object} request Rules request in the caller’s scope.
     * @returns {Promise} The result exposed by the selected Rules operation.
     */
    simulateDraft: function (request) {
        return SERVICE.DefaultRuleManagementService.simulateDraft(request);
    },

    /**
     * Prepare an editable draft from the selected rule set.
     * @param {Object} request Rules request in the caller’s scope.
     * @returns {Promise} The result exposed by the selected Rules operation.
     */
    prepareNextDraft: function (request) {
        return SERVICE.DefaultRuleDefinitionLifecycleService.prepareNextRuleSetDraft(request);
    },

    /**
     * Send the selected draft revision for workflow review.
     * @param {Object} request Rules request in the caller’s scope.
     * @returns {Promise} The result exposed by the selected Rules operation.
     */
    submitForApproval: function (request) {
        return SERVICE.DefaultRuleApprovalService.submit(request);
    },

    /**
     * Refuse direct rule publication outside the verified Process action.
     * @returns {never} Direct publication always fails.
     * @throws {NodicsError} ERR_AUTH_00003.
     */
    publishDraft: function () {
        // Only the verified Process action adapter may invoke the lifecycle publisher.
        throw new CLASSES.NodicsError('ERR_AUTH_00003', 'Policy publication requires a completed Process approval.');
    },

    /**
     * List the selected rule set’s version history.
     * @param {Object} request Rules request in the caller’s scope.
     * @returns {Promise} The result exposed by the selected Rules operation.
     */
    listVersions: function (request) {
        return SERVICE.DefaultRuleManagementService.listVersions(request);
    },

    /**
     * Read the audit history for the selected scope.
     * @param {Object} request Rules request in the caller’s scope.
     * @returns {Promise} The result exposed by the selected Rules operation.
     */
    listAudit: function (request) {
        return SERVICE.DefaultRuleManagementService.listAudit(request);
    },

    /**
     * Read the selected provider’s authoring fields.
     * @param {Object} request Rules request in the caller’s scope.
     * @returns {Object} The result exposed by the selected Rules operation.
     */
    propertyCatalogue: function (request) {
        return SERVICE.DefaultRuleManagementService.propertyCatalogue(request);
    },

    /**
     * Resolve selectable values for the requested property.
     * @param {Object} request Rules request in the caller’s scope.
     * @returns {Promise} The result exposed by the selected Rules operation.
     */
    propertyValues: function (request) {
        return SERVICE.DefaultRuleManagementService.propertyValues(request);
    },

    /**
     * List score band sets in the requested scope.
     * @param {Object} request Rules request in the caller’s scope.
     * @returns {Promise} The result exposed by the selected Rules operation.
     */
    listBandSets: function (request) {
        return SERVICE.DefaultRuleManagementService.listBandSets(request);
    },

    /**
     * Load the selected score band set.
     * @param {Object} request Rules request in the caller’s scope.
     * @returns {Promise} The result exposed by the selected Rules operation.
     */
    getBandSet: function (request) {
        return SERVICE.DefaultRuleManagementService.getBandSet(request);
    },

    /**
     * Read version history for a score band set.
     * @param {Object} request Rules request in the caller’s scope.
     * @returns {Promise} The result exposed by the selected Rules operation.
     */
    listBandVersions: function (request) {
        return SERVICE.DefaultRuleManagementService.listBandVersions(request);
    },

    /**
     * Create a band set from the provider or the supplied model.
     * @param {Object} request Caller context with model.
     * @returns {Promise} The result exposed by the selected Rules operation.
     */
    createBandSet: function (request) {
        return request.model && Object.hasOwn(request.model, 'draftProvider')
            ? SERVICE.DefaultRuleManagementService.startDraft(request, true)
            : SERVICE.DefaultRuleDefinitionLifecycleService.createBandSet(request);
    },

    /**
     * Save a revised score band draft.
     * @param {Object} request Rules request in the caller’s scope.
     * @returns {Promise} The result exposed by the selected Rules operation.
     */
    updateBandSetDraft: function (request) {
        return SERVICE.DefaultRuleDefinitionLifecycleService.updateBandSetDraft(request);
    },

    /**
     * Prepare the next editable score band draft.
     * @param {Object} request Rules request in the caller’s scope.
     * @returns {Promise} The result exposed by the selected Rules operation.
     */
    prepareNextBandSetDraft: function (request) {
        return SERVICE.DefaultRuleDefinitionLifecycleService.prepareNextBandSetDraft(request);
    },

    /**
     * Publish a validated version of the score band draft.
     * @param {Object} request Rules request in the caller’s scope.
     * @returns {Promise} The result exposed by the selected Rules operation.
     */
    publishBandSetDraft: function (request) {
        return SERVICE.DefaultRuleDefinitionLifecycleService.publishBandSetDraft(request);
    },
};
