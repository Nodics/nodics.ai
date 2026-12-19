/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

/**
 * @module promotion/test/promotionCustomerApiContract
 * @description Verifies customer promotion preview and apply contracts.
 * @layer test
 * @owner promotion
 * @override Extend the promotion test fixtures and expectations when this owner contract changes.
 */

const routers = require('../src/router/routers');
const controller = require('../src/controller/defaultPromotionController');
const facade = require('../src/facade/defaultPromotionFacade');
const service = require('../src/service/defaultPromotionOperationService');
const publicationService = require('../src/service/defaultPromotionPublicationService');
const backofficeCapability = require('../src/service/defaultPromotionBackofficeCapabilityService');
const simulation = require('../src/service/defaultPromotionSimulationService');
const decision = require('../src/service/defaultPromotionDecisionService');
const schemas = require('../src/schemas/schemas');
const exact = require('../../pricing/src/service/defaultExactAmountService');
const storeContext = require('../../store/src/service/defaultStoreContextService');

let promotionRequests;
let promotions;
let coupons;
let couponBatches;
let decisions;
let redemptions;
let budgetLedger;

function installGlobals() {
    global.CONFIG = { get: () => ({}) };
    promotionRequests = [];
    promotions = [
        {
            tenant: 'default',
            code: 'welcome10',
            status: 'ACTIVE',
            priority: 10,
            revision: 2,
            conditions: { minimumSubtotal: '100.00' },
            actions: { discountAmount: '10.00', reasonCode: 'WELCOME' },
        },
        {
            tenant: 'default',
            code: 'inactive',
            status: 'INACTIVE',
            priority: 99,
            revision: 1,
            actions: { discountAmount: '99.00' },
        },
    ];
    coupons = [];
    couponBatches = [];
    decisions = [];
    redemptions = [];
    budgetLedger = [];
    global.SERVICE = {
        DefaultStoreContextService: storeContext,
        DefaultPromotionOperationService: service,
        DefaultPromotionPublicationService: publicationService,
        DefaultBackofficeCapabilityDefinitionService: {
            capability: (value) => value,
            workbench: (value) => value,
            nativeWorkspace: (value) => require('../../../../../../nodics.foundation/modules/nService/src/service/module/defaultBackofficeCapabilityDefinitionService').nativeWorkspace(value),
        },
        DefaultPromotionSimulationService: simulation,
        DefaultPromotionDecisionService: decision,
        DefaultExactAmountService: exact,
        DefaultPromotionService: {
            get: async (request) => {
                promotionRequests.push(request);
                return {
                    code: 'SUC_FIND_00000',
                    result: promotions.filter(
                        (item) =>
                            item.tenant === request.query.tenant &&
                            (!request.query.enterpriseCode ||
                                item.enterpriseCode ===
                                    request.query.enterpriseCode) &&
                            (!request.query.status ||
                                item.status === request.query.status) &&
                            (!request.query.code ||
                                item.code === request.query.code),
                    ),
                };
            },
            save: async (request) => {
                promotions.push(request.model);
                return { result: request.model };
            },
            update: async (request) => {
                const index = promotions.findIndex(
                    (item) =>
                        item.code === request.query.code &&
                        item.tenant === request.query.tenant &&
                        (!request.query.enterpriseCode || item.enterpriseCode === request.query.enterpriseCode) &&
                        (!request.query.budgetAdmission || !Object.hasOwn(item, 'budgetAdmission')) &&
                        (request.query.revision === undefined || request.query.revision === item.revision) &&
                        (!request.query.status || request.query.status === item.status),
                );
                if (index >= 0) promotions[index] = request.model;
                if (!request.query.budgetAdmission && request.query.revision === undefined) return { result: request.model };
                return { code: 'SUC_UPD_00000', result: {
                    acknowledged: true, matchedCount: index >= 0 ? 1 : 0, modifiedCount: index >= 0 ? 1 : 0,
                } };
            },
        },
        DefaultCouponService: {
            get: async (request) => ({
                code: 'SUC_FIND_00000',
                result: coupons.filter(
                    (item) =>
                        item.tenant === request.query.tenant &&
                        (!request.query.enterpriseCode ||
                            item.enterpriseCode ===
                                request.query.enterpriseCode) &&
                        (!request.query.code ||
                            item.code === request.query.code) &&
                        (!request.query.promotionCode ||
                            item.promotionCode ===
                                request.query.promotionCode) &&
                        (!request.query.batchCode ||
                            item.batchCode === request.query.batchCode) &&
                        (!request.query.tokenHash ||
                            item.tokenHash === request.query.tokenHash) &&
                        (!request.query.idempotencyKey ||
                            item.idempotencyKey ===
                                request.query.idempotencyKey),
                ),
            }),
            save: async (request) => {
                coupons.push(request.model);
                return { result: request.model };
            },
            update: async (request) => {
                const index = coupons.findIndex(
                    (item) =>
                        item.code === request.query.code &&
                        item.tenant === request.query.tenant &&
                        (request.query.revision === undefined ||
                            item.revision === request.query.revision) &&
                        (!request.query.status ||
                            item.status === request.query.status),
                );
                if (index >= 0) {
                    coupons[index] = { ...coupons[index], ...(request.model.$set || request.model) };
                    for (const key of Object.keys(request.model.$unset || {})) delete coupons[index][key];
                }
                return {
                    code: 'SUC_UPD_00000',
                    result: {
                        acknowledged: true,
                        matchedCount: index >= 0 ? 1 : 0, modifiedCount: index >= 0 ? 1 : 0,
                    },
                };
            },
        },
        DefaultCouponBatchService: {
            save: async (request) => {
                couponBatches.push(request.model);
                return { result: request.model };
            },
            get: async (request) => ({
                code: 'SUC_FIND_00000',
                result: couponBatches.filter(
                    (item) =>
                        item.tenant === request.query.tenant &&
                        (!request.query.enterpriseCode ||
                            item.enterpriseCode ===
                                request.query.enterpriseCode) &&
                        (!request.query.code ||
                            item.code === request.query.code),
                ),
            }),
            update: async (request) => {
                const index = couponBatches.findIndex(
                    (item) =>
                        item.code === request.query.code &&
                        item.tenant === request.query.tenant,
                );
                if (index >= 0) couponBatches[index] = request.model;
                return { result: request.model };
            },
        },
        DefaultPromotionBudgetLedgerService: {
            save: async (request) => {
                budgetLedger.push(request.model);
                return { result: request.model };
            },
            get: async (request) => {
                const rows = budgetLedger.filter(
                    (item) =>
                        item.tenant === request.query.tenant &&
                        (!request.query.enterpriseCode || item.enterpriseCode === request.query.enterpriseCode) &&
                        (!request.query.promotionCode ||
                            item.promotionCode === request.query.promotionCode),
                );
                const limit = request.searchOptions?.pageSize || rows.length || 100;
                const skip = ((request.searchOptions?.pageNumber || 1) - 1) * limit;
                return { code: 'SUC_FIND_00000', count: rows.length, options: { limit, skip },
                    result: rows.slice(skip, skip + limit) };
            },
        },
        DefaultDiscountDecisionService: {
            save: async (request) => {
                decisions.push(request.model);
                return { result: request.model };
            },
        },
        DefaultPromotionRedemptionService: {
            save: async (request) => {
                redemptions.push(request.model);
                return { result: request.model };
            },
            get: async (request) => ({
                code: 'SUC_FIND_00000',
                result: redemptions.filter(
                    (item) =>
                        item.tenant === request.query.tenant &&
                        (!request.query.enterpriseCode || item.enterpriseCode === request.query.enterpriseCode) &&
                        (!request.query.promotionCode || item.promotionCode === request.query.promotionCode) &&
                        (!request.query.code ||
                            item.code === request.query.code),
                ),
            }),
            update: async (request) => {
                const index = redemptions.findIndex(
                    (item) =>
                        item.code === request.query.code &&
                        item.tenant === request.query.tenant,
                );
                if (index >= 0) redemptions[index] = request.model;
                return { result: request.model };
            },
        },
    };
    global.FACADE = { DefaultPromotionFacade: facade };
}

test.beforeEach(installGlobals);

function scopedPreview(t) {
    const previous = global.CONFIG;
    t.after(() => {
        if (previous === undefined) delete global.CONFIG;
        else global.CONFIG = previous;
    });
    const ownerProperties = require('../config/properties');
    global.CONFIG = {
        get: (key) => key === 'runtimeRole' ? { publication: 'OPERATIONAL' } : ownerProperties[key],
    };
    SERVICE.DefaultModuleService = { isLocalModuleActive: (name) => ['promotion', 'publish'].includes(name) };
    const delivery = require('../../../../../../nodics.foundation/modules/nPublish/src/service/defaultPublicationDeliverySelectionService');
    SERVICE.DefaultPublicationDeliverySelectionService = {
        ...delivery,
        read: async (tenant, moduleName) => {
            assert.equal(moduleName, 'promotion');
            if (tenant !== 'default') return null;
            return { status: 'ACTIVE', revision: 1, stores: [{ status: 'ACTIVE', storeCode: 'selectedStore',
                enterpriseCode: 'default', rootCodes: ['retainedPromotion'] }] };
        },
        confirmStore: async (scope, moduleName, entry) => {
            assert.equal(moduleName, 'promotion');
            assert.equal(scope.tenant, 'default');
            assert.equal(entry.storeCode, 'selectedStore');
            assert.equal(entry.enterpriseCode, 'default');
        },
    };
    const calls = [];
    global.SERVICE.DefaultPromotionPublicationService = Object.assign(
        {},
        publicationService,
        {
            readActivatedWithConsumption: async (request, rootCode) => {
                calls.push({ request, rootCode });
                return [
                    {
                        tenant: 'default',
                        code: rootCode,
                        status: 'ACTIVE',
                        priority: 1,
                        conditions: {},
                        actions: {
                            discountAmount: '3.00',
                            reasonCode: 'RETAINED',
                        },
                    },
                ];
            },
        },
    );
    return calls;
}

test('Public Promotion preview forwards validated selected Store to retained policy reader', async (t) => {
    const calls = scopedPreview(t);
    const authData = {
        tenant: 'default',
        entCode: 'default',
        loginId: 'customer-1',
        tokenType: 'access',
        userGroups: ['customerUserGroup'],
        groups: ['customerUserGroup'],
    };
    const originalAuth = structuredClone(authData);
    const request = {
        authData,
        httpRequest: {
            body: {
                storeCode: 'selectedStore',
                tenant: 'foreign',
                ownerId: 'foreign',
                subtotal: '129.00',
                currency: 'USD',
            },
        },
    };
    const result = await controller.preview(request);
    assert.equal(result.data.selected[0].code, 'retainedPromotion');
    assert.equal(calls.length, 1);
    assert.equal(calls[0].rootCode, 'retainedPromotion');
    assert.equal(calls[0].request.storeCode, 'selectedStore');
    assert.equal(calls[0].request.tenant, 'default');
    assert.equal(calls[0].request.ownerId, 'customer-1');
    assert.notEqual(calls[0].request.authData, authData);
    assert.equal(calls[0].request.enterpriseCode, 'default');
    assert.equal(calls[0].request.authData.enterpriseCode, 'default');
    assert.equal(calls[0].request.authData.tenant, 'default');
    assert.deepEqual(calls[0].request.authData.userGroups, [
        'serviceAccountUserGroup',
    ]);
    assert.deepEqual(calls[0].request.authData.groups, [
        'serviceAccountUserGroup',
    ]);
    assert.deepEqual(authData, originalAuth);
    assert.equal(request.storeCode, undefined);
    assert.equal(promotionRequests.length, 0);
    assert.equal(result.data.mutationPerformed, false);
    assert.equal(redemptions.length, 0);
    assert.equal(budgetLedger.length, 0);
});

test('Activated Promotion customer reads reject missing or conflicting scope before owner auth', async (t) => {
    const calls = scopedPreview(t);
    const original = service.serviceAuthData;
    let authCalls = 0;
    service.serviceAuthData = (request) => {
        authCalls++;
        return original.call(service, request);
    };
    t.after(() => {
        service.serviceAuthData = original;
    });
    const base = {
        tenant: 'default',
        storeCode: 'selectedStore',
        ownerId: 'customer-1',
        authData: {
            tenant: 'default',
            entCode: 'default',
            loginId: 'customer-1',
            userGroups: ['customerUserGroup'],
        },
    };
    for (const input of [
        { ...base, tenant: 'foreign' },
        { ...base, enterpriseCode: 'foreign' },
        { ...base, entCode: 'foreign' },
        { ...base, authData: { ...base.authData, enterpriseCode: 'foreign' } },
        { ...base, authData: { tenant: 'default', loginId: 'customer-1' } },
        { ...base, authData: { entCode: 'default', loginId: 'customer-1' } },
    ])
        await assert.rejects(
            service.preview(input),
            /Authenticated Promotion policy scope mismatch/,
        );
    assert.equal(authCalls, 0);
    assert.equal(calls.length, 0);
    assert.equal(promotionRequests.length, 0);
});

test('Adopted rollout preserves an explicit unselected Store and rejects a missing Store', async (t) => {
    const calls = scopedPreview(t);
    const preview = (storeCode) => controller.preview({
        authData: { tenant: 'default', loginId: 'customer-1' },
        httpRequest: { body: { storeCode, subtotal: '129.00', currency: 'USD' } },
    });
    assert.equal((await preview('anotherStore')).data.selected[0].code, 'welcome10');
    await assert.rejects(preview(undefined), /Publication delivery policy is unavailable/);
    assert.equal(calls.length, 0);
    assert.equal(promotionRequests.length, 1);
});

test('Public Promotion preview rejects malformed or conflicting Store before policy reads', async (t) => {
    const calls = scopedPreview(t);
    for (const body of [
        { storeCode: '' },
        { storeCode: ' selectedStore' },
        { storeCode: 7 },
    ]) {
        await assert.rejects(
            controller.preview({
                authData: { tenant: 'default', loginId: 'customer-1' },
                httpRequest: { body },
            }),
            /Store code/,
        );
    }
    await assert.rejects(
        controller.preview({
            storeCode: 'anotherStore',
            authData: { tenant: 'default', loginId: 'customer-1' },
            httpRequest: { body: { storeCode: 'selectedStore' } },
        }),
        /Store context does not match/,
    );
    await assert.rejects(
        controller.preview({
            authData: { tenant: 'default', loginId: 'customer-1' },
            httpRequest: {
                body: { storeCode: 'selectedStore' },
                query: { storeCode: 'anotherStore' },
            },
        }),
        /Store context does not match/,
    );
    assert.equal(calls.length, 0);
    assert.equal(promotionRequests.length, 0);
});

test('Promotion customer routes expose secured preview and apply permissions', () => {
    assert.equal(routers.promotion.customer.preview.key, '/promotions/preview');
    assert.equal(
        routers.promotion.customer.preview.controller,
        'DefaultPromotionController',
    );
    assert.equal(routers.promotion.customer.preview.operation, 'preview');
    assert.deepEqual(routers.promotion.customer.preview.authTokenTypes, [
        'access',
    ]);
    assert.deepEqual(routers.promotion.customer.preview.accessGroups, [
        'customerUserGroup',
    ]);
    assert.equal(
        routers.promotion.customer.preview.apiExposure,
        'commerceCustomer',
    );
    assert.equal(routers.promotion.customer.apply.method, 'POST');
    assert.equal(
        routers.promotion.customer.apply.permission,
        'commerce.promotion.own',
    );
    assert.equal(
        routers.promotion.internal.reverse.key,
        '/internal/promotions/redemptions/:redemptionCode/reverse',
    );
    assert.equal(
        routers.promotion.internal.reverse.controller,
        'DefaultPromotionController',
    );
    assert.equal(routers.promotion.internal.reverse.operation, 'reverse');
    assert.deepEqual(routers.promotion.internal.reverse.authTokenTypes, [
        'internal',
    ]);
    assert.deepEqual(routers.promotion.internal.reverse.accessGroups, [
        'serviceAccountUserGroup',
    ]);
    assert.equal(
        routers.promotion.internal.reverse.permission,
        'commerce.promotion.redeem',
    );
    assert.equal(
        routers.promotion.internal.restoreOperational.key,
        '/internal/promotions/publication/operational/restore',
    );
    assert.equal(
        routers.promotion.internal.restoreOperational.apiExposure,
        'commercePublicationIngestion',
    );
    assert.equal(
        routers.promotion.internal.restoreOperational.operation,
        'restoreOperational',
    );
    assert.equal(
        routers.promotion.backoffice.saveDraft.key,
        '/promotions/drafts',
    );
    assert.equal(
        routers.promotion.backoffice.saveDraft.permission,
        'commerce.promotion.draft.write',
    );
    assert.equal(
        routers.promotion.backoffice.approve.permission,
        'commerce.promotion.approve',
    );
    assert.equal(
        routers.promotion.backoffice.createCouponBatch.key,
        '/promotions/:promotionCode/coupon-batches',
    );
    assert.equal(
        routers.promotion.backoffice.reserveCouponBatch.key,
        '/promotions/coupon-batches/:batchCode/reserve',
    );
    assert.equal(routers.promotion.backoffice.budgetLedger.method, 'GET');
    assert.equal(
        routers.promotion.backoffice.analytics.apiExposure,
        'commerceManagement',
    );
});

test('Promotion schemas expose explicit enterprise association references', () => {
    ['promotion', 'couponBatch', 'coupon', 'promotionRedemption'].forEach(
        (schemaName) => {
            const schema = schemas.promotion[schemaName];
            const definition = schema.definition;
            assert.equal(definition.enterpriseRef.type, 'object');
            assert.equal(definition.issuerEnterpriseRef.type, 'object');
            assert.equal(definition.vendorEnterpriseRef.type, 'object');
            assert.equal(definition.enterpriseCode.required, false);
            [
                'enterpriseRef',
                'issuerEnterpriseRef',
                'vendorEnterpriseRef',
            ].forEach((fieldName) => {
                assert.deepEqual(schema.refSchema[fieldName], {
                    enabled: true,
                    moduleName: 'profile',
                    schemaName: 'enterprise',
                    type: 'one',
                    propertyName: 'code',
                });
            });
        },
    );
});

test('Promotion publication transport rejects without changing rules coupons or budgets', async () => {
    global.CLASSES = {
        NodicsError: class extends Error {
            constructor(code, message) {
                super(message);
                this.code = code;
            }
        },
    };
    const before = structuredClone({
        promotions,
        coupons,
        couponBatches,
        budgetLedger,
    });
    await assert.rejects(
        controller.restoreOperational({
            enterpriseCode: 'enterprise-a',
            authData: {
                tenant: 'default',
                enterpriseCode: 'enterprise-a',
                principalId: 'operator-1',
                principalType: 'human',
                tokenType: 'access',
            },
            httpRequest: {
                body: {
                    promotions: [
                        {
                            tenant: 'default',
                            code: 'market5',
                            budget: { limit: '100.00', spent: '0.00' },
                        },
                    ],
                    couponBatches: [
                        {
                            tenant: 'default',
                            code: 'market5-batch',
                            issuedCount: 1,
                        },
                    ],
                    coupons: [
                        {
                            tenant: 'default',
                            code: 'market5-row',
                            usedCount: 0,
                        },
                    ],
                },
            },
        }),
        /qualified immutable migration/,
    );
    assert.deepEqual(
        { promotions, coupons, couponBatches, budgetLedger },
        before,
    );
});

test('Promotion BackOffice capability exposes builder lifecycle coupon budget and analytics routes', () => {
    const capability = backofficeCapability.getCapability();
    const authoring = capability.navigation.find(item => item.id === 'coupon-offer-authoring');
    assert.equal(authoring.backendWorkspace.workspaceCode, 'promotion.couponOffers');
    assert.equal(authoring.backendWorkspace.ownerSelector.publicationRole, 'STAGED');
    assert.deepEqual(authoring.requiredPermissions, ['commerce.promotion.read']);
    const reporting = capability.navigation.find(item => item.id === 'coupon-acquisition-reporting');
    assert.equal(reporting.backendWorkspace.workspaceCode, 'promotion.couponAcquisition');
    assert.deepEqual(reporting.backendWorkspace.ownerSelector, { runtimeRoleCode: 'COMMERCE', publicationRole: 'OPERATIONAL' });
    const builder = capability.navigation.find(
        (item) => item.id === 'promotions-builder',
    );
    const field = (name) => builder.lifecycleActions.flatMap(item => item.inputFields || []).find(item => item.name === name);
    assert.equal(field('conflictCheck').defaultValue, 'NOT_RUN');
    assert.equal(field('checklist').defaultValue, undefined);
    const action = (code) =>
        builder.lifecycleActions.find((item) => item.handlerAction === code);

    assert.equal(builder.route, '/commerce/promotions');
    assert.equal(builder.permission, 'commerce.promotion.read');
    assert.equal(builder.moduleName, 'promotion');
    assert.equal(builder.schemaName, 'promotion');
    assert.equal(action('saveDraft'), undefined, 'Draft edits use the owner descriptor create/update transport');
    assert.equal(
        action('approvePromotion').permission,
        'commerce.promotion.approve',
    );
    assert.equal(
        action('approvePromotion').inputFields.some(
            (field) => field.name === 'checklist' && field.type === 'JSON',
        ),
        true,
    );
    assert.equal(
        action('createCouponBatch').operationRoute,
        '/promotions/:promotionCode/coupon-batches',
    );
    assert.equal(
        action('createCouponBatch').inputFields.some(
            (field) => field.name === 'couponCodes' && field.type === 'JSON',
        ),
        true,
    );
    assert.equal(action('budgetLedger').intent, 'VALIDATE');
    assert.equal(action('budgetLedger').httpMethod, 'GET');
    assert.equal(action('analytics').permission, 'commerce.promotion.read');
    assert.equal(action('analytics').httpMethod, 'GET');
});

test('Promotion preview returns eligibility without redemption mutation', async () => {
    const result = await controller.preview({
        authData: { tenant: 'default', loginId: 'customer-1' },
        httpRequest: {
            body: {
                cartCode: 'cart1',
                subtotal: '129.00',
                productCodes: ['agoraLinenWrapDress'],
                currency: 'USD',
            },
        },
    });

    assert.equal(result.status, 200);
    assert.equal(result.data.mutationPerformed, false);
    assert.equal(result.data.redemptionStateMutation, 'NONE');
    assert.equal(result.data.selected[0].code, 'welcome10');
    assert.equal(promotionRequests[0].query.status, 'ACTIVE');
    assert.deepEqual(promotionRequests[0].authData.userGroups, [
        'serviceAccountUserGroup',
    ]);
    assert.deepEqual(promotionRequests[0].authData.groups, [
        'serviceAccountUserGroup',
    ]);
    assert.equal(
        facade.applyContext({
            authData: { tenant: 'default', loginId: 'customer-1' },
        }).ownerId,
        'customer-1',
    );
});

test('Promotion apply produces bounded decision evidence and persists redemption state', async () => {
    const result = await controller.apply({
        authData: { tenant: 'default', principalId: 'customer-1' },
        httpRequest: {
            body: {
                cartCode: 'cart1',
                subtotal: '129.00',
                productCodes: ['agoraLinenWrapDress'],
                currency: 'USD',
            },
        },
    });

    assert.equal(result.data.applied, true);
    assert.equal(result.data.decisions.length, 1);
    assert.equal(result.data.decisions[0].promotionCode, 'welcome10');
    assert.equal(result.data.decisions[0].discountAmount, '10');
    assert.equal(result.data.redemption.status, 'APPLIED');
    assert.equal(result.data.redemptionStateMutation, 'COMMITTED');
    assert.equal(decisions.length, 1);
    assert.equal(redemptions.length, 1);
});

test('Promotion apply consumes coupon and budget state with idempotency evidence', async () => {
    promotions = [
        {
            tenant: 'default',
            code: 'coupon10',
            status: 'ACTIVE',
            priority: 20,
            revision: 1,
            budget: { limit: '25.00', spent: '5.00' },
            conditions: { minimumSubtotal: '100.00' },
            actions: { discountAmount: '10.00', reasonCode: 'COUPON10' },
        },
    ];
    coupons = [
        {
            code: 'coupon-row-1',
            tenant: 'default',
            promotionCode: 'coupon10',
            tokenHash: service.hashToken('default', 'SAVE10'),
            status: 'ACTIVE',
            maxUses: 2,
            usedCount: 0,
            revision: 0,
        },
    ];

    const result = await controller.apply({
        authData: { tenant: 'default', principalId: 'customer-1' },
        httpRequest: {
            body: {
                cartCode: 'cart1',
                orderCode: 'order-1',
                subtotal: '129.00',
                productCodes: ['agoraLinenWrapDress'],
                currency: 'USD',
                couponCode: 'SAVE10',
                idempotencyKey: 'idem-1',
            },
        },
    });

    assert.equal(result.data.applied, true);
    assert.equal(result.data.redemption.couponCode, 'coupon-row-1');
    assert.equal(result.data.redemption.cartCode, 'cart1');
    assert.equal(result.data.redemption.orderCode, 'order-1');
    assert.equal(result.data.redemption.idempotencyKey, 'idem-1');
    assert.equal(coupons[0].usedCount, 1);
    assert.equal(coupons[0].status, 'ACTIVE');
    assert.equal(promotions[0].budget.spent, '15');
    assert.equal(budgetLedger.length, 1);
    assert.equal(budgetLedger[0].mutationType, 'COMMIT');
    assert.equal(budgetLedger[0].beforeSpent, '5');
    assert.equal(budgetLedger[0].afterSpent, '15');
});

test('Promotion apply selects the eligible promotion bound to the supplied coupon', async () => {
    promotions = [
        {
            tenant: 'default',
            code: 'automatic20',
            status: 'ACTIVE',
            priority: 50,
            revision: 1,
            conditions: { minimumSubtotal: '100.00' },
            actions: { discountAmount: '20.00', reasonCode: 'AUTO20' },
        },
        {
            tenant: 'default',
            code: 'coupon10',
            status: 'ACTIVE',
            priority: 20,
            revision: 1,
            conditions: { minimumSubtotal: '100.00', couponRequired: true },
            actions: { discountAmount: '10.00', reasonCode: 'COUPON10' },
        },
    ];
    coupons = [
        {
            code: 'coupon-row-1',
            tenant: 'default',
            promotionCode: 'coupon10',
            tokenHash: service.hashToken('default', 'SAVE10'),
            status: 'ACTIVE',
            maxUses: 1,
            usedCount: 0,
            revision: 0,
        },
    ];

    const result = await controller.apply({
        authData: { tenant: 'default', principalId: 'customer-1' },
        httpRequest: {
            body: {
                cartCode: 'cart1',
                subtotal: '129.00',
                productCodes: ['agoraLinenWrapDress'],
                currency: 'USD',
                couponCode: 'SAVE10',
                idempotencyKey: 'coupon-idem-1',
            },
        },
    });

    assert.equal(result.data.applied, true);
    assert.equal(result.data.decisions[0].promotionCode, 'coupon10');
    assert.equal(result.data.redemption.couponCode, 'coupon-row-1');
    assert.equal(coupons[0].status, 'REDEEMED');
    assert.equal(coupons[0].usedCount, 1);
});

test('Promotion apply rejects unsold marketplace coupon code when customer ownership is required', async () => {
    promotions = [
        {
            tenant: 'default',
            code: 'coupon10',
            status: 'ACTIVE',
            priority: 20,
            revision: 1,
            conditions: {
                minimumSubtotal: '100.00',
                couponRequired: true,
                customerOwnsCouponCode: true,
            },
            actions: { discountAmount: '10.00', reasonCode: 'COUPON10' },
        },
    ];
    coupons = [
        {
            code: 'coupon-row-1',
            tenant: 'default',
            promotionCode: 'coupon10',
            tokenHash: service.hashToken('default', 'SAVE10'),
            status: 'ACTIVE',
            maxUses: 1,
            usedCount: 0,
            revision: 0,
        },
    ];

    await assert.rejects(
        () =>
            controller.apply({
                authData: { tenant: 'default', principalId: 'customer-1' },
                httpRequest: {
                    body: {
                        cartCode: 'cart1',
                        subtotal: '129.00',
                        productCodes: ['agoraLinenWrapDress'],
                        currency: 'USD',
                        couponCode: 'SAVE10',
                        idempotencyKey: 'coupon-idem-1',
                    },
                },
            }),
        /Coupon is invalid for eligible promotions/,
    );
});

test('Promotion quote returns coupon-bound discount without redemption mutation', async () => {
    promotions = [
        {
            tenant: 'default',
            code: 'coupon10',
            status: 'ACTIVE',
            priority: 20,
            revision: 1,
            conditions: { minimumSubtotal: '100.00', couponRequired: true },
            actions: { discountAmount: '10.00', reasonCode: 'COUPON10' },
        },
    ];
    coupons = [
        {
            code: 'coupon-row-1',
            tenant: 'default',
            promotionCode: 'coupon10',
            tokenHash: service.hashToken('default', 'SAVE10'),
            status: 'ACTIVE',
            maxUses: 1,
            usedCount: 0,
            revision: 0,
        },
    ];

    const result = await service.quote({
        tenant: 'default',
        ownerId: 'customer-1',
        cartCode: 'cart1',
        subtotal: '129.00',
        productCodes: ['agoraLinenWrapDress'],
        currency: 'USD',
        couponCode: 'SAVE10',
        correlationId: 'quote-1',
    });

    assert.equal(result.promotionCode, 'coupon10');
    assert.equal(result.discountAmount, '10');
    assert.equal(result.couponCode, 'coupon-row-1');
    assert.equal(result.mutationPerformed, false);
    assert.equal(coupons[0].status, 'ACTIVE');
    assert.equal(coupons[0].usedCount, 0);
    assert.equal(redemptions.length, 0);
});

test('Promotion quote resolves percentage coupon amount from cart subtotal', async () => {
    promotions = [
        {
            tenant: 'default',
            code: 'coupon5Percent',
            status: 'ACTIVE',
            priority: 20,
            revision: 1,
            conditions: { minimumSubtotal: '100.00', couponRequired: true },
            actions: {
                discountType: 'PERCENT',
                discountValue: '5',
                reasonCode: 'COUPON5',
            },
        },
    ];
    coupons = [
        {
            code: 'coupon-row-1',
            tenant: 'default',
            promotionCode: 'coupon5Percent',
            tokenHash: service.hashToken('default', 'SAVE5'),
            status: 'ACTIVE',
            maxUses: 1,
            usedCount: 0,
            revision: 0,
        },
    ];

    const result = await service.quote({
        tenant: 'default',
        ownerId: 'customer-1',
        cartCode: 'cart1',
        subtotal: '129.00',
        productCodes: ['agoraLinenWrapDress'],
        currency: 'USD',
        couponCode: 'SAVE5',
        correlationId: 'quote-percent-1',
    });

    assert.equal(result.promotionCode, 'coupon5Percent');
    assert.equal(result.discountAmount, '6.45');
    assert.equal(result.couponCode, 'coupon-row-1');
    assert.equal(result.mutationPerformed, false);
    assert.equal(coupons[0].usedCount, 0);
});

test('Promotion coupon batch operations generate reserve and release coupon rows', async () => {
    const created = await service.createCouponBatch({
        tenant: 'default',
        ownerId: 'operator-1',
        payload: {
            promotionCode: 'welcome10',
            batchCode: 'welcome10-batch-1',
            couponCodes: ['SAVE10', 'SAVE11'],
            maxUses: 1,
            sourceReference: 'axis-import-1',
        },
        authData: { principalId: 'operator-1' },
        idempotencyKey: 'batch-idem-1',
    });
    const reserved = await service.setCouponBatchReservation(
        {
            tenant: 'default',
            payload: {
                batchCode: 'welcome10-batch-1',
                reservedFor: 'campaign-1',
            },
            authData: { principalId: 'operator-1' },
        },
        'RESERVED',
    );

    assert.equal(created.batch.status, 'GENERATED');
    assert.equal(created.coupons.length, 2);
    assert.equal(coupons[0].batchCode, 'welcome10-batch-1');
    assert.equal(couponBatches[0].issuedCount, 2);
    assert.equal(reserved.batch.status, 'RESERVED');
    assert.equal(couponBatches[0].reservedCount, 2);
    assert(coupons.every((coupon) => coupon.status === 'RESERVED'));
    const released = await service.setCouponBatchReservation(
        {
            tenant: 'default',
            payload: { batchCode: 'welcome10-batch-1' },
            authData: { principalId: 'operator-1' },
        },
        'ACTIVE',
    );
    assert.equal(released.batch.status, 'RELEASED');
    assert(coupons.every((coupon) => coupon.status === 'ACTIVE'));
});

test('Promotion coupon batch generation supports count-based enterprise-owned code pools', async () => {
    const created = await service.createCouponBatch({
        tenant: 'default',
        enterpriseCode: 'enterpriseX',
        ownerId: 'operator-1',
        payload: {
            promotionCode: 'coupon5',
            batchCode: 'coupon5-batch-100',
            quantity: 100,
            prefix: 'AGORA5',
            seed: 'enterprise-x-style-pass',
        },
        authData: { principalId: 'operator-1' },
        idempotencyKey: 'batch-100-idem',
    });

    assert.equal(created.batch.enterpriseCode, 'enterpriseX');
    assert.equal(created.batch.issuerEnterpriseRef.code, 'enterpriseX');
    assert.equal(created.batch.vendorEnterpriseRef.code, 'enterpriseX');
    assert.equal(created.batch.issuedCount, 100);
    assert.equal(created.coupons.length, 100);
    assert.equal(created.coupons[0].enterpriseCode, 'enterpriseX');
    assert.equal(created.coupons[0].issuerEnterpriseRef.code, 'enterpriseX');
    assert.equal(created.coupons[0].vendorEnterpriseRef.code, 'enterpriseX');
    assert.match(created.coupons[0].tokenHash, /^[a-f0-9]{64}$/);
    assert.equal(
        JSON.stringify(created.coupons).includes('AGORA5-00001'),
        false,
    );
});

test('Promotion owns coupon-code marketplace sale claim redeem and release lifecycle', async () => {
    promotions.push({
        tenant: 'default',
        code: 'coupon10',
        status: 'ACTIVE',
        revision: 1,
    });
    coupons = [
        {
            code: 'coupon-row-1',
            tenant: 'default',
            promotionCode: 'coupon10',
            batchCode: 'batch-1',
            tokenHash: service.hashToken('default', 'SAVE10-1'),
            status: 'ACTIVE',
            maxUses: 1,
            usedCount: 0,
            revision: 0,
        },
        {
            code: 'coupon-row-2',
            tenant: 'default',
            promotionCode: 'coupon10',
            batchCode: 'batch-1',
            tokenHash: service.hashToken('default', 'SAVE10-2'),
            status: 'ACTIVE',
            maxUses: 1,
            usedCount: 0,
            revision: 0,
        },
    ];

    const availability = await service.couponPoolAvailability({
        tenant: 'default',
        payload: { batchCode: 'batch-1', quantity: '2' },
    });
    const reserved = await service.reserveCouponCodeForCheckout({
        tenant: 'default',
        ownerId: 'customer-1',
        idempotencyKey: 'checkout-1:digital:entry-1:0',
        payload: {
            batchCode: 'batch-1',
            orderCode: 'order-1',
            cartCode: 'cart-1',
            entryCode: 'entry-1',
            productCode: 'coupon-product',
            sku: 'COUPON-SKU',
        },
    });
    const sameReservation = await service.reserveCouponCodeForCheckout({
        tenant: 'default',
        ownerId: 'customer-1',
        idempotencyKey: 'checkout-1:digital:entry-1:0',
        payload: {
            batchCode: 'batch-1',
            orderCode: 'order-1',
            cartCode: 'cart-1',
            entryCode: 'entry-1',
            productCode: 'coupon-product',
            sku: 'COUPON-SKU',
        },
    });
    const sold = await service.confirmCouponCodeSale({
        tenant: 'default',
        ownerId: 'customer-1',
        idempotencyKey: 'checkout-1:digital:entry-1:0',
        payload: { couponCode: reserved.code, orderCode: 'order-1' },
    });
    const delivered = await service.deliverCouponCodeSale({
        tenant: 'default',
        ownerId: 'customer-1',
        idempotencyKey: 'checkout-1:digital:entry-1:0',
        payload: { couponCode: reserved.code, orderCode: 'order-1' },
    });
    const claimed = await service.claimPurchasedCouponCode({
        tenant: 'default',
        ownerId: 'customer-1',
        payload: { couponCode: reserved.code },
    });
    const redeemed = await service.redeemClaimedCouponCode({
        tenant: 'default',
        ownerId: 'customer-1',
        payload: { couponCode: reserved.code },
    });

    assert.equal(availability.available, true);
    assert.equal(availability.availableQuantity, '2');
    assert.equal(reserved.code, 'coupon-row-1');
    assert.equal(sameReservation.code, reserved.code);
    assert.equal(reserved.status, 'RESERVED');
    assert.equal(reserved.reservedFor, 'customer-1');
    assert.equal(reserved.orderCode, 'order-1');
    assert.equal(sold.status, 'SOLD');
    assert.equal(sold.soldTo, 'customer-1');
    assert.equal(delivered.status, 'DELIVERED');
    assert.equal(delivered.benefitStatus, 'UNCLAIMED');
    assert.equal(claimed.status, 'CLAIMED');
    assert.equal(claimed.benefitStatus, 'CLAIMED');
    assert.equal(redeemed.status, 'REDEEMED');
    assert.equal(redeemed.benefitStatus, 'REDEEMED');

    const second = await service.reserveCouponCodeForCheckout({
        tenant: 'default',
        ownerId: 'customer-2',
        idempotencyKey: 'checkout-2:digital:entry-1:0',
        payload: { batchCode: 'batch-1', orderCode: 'order-2' },
    });
    await assert.rejects(
        () =>
            service.releaseCouponCodeReservation({
                tenant: 'default',
                ownerId: 'customer-3',
                payload: { couponCode: second.code },
            }),
        /another customer/,
    );
    const released = await service.releaseCouponCodeReservation({
        tenant: 'default',
        ownerId: 'customer-2',
        idempotencyKey: 'checkout-2:digital:entry-1:0',
        payload: { couponCode: second.code, orderCode: 'order-2' },
    });
    assert.equal(second.status, 'RESERVED');
    assert.equal(released.status, 'ACTIVE');
    assert.equal(released.reservedFor, undefined);
});

test('Promotion coupon reservation rejects an unconfirmed optimistic update', async () => {
    promotions.push({ tenant: 'default', code: 'coupon10', status: 'ACTIVE',
        actions: { discountType: 'FIXED', discountAmount: '10.00' } });
    coupons = [
        {
            code: 'coupon-row-1',
            tenant: 'default',
            promotionCode: 'coupon10',
            batchCode: 'batch-1',
            tokenHash: service.hashToken('default', 'SAVE10-1'),
            status: 'ACTIVE',
            maxUses: 1,
            usedCount: 0,
            revision: 0,
        },
    ];
    SERVICE.DefaultCouponService.update = async () => ({ result: undefined });

    await assert.rejects(
        () =>
            service.reserveCouponCodeForCheckout({
                tenant: 'default',
                ownerId: 'customer-1',
                idempotencyKey: 'checkout-1:digital:entry-1:0',
                payload: {
                    batchCode: 'batch-1',
                    orderCode: 'order-1',
                    cartCode: 'cart-1',
                    entryCode: 'entry-1',
                    productCode: 'coupon-product',
                    sku: 'COUPON-SKU',
                },
            }),
        /lost its revision/,
    );
});

test('Promotion coupon reservation returns concrete fallback model when generated update returns metadata', async () => {
    promotions.push({ tenant: 'default', code: 'coupon10', status: 'ACTIVE',
        actions: { discountType: 'FIXED', discountAmount: '10.00' } });
    coupons = [
        {
            code: 'coupon-row-1',
            tenant: 'default',
            promotionCode: 'coupon10',
            batchCode: 'batch-1',
            tokenHash: service.hashToken('default', 'SAVE10-1'),
            status: 'ACTIVE',
            maxUses: 1,
            usedCount: 0,
            revision: 0,
        },
    ];
    SERVICE.DefaultCouponService.update = async (request) => {
        coupons[0] = request.model;
        return {
            code: 'SUC_UPD_00000',
            result: { acknowledged: true, matchedCount: 1, modifiedCount: 1 },
        };
    };

    const reserved = await service.reserveCouponCodeForCheckout({
        tenant: 'default',
        ownerId: 'customer-1',
        idempotencyKey: 'checkout-1:digital:entry-1:0',
        payload: {
            batchCode: 'batch-1',
            orderCode: 'order-1',
            cartCode: 'cart-1',
            entryCode: 'entry-1',
            productCode: 'coupon-product',
            sku: 'COUPON-SKU',
        },
    });

    assert.equal(reserved.code, 'coupon-row-1');
    assert.equal(reserved.status, 'RESERVED');
    assert.equal(coupons[0].status, 'RESERVED');
});

test('Promotion coupon pool reservation is scoped by enterpriseCode inside a shared tenant', async () => {
    promotions.push({ tenant: 'default', enterpriseCode: 'enterpriseX', code: 'coupon10', status: 'ACTIVE',
        actions: { discountType: 'FIXED', discountAmount: '10.00' } });
    coupons = [
        {
            code: 'coupon-enterprise-x',
            tenant: 'default',
            enterpriseCode: 'enterpriseX',
            promotionCode: 'coupon10',
            batchCode: 'shared-batch',
            tokenHash: service.hashToken('default', 'SAVE-X'),
            status: 'ACTIVE',
            maxUses: 1,
            usedCount: 0,
            revision: 0,
        },
        {
            code: 'coupon-enterprise-y',
            tenant: 'default',
            enterpriseCode: 'enterpriseY',
            promotionCode: 'coupon10',
            batchCode: 'shared-batch',
            tokenHash: service.hashToken('default', 'SAVE-Y'),
            status: 'ACTIVE',
            maxUses: 1,
            usedCount: 0,
            revision: 0,
        },
    ];

    const reserved = await service.reserveCouponCodeForCheckout({
        tenant: 'default',
        enterpriseCode: 'enterpriseX',
        ownerId: 'customer-1',
        idempotencyKey: 'enterprise-x-checkout',
        payload: { batchCode: 'shared-batch', orderCode: 'order-x' },
    });

    assert.equal(reserved.code, 'coupon-enterprise-x');
    assert.equal(reserved.enterpriseCode, 'enterpriseX');
    assert.equal(
        coupons.find((coupon) => coupon.code === 'coupon-enterprise-y').status,
        'ACTIVE',
    );
});

test('operational scheduling rejects invalid requested windows without changing approved policy', async () => {
    SERVICE.DefaultSecuredRequestPipelineService = require('../../../../../../nodics.foundation/modules/nRouter/src/service/request/defaultSecuredRequestPipelineService');
    for (const body of [
        { validFrom: '' }, { validFrom: null }, { validFrom: 0 }, { validFrom: {} },
        { validFrom: 'not-a-date' }, { validFrom: '2099-02-30T00:00:00.000Z' },
        { validTo: 'invalid' }, { validTo: '2000-01-01T00:00:00.000Z' },
        { validFrom: '2099-03-01T00:00:00.000Z', validTo: '2099-02-01T00:00:00.000Z' },
    ]) {
        promotions = [{ code: 'schedule-window', tenant: 'default', enterpriseCode: 'issuer',
            status: 'APPROVED', active: false, revision: 2 }];
        const before = structuredClone(promotions);
        await assert.rejects(() => controller.schedulePromotion({
            authData: { tenant: 'default', entCode: 'issuer', principalId: 'checker', principalType: 'human', tokenType: 'access' },
            httpRequest: { params: { promotionCode: 'schedule-window' }, body },
        }));
        assert.deepEqual(promotions, before);
    }
});

test('Advanced Promotion Builder workflow approves schedules coupons and analytics independently of ordinary drafts', async () => {
    // Advanced policy is a fixture, not authority granted by the ordinary metadata draft command.
    promotions = [{ code: 'builder10', tenant: 'default', enterpriseCode: 'issuer', name: 'Builder 10', status: 'DRAFT',
        priority: 30, revision: 0, active: true, conditions: { minimumSubtotal: '100.00', productCodes: ['agoraLinenWrapDress'] },
        actions: { discountAmount: '10.00', reasonCode: 'BUILDER10' }, budget: { limit: '100.00', spent: '0.00' } }];
    SERVICE.DefaultSecuredRequestPipelineService = require('../../../../../../nodics.foundation/modules/nRouter/src/service/request/defaultSecuredRequestPipelineService');
    const operator = principalId => ({ tenant: 'default', entCode: 'issuer', principalId, principalType: 'human', tokenType: 'access' });
    const submitted = await controller.submitPromotion({
        authData: operator('maker-1'),
        httpRequest: {
            params: { promotionCode: 'builder10' },
            body: { conflictCheck: 'PASSED' },
        },
    });
    await assert.rejects(
        () =>
            controller.approvePromotion({
                authData: operator('maker-1'),
                httpRequest: {
                    params: { promotionCode: 'builder10' },
                    body: {},
                },
            }),
        /Maker-checker separation/,
    );
    const approved = await controller.approvePromotion({
        authData: operator('checker-1'),
        httpRequest: {
            params: { promotionCode: 'builder10' },
            body: { checklist: ['eligibility reviewed', 'budget reviewed'] },
        },
    });
    const scheduled = await controller.schedulePromotion({
        authData: operator('checker-1'),
        httpRequest: {
            params: { promotionCode: 'builder10' },
            body: {
                validFrom: '2099-01-01T00:00:00.000Z',
                validTo: '2099-02-01T00:00:00.000Z',
            },
        },
    });
    const batch = await controller.createCouponBatch({
        enterpriseCode: 'issuer',
        authData: operator('operator-1'),
        httpRequest: {
            params: { promotionCode: 'builder10' },
            body: {
                batchCode: 'builder10-batch',
                couponCodes: ['BUILDER10A', 'BUILDER10B'],
            },
        },
    });
    const reserved = await controller.reserveCouponBatch({
        authData: operator('operator-1'),
        httpRequest: {
            params: { batchCode: 'builder10-batch' },
            body: { reservedFor: 'launch-window' },
        },
    });
    budgetLedger = [
        {
            code: 'builder10-commit',
            tenant: 'default',
            enterpriseCode: 'issuer',
            promotionCode: 'builder10',
            mutationType: 'COMMIT',
            amount: '10.00',
        },
        {
            code: 'builder10-release',
            tenant: 'default',
            enterpriseCode: 'issuer',
            promotionCode: 'builder10',
            mutationType: 'RELEASE',
            amount: '2.00',
        },
    ];
    redemptions = [
        { code: 'builder10-applied', tenant: 'default', enterpriseCode: 'issuer', promotionCode: 'builder10', status: 'APPLIED' },
        { code: 'builder10-reversed', tenant: 'default', enterpriseCode: 'issuer', promotionCode: 'builder10', status: 'REVERSED' },
    ];
    const ledger = await controller.budgetLedger({
        authData: { tenant: 'default', principalId: 'operator-1' },
        httpRequest: { params: { promotionCode: 'builder10' }, query: {} },
    });
    const analytics = await controller.analytics({
        authData: { tenant: 'default', entCode: 'issuer', principalId: 'operator-1', principalType: 'human',
            tokenType: 'access', userGroups: ['employeeUserGroup'], permissions: ['commerce.promotion.read'] },
        httpRequest: { params: { promotionCode: 'builder10' }, query: {} },
    });

    assert.equal(submitted.data.promotion.status, 'SUBMITTED');
    assert.equal(submitted.data.promotion.approval.submittedBy, 'maker-1');
    assert.equal(approved.data.promotion.status, 'APPROVED');
    assert.equal(approved.data.promotion.approval.approvedBy, 'checker-1');
    assert.equal(scheduled.data.promotion.status, 'SCHEDULED');
    assert.equal(scheduled.data.promotion.active, false);
    assert.equal(
        scheduled.data.promotion.validFrom,
        '2099-01-01T00:00:00.000Z',
    );
    assert.equal(batch.data.batch.promotionCode, 'builder10');
    assert.equal(batch.data.coupons.length, 2);
    assert.equal(reserved.data.batch.status, 'RESERVED');
    assert.equal(ledger.data.entries.length, 2);
    assert.deepEqual(ledger.data.completeness, { contractVersion: 1, tenant: 'default', enterpriseCode: null,
        promotionCode: 'builder10', totalCount: 2, returnedCount: 2, pageNumber: 1, pageSize: 100, complete: true });
    assert.equal(analytics.data.redemptionCount, 2);
    assert.equal(analytics.data.appliedCount, 1);
    assert.equal(analytics.data.reversedCount, 1);
    assert.equal(analytics.data.couponIssuedCount, 2);
    assert.equal(analytics.data.couponReservedCount, 2);
    assert.equal(analytics.data.budgetExposure, '8');
});

test('Promotion reversal marks applied redemption as reversed idempotently', async () => {
    promotions = [
        {
            tenant: 'default',
            code: 'welcome10',
            status: 'ACTIVE',
            priority: 10,
            revision: 2,
            conditions: { minimumSubtotal: '100.00' },
            actions: { discountAmount: '10.00', reasonCode: 'WELCOME' },
            budget: { limit: '100.00', spent: '30.00' },
        },
    ];
    coupons = [
        {
            code: 'coupon-row-1',
            tenant: 'default',
            promotionCode: 'welcome10',
            tokenHash: service.hashToken('default', 'SAVE10'),
            status: 'REDEEMED',
            maxUses: 1,
            usedCount: 1,
            revision: 0,
        },
    ];
    redemptions = [
        {
            code: 'redemption-1',
            tenant: 'default',
            promotionCode: 'welcome10',
            couponCode: 'coupon-row-1',
            ownerId: 'customer-1',
            targetType: 'CART',
            targetCode: 'cart1',
            discountAmount: '10',
            currency: 'USD',
            status: 'APPLIED',
            idempotencyKey: 'idem-1',
            correlationId: 'corr-1',
            revision: 0,
            appliedAt: '2026-08-15T00:00:00.000Z',
        },
    ];

    const result = await controller.reverse({
        authData: { tenant: 'default', principalId: 'operator-1' },
        httpRequest: {
            params: { redemptionCode: 'redemption-1' },
            body: { reasonCode: 'CART_CHANGED' },
        },
    });
    const second = await controller.reverse({
        authData: { tenant: 'default', principalId: 'operator-1' },
        httpRequest: {
            params: { redemptionCode: 'redemption-1' },
            body: { reasonCode: 'CART_CHANGED' },
        },
    });

    assert.equal(result.data.reversed, true);
    assert.equal(result.data.redemption.status, 'REVERSED');
    assert.equal(result.data.redemption.reversalReasonCode, 'CART_CHANGED');
    assert.equal(result.data.compensation.couponReleased, true);
    assert.equal(result.data.compensation.budgetReleased, true);
    assert.equal(result.data.compensation.budgetSpent, '20');
    assert.equal(coupons[0].usedCount, 0);
    assert.equal(coupons[0].status, 'ACTIVE');
    assert.equal(promotions[0].budget.spent, '20');
    assert.equal(budgetLedger.length, 1);
    assert.equal(budgetLedger[0].mutationType, 'RELEASE');
    assert.equal(budgetLedger[0].beforeSpent, '30');
    assert.equal(budgetLedger[0].afterSpent, '20');
    assert.equal(second.data.idempotent, true);
    assert.equal(coupons[0].usedCount, 0);
    assert.equal(promotions[0].budget.spent, '20');
});

test('Promotion customer API rejects unauthenticated ownership context', async () => {
    await assert.rejects(
        () =>
            controller.preview({
                httpRequest: { body: { subtotal: '129.00' } },
            }),
        /Authenticated tenant and customer are required/,
    );
});

test('POS coupon claim and redemption enforce campaign expiry and immutable target replay', async () => {
    installGlobals();
    global.CLASSES = {
        NodicsError: class extends Error {
            constructor(code, message) {
                super(message);
                this.code = code;
            }
        },
    };
    promotions = [
        {
            tenant: 'default',
            code: 'merchantCampaign',
            active: true,
            status: 'ACTIVE',
            validTo: new Date(Date.now() - 60000).toISOString(),
        },
    ];
    coupons = [
        {
            tenant: 'default',
            code: 'merchantCoupon',
            promotionCode: 'merchantCampaign',
            status: 'DELIVERED',
            soldTo: 'buyer',
            revision: 0,
        },
    ];
    const request = {
        tenant: 'default',
        ownerId: 'buyer',
        payload: {
            couponCode: 'merchantCoupon',
            targetCode: 'POS_REVIEWED_TARGET',
            targetType: 'POS',
        },
    };
    await assert.rejects(service.claimPurchasedCouponCode(request), /expired/);
    assert.equal(coupons[0].status, 'DELIVERED');
    promotions[0].validTo = new Date(Date.now() + 3600000).toISOString();
    await service.claimPurchasedCouponCode(request);
    await assert.rejects(
        service.claimPurchasedCouponCode({
            ...request,
            payload: { ...request.payload, targetCode: 'ANOTHER_TARGET' },
        }),
        /another fulfillment/,
    );
    promotions[0].validTo = new Date(Date.now() - 60000).toISOString();
    await assert.rejects(service.redeemClaimedCouponCode(request), /expired/);
    assert.equal(coupons[0].status, 'CLAIMED');
    promotions[0].validTo = new Date(Date.now() + 3600000).toISOString();
    const redeemed = await service.redeemClaimedCouponCode(request);
    promotions[0].validTo = new Date(Date.now() - 60000).toISOString();
    assert.equal(
        (await service.redeemClaimedCouponCode(request)).revision,
        redeemed.revision,
    );
    assert.equal(coupons[0].usedCount, 1);
});

test('customer and reversal facades require the original signed partition and customer identity', async () => {
  assert.throws(() => facade.applyContext({ tenant: 'default', ownerId: 'unsigned', authData: {} }), /Authenticated/);
  assert.throws(() => facade.applyContext({ ownerId: 'unsigned', authData: { tenant: 'default' } }), /Authenticated/);
  assert.throws(() => facade.applyContext({ tenantCode: 'other', authData: { tenant: 'default', loginId: 'customer' } }), /Authenticated/);
  assert.throws(() => facade.reverse({ tenant: 'other', authData: { tenant: 'default' } }), /Authenticated/);
  assert.throws(() => facade.reverse({ tenant: 'default', authData: {} }), /Authenticated/);
});

test('promotion actions preserve actual review evidence without inventing checklist results', async () => {
    let current = { code: 'offer', status: 'DRAFT', approval: { conflictCheck: 'PASSED', checklist: ['old'],
        approvedBy: 'stale', approvedAt: 'old', administrativeReview: {}, reasonCode: 'old' } };
    const owner = { ...service, isStagedPolicyRuntime: () => false, loadPromotion: async () => current,
        withSchemaBase: model => model, serviceAuthData: () => ({}), enterpriseQuery: (_request, query) => query,
        persistLifecycleTransition: async (_request, _before, model) => { current = model; return current; } };
    const submit = { actionCode: 'SUBMIT', actorId: 'maker' };
    const approve = { actionCode: 'APPROVE', actorId: 'checker' };
    await assert.rejects(owner.transitionPromotion({ ...submit, payload: { conflictCheck: true } }));
    await owner.transitionPromotion(submit);
    assert.equal(current.approval.conflictCheck, 'NOT_RUN');
    assert.equal(current.approval.checklist, undefined);
    for (const key of ['approvedBy', 'approvedAt', 'administrativeReview', 'reasonCode'])
        assert.equal(Object.hasOwn(current.approval, key), false);
    await assert.rejects(owner.transitionPromotion({ ...approve, actorId: 'maker' }), /Maker-checker/);
    await assert.rejects(owner.transitionPromotion({ ...approve, payload: { validTo: '2099-01-01T00:00:00Z' } }));
    await assert.rejects(owner.transitionPromotion({ ...approve, payload: { checklist: [false] } }));
    assert.equal(current.status, 'SUBMITTED');
    await owner.transitionPromotion({ ...approve, payload: { conflictCheck: 'PASSED' } });
    assert.equal(current.approval.conflictCheck, 'NOT_RUN');
    assert.deepEqual(current.approval.checklist, []);
});

test('an operational approval cannot overwrite a changed submission or report a missing receipt', async () => {
    const original = { code: 'offer', status: 'SUBMITTED', tenant: 'default', enterpriseCode: 'issuer',
        revision: 3, active: false, approval: { submittedBy: 'maker', conflictCheck: 'NOT_RUN' } };
    const request = { tenant: 'default', enterpriseCode: 'issuer', promotionCode: 'offer',
        actionCode: 'APPROVE', actorId: 'checker', payload: { checklist: ['reviewed'] } };
    const owner = { ...service, isStagedPolicyRuntime: () => false, serviceAuthData: () => ({}) };
    let row, writes;
    const repository = SERVICE.DefaultPromotionService;
    repository.get = async ({ options }) => {
        assert.equal(options.skipItemCache, true);
        return { code: 'SUC_FIND_00000', result: [structuredClone(row)] };
    };
    repository.save = () => assert.fail('approval must never upsert');
    for (const outcome of ['changed', 'missing', 'foreign', 'different-window', 'success']) {
        row = structuredClone(original);
        writes = 0;
        repository.update = async ({ query, model }) => {
            writes++;
            assert.deepEqual(query, { tenant: 'default', enterpriseCode: 'issuer', code: 'offer',
                revision: 3, status: 'SUBMITTED' });
            if (outcome === 'missing') return {};
            const matched = outcome === 'changed' ? 0 : 1;
            if (matched) row = model;
            if (outcome === 'foreign') row.enterpriseCode = 'elsewhere';
            if (outcome === 'different-window') row.validTo = '2035-01-01T00:00:00.000Z';
            assert.equal(Object.hasOwn(model.approval, 'reasonCode'), false);
            return { code: 'SUC_UPD_00000', result: { acknowledged: true, matchedCount: matched, modifiedCount: matched } };
        };
        if (outcome === 'success') assert.equal((await owner.transitionPromotion(request)).promotion.revision, 4);
        else await assert.rejects(owner.transitionPromotion(request), { code: 'ERR_PROMOTION_DRAFT_UNCONFIRMED' });
        assert.equal(writes, 1);
    }
    delete repository.update;
    row = structuredClone(original);
    await assert.rejects(owner.transitionPromotion(request));
});

test('approval requires a named maker and freezes review evidence before reading the owner', async () => {
    const input = { actionCode: 'APPROVE', actorId: 'checker', payload: { checklist: ['reviewed'] } };
    const row = { status: 'SUBMITTED', revision: 1 };
    let writes = 0;
    const owner = { ...service, isStagedPolicyRuntime: () => false, withSchemaBase: model => model,
        loadPromotion: async () => row,
        persistLifecycleTransition: async (_request, _before, model) => { writes++; return model; } };
    for (const submittedBy of [undefined, '', ' ', 'checker ', false]) {
        row.approval = { submittedBy };
        await assert.rejects(owner.transitionPromotion(input));
    }
    assert.equal(writes, 0);
    row.approval = { submittedBy: 'maker' };
    owner.loadPromotion = async () => {
        input.actorId = 'maker';
        input.payload.checklist.push('unreviewed');
        return row;
    };
    const { promotion } = await owner.transitionPromotion(input);
    assert.equal(promotion.approval.approvedBy, 'checker');
    assert.deepEqual(promotion.approval.checklist, ['reviewed']);
    assert.equal(writes, 1);
});

test('a fixed expiry must leave time to use the campaign on either receiver', () => {
    const start = '2099-01-01T00:00:00.000Z';
    const policy = { validFrom: start, couponOffer: { expiry: { mode: 'FIXED', at: start } } };
    for (const [status, action] of [['DRAFT','SUBMIT'], ['SUBMITTED','APPROVE'], ['APPROVED','SCHEDULE']])
        assert.throws(() => service.lifecycleTargetStatus({ ...policy, status }, action));
    assert.equal(service.lifecycleTargetStatus({ ...policy, status: 'ACTIVE' }, 'SUSPEND'), 'SUSPENDED');
    assert.equal(service.lifecycleTargetStatus({ ...policy, status: 'SUSPENDED' }, 'ARCHIVE'), 'ARCHIVED');
});

test('promotion audience requires the exact signed customer group, including delegated quotes', () => {
    const request = { tenant: 't', enterpriseCode: 'shop', ownerId: 'shopper', payload: { customerGroup: 'member' },
        authData: { tenant: 't', entCode: 'shop', principalType: 'customer', tokenType: 'access',
            principalId: 'shopper', userGroups: ['member'] } };
    assert.equal(service.context(request).customerGroup, 'member');
    for (const change of [{ userGroups: [] }, { userGroups: ['other'] }, { principalType: 'service' },
        { principalId: 'different' }, { tenant: 'other' }, { entCode: 'different' }, { tokenType: 'refresh' }]) {
        assert.equal(service.context({ ...request, authData: { ...request.authData, ...change } }).customerGroup, undefined);
    }
    const previous = SERVICE.DefaultPromotionDistributionAdmissionService;
    try {
        SERVICE.DefaultPromotionDistributionAdmissionService = require('../src/service/defaultPromotionDistributionAdmissionService');
        const ownerRef = { module: 'profile', schema: 'customer', code: 'shopper' };
        const original = { ...request, ownerRef };
        const downstream = { ...request, ownerRef, authData: { principalType: 'service', userGroups: ['member'] } };
        assert.equal(service.context(downstream, original).customerGroup, 'member');
        assert.equal(service.context(downstream, { ...original, ownerId: 'other' }).customerGroup, undefined);
        assert.equal(service.context(downstream, { ...original, authData: { ...original.authData, userGroups: [] } }).customerGroup, undefined);
    } finally { SERVICE.DefaultPromotionDistributionAdmissionService = previous; }
});
