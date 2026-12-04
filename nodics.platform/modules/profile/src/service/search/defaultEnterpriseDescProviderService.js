/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.platform/modules/profile/src/service/search/defaultEnterpriseDescProviderService
 * @description Exposes Enterprise description values to a configured search index provider.
 * @layer service
 * @owner profile
 * @override Later active modules may override the existing provider methods.
 */
module.exports = {
    /** Resolves the description for the selected Enterprise. */
    getEnterpriseDescription: async function (enterprise) {
        return enterprise.description;
    },

    /** Resolves the custom projection for existing indexer definitions. */
    getEnterpriseCustom: async function (enterprise) {
        return enterprise.description + ' Nodics framework';
    },
};
