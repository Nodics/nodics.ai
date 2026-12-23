/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module product/src/utils/utils
 * @description Validate Product bounds and resolve intent proof from the selected listing source.
 * @layer module
 * @owner product
 * @override A later active module can extend the shared utility registry through src/utils/utils.js.
 */
const { serviceClient, servicePost } = require("../../../../../../../nodics.foundation/modules/nService/src/utils/utils");

module.exports = {
    /** Resolve the selected intent provider for human authoring or independently secured source evidence. */
    listingIntentRequest: serviceClient((client, source, route) => {
        const identifier = value => typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(value);
        const authority = source?.targetAuthority;
        const exactAuthority = authority && typeof authority === 'object' && !Array.isArray(authority) &&
          authority.publication === 'OPERATIONAL' &&
          Object.keys(authority).every(key => ['publication', 'server', 'environment'].includes(key)) &&
          ['server', 'environment'].every(key => authority[key] === undefined || identifier(authority[key]));
        if (!source || Object.hasOwn(source, 'runtimeRole') || !exactAuthority || !identifier(source.moduleName) ||
            source.connectionType !== 'abstract' || !Number.isInteger(source.timeoutMs) ||
            source.timeoutMs < 1 || source.timeoutMs > 15000 ||
            (source.connectionName != null && !client.intentConnection(source.connectionName))) return undefined;
        const proof = route(source.moduleName, 'listingHandoff', 'listingRequestProof');
        if (!proof || proof.active === false || proof.operation !== 'proof') return undefined;
        return servicePost(source.moduleName, proof);
    }, {
        on: 'STAGED',
        inputs: d => {
            const client = require('../service/defaultProductListingAuthoringService');
            if (!client.authoringAvailable(d.setting('product', 'product', 'marketplaceAuthoring'))) return;
            const routes = require('../router/routers').product.operator;
            if (d.acceptsEmployee('product', routes.createHumanListing) || d.accepts('product', routes.listingSourceEvidence))
                return [client, d.contribution('product.marketplaceAuthoring.intentSource'), d.ownerRoute];
        },
    }),
    /** Validate optional Product metadata without changing historical roots, SKU keys or Apparel's own checks. */
    validateProductDetails: function (root, variants) {
        const reject = () => { throw new Error('Invalid Product catalogue details'); };
        if (['alternateIdentifiers', 'classifications', 'variantAxes', 'productRelations'].every(key => root[key] === undefined)) return;
        const policy = CONFIG.get('product', root.tenant);
        const maximum = policy?.publication?.maximumDependencies, textLimit = policy?.businessAuthoring?.maximumTextLength;
        if (!Number.isSafeInteger(maximum) || maximum < 1 || !Number.isSafeInteger(textLimit) || textLimit < 1) reject();
        const code = v => typeof v === 'string' && /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(v);
        const unique = (values, key) => {
            if (!Array.isArray(values) || values.length > maximum || new Set(values.map(key)).size !== values.length) reject();
        };
        const rows = (field, keys, key) => {
            const items = root[field] === undefined ? [] : root[field];
            unique(items, key);
            if (items.some(item => !item || Object.getPrototypeOf(item) !== Object.prototype ||
                Object.keys(item).some(k => !keys.includes(k)))) reject();
            return items;
        };
        for (const id of rows('alternateIdentifiers', ['type', 'value'], id => id?.type)) {
            if (!code(id.type) || !code(id.value) || id.type !== id.type.toUpperCase()) reject();
            if (id.type === 'GTIN') {
                if (!/^(?:[0-9]{8}|[0-9]{12,14})$/.test(id.value) ||
                    [...id.value].reverse().reduce((sum, digit, i) => sum + Number(digit) * (i % 2 ? 3 : 1), 0) % 10) reject();
            }
        }
        const values = rows('classifications', ['code', 'type', 'value', 'unit', 'minimum', 'maximum'], item => item?.code);
        for (const item of values) {
            if (!code(item.code) || !['string', 'boolean', 'number'].includes(item.type) || typeof item.value !== item.type) reject();
            if (item.type === 'number') {
                if (!Number.isFinite(item.value) || item.minimum !== undefined && (!Number.isFinite(item.minimum) || item.value < item.minimum) ||
                    item.maximum !== undefined && (!Number.isFinite(item.maximum) || item.value > item.maximum) ||
                    item.unit !== undefined && !Intl.supportedValuesOf('unit').includes(item.unit)) reject();
            } else if (item.unit !== undefined || item.minimum !== undefined || item.maximum !== undefined ||
                item.type === 'string' && (!item.value.trim() || item.value.length > textLimit || /[\x00-\x1f]/.test(item.value))) reject();
        }
        const axes = rows('variantAxes', ['code', 'values'], axis => axis?.code);
        for (const axis of axes) {
            unique(axis.values, value => value);
            if (!code(axis.code) || !axis.values.length || !axis.values.every(code)) reject();
        }
        if (axes.length && variants !== undefined) {
            if (!variants.length) reject();
            const seen = new Set();
            for (const variant of variants) {
                const key = JSON.stringify(axes.map(axis => {
                    const value = variant.attributes?.[axis.code];
                    if (!axis.values.includes(value)) reject();
                    return value;
                }));
                if (seen.has(key)) reject();
                seen.add(key);
            }
        }
        for (const entry of rows('productRelations', ['kind', 'code', 'versionId', 'quantity'], entry => entry?.code)) {
            if (!['BUNDLE_COMPONENT', 'PACKAGING', 'RELATED'].includes(entry.kind) || !code(entry.code) || entry.code === root.code ||
                !Number.isSafeInteger(entry.versionId) || entry.versionId < 0 ||
                (entry.kind === 'RELATED' ? entry.quantity !== undefined : !Number.isSafeInteger(entry.quantity) || entry.quantity < 1)) reject();
        }
    },
    /** References pin a leaf in this catalogue. They never delegate pricing or sellability to a different Store. */
    assertProductRelation: function (root, entry, target, storeCode) {
        if (!target || !root.enterpriseCode || !root.tenant || !root.catalogVersion || target.code !== entry.code ||
            target.versionId !== entry.versionId || target.status !== 'ACTIVE' || target.productRelations?.length ||
            target.catalogVersion !== root.catalogVersion || target.tenant !== root.tenant || target.enterpriseCode !== root.enterpriseCode ||
            storeCode && target.publicationReferences?.storeCode !== storeCode)
            throw new Error('Product relation does not match the selected catalogue');
    },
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
