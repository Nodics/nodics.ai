/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics source-available software. See root LICENSE. */
/**
 * @module order/service/DefaultOrderLocalizationContributionService
 * @description Publishes Order-owned status localization keys.
 * @layer service
 * @owner order
 * @override A later active module can extend DefaultOrderLocalizationContributionService through the service loader using the same artifact name.
 */
module.exports = {
    /**
     * Acknowledge Order initialization without loading translations.
     * @returns {Promise<boolean>} Resolves to true when the hook completes.
     */
    init: function () {
        return Promise.resolve(true);
    },
    /**
     * Complete the Order lifecycle hook without mutating the catalogue.
     * @returns {Promise<boolean>} Resolves to true when the hook completes.
     */
    postInit: function () {
        return Promise.resolve(true);
    },
    /**
     * Supply Order localization entries and default messages to the localization owner.
     * @returns {Object}
     */
    getLocalizationContribution: function () {
        return {
            formatVersion: 1,
            ownerModule: 'order',
            entries: [
                {
                    namespace: 'commerce',
                    key: 'order.status',
                    defaultMessage: 'Order status: {status}',
                    parameters: ['status'],
                    exposure: 'AUTHENTICATED',
                },
            ],
        };
    },
};
