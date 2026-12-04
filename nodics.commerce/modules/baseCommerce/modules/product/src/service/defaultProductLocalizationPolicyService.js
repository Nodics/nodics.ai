/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module product/service/defaultProductLocalizationPolicyService
 * @description Validates and resolves Product-owned localized business data without duplicating commercial identities.
 * @layer service
 * @owner product
 * @override Later modules may override policy methods or layered product.localization properties.
 */
module.exports = {
    /** Initializes the Product localization policy service. */
    init: function () { return Promise.resolve(true); },
    /** Completes Product localization policy service initialization. */
    postInit: function () { return Promise.resolve(true); },

    /** Returns the effective layered Product localization policy. */
    policy: function (tenant) {
        const policy = global.CONFIG?.get('product', tenant)?.localization;
        const arrays = ['supportedLocales', 'fallbackLocales', 'requiredLocales', 'requiredProductFields',
            'requiredCategoryFields', 'requiredVariantFields'];
        const fieldLimit = typeof policy?.maximumLocalizedFields === 'string' && policy.maximumLocalizedFields.trim()
            ? Number(policy.maximumLocalizedFields) : policy?.maximumLocalizedFields;
        if (typeof policy?.defaultLocale !== 'string' || !policy.defaultLocale.trim() ||
            !Number.isSafeInteger(fieldLimit) || fieldLimit < 0 ||
            arrays.some(key => !Array.isArray(policy[key]) || policy[key].some(value => typeof value !== 'string' || !value.trim()))) {
            throw this.error('ERR_PRODUCT_L10N_0008', 'The effective Product localization policy is incomplete or invalid');
        }
        return { ...policy, maximumLocalizedFields: fieldLimit };
    },

    /** Canonicalizes one BCP47 locale through nLocalization when available. */
    canonicalize: function (locale, tenant) {
        if (typeof SERVICE !== 'undefined' && SERVICE.DefaultLocaleCanonicalizationService) {
            return SERVICE.DefaultLocaleCanonicalizationService.canonicalize(locale, tenant);
        }
        try { return Intl.getCanonicalLocales(String(locale).replace(/_/g, '-'))[0]; } catch (error) {
            throw this.error('ERR_PRODUCT_L10N_0001', 'Product locale is invalid');
        }
    },

    /** Validates tenant, aggregate identity, locale, bounded fields, and readiness state for one variant. */
    validate: function (request, localization, kind) {
        let model = localization || {};
        let ownerProperty = kind === 'category' ? 'categoryCode' : kind === 'variant' ? 'variantCode' : 'productCode';
        if (!request || !request.tenant || model.tenant !== request.tenant || !model[ownerProperty]) {
            throw this.error('ERR_PRODUCT_L10N_0002', 'Tenant-scoped Product localization identity is required');
        }
        model.locale = this.canonicalize(model.locale, request.tenant);
        const policy = this.policy(request.tenant);
        let supported = policy.supportedLocales.map(locale => this.canonicalize(locale, request.tenant));
        if (!supported.includes(model.locale)) throw this.error('ERR_PRODUCT_L10N_0003', 'Product locale is not supported');
        let fields = Object.keys(model).filter(key => !['code', 'tenant', ownerProperty, 'productCode', 'locale', 'status', 'revision', 'active'].includes(key));
        if (fields.length > policy.maximumLocalizedFields) throw this.error('ERR_PRODUCT_L10N_0004', 'Product localization exceeds configured field bounds');
        if (!['DRAFT', 'READY'].includes(model.status)) throw this.error('ERR_PRODUCT_L10N_0005', 'Product localization status is invalid');
        return true;
    },

    /** Selects only localizations belonging to the exact Product being published. */
    productRows: function (request, product, rows) {
        if (!request?.tenant || !product?.code || product.tenant !== request.tenant) {
            throw this.error('ERR_PRODUCT_L10N_0002', 'Tenant-scoped Product identity is required');
        }
        const enterprise = product.enterpriseCode || request.enterpriseCode;
        const selected = (rows || []).filter(row => row?.tenant === request.tenant && row.productCode === product.code &&
            (row.enterpriseCode === undefined || typeof enterprise === 'string' && enterprise && row.enterpriseCode === enterprise));
        const locales = new Set();
        for (const row of selected) {
            const locale = this.canonicalize(row.locale, request.tenant);
            if (locales.has(locale)) throw new Error('Product localization contains a duplicate owner and locale');
            locales.add(locale);
        }
        return selected;
    },

    /** Proves all required locales and fields are READY before publication. */
    completeness: function (request, localizations, kind) {
        let policy = this.policy(request.tenant);
        let requiredLocales = policy.requiredLocales.map(locale => this.canonicalize(locale, request.tenant));
        let requiredFields = kind === 'category' ? policy.requiredCategoryFields :
            kind === 'variant' ? policy.requiredVariantFields : policy.requiredProductFields;
        let variants = (localizations || []).filter(model => model.tenant === request.tenant);
        for (let locale of requiredLocales) {
            let variant = variants.find(model => this.canonicalize(model.locale, request.tenant) === locale);
            if (!variant || variant.status !== 'READY') throw this.error('ERR_PRODUCT_L10N_0006', 'Required Product locale is not ready');
            this.validate(request, variant, kind);
            if (requiredFields.some(field => variant[field] === undefined || variant[field] === null || variant[field] === '')) {
                throw this.error('ERR_PRODUCT_L10N_0007', 'Required Product localized field is missing');
            }
        }
        return { complete: true, requiredLocales: requiredLocales, readyLocales: variants.filter(item => item.status === 'READY').map(item => this.canonicalize(item.locale, request.tenant)) };
    },

    /** Resolves exact then configured fallback localized values for a Product projection. */
    resolve: function (request, localizations, requestedLocale) {
        let policy = this.policy(request.tenant);
        let requested = this.canonicalize(requestedLocale || policy.defaultLocale, request.tenant);
        let chain = Array.from(new Set([requested].concat(policy.fallbackLocales).map(locale => this.canonicalize(locale, request.tenant))));
        let variants = (localizations || []).filter(item => item.tenant === request.tenant && item.status === 'READY');
        let resolvedLocale = chain.find(locale => variants.some(item => this.canonicalize(item.locale, request.tenant) === locale));
        let value = variants.find(item => this.canonicalize(item.locale, request.tenant) === resolvedLocale);
        return { value: value, requestedLocale: requested, resolvedLocale: resolvedLocale,
            fallbackUsed: !!resolvedLocale && resolvedLocale !== requested, missing: !value };
    },

    /** Creates a stable Product localization error. */
    error: function (code, message) {
        let error = typeof CLASSES !== 'undefined' && CLASSES.NodicsError ? new CLASSES.NodicsError(code, message) : new Error(message);
        error.code = error.code || code;
        return error;
    }
};
