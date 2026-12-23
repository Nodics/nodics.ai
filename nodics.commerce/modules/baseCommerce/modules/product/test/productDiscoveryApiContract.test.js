/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

const searchIndexReceipt = require('./helpers/searchIndexReceipt');
const assert = require('node:assert/strict');
const test = require('node:test');

/**
 * @module product/test/productDiscoveryApiContract
 * @description Verifies customer-safe Product discovery/PDP APIs and persisted Product publication
 *   orchestration.
 * @layer test
 * @owner product
 * @override Extend the product test fixtures and expectations when this owner contract changes.
 */

const bindings = require('../../../../../../nodics.foundation/modules/nConfig/src/service/defaultConfigurationBindingService');
const properties = bindings.resolve(require('../config/properties'), {}, {
    readRuntimeProperty: () => 'OPERATIONAL'
});
// These CURRENT projection fixtures exercise discovery outside the activation rollout.
properties.product.discovery.activationScopes = [];
properties.product.discovery.catalogue.enabled = false;
const routers = require('../src/router/routers');
const discoveryController = require('../src/controller/defaultProductDiscoveryController');
const publicationController = require('../src/controller/defaultProductPublicationController');
const discoveryFacade = require('../src/facade/defaultProductDiscoveryFacade');
const publicationFacade = require('../src/facade/defaultProductPublicationFacade');
const discovery = require('../src/service/defaultProductDiscoveryService');
const orchestration = require('../src/service/defaultProductCatalogPublicationOrchestrationService');
const localization = require('../src/service/defaultProductLocalizationPolicyService');
const publicationPolicy = require('../src/service/defaultProductPublicationPolicyService');
const projectionBuilder = require('../src/service/defaultProductLocalizedProjectionBuilderService');
const searchPublication = require('../src/service/defaultProductSearchPublicationService');
const searchEnrichment = require('../src/service/defaultProductSearchEnrichmentService');

test('governed Media identity overrides inherited direct URLs while URL-only media remains supported', () => {
    const governed = discovery.mediaDescriptor({ mediaCode: 'asset-photo', url: '/legacy/photo.svg',
        publicUrl: 'https://legacy.example/photo.svg' }, 'primary', 'Asset photo');
    assert.equal(governed.mediaCode, 'asset-photo');
    assert.equal(governed.deliveryUrl, '/nodics/media/v0/content/asset-photo');
    assert.equal(governed.publicUrl, '/nodics/media/v0/content/asset-photo');
    const direct = discovery.mediaDescriptor({ url: '/public/photo.svg' }, 'primary', 'Public photo');
    assert.equal(direct.mediaCode, undefined);
    assert.equal(direct.deliveryUrl, '/public/photo.svg');
    assert.equal(direct.publicUrl, '/public/photo.svg');
});

test('missing Product detail uses the shared not-found HTTP mapping', async () => {
    const previous = { CONFIG: global.CONFIG, SERVICE: global.SERVICE, CLASSES: global.CLASSES };
    const foundation = '../../../../../../nodics.foundation/modules/';
    const NodicsError = require(foundation + 'nCommon/src/lib/nodicsError');
    const statuses = require(foundation + 'nDatabase/database/src/utils/statusDefinitions');
    const handler = require(foundation + 'nRouter/src/service/handlers/response/defaultJsonResponseHandlerService');
    try {
        global.CONFIG = { get: key => key === 'defaultErrorCodes' ? { NodicsError: 'ERR_SYS_00000' } : undefined };
        global.SERVICE = { DefaultStatusService: { get: code => statuses[code] } };
        global.CLASSES = { NodicsError };
        const service = { ...discovery, indexConfiguration: async () => ({}), query: () => ({}), search: async () => [] };
        let failure;
        await assert.rejects(service.detail({ productCode: 'missingProduct' }), error => {
            failure = error;
            return error instanceof NodicsError && error.code === 'ERR_FIND_00004';
        });
        const response = { status(value) { this.statusCode = value; }, json(value) { this.body = value; } };
        handler.handleError.call({ ...handler, LOG: { error() {} } }, {}, response, failure);
        assert.equal(response.statusCode, 404);
        assert.equal(response.body.code, 'ERR_FIND_00004');
        assert.match(response.body.message, /Product is unavailable/);
    } finally {
        Object.assign(global, previous);
    }
});

const products = [
    { code: 'agoraLinenWrapDress', tenant: 'default', name: 'Linen Wrap Dress', status: 'ACTIVE', catalogVersion: 'agoraStaged', revision: 1 },
    { code: 'agoraOxfordShirt', tenant: 'default', name: 'Oxford Shirt', status: 'ACTIVE', catalogVersion: 'agoraStaged', revision: 1 }
];
const localizations = [
    { code: 'agoraLinenWrapDress-en', tenant: 'default', productCode: 'agoraLinenWrapDress', locale: 'en', name: 'Linen Wrap Dress', description: 'Linen dress', slug: 'linen-wrap-dress', seo: { title: 'Linen' }, classificationValues: { categoryCodes: ['agoraWomen'], domain: 'apparel' }, status: 'READY', revision: 1 },
    { code: 'agoraLinenWrapDress-ar', tenant: 'default', productCode: 'agoraLinenWrapDress', locale: 'ar', name: 'فستان كتان', description: 'فستان كتان', slug: 'linen-wrap-dress', seo: { title: 'فستان' }, classificationValues: { categoryCodes: ['agoraWomen'], domain: 'apparel' }, status: 'READY', revision: 1 },
    { code: 'agoraOxfordShirt-en', tenant: 'default', productCode: 'agoraOxfordShirt', locale: 'en', name: 'Oxford Shirt', description: 'Oxford shirt', slug: 'oxford-shirt', seo: { title: 'Oxford' }, classificationValues: { categoryCodes: ['agoraMen'], domain: 'apparel' }, status: 'READY', revision: 1 },
    { code: 'agoraOxfordShirt-ar', tenant: 'default', productCode: 'agoraOxfordShirt', locale: 'ar', name: 'قميص أكسفورد', description: 'قميص أكسفورد', slug: 'oxford-shirt', seo: { title: 'أكسفورد' }, classificationValues: { categoryCodes: ['agoraMen'], domain: 'apparel' }, status: 'READY', revision: 1 }
];
const variants = [
    { code: 'agoraLinenWrapDressNaturalS', tenant: 'default', productCode: 'agoraLinenWrapDress', sku: 'AGORA-DRESS-S', status: 'ACTIVE', attributes: {}, revision: 1 },
    { code: 'agoraOxfordShirtBlueM', tenant: 'default', productCode: 'agoraOxfordShirt', sku: 'AGORA-SHIRT-M', status: 'ACTIVE', attributes: {}, revision: 1 }
];
const projections = [
    { code: 'agoraLinenWrapDress|agoraApparelStore|en', tenant: 'default', productCode: 'agoraLinenWrapDress', storeCode: 'agoraApparelStore', locale: 'en', status: 'CURRENT',
        payload: { code: 'agoraLinenWrapDress', name: 'Linen Wrap Dress', description: 'Linen dress', slug: 'linen-wrap-dress', seo: { title: 'Linen' },
            localizedAttributes: { material: 'linen' }, classificationValues: { domain: 'apparel' }, categoryCodes: ['agoraWomen'], variantCodes: ['agoraLinenWrapDressNaturalS'],
            media: { primaryImage: 'agora-owned-product-linen-wrap-dress-primary', primaryAlt: 'Linen wrap dress' },
            variantSkuMap: { agoraLinenWrapDressNaturalS: 'AGORA-DRESS-S' },
            price: { currency: 'USD', unitAmount: '129.00', priceRowCode: 'internalPriceRow' },
            availability: { available: true, status: 'IN_STOCK', warehouseCode: 'internalWarehouse' }, inventory: { available: 12 }, sku: 'AGORA-DRESS-S' } },
    { code: 'agoraOxfordShirt|agoraApparelStore|en', tenant: 'default', productCode: 'agoraOxfordShirt', storeCode: 'agoraApparelStore', locale: 'en', status: 'CURRENT',
        payload: { code: 'agoraOxfordShirt', name: 'Oxford Shirt', description: 'Oxford shirt', slug: 'oxford-shirt', seo: { title: 'Oxford' },
            localizedAttributes: { material: 'cotton' }, classificationValues: { domain: 'apparel' }, categoryCodes: ['agoraMen'], variantCodes: ['agoraOxfordShirtBlueM'] } },
    { code: 'agoraStylePass5Coupon|agoraApparelStore|en', tenant: 'default', productCode: 'agoraStylePass5Coupon', storeCode: 'agoraApparelStore', locale: 'en', status: 'CURRENT',
        payload: { code: 'agoraStylePass5Coupon', name: 'Agora Style Pass 5 Percent Coupon', description: 'A digital coupon product for buying one future-use 5 percent Agora Apparel discount code.', slug: 'agora-style-pass-5-percent-coupon', seo: { title: 'Agora coupon' },
            localizedAttributes: { material: 'Digital coupon code' }, classificationValues: { domain: 'apparel', productType: 'DIGITAL', digitalDeliveryType: 'COUPON_CODE', inventoryStrategy: 'COUPON_CODE_POOL', couponBenefit: '5 percent discount' },
            categoryCodes: ['agoraDigitalCoupons'], collectionCodes: ['agoraCouponMarketplace'], variantCodes: ['agoraStylePass5CouponDigital'],
            price: { currency: 'USD', unitAmount: '5.00' },
            availability: { available: true, status: 'IN_STOCK', inventoryStrategy: 'COUPON_CODE_POOL' } } }
];

let searchRequests;
let savedProjections;
let indexedProjections;
let productReadRequests;
let localizationReadRequests;
let variantReadRequests;
let rankingRequests;
let configurationRequests;

function installGlobals() {
    global.UTILS = { ...global.UTILS, ...require('../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils') };
    searchRequests = [];
    savedProjections = [];
    indexedProjections = [];
    productReadRequests = [];
    localizationReadRequests = [];
    variantReadRequests = [];
    rankingRequests = [];
    configurationRequests = [];
    global.CONFIG = { get: key => key === 'product' ? properties.product : key === 'defaultTenant' ? 'default' :
        key === 'defaultPageSize' ? require('../../../../../../nodics.foundation/modules/nDatabase/database/config/properties').defaultPageSize : undefined };
    global.SERVICE = {
        DefaultProductDiscoveryService: discovery,
        DefaultProductCatalogPublicationOrchestrationService: orchestration,
        DefaultProductLocalizationPolicyService: localization,
        DefaultProductPublicationPolicyService: publicationPolicy,
        DefaultProductLocalizedProjectionBuilderService: projectionBuilder,
        DefaultProductSearchPublicationService: searchPublication,
        DefaultProductSearchEnrichmentService: searchEnrichment,
        DefaultCustomerPriceSummaryService: {
            summarize: async request => Object.fromEntries(request.productCodes.map(productCode => [productCode, { currency: request.currency, unitAmount: productCode === 'agoraLinenWrapDress' ? '129.00' : '79.00' }]))
        },
        DefaultCustomerAvailabilitySummaryService: {
            summarize: async request => Object.fromEntries(request.products.map(product => [product.productCode, { available: true, status: 'IN_STOCK' }]))
        },
        DefaultCommerceSearchRankingService: {
            rank: async (request, products) => {
                rankingRequests.push({ request, products });
                return products.slice().sort((left, right) => String(right.productCode).localeCompare(String(left.productCode)));
            }
        },
        DefaultDiscoveryConfigurationResolverService: {
            resolveIndexConfiguration: async request => {
                configurationRequests.push(request);
                return {
                    code: request.indexCode || 'agoraProductDiscoveryIndex',
                    indexName: 'productLocalized',
                    sourceMixCode: 'agoraProductDiscoverySourceMix',
                    fieldMappingCode: 'agoraProductDiscoveryFieldMapping',
                    queryProfileCode: 'agoraProductListingQuery',
                    facetProfileCode: 'agoraProductListingFacets',
                    rankingProfileCode: 'agoraProductRankingProfile'
                };
            }
        },
        DefaultProductSearchProjectionService: {
            doSearch: async request => {
                searchRequests.push(request);
                let rows = projections.filter(item => item.tenant === request.query.tenant &&
                item.storeCode === request.query.storeCode && item.locale === request.query.locale &&
                    item.status === request.query.status);
            if (request.query.productCode) rows = rows.filter(item => item.productCode === request.query.productCode);
            if (request.query['payload.categoryCodes']) rows = rows.filter(item => item.payload.categoryCodes.includes(request.query['payload.categoryCodes']));
            if (request.query['payload.classificationValues.domain']) rows = rows.filter(item => item.payload.classificationValues && item.payload.classificationValues.domain === request.query['payload.classificationValues.domain']);
            if (request.query.text) rows = rows.filter(item => discovery.textMatches(item, request.query.text));
                return { result: rows };
            },
            get: async request => searchIndexReceipt.read(savedProjections, request),
            save: async request => savedProjections.push(request),
            doSave: async request => searchIndexReceipt.save(indexedProjections, request),
            update: async () => searchIndexReceipt.withdraw(),
            doRefresh: async () => searchIndexReceipt.refresh(),
            doRemoveByQuery: async () => searchIndexReceipt.remove()
        },
        DefaultProductService: {
            get: async request => {
                productReadRequests.push(request);
                return { result: products.filter(item => item.tenant === request.query.tenant &&
                    item.status === request.query.status && (!request.query.catalogVersion || item.catalogVersion === request.query.catalogVersion)) };
            }
        },
        DefaultProductLocalizationService: {
            get: async request => {
                localizationReadRequests.push(request);
                return { result: localizations.filter(item => item.tenant === request.query.tenant &&
                    item.status === request.query.status && request.query.productCode.$in.includes(item.productCode)) };
            }
        },
        DefaultProductVariantService: {
            get: async request => {
                variantReadRequests.push(request);
                return { result: variants.filter(item => item.tenant === request.query.tenant &&
                    item.status === request.query.status && request.query.productCode.$in.includes(item.productCode)) };
            }
        }
    };
    global.NODICS = {
        getModels: () => ({
            ProductSearchProjectionModel: {
                find: query => {
                    let rows = projections.filter(item => Object.keys(query).every(key => {
                        let actual = key.split('.').reduce((value, segment) => value && value[segment], item);
                        if (Array.isArray(actual)) return actual.includes(query[key]);
                        return actual === query[key];
                    }));
                    return {
                        sort: function () { return this; },
                        skip: function (count) { rows = rows.slice(count); return this; },
                        limit: function (count) { rows = rows.slice(0, count); return this; },
                        lean: function () { return this; },
                        exec: async function () { return rows; }
                    };
                }
            }
        })
    };
    searchIndexReceipt.install();
    global.FACADE = {
        DefaultProductDiscoveryFacade: discoveryFacade,
        DefaultProductPublicationFacade: publicationFacade
    };
}

test.beforeEach(installGlobals);

test('Product exposes customer discovery/PDP routes and operator publication route with safe metadata', () => {
    assert.equal(routers.product.customer.list.secured, false);
    assert.equal(routers.product.customer.list.publicAccess, true);
    assert.equal(routers.product.customer.list.apiExposure, 'commerceCustomer');
    assert.equal(routers.product.customer.detail.key, '/products/:productCode');
    assert.equal(routers.product.operator.publishSearch.secured, true);
    assert.equal(routers.product.operator.publishSearch.permission, 'commerce.product.publish');
    assert.equal(routers.product.operator.publishSearch.apiExposure, 'commerceManagement');
    assert.equal(routers.product.operator.restoreSearch.secured, true);
    assert.equal(routers.product.operator.restoreSearch.permission, 'commerce.product.publish');
    assert.equal(routers.product.operator.restoreSearch.apiExposure, 'commercePublicationIngestion');
    assert.equal(routers.product.operator.restoreSearch.key, '/internal/products/publication/search/restore');
});

test('customer discovery lists Product cards with safe price and availability but no raw inventory or SKU leakage', async () => {
    let response = await discoveryController.list({
        tenant: 'default',
        entCode: 'default',
        httpRequest: { query: { storeCode: 'agoraApparelStore', locale: 'en', categoryCode: 'agoraWomen', domainCode: 'apparel', pageSize: '12' } }
    });

    assert.equal(response.data.products.length, 1);
    assert.equal(response.data.products[0].productCode, 'agoraLinenWrapDress');
    assert.equal(response.data.products[0].name, 'Linen Wrap Dress');
    assert.deepEqual(response.data.products[0].price, { currency: 'USD', unitAmount: '129.00' });
    assert.deepEqual(response.data.products[0].availability, { available: true, status: 'IN_STOCK' });
    assert.equal(response.data.products[0].media.primary.mediaCode, 'agora-owned-product-linen-wrap-dress-primary');
    assert.equal(response.data.products[0].media.primary.deliveryUrl, '/nodics/media/v0/content/agora-owned-product-linen-wrap-dress-primary');
    assert.equal(response.data.products[0].media.primary.altText, 'Linen wrap dress');
    assert.equal(response.data.products[0].image, undefined);
    assert.equal(response.data.products[0].price.priceRowCode, undefined);
    assert.equal(response.data.products[0].availability.warehouseCode, undefined);
    assert.equal(response.data.products[0].inventory, undefined);
    assert.equal(response.data.products[0].sku, undefined);
    assert.equal(response.data.products[0].variantSkuMap, undefined);
    assert.equal(searchRequests[0].indexName, 'productLocalized');
    assert.equal(configurationRequests[0].ownerType, 'PRODUCT');
    assert.equal(configurationRequests[0].authData.entCode, 'default');
    assert.equal(configurationRequests[0].authData.principalType, 'service');
    assert.equal(configurationRequests[0].authData.loginId, 'productDiscovery');
    assert.deepEqual(configurationRequests[0].authData.groups, ['serviceAccountUserGroup']);
    assert.equal(response.data.discovery.source, 'SEARCH_INDEX');
    assert.deepEqual(response.data.discovery.flow, ['DATA_FOLDER', 'COMMERCE_STAGED', 'COMMERCE_ONLINE', 'SEARCH_INDEX', 'STOREFRONT_API']);
    assert.equal(response.data.discovery.indexConfigurationCode, 'agoraProductDiscoveryIndex');
    assert.equal(response.data.discovery.sourceMixCode, 'agoraProductDiscoverySourceMix');
    assert.equal(response.data.discovery.fieldMappingCode, 'agoraProductDiscoveryFieldMapping');
    assert.equal(response.data.discovery.rankingProfileCode, 'agoraProductRankingProfile');
    assert.deepEqual(searchRequests[0].query, {
        tenant: 'default', storeCode: 'agoraApparelStore', locale: 'en', status: 'CURRENT',
        'payload.categoryCodes': 'agoraWomen', 'payload.classificationValues.domain': 'apparel'
    });
});

test('customer discovery maps storefront collection codes to indexed product category classifications', async () => {
    let response = await discoveryController.list({
        tenant: 'default',
        httpRequest: { query: { storeCode: 'agoraApparelStore', locale: 'en', collectionCode: 'agoraWomen', pageSize: '12' } }
    });

    assert.equal(response.data.products.length, 1);
    assert.equal(response.data.products[0].productCode, 'agoraLinenWrapDress');
    assert.deepEqual(searchRequests[0].query, {
        tenant: 'default', storeCode: 'agoraApparelStore', locale: 'en', status: 'CURRENT', 'payload.categoryCodes': 'agoraWomen'
    });
});

test('customer discovery fails open when secured Discovery configuration lookup is unavailable', async () => {
    global.SERVICE.DefaultDiscoveryConfigurationResolverService.resolveIndexConfiguration = async () => {
        throw new Error('Discovery index configuration is secured');
    };
    let response = await discoveryController.list({
        tenant: 'default',
        httpRequest: { query: { storeCode: 'agoraApparelStore', locale: 'en', categoryCode: 'agoraWomen', pageSize: '12' } }
    });

    assert.equal(response.data.products.length, 1);
    assert.equal(searchRequests[0].indexName, 'productLocalized');
    assert.equal(response.data.discovery.indexName, 'productLocalized');
    assert.equal(response.data.discovery.indexConfigurationCode, undefined);
});

test('customer discovery resolves default tenant for public storefront requests', async () => {
    let response = await discoveryController.list({
        httpRequest: { query: { storeCode: 'agoraApparelStore', locale: 'en', pageSize: '12' } }
    });

    assert.equal(response.data.tenant, 'default');
    assert.equal(searchRequests[0].query.tenant, 'default');
    assert.equal(searchRequests[0].query.storeCode, 'agoraApparelStore');
    assert.equal(searchRequests[0].query.locale, 'en');
});

test('customer discovery falls back to Product projection store when browse search index is empty', async () => {
    global.SERVICE.DefaultProductSearchProjectionService.doSearch = async request => {
        searchRequests.push(request);
        return { result: [] };
    };
    let response = await discoveryController.list({
        tenant: 'default',
        httpRequest: { query: { storeCode: 'agoraApparelStore', locale: 'en', categoryCode: 'agoraWomen', pageSize: '12' } }
    });

    assert.equal(response.data.products.length, 1);
    assert.equal(response.data.products[0].productCode, 'agoraLinenWrapDress');
    assert.equal(response.data.discovery.source, 'PROJECTION_STORE_FALLBACK');
});

test('customer discovery completes short search-adapter pages from Product projection store', async () => {
    global.SERVICE.DefaultProductSearchProjectionService.doSearch = async request => {
        searchRequests.push(request);
        return { result: [projections[0]] };
    };
    let response = await discoveryController.list({
        tenant: 'default',
        httpRequest: { query: { storeCode: 'agoraApparelStore', locale: 'en', pageSize: '2' } }
    });

    assert.equal(response.data.products.length, 2);
    assert.deepEqual(response.data.products.map(item => item.productCode).sort(), ['agoraLinenWrapDress', 'agoraOxfordShirt']);
    assert.equal(response.data.discovery.source, 'PROJECTION_STORE_FALLBACK');
});

test('customer discovery uses active nSearch registry before projection-store fallback', async () => {
    let pipelineRequests = [];
    global.SERVICE.DefaultProductSearchProjectionService.doSearch = async request => {
        searchRequests.push(request);
        return { result: [] };
    };
    global.SERVICE.DefaultPipelineService = {
        start: async (pipelineName, request) => {
            pipelineRequests.push({ pipelineName, request });
            return { result: [projections[0]] };
        }
    };
    global.NODICS.getSearchModel = (moduleName, tenant, indexName) => {
        assert.equal(moduleName, 'product');
        assert.equal(tenant, 'default');
        assert.equal(indexName, 'productLocalized');
        return { doSearch: async () => ({ result: [projections[0]] }) };
    };

    let response = await discoveryController.list({
        tenant: 'default',
        httpRequest: { query: { storeCode: 'agoraApparelStore', locale: 'en', categoryCode: 'agoraWomen', pageSize: '12' } }
    });

    assert.equal(response.data.products.length, 1);
    assert.equal(response.data.products[0].productCode, 'agoraLinenWrapDress');
    assert.equal(response.data.discovery.source, 'SEARCH_INDEX');
    assert.equal(pipelineRequests[0].pipelineName, 'doSearchModelInitializerPipeline');
    assert.equal(pipelineRequests[0].request.searchModel.doSearch instanceof Function, true);
});

test('customer discovery applies text search during projection-store fallback', async () => {
    global.SERVICE.DefaultProductSearchProjectionService.doSearch = async request => {
        searchRequests.push(request);
        return { result: [] };
    };
    let response = await discoveryController.list({
        tenant: 'default',
        httpRequest: { query: { storeCode: 'agoraApparelStore', locale: 'en', q: 'linen', pageSize: '12' } }
    });

    assert.deepEqual(response.data.products.map(item => item.productCode), ['agoraLinenWrapDress']);
    assert.equal(searchRequests[0].query.text, 'linen');
    assert.equal(response.data.discovery.source, 'PROJECTION_STORE_FALLBACK');
});

test('customer discovery text fallback scans beyond the requested first page before filtering', async () => {
    global.SERVICE.DefaultProductSearchProjectionService.doSearch = async request => {
        searchRequests.push(request);
        return { result: [] };
    };
    let response = await discoveryController.list({
        tenant: 'default',
        httpRequest: { query: { storeCode: 'agoraApparelStore', locale: 'en', q: 'coupon', pageSize: '2' } }
    });

    assert.deepEqual(response.data.products.map(item => item.productCode), ['agoraStylePass5Coupon']);
    assert.equal(response.data.discovery.source, 'PROJECTION_STORE_FALLBACK');
});

test('customer discovery finds coupon products by digital coupon projection metadata', async () => {
    let response = await discoveryController.list({
        tenant: 'default',
        httpRequest: { query: { storeCode: 'agoraApparelStore', locale: 'en', domainCode: 'apparel', q: 'coupon', pageSize: '12' } }
    });

    assert.deepEqual(response.data.products.map(item => item.productCode), ['agoraStylePass5Coupon']);
    assert.equal(response.data.products[0].name, 'Agora Style Pass 5 Percent Coupon');
    assert.equal(response.data.products[0].availability.status, 'IN_STOCK');
    assert.deepEqual(searchRequests[0].query, {
        tenant: 'default',
        storeCode: 'agoraApparelStore',
        locale: 'en',
        status: 'CURRENT',
        'payload.classificationValues.domain': 'apparel',
        text: 'coupon'
    });
});

test('customer discovery extracts nested nSearch Elasticsearch hits', () => {
    let rows = discovery.records({ result: { hits: { hits: [{ _source: projections[0] }] } } });
    assert.equal(rows.length, 1);
    assert.equal(rows[0].code, 'agoraLinenWrapDress|agoraApparelStore|en');
    rows = discovery.records({ result: { body: { hits: { hits: [{ _source: projections[1] }] } } } });
    assert.equal(rows.length, 1);
    assert.equal(rows[0].code, 'agoraOxfordShirt|agoraApparelStore|en');
    rows = discovery.records({ data: { result: { response: { body: { hits: { hits: [{ _source: projections[0] }] } } } } } });
    assert.equal(rows.length, 1);
    assert.equal(rows[0].code, 'agoraLinenWrapDress|agoraApparelStore|en');
});

test('customer discovery delegates customer-safe result ordering to Commerce Search when available', async () => {
    let response = await discoveryController.list({
        tenant: 'default',
        httpRequest: { query: { storeCode: 'agoraApparelStore', locale: 'en', pageSize: '12' } }
    });

    assert.deepEqual(response.data.products.map(item => item.productCode), ['agoraStylePass5Coupon', 'agoraOxfordShirt', 'agoraLinenWrapDress']);
    assert.equal(rankingRequests.length, 1);
    assert.equal(rankingRequests[0].request.storeCode, 'agoraApparelStore');
    assert.equal(rankingRequests[0].products[0].sku, undefined);
    assert.equal(rankingRequests[0].products[0].inventory, undefined);
});

test('customer PDP resolves one Product detail through Product search projection only', async () => {
    let response = await discoveryController.detail({
        tenant: 'default',
        httpRequest: { params: { productCode: 'agoraOxfordShirt' }, query: { storeCode: 'agoraApparelStore', locale: 'en' } }
    });

    assert.equal(response.data.product.productCode, 'agoraOxfordShirt');
    assert.equal(response.data.product.description, 'Oxford shirt');
    assert.equal(response.data.product.price, undefined);
    assert.equal(response.data.product.availability, undefined);
    assert.equal(response.data.product.inventory, undefined);
    assert.equal(response.data.product.sku, undefined);
    assert.equal(response.data.product.variantSkuMap, undefined);
    assert.equal(searchRequests[0].query.productCode, 'agoraOxfordShirt');
    assert.equal(response.data.discovery.source, 'SEARCH_INDEX');
    assert.equal(response.data.discovery.indexName, 'productLocalized');
});

test('public discovery fails closed when Store or locale context is absent', async () => {
    let originalConfig = global.CONFIG;
    global.CONFIG = { get: key => key === 'product' ? { discovery: {} } : key === 'defaultTenant' ? 'default' : undefined };
    try {
        await assert.rejects(() => discoveryController.list({
            httpRequest: { query: {} }
        }), /Tenant, Store, and locale are required/);
    } finally {
        global.CONFIG = originalConfig;
    }
});

test('operator publication orchestration reads persisted Product records and writes nSearch projections', async () => {
    let response = await publicationController.publishSearch({
        authData: { tenant: 'default', entCode: 'sampleEnterprise', loginId: 'operator-1' },
        correlationId: 'corr-publish-1',
        now: '2026-08-14T00:00:00.000Z',
        httpRequest: { body: { catalogVersion: 'agoraStaged', storeCode: 'agoraApparelStore' } }
    });

    assert.equal(response.data.requested, 2);
    assert.equal(response.data.published, 2);
    assert.equal(response.data.projectionCount, 4);
    assert.deepEqual(productReadRequests[0].searchOptions, { pageSize: 101, pageNumber: 1 });
    assert.deepEqual(localizationReadRequests[0].searchOptions, { pageSize: CONFIG.get('defaultPageSize'), pageNumber: 1, sort: { code: 1 } });
    assert.deepEqual(variantReadRequests[0].searchOptions, { pageSize: CONFIG.get('defaultPageSize'), pageNumber: 1, sort: { code: 1 } });
    assert.equal(savedProjections.length, 4);
    assert(savedProjections.every(item => item.model.enterpriseCode === 'sampleEnterprise'));
    assert.equal(indexedProjections.length, 4);
    assert(indexedProjections.every(item => item.moduleName === 'product'));
    assert(indexedProjections.every(item => item.indexName === 'productLocalized'));
    assert.deepEqual(new Set(indexedProjections.map(item => item.searchOptions.analyzer)), new Set(['arabic', 'standard']));
    assert(indexedProjections.every(item => item.model.payload.inventory === undefined));
    assert(indexedProjections.every(item => item.model.payload.sku === undefined));
    assert(indexedProjections.every(item => item.model.payload.variantSkuMap && Object.keys(item.model.payload.variantSkuMap).length === 1));
    assert(indexedProjections.every(item => item.model.payload.price && item.model.payload.price.currency === 'USD'));
    assert(indexedProjections.every(item => item.model.payload.availability && item.model.payload.availability.status === 'IN_STOCK'));
    assert.equal(response.data.projectionSnapshots, undefined);
});

test('operator publication can include projection snapshots only when requested for Online handoff', async () => {
    let response = await publicationController.publishSearch({
        authData: { tenant: 'default', loginId: 'operator-1' },
        correlationId: 'corr-publish-2',
        now: '2026-08-14T00:00:00.000Z',
        httpRequest: { body: { catalogVersion: 'agoraStaged', storeCode: 'agoraApparelStore', includeProjectionSnapshots: true } }
    });

    assert.equal(response.data.published, 2);
    assert.equal(response.data.projectionSnapshots.length, 2);
    assert.equal(response.data.projectionSnapshots[0].storeCode, 'agoraApparelStore');
    assert(response.data.projectionSnapshots.every(snapshot => Array.isArray(snapshot.projections)));
    assert.equal(response.data.projectionSnapshots.flatMap(snapshot => snapshot.projections).length, 4);
});

test('operator restoration ingests evidenced projections through Product search publication boundary', async () => {
    let response = await publicationController.restoreSearch({
        authData: { tenant: 'default', loginId: 'operator-1' },
        correlationId: 'corr-restore-1',
        now: '2026-08-15T00:00:00.000Z',
        httpRequest: {
            body: {
                storeCode: 'agoraApparelStore',
                projectionSnapshots: [
                    { productCode: 'agoraLinenWrapDress', storeCode: 'agoraApparelStore', projections: [projections[0]] },
                    { productCode: 'agoraOxfordShirt', storeCode: 'agoraApparelStore', projections: [projections[1]] }
                ]
            }
        }
    });

    assert.equal(response.data.restored, 2);
    assert.equal(response.data.projectionCount, 2);
    assert.equal(savedProjections.length, 2);
    assert.equal(indexedProjections.length, 2);
    assert(indexedProjections.every(item => item.moduleName === 'product'));
    assert(indexedProjections.every(item => item.indexName === 'productLocalized'));
    assert(indexedProjections.every(item => item.model.status === 'CURRENT'));
});

test('optional ranking records only a safe failure code while preserving configured behavior', async () => {
    const previous = { CONFIG: global.CONFIG, SERVICE: global.SERVICE };
    try {
        const warnings = [], products = [{ productCode: 'p' }];
        const owner = Object.assign(Object.create(discovery), { LOG: { warn: value => warnings.push(value) } });
        let failure = Object.assign(new Error('private provider detail'), { code: 'ERR_SRCH_00003' });
        let behavior = 'omit';
        global.SERVICE = { DefaultCommerceSearchRankingService: { rank: async () => { throw failure; } } };
        global.CONFIG = { get: () => ({ discovery: { rankingFailureBehavior: behavior } }) };
        assert.equal(await owner.rank({ authData: { loginId: 'private' } }, products), products);
        assert.deepEqual(warnings, ['Optional Product discovery ranking failed: ERR_SRCH_00003']);
        failure = new Error('private provider detail');
        behavior = 'error';
        await assert.rejects(owner.rank({}, products), error => error === failure);
        assert.equal(warnings[1], 'Optional Product discovery ranking failed: UNCLASSIFIED');
        assert.equal(JSON.stringify(warnings).includes('private'), false);
    } finally { global.CONFIG = previous.CONFIG; global.SERVICE = previous.SERVICE; }
});

test('the trusted Product tenant supplies storefront defaults, page bounds and every governed Media URL', t => {
    const previous = global.CONFIG;
    t.after(() => { global.CONFIG = previous; });
    const policy = structuredClone(properties.product);
    Object.assign(policy.discovery, { defaultStoreCode: 'dedicatedStore', defaultPageSize: 2, maximumPageSize: 3,
        mediaDeliveryBaseUrl: '/dedicated/content' });
    policy.localization.defaultLocale = 'fr';
    global.CONFIG = { get: (key, tenant) => key === 'product' ? (tenant === 'dedicated' ? policy : properties.product)
        : previous.get(key, tenant) };
    const request = discoveryFacade.applyContext({ authData: { tenant: 'dedicated' }, tenant: 'default',
        query: { tenant: 'other', pageSize: 100 } });
    assert.equal(request.tenant, 'dedicated');
    assert.equal(request.storeCode, 'dedicatedStore');
    assert.equal(request.locale, 'fr');
    assert.equal(discovery.searchOptions(request).pageSize, 3);
    const view = discovery.detailProjection({ payload: { media: { primary: 'front', secondary: 'back', gallery: ['side'] } } }, request.tenant);
    assert.equal(view.media.primary.deliveryUrl, '/dedicated/content/front');
    assert.equal(view.media.secondary.deliveryUrl, '/dedicated/content/back');
    assert.deepEqual(view.media.gallery.map(item => item.deliveryUrl), ['/dedicated/content/front', '/dedicated/content/side', '/dedicated/content/back']);
    const anonymous = discoveryFacade.applyContext({ query: { tenant: 'dedicated' } });
    assert.equal(anonymous.tenant, 'default');
    assert.equal(discovery.mediaDeliveryUrl('front', anonymous.tenant), '/nodics/media/v0/content/front');
});


test('catalogue publication loads complete scoped dependency pages and refuses unstable or incomplete totals', async t => {
    const previous = global.CONFIG;
    t.after(() => { global.CONFIG = previous; });
    const request = { tenant: 'dedicated', authData: { tenant: 'dedicated' } };
    global.CONFIG = { get: (key, tenant) => { assert.equal(tenant, request.tenant); assert.equal(key, 'defaultPageSize'); return 2; } };
    const rows = ['one', 'two', 'three'].map(code => ({ code, tenant: request.tenant, productCode: 'product', status: 'READY' }));
    const pages = [];
    const get = async input => {
        const { pageNumber, pageSize } = input.searchOptions;
        assert.equal(input.authData, request.authData);
        assert.deepEqual(input.query, { tenant: request.tenant, status: 'READY', productCode: { $in: ['product'] } });
        pages.push(pageNumber);
        return { result: rows.slice((pageNumber - 1) * pageSize, pageNumber * pageSize), count: rows.length };
    };
    assert.deepEqual(await orchestration.loadRelated(request, [{ code: 'product' }], { get }, 'READY'), rows);
    assert.deepEqual(pages, [1, 2]);
    for (const second of [{ result: [], count: 3 }, { result: [rows[0]], count: 3 },
        { result: [rows[2]], count: 4 }, { result: [{ ...rows[2], tenant: 'other' }], count: 3 }]) {
        await assert.rejects(orchestration.loadRelated(request, [{ code: 'product' }], {
            get: input => input.searchOptions.pageNumber === 1 ? get(input) : second }, 'READY'));
    }
});

test('legacy publication denies conflicting Enterprise aliases and unconfirmed owner records before writing', async () => {
    const request = { authData: { tenant: 'default', entCode: 'one', loginId: 'operator' }, enterpriseCode: 'other',
        httpRequest: { body: { storeCode: 'store' } } };
    await assert.rejects(publicationController.publishSearch(request), /scope differs/);
    assert.equal(productReadRequests.length, 0);
    const scoped = { ...request, enterpriseCode: 'one' };
    SERVICE.DefaultProductService.get = async () => ({ failed: true, result: products });
    await assert.rejects(publicationController.publishSearch(scoped), /not confirmed/);
    assert.equal(savedProjections.length, 0);
    assert.equal(indexedProjections.length, 0);
});

test('legacy Product search entry points require authenticated operator and matching routed tenant', async () => {
    for (const operation of ['publishSearch', 'restoreSearch']) {
        for (const request of [
            { tenant: 'default', actorId: 'operator' },
            { authData: { tenant: 'default' }, actorId: 'operator' },
            { tenant: 'different', authData: { tenant: 'default', loginId: 'operator' } },
            { enterpriseCode: 'different', authData: { tenant: 'default', entCode: 'owner', loginId: 'operator' } },
        ]) await assert.rejects(publicationController[operation](request), /Authenticated Product|scope differs/);
    }
    assert.equal(productReadRequests.length, 0);
    assert.equal(savedProjections.length, 0);
});

test('discovery binds a single Enterprise to the service reader and rejects inconsistent placement', () => {
    for (const request of [{ enterpriseCode: 'north' }, { entCode: 'north' }, { enterprise: { code: 'north' } },
        { authData: { entCode: 'north' } }, { authData: { enterpriseCode: 'north' } }]) {
        const scope = discovery.serviceAuthData({ tenant: 'shared', ...request });
        assert.equal(scope.entCode, 'north');
        assert.equal(scope.enterpriseCode, 'north');
        assert.equal(scope.tenant, 'shared');
    }
    assert.throws(() => discovery.serviceAuthData({ enterpriseCode: 'south', authData: { entCode: 'north' } }),
        /Conflicting Product discovery Enterprise/);
});
