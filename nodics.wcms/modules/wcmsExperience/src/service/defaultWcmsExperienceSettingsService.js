/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';
const defaults = require('../../config/properties').wcmsExperience;

/**
 * @module wcmsExperience/service/defaultWcmsExperienceSettingsService
 * @description Reads layered Experience settings and validates bounds before traversing or writing projections.
 * @layer service
 * @owner wcmsExperience
 * @override A later active module can extend DefaultWcmsExperienceSettingsService through the service loader using the same artifact name.
 */
module.exports = {
    /** Selects the registered implementation when called outside of a service dispatch. */
    current: function () { return global.SERVICE?.DefaultWcmsExperienceSettingsService || this; },

    /** Standalone consumers reuse the owner declarations. Running receivers use the compiled module settings. */
    config: function (tenant) { return global.CONFIG?.get ? CONFIG.get('wcmsExperience', tenant) || {} : defaults; },

    /** The navigation provider also supports standalone calls with partial presentation options. */
    backoffice: function (overrides) {
        return { ...defaults.backoffice, ...this.config().backoffice, ...overrides };
    },

    /** Validates an owner limit without coercing or replacing invalid settings. */
    bound: function (section, name, code = 'ERR_WCMS_EXPERIENCE_INPUT_INVALID', minimum = 1) {
        const value = section?.[name];
        if (!Number.isSafeInteger(value) || value < minimum) this.fail(code, name);
        return value;
    },

    /** Rejects a missing projection identity before a provider can apply its own index or scope. */
    text: function (section, name, code = 'ERR_WCMS_EXPERIENCE_INDEX_SERVICE_UNAVAILABLE') {
        const value = section?.[name];
        if (typeof value !== 'string' || !value.trim()) this.fail(code, name);
        return value;
    },

    /** Surface the existing owner-specific boundary with the setting name only. */
    fail: function (code, name) {
        const message = 'Invalid WCMS Experience setting: ' + name;
        if (global.CLASSES?.NodicsError) throw new CLASSES.NodicsError(code, message);
        throw Object.assign(new Error(message), { code });
    }
};
