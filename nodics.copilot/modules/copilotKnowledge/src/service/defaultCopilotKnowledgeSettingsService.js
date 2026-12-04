/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
'use strict';

/** @module copilotKnowledge/service/DefaultCopilotKnowledgeSettingsService
 * @description Validates owner technical settings for already-authorized Knowledge operations.
 * @layer service
 * @owner copilotKnowledge
 * @override Preserve deployment inheritance and fail closed on malformed settings.
 */
module.exports = {
    /** Direct service tests can run without the Nodics registry. A loaded owner always wins. */
    current: function () {
        return global.SERVICE?.DefaultCopilotKnowledgeSettingsService || this;
    },

    /** Projects inert labels for an already admitted Studio panel, preserving per-label deployment overrides. */
    presentation: function (name, overrides) {
        const labels = require('../../data/backoffice/knowledgeStudioPresentationData')[name];
        if (overrides !== undefined && (!overrides || typeof overrides !== 'object' || Array.isArray(overrides)))
            throw new Error('COPILOT_KNOWLEDGE_PRESENTATION_INVALID');
        return Object.fromEntries(Object.entries(labels).map(([key, fallback]) => {
            const value = overrides && Object.hasOwn(overrides, key) ? overrides[key] : fallback;
            if (typeof value !== 'string' || !value.trim() || value.length > 2000)
                throw new Error('COPILOT_KNOWLEDGE_PRESENTATION_INVALID');
            return [key, value];
        }));
    },

    /** Direct callers outside a loaded runtime inherit this owner's technical defaults. */
    value: function (section, name, settings, tenant) {
        if (settings?.[name] !== undefined) return settings[name];
        const owner = typeof CONFIG === 'undefined'
            ? require('../../config/properties').copilot.knowledge : CONFIG.get('copilot', tenant)?.knowledge;
        return (section ? owner?.[section] : owner)?.[name];
    },

    /** Accept configured integer strings while rejecting empty values, coercions and unsafe bounds. */
    integer: function (value, minimum = 1) {
        const result = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value;
        if (!Number.isSafeInteger(result) || result < minimum)
            throw new Error('COPILOT_KNOWLEDGE_CONFIGURATION_BOUND_INVALID');
        return result;
    },

    /** Startup may set its own locale; ordinary projection inherits Copilot's core locale. */
    defaultLocale: function (core, tenant) {
        if (core?.defaultLocale !== undefined) return core.defaultLocale;
        const effective = typeof CONFIG === 'undefined'
            ? require('../../../copilotCore/config/properties').copilot.core : CONFIG.get('copilot', tenant)?.core;
        return effective?.defaultLocale;
    },

    /** Reads the smaller of the evidence policy ceiling and an optional request limit. */
    evidenceLimit: function (requestLimit, tenant) {
        const maximum = this.integer(this.value(null, 'maximumEvidenceItems', undefined, tenant));
        return requestLimit === undefined ? maximum : Math.min(this.integer(requestLimit), maximum);
    },

    /** Reads a validated technical bound from the effective owner. */
    bound: function (section, name, settings, minimum = 1) {
        return this.integer(this.value(section, name, settings), minimum);
    },

    /** Requires a nonempty configured string for physical/logical index routing or query mode. */
    text: function (section, name, settings) {
        const result = this.value(section, name, settings);
        if (typeof result !== 'string' || !result.trim()) throw new Error('COPILOT_KNOWLEDGE_CONFIGURATION_REQUIRED');
        return result;
    },
};
