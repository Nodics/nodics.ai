/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const owner = require('../../../config/properties').cms;

/**
 * @module cms/service/localization/defaultCmsContentLocalizationService
 * @description Validates and resolves locale-specific CMS properties while preserving one shared component identity.
 * @layer service
 * @owner cms
 * @override A later active module can extend DefaultCmsContentLocalizationService through the service loader using the same artifact name.
 */
module.exports = {
    /** Initializes the stateless CMS localization service. */
    init: function () { return Promise.resolve(true); },
    /** Completes initialization without creating parallel state. */
    postInit: function () { return Promise.resolve(true); },

    /** Canonicalizes and validates one BCP47 locale identifier. */
    canonicalize: function (locale, tenant) {
        if (typeof SERVICE !== 'undefined' && SERVICE.DefaultLocaleCanonicalizationService &&
            typeof SERVICE.DefaultLocaleCanonicalizationService.canonicalize === 'function') {
            return SERVICE.DefaultLocaleCanonicalizationService.canonicalize(locale, tenant);
        }
        try { return Intl.getCanonicalLocales(String(locale))[0]; } catch (error) {
            throw this.error('ERR_CMS_00107', 'CMS locale must be a valid BCP47 language tag');
        }
    },

    /** Returns the layered CMS localization policy. */
    policy: function (tenant) {
        return global.CONFIG?.get ? CONFIG.get('cms', tenant)?.localization || {} : owner.localization;
    },

    /** Uses the registered localization policy, including module composition overrides. */
    currentPolicy: function (tenant) {
        const service = global.SERVICE?.DefaultCmsContentLocalizationService;
        return typeof service?.policy === 'function' ? service.policy(tenant) : this.policy(tenant);
    },

    /** Builds the ordered requested and fallback locale chain. */
    localeChain: function (requestedLocale, tenant) {
        let policy = this.policy(tenant);
        if (!Array.isArray(policy.supportedLocales) || !Array.isArray(policy.fallbackLocales) ||
            !(requestedLocale || policy.defaultLocale)) throw this.error('ERR_CMS_00107', 'CMS locale policy is incomplete');
        let requested = this.canonicalize(requestedLocale || policy.defaultLocale, tenant);
        let supported = policy.supportedLocales.map(locale => this.canonicalize(locale, tenant));
        if (supported.length && !supported.includes(requested)) throw this.error('ERR_CMS_00107', 'CMS locale is not supported');
        return Array.from(new Set([requested].concat(policy.fallbackLocales).map(locale => this.canonicalize(locale, tenant))));
    },

    /** Returns property declarations for a CMS component type. */
    declarations: function (typeCode) {
        let schema = typeCode && typeCode.propertySchema;
        return schema && typeof schema === 'object' && !Array.isArray(schema) ? schema : {};
    },

    /** Validates localized-property declarations for one component type. */
    validateTypeContract: function (typeCode, tenant) {
        Object.keys(this.declarations(typeCode)).forEach(name => {
            let declaration = typeCode.propertySchema[name];
            if (typeof declaration === 'string' && this.policy(tenant).allowLegacySharedProperties === true) return;
            if (!declaration || typeof declaration !== 'object' || Array.isArray(declaration) ||
                (declaration.localized !== undefined && typeof declaration.localized !== 'boolean') ||
                (declaration.requiredLocales !== undefined && !Array.isArray(declaration.requiredLocales))) {
                throw this.error('ERR_CMS_00108', 'CMS localized property declaration is invalid');
            }
            (declaration.requiredLocales || []).forEach(locale => this.canonicalize(locale, tenant));
        });
        return true;
    },

    /** Validates one locale variant against its component and type contract. */
    validateVariant: function (variant, typeCode, component, tenant) {
        let model = variant || {};
        let locale = this.canonicalize(model.locale, tenant);
        if (!component || model.componentCode !== component.code) throw this.error('ERR_CMS_00109', 'CMS localization component identity is invalid');
        let properties = model.properties;
        if (!properties || typeof properties !== 'object' || Array.isArray(properties)) throw this.error('ERR_CMS_00109', 'CMS localized properties must be an object');
        let declarations = this.declarations(typeCode);
        let names = Object.keys(properties);
        const maximum = this.policy(tenant).maximumLocalizedProperties;
        if (!Number.isSafeInteger(maximum) || maximum < 0 || names.length > maximum || names.some(name => !declarations[name] || declarations[name].localized !== true)) {
            throw this.error('ERR_CMS_00109', 'CMS localization contains undeclared localized properties');
        }
        Object.keys(declarations).forEach(name => {
            let declaration = declarations[name];
            if (declaration.localized === true && (declaration.requiredLocales || []).map(locale => this.canonicalize(locale, tenant)).includes(locale) &&
                (properties[name] === undefined || properties[name] === null || properties[name] === '')) {
                throw this.error('ERR_CMS_00110', 'CMS localization is missing a mandatory property');
            }
        });
        model.locale = locale;
        return true;
    },

    /** Resolves shared and localized properties using the governed fallback chain. */
    resolve: function (component, variants, requestedLocale, tenant) {
        let chain = this.localeChain(requestedLocale, tenant);
        let byLocale = (variants || []).reduce((result, variant) => {
            const locale = this.canonicalize(variant.locale, tenant);
            if (Object.hasOwn(result, locale) || variant.componentCode && variant.componentCode !== component.code)
                throw this.error('ERR_CMS_00109', 'CMS localization identity is ambiguous');
            result[locale] = variant;
            return result;
        }, {});
        let resolvedLocale = chain.find(locale => byLocale[locale]);
        let localized = resolvedLocale ? byLocale[resolvedLocale].properties : {};
        return {
            properties: Object.assign({}, component.properties || {}, localized || {}),
            localization: {
                requestedLocale: chain[0],
                resolvedLocale: resolvedLocale,
                fallbackUsed: !!resolvedLocale && resolvedLocale !== chain[0],
                missing: !resolvedLocale
            }
        };
    },

    /** Selects locale-preferred media without duplicating semantic slots. */
    selectMedia: function (references, requestedLocale, tenant) {
        let chain = this.localeChain(requestedLocale, tenant);
        let scoped = references || [];
        return scoped.filter(reference => !reference.localeCode || chain.includes(this.canonicalize(reference.localeCode, tenant)))
            .sort((left, right) => {
                let leftRank = left.localeCode ? chain.indexOf(this.canonicalize(left.localeCode, tenant)) : chain.length;
                let rightRank = right.localeCode ? chain.indexOf(this.canonicalize(right.localeCode, tenant)) : chain.length;
                return leftRank - rightRank || Number(left.position || 0) - Number(right.position || 0);
            }).reduce((result, reference) => {
                let key = [reference.role, reference.slot || 'default', reference.position || 0].join(':');
                if (!result.keys.has(key)) { result.keys.add(key); result.items.push(reference); }
                return result;
            }, { keys: new Set(), items: [] }).items;
    },

    /** Creates one stable CMS localization error. */
    error: function (code, message) {
        let error = typeof CLASSES !== 'undefined' && CLASSES.NodicsError ? new CLASSES.NodicsError(code, message) : new Error(message);
        error.code = error.code || code;
        return error;
    }
};
