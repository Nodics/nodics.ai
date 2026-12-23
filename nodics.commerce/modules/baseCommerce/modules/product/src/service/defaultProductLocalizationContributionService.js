/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics source-available software. See root LICENSE. */
/**
 * @module product/service/DefaultProductLocalizationContributionService
 * @description Publishes Product-owned Commerce navigation localization keys.
 * @layer service
 * @owner product
 * @override A later active module can extend DefaultProductLocalizationContributionService through the service loader using the same artifact name.
 */
module.exports = {
    /**
     * Acknowledge Product initialization without loading translations.
     * @returns {Promise<boolean>} Resolves to true when the hook completes.
     */
    init: function () {
        return Promise.resolve(true);
    },
    /**
     * Complete the Product lifecycle hook without mutating the catalogue.
     * @returns {Promise<boolean>} Resolves to true when the hook completes.
     */
    postInit: function () {
        return Promise.resolve(true);
    },
    /**
     * Supply Product localization entries and default messages to the localization owner.
     * @returns {Object}
     */
    getLocalizationContribution: function () {
        return {
            formatVersion: 1,
            ownerModule: 'product',
            entries: [
                {
                    namespace: 'commerce',
                    key: 'navigation.title',
                    defaultMessage: 'Commerce',
                    parameters: [],
                    exposure: 'OPERATOR',
                },
            ],
        };
    },
};
