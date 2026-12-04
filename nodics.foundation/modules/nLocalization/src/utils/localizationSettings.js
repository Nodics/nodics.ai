/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';
const owner = require('../../config/properties').localization;

/**
 * @module nLocalization/utils/localizationSettings
 * @description Supplies effective Core context, client and finite limits to embedded and standalone consumers.
 * @layer module
 * @owner nLocalization
 * @override Set differences through the layered localization properties.
 */
module.exports = {
    /** Returns the selected policy section or its offline owner contribution. */
    section: function (name, tenant) {
        return typeof global.CONFIG?.get === 'function' ? CONFIG.get('localization', tenant)?.[name] : owner[name];
    },

    /** Requires finite bounded integer inputs before building a locale or scope identity. */
    limits: function (tenant) {
        const limits = this.section('limits', tenant);
        for (const field of Object.keys(owner.limits)) {
            if (!Number.isSafeInteger(limits?.[field]) || limits[field] < 0) {
                const message = 'Invalid localization limit: ' + field;
                const error = global.CLASSES?.NodicsError ?
                    new CLASSES.NodicsError('ERR_L10N_00004', message) : new Error(message);
                error.code ||= 'ERR_L10N_00004';
                throw error;
            }
        }
        return limits;
    }
};
