/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module rulesApi/src/service/defaultRulesBackofficeCapabilityService
 * @description Publishes the rulesApi-owned BackOffice capability through the standard capability builder.
 * @layer service
 * @owner rulesApi
 * @override A later active module can extend DefaultRulesBackofficeCapabilityService through the service loader using the same artifact name.
 */
module.exports = {
    /**
     * Register the Rules workspace with BackOffice.
     * @returns {Promise<boolean>} Resolves to true when the hook completes.
     */
    init: function () {
        SERVICE.DefaultModuleRegistrationAgentService.registerBackofficeCapabilityProvider('rulesApi', this);
        return Promise.resolve(true);
    },

    /**
     * Complete Rules workspace initialization after registration.
     * @returns {Promise<boolean>} Resolves to true when the hook completes.
     */
    postInit: function () {
        return Promise.resolve(true);
    },

    /**
     * Read the owner’s workspace definition.
     * @returns {Object}
     */
    capabilityData: function () {
        return require('../../data/backoffice/rulesApiBackofficeCapabilityData');
    },

    /**
     * Find the active BackOffice capability builder.
     * @returns {Object}
     */
    capabilityDataService: function () {
        return typeof SERVICE !== 'undefined' && SERVICE.DefaultBackofficeCapabilityDataService
            ? SERVICE.DefaultBackofficeCapabilityDataService
            : require('../../../../../nodics.foundation/modules/nService/src/service/module/defaultBackofficeCapabilityDataService');
    },

    /**
     * Transform the owner definition into a BackOffice capability.
     * @param {*} data Owner workspace definition.
     * @returns {Object}
     */
    buildCapability: function (data) {
        return this.capabilityDataService().capability(data);
    },

    /**
     * Load and build the current Rules workspace contribution.
     * @returns {Object}
     */
    getCapability: function () {
        return this.buildCapability(this.capabilityData());
    },
};
