/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module product/src/utils/utils
 * @description Validates Product-owned technical bounds and registry selectors.
 * @layer module
 * @owner product
 * @override A later active module can extend the shared utility registry through src/utils/utils.js.
 */
module.exports = {
    /** Refused owner responses cannot establish a Product publication or authorize an Online mutation. */
    productPublicationResponseConfirmed: function (value) {
        return !!value && typeof value === 'object' && !Array.isArray(value) && !value.error &&
            value.failed !== true && value.success !== false && value.acknowledged !== false &&
            !(typeof value.code === 'string' && value.code.startsWith('ERR_')) &&
            (value.errors === undefined || Array.isArray(value.errors) && value.errors.length === 0);
    },
    /** Inherits the publication index and default locale unless Product discovery explicitly selects its own. */
    productDiscoveryPolicy: function (product) {
        return {
            defaultLocale: product?.localization?.defaultLocale,
            searchIndexName: product?.localization?.searchIndexName,
            ...product?.discovery,
        };
    },
    /** Reads a positive, finite Product policy bound. Numeric launch bindings may supply decimal text. */
    productPositiveLimit: function (value, field) {
        const number = typeof value === 'string' && value.trim() ? Number(value) : value;
        if (!Number.isSafeInteger(number) || number < 1) throw new Error('Invalid Product limit: ' + field);
        return number;
    },
    /** Resolves a configured Product selector before dispatch to a provider. */
    productRequiredText: function (value, field) {
        if (typeof value !== 'string' || !value.trim()) throw new Error('Missing Product setting: ' + field);
        return value;
    },
    /** Keeps the configured starting page inside the active Product cap, including invalid user input. */
    productPageLimits: function (policy) {
        const maximum = this.productPositiveLimit(policy.maximumPageSize, 'discovery.maximumPageSize');
        return { maximum, initial: Math.min(maximum, this.productPositiveLimit(policy.defaultPageSize, 'discovery.defaultPageSize')) };
    }
};
