/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

const defaults = require('../../../config/properties').schemaApi;

/**
 * @module database/service/schema/defaultSchemaWorkbenchSettingsService
 * @description Resolves generated schema query and mutation limits from the effective database owner policy.
 * @layer service
 * @owner database
 * @override A later active module can extend DefaultSchemaWorkbenchSettingsService through the service loader using the same artifact name.
 */
module.exports = {
    /** Uses the active service so later module layers can extend the common policy reader. */
    current: function () {
        return global.SERVICE?.DefaultSchemaWorkbenchSettingsService || this;
    },

    /** Ordinary sparse settings inherit the declared owner value. An explicit invalid limit refuses the operation. */
    limit: function (settings, field) {
        const value = Object.hasOwn(settings, field) ? settings[field] : defaults[field];
        if (!Number.isSafeInteger(value) || value < 1) {
            throw new CLASSES.NodicsError('ERR_DBS_00003', 'Invalid schema API limit: ' + field);
        }
        return value;
    },

    /** Copies the allowed page sizes for each returned descriptor and preserves an explicitly empty selection. */
    pageSizes: function (settings) {
        const sizes = Object.hasOwn(settings, 'allowedPageSizes') ? settings.allowedPageSizes : defaults.allowedPageSizes;
        if (!Array.isArray(sizes) || sizes.some(value => !Number.isSafeInteger(value) || value < 1)) {
            throw new CLASSES.NodicsError('ERR_DBS_00003', 'Invalid schema API page sizes');
        }
        return sizes.slice();
    },
};
