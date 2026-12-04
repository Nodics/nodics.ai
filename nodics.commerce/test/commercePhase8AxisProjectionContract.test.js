/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.commerce/test/commercePhase8AxisProjectionContract.test
 * @description Checks the Commerce capabilities composed into Axis against the shared BackOffice metadata
 *   validator.
 * @layer test
 * @owner nodics.commerce
 * @override Extend the nodics.commerce test fixtures and expectations when this owner contract changes.
 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
'use strict';
const assert = require('node:assert/strict');
const backofficeContract = require('../../nodics.platform/modules/backoffice/src/service/contract/defaultBackofficeContractService');
global.SERVICE = global.SERVICE || {};
global.CONFIG = { get: key => require('../modules/baseCommerce/modules/product/config/properties')[key] };
SERVICE.DefaultBackofficeCapabilityDefinitionService = require('../../nodics.foundation/modules/nService/src/service/module/defaultBackofficeCapabilityDefinitionService');
const providers = [
    '../modules/baseCommerce/modules/store/src/service/defaultStoreBackofficeCapabilityService',
    '../modules/baseCommerce/modules/product/src/service/defaultProductBackofficeCapabilityService',
    '../modules/baseCommerce/modules/pricing/src/service/defaultPricingBackofficeCapabilityService',
    '../modules/baseCommerce/modules/tax/src/service/defaultTaxBackofficeCapabilityService',
    '../modules/baseCommerce/modules/promotion/src/service/defaultPromotionBackofficeCapabilityService',
    '../modules/checkout/modules/cart/src/service/defaultCartBackofficeCapabilityService',
    '../modules/checkout/modules/order/src/service/defaultOrderBackofficeCapabilityService',
    '../modules/payment/modules/paymentCore/src/service/defaultPaymentCoreBackofficeCapabilityService',
    '../modules/fulfillment/modules/fulfillmentCore/src/service/defaultFulfillmentCoreBackofficeCapabilityService'
].map(file => require(file).getCapability());
assert(providers.every(capability => backofficeContract.validateBackofficeMetadata(capability)), 'Every concrete Commerce provider must satisfy the live BackOffice contract');
assert.deepEqual(providers.map(capability => capability.navigation.length), [2, 13, 1, 1, 12, 1, 17, 12, 21]);
const navigation = providers.flatMap(capability => capability.navigation); assert.equal(navigation.length, 80);
const ids = new Set(navigation.map(item => item.id)); assert.equal(ids.size, navigation.length);
navigation.forEach(item => {
    assert(item.requiredPermissions.length > 0);
    if (item.backendWorkspace) {
        assert(['promotion.couponOffers', 'promotion.couponAcquisition', 'store.salesChannels'].includes(item.backendWorkspace.workspaceCode));
        assert(backofficeContract.validateBackendWorkspace(item.backendWorkspace));
    } else { assert(item.workbenchTarget.moduleName); assert(item.workbenchTarget.schemaName); }
    if (item.parentId) assert(ids.has(item.parentId), item.id + ' parent must exist');
});
const catalog = navigation.filter(item => item.id === 'catalog-and-products' || item.parentId === 'catalog-and-products');
assert(catalog.every(item => (item.lifecycleActions || []).every(action =>
    item.id === 'promotions-builder' ? action.ownerModule === 'promotion' :
        item.workbenchTarget?.moduleName === 'product' && action.ownerModule === 'product' && action.id === 'archiveProduct'
)), 'Catalog workspaces expose only their owning Promotion actions or the existing Product archive action');
assert(navigation.find(item => item.id === 'promotions-builder').lifecycleActions.some(action => action.handlerAction === 'createCouponBatch'));
assert(navigation.find(item => item.id === 'promotions-builder').lifecycleActions.some(action => action.handlerAction === 'analytics'));
const reversal = navigation.filter(item => ['order-cancellations', 'order-returns', 'order-refunds'].includes(item.id));
assert.equal(reversal.length, 3);
assert(reversal.every(item => item.lifecycleActions.every(action => action.ownerModule === 'order')));
assert.deepEqual(reversal.map(item => item.workbenchPresentation.fixedFilters[0].value), ['CANCELLATION', 'RETURN', 'REFUND']);
const disputes = navigation.find(item => item.id === 'order-disputes');
assert.equal(disputes.route, '/commerce/checkout/disputes');
assert.deepEqual(disputes.requiredPermissions, ['commerce.dispute.review']);
assert.deepEqual(disputes.workbenchTarget, { moduleName: 'order', schemaName: 'orderLifecycleRequest' });
assert.equal(disputes.featureState, 'ACTIVE');
assert.deepEqual(disputes.workbenchPresentation.fixedFilters.map(filter => [filter.field, filter.value]), [['requestType', 'DISPUTE']]);
assert(navigation.find(item => item.id === 'payment-reconciliation').workbenchTarget.moduleName === 'paymentCore');
assert(navigation.find(item => item.id === 'return-receipts').workbenchTarget.moduleName === 'fulfillmentCore');
const localizedProductWorkspaces = navigation.filter(item => ['product-localizations', 'category-localizations',
    'variant-localizations', 'product-search-locales'].includes(item.id));
assert.equal(localizedProductWorkspaces.length, 4);
assert(localizedProductWorkspaces.every(item => item.parentId === 'products' && item.workbenchTarget.moduleName === 'product'));
assert.deepEqual(localizedProductWorkspaces.map(item => item.workbenchTarget.schemaName), [
    'productLocalization', 'categoryLocalization', 'productVariantLocalization', 'productSearchProjection'
]);
console.log('Commerce Axis projection contract validated');
