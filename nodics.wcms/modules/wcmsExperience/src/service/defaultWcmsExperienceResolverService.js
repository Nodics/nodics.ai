/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const settings = require('./defaultWcmsExperienceSettingsService');

/**
 * @module wcmsExperience/service/defaultWcmsExperienceResolverService
 * @description Resolves published CMS experience placements into storefront-safe slots.
 * @layer service
 * @owner wcmsExperience
 * @override Project modules may override matching or component projection through documented service members.
 */
module.exports = {
    /** Resolves experience slots for a request. @param {Object} request Nodics request. @returns {Promise<Object>} Resolved experience payload. */
    resolve: function (request) {
        if (!this.isEnabled(request?.tenant)) return Promise.reject(this.error('ERR_WCMS_EXPERIENCE_RESOLVER_DISABLED', 'WCMS Experience resolver is disabled.'));
        let context = this.normalizeContext(request);
        let validation = this.validateContext(context);
        if (!validation.valid) return Promise.reject(this.error('ERR_WCMS_EXPERIENCE_INPUT_INVALID', validation.message));
        return SERVICE.DefaultWcmsExperienceProjectionService.findPlacements(context)
            .then(placements => this.resolveFromPlacements(context, placements || []));
    },

    /** Returns whether the resolver is enabled. @returns {boolean} Enabled state. */
    isEnabled: function (tenant) {
        const config = this.config(tenant);
        return config.enabled === true && config.resolver?.enabled === true;
    },

    /** Returns WCMS Experience configuration. @returns {Object} Configuration. */
    config: function (tenant) {
        return settings.current().config(tenant);
    },

    /** Normalizes resolver context from request. @param {Object} request Nodics request. @returns {Object} Context. */
    normalizeContext: function (request) {
        let input = request && request.experience ? request.experience : {};
        let defaults = (this.config(request?.tenant).resolver || {});
        const context = {
            tenant: request && request.tenant,
            authData: request && request.authData,
            site: this.string(input.site),
            pageType: this.string(input.pageType),
            targetType: this.string(input.targetType || settings.current().text(defaults, 'fallbackTargetType', 'ERR_WCMS_EXPERIENCE_INPUT_INVALID')).toUpperCase(),
            targetCode: this.string(input.targetCode || settings.current().text(defaults, 'fallbackTargetCode', 'ERR_WCMS_EXPERIENCE_INPUT_INVALID')),
            locale: this.string(input.locale || settings.current().text(defaults, 'defaultLocale', 'ERR_WCMS_EXPERIENCE_INPUT_INVALID')),
            region: this.string(input.region),
            channel: this.string(input.channel || settings.current().text(defaults, 'defaultChannel', 'ERR_WCMS_EXPERIENCE_INPUT_INVALID')),
            device: this.string(input.device || settings.current().text(defaults, 'defaultDevice', 'ERR_WCMS_EXPERIENCE_INPUT_INVALID')),
            customerSegments: Array.isArray(input.customerSegments) ? input.customerSegments.map(item => this.string(item)).filter(Boolean) : [],
            previewMode: input.previewMode === true,
            now: input.now ? new Date(input.now) : new Date()
        };
        // Original authority is private in-process evidence, never part of renderer or transport data.
        Object.defineProperty(context, 'sourceRequest', { value: request });
        return context;
    },

    /** Converts a value to a trimmed string. @param {*} value Candidate value. @returns {string} String. */
    string: function (value) {
        return value === undefined || value === null ? '' : String(value).trim();
    },

    /** Validates normalized resolver context. @param {Object} context Resolver context. @returns {Object} Validation result. */
    validateContext: function (context) {
        if (['site', 'pageType', 'targetType', 'targetCode', 'locale', 'channel', 'device', 'region'].some(field => context[field].length > 256)) return {valid: false, message: 'Resolver context fields must be at most 256 characters.'};
        if (!['DEFAULT', 'CATEGORY', 'COLLECTION', 'BRAND'].includes(context.targetType)) return {valid: false, message: 'Unsupported experience target type.'};
        let required = ['site', 'pageType', 'targetType', 'targetCode'];
        let missing = required.filter(field => !context[field]);
        if (missing.length) return { valid: false, message: 'Missing resolver context: ' + missing.join(', ') };
        return { valid: true };
    },

    /** Resolves slots from available placements. @param {Object} context Context. @param {Array<Object>} placements Candidate placements. @returns {Object} Resolved response. */
    resolveFromPlacements: function (context, placements) {
        let active = placements.filter(placement => this.isActivePlacement(context, placement));
        let exact = active.filter(placement => this.matchesTarget(context, placement));
        let fallback = active.filter(placement => this.matchesFallback(context, placement));
        let selected = this.selectPlacements(exact, fallback);
        selected = selected.slice().sort((left, right) => this.comparePlacements(left, right));
        const limits = this.config(context.tenant).resolver || {};
        const maximumSlots = settings.current().bound(limits, 'maxSlots');
        if (selected.length > settings.current().bound(limits, 'maxComponents') ||
            new Set(selected.map(item => item.slot || 'default')).size > maximumSlots)
            throw this.error('ERR_WCMS_EXPERIENCE_INPUT_INVALID','Experience resolution exceeds configured bounds');
        return {
            site: context.site,
            pageType: context.pageType,
            release: this.release(selected),
            indexVersion: this.indexVersion(selected),
            slots: this.groupSlots(selected, context.tenant),
            diagnostics: {
                matched: exact.length > 0,
                fallbackUsed: exact.length === 0 && fallback.length > 0,
                placementCount: selected.length
            }
        };
    },

    /** Selects exact placements while preserving fallback slots not overridden by exact matches. @param {Array<Object>} exact Exact placements. @param {Array<Object>} fallback Fallback placements. @returns {Array<Object>} Selected placements. */
    selectPlacements: function (exact, fallback) {
        if (!exact.length) return fallback.slice();
        let exactSlots = new Set(exact.map(placement => placement.slot || 'default'));
        return fallback.filter(placement => !exactSlots.has(placement.slot || 'default')).concat(exact);
    },

    /** Determines whether a placement is active for context. @param {Object} context Context. @param {Object} placement Placement. @returns {boolean} Active match. */
    isActivePlacement: function (context, placement) {
        if (!placement) return false;
        if (placement.site !== context.site) return false;
        if (placement.pageType !== context.pageType) return false;
        if (placement.deliveryStatus !== 'ACTIVE') return false;
        let expectedPublication = context.previewMode ? 'STAGED' : 'ONLINE';
        if (placement.publicationStatus !== expectedPublication) return false;
        if (placement.locale && placement.locale !== context.locale) return false;
        if (placement.channel && placement.channel !== context.channel) return false;
        if (placement.device && placement.device !== context.device) return false;
        if (placement.region && placement.region !== context.region) return false;
        if (placement.customerSegments && (!Array.isArray(placement.customerSegments) || placement.customerSegments.length && !placement.customerSegments.some(segment => context.customerSegments.includes(segment)))) return false;
        if ([placement.validFrom, placement.validTo].some(value => value && !Number.isFinite(new Date(value).getTime()))) return false;
        if (placement.validFrom && new Date(placement.validFrom) > context.now) return false;
        if (placement.validTo && new Date(placement.validTo) < context.now) return false;
        return true;
    },

    /** Determines exact target match. @param {Object} context Context. @param {Object} placement Placement. @returns {boolean} Exact match. */
    matchesTarget: function (context, placement) {
        return placement.targetType === context.targetType && placement.targetCode === context.targetCode;
    },

    /** Determines fallback target match. @param {Object} context Context. @param {Object} placement Placement. @returns {boolean} Fallback match. */
    matchesFallback: function (context, placement) {
        let defaults = (this.config(context.tenant).resolver || {});
        return placement.targetType === (settings.current().text(defaults, 'fallbackTargetType', 'ERR_WCMS_EXPERIENCE_INPUT_INVALID')) &&
            placement.targetCode === (settings.current().text(defaults, 'fallbackTargetCode', 'ERR_WCMS_EXPERIENCE_INPUT_INVALID'));
    },

    /** Compares placements by specificity, priority, updatedAt, and code. @param {Object} left Left. @param {Object} right Right. @returns {number} Sort result. */
    comparePlacements: function (left, right) {
        let specificity = Number(right.specificity || 0) - Number(left.specificity || 0);
        if (specificity) return specificity;
        let priority = Number(right.priority || 0) - Number(left.priority || 0);
        if (priority) return priority;
        let updated = String(right.updatedAt || '').localeCompare(String(left.updatedAt || ''));
        if (updated) return updated;
        return String(left.code || '').localeCompare(String(right.code || ''));
    },

    /** Groups placements into renderer-safe slots. @param {Array<Object>} placements Selected placements. @returns {Object} Slot map. */
    groupSlots: function (placements, tenant) {
        const budget = this.componentBudget(tenant);
        return placements.reduce((slots, placement) => {
            let slot = placement.slot || 'default';
            slots[slot] = slots[slot] || [];
            slots[slot].push(this.toSlotComponent(placement, budget));
            return slots;
        }, {});
    },

    /** Counts roots and descendants across every slot in this resolution. */
    componentBudget: function (tenant) {
        const resolver = this.config(tenant).resolver;
        return { remaining: settings.current().bound(resolver, 'maxComponents'), maxDepth: settings.current().bound(resolver, 'maxDepth') };
    },

    /** Projects placement into a storefront-safe component contract. @param {Object} placement Placement. @returns {Object} Component payload. */
    toSlotComponent: function (placement, budget = this.componentBudget()) {
        if (--budget.remaining < 0) throw this.error('ERR_WCMS_EXPERIENCE_INPUT_INVALID', 'Experience resolution exceeds configured bounds');
        return {
            placementCode: placement.code,
            componentCode: placement.componentCode || placement.component,
            rendererKey: placement.rendererKey,
            contractVersion: Number(placement.contractVersion ?? 1),
            properties: Object.assign({}, placement.properties || {}),
            media: Array.isArray(placement.media) ? placement.media.slice() : [],
            components: this.projectChildren(placement.components || [], 0, budget)
        };
    },

    /** Projects nested approved CMS components with bounded depth and renderer-safe fields only. */
    projectChildren: function (items, depth, budget = this.componentBudget()) {
        if (!Array.isArray(items) || items.length > budget.remaining || (items.length && depth >= budget.maxDepth))
            throw this.error('ERR_WCMS_EXPERIENCE_INPUT_INVALID','Nested experience exceeds configured bounds');
        budget.remaining -= items.length;
        return items.map(item=>({componentCode:item.code,rendererKey:item.renderer,contractVersion:Number(item.rendererContractVersion??1),
            slot:item.slot,properties:{...(item.properties || {})},media:Array.isArray(item.media)?item.media:[],components:this.projectChildren(item.components || [], depth + 1, budget)}));
    },

    /** Resolves release from selected placements. @param {Array<Object>} placements Selected placements. @returns {string|null} Release. */
    release: function (placements) {
        return placements.length ? placements[0].release || null : null;
    },

    /** Resolves index version from selected placements. @param {Array<Object>} placements Selected placements. @returns {string|null} Index version. */
    indexVersion: function (placements) {
        return placements.length ? placements[0].indexVersion || null : null;
    },

    /** Creates a Nodics-compatible error. @param {string} code Error code. @param {string} message Error message. @returns {Error} Error. */
    error: function (code, message) {
        if (typeof CLASSES !== 'undefined' && CLASSES.NodicsError) return new CLASSES.NodicsError(code, message);
        let error = new Error(message || code);
        error.code = code;
        return error;
    }
};
