/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module checkoutCore/test/physicalDeliveryContract
 * @description Verifies Checkout, Order and consignment preserve private delivery selection throughout original placement and replay.
 * @layer test
 * @owner checkoutCore
 * @override Extend these tests alongside the Fulfillment owner contract for physical Checkout.
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const ports = require('../src/service/defaultCheckoutPlacementPortsService');
const recovery = require('../src/service/defaultCheckoutBundleRecoveryService');
const placement = require('../src/service/defaultOrderPlacementService');
const selected = { shippingMethod: 'STANDARD', deliveryReference: 'private-shipment-1' };
const request = { tenant: 'routed', enterpriseCode: 'merchant', ownerId: 'shopper', ownerRef: { schema: 'customer', code: 'shopper' },
    merchantScope: { storeCode: 'store' }, idempotencyKey: 'place-1', authData: { tenant:'routed' },
    payload: { cartCode: 'cart', orderCode: 'order', shippingMethod: 'STANDARD', shippingAddress: { line1: 'private street' } } };
const cart = { code: 'cart', tenant: 'routed', enterpriseCode: 'merchant', ownerId: 'shopper', storeCode: 'store' };
const order = { ...selected, code: 'order', cartCode: 'cart', evidence: { storeCode: 'store' }, currency:'USD', totalAmount:'10' };
const physical = { availability: { candidates: [{ warehouseCode: 'warehouse' }] } };
const digital = { availability: { productType: 'DIGITAL', inventoryStrategy: 'DIGITAL_COMMERCE', digitalDeliveryType: 'DIGITAL_OWNERSHIP' } };

function owners(t, services) {
    const original = global.SERVICE;
    global.SERVICE = services;
    t.after(() => { global.SERVICE = original; });
}

test('authoritative physical and mixed carts select before effects; digital-only and historical orders never acquire a destination', async t => {
    let decisions = 0, original;
    const service = Object.create(ports);
    service.retainedOrder = async () => original;
    owners(t, {
        DefaultCartOperationService: { cartSnapshot: async () => cart },
        DefaultFulfillmentCheckoutDeliveryService: {
            select: async (input, actual) => { assert.equal(input, request); assert.equal(actual,cart); decisions++; return selected; },
            retained: async (input, scope, retained) => { assert.deepEqual(scope,{cartCode:'cart',orderCode:'order',storeCode:'store'}); return retained; }
        }
    });
    assert.equal(await service.preparePhysicalDelivery(request,{entries:[digital]}),undefined);
    assert.deepEqual(await service.preparePhysicalDelivery(request,{entries:[physical,digital]}),selected);
    original = { code:'old' };
    assert.equal(await service.preparePhysicalDelivery(request,{entries:[physical]}),undefined);
    original = order;
    assert.deepEqual(await service.preparePhysicalDelivery(request,{entries:[physical]}),selected);
    assert.equal(decisions,1);
    await assert.rejects(service.deliveryCart({...request,merchantScope:{storeCode:'other'}}));
    await assert.rejects(service.verifyDelivery(request,{...order,shippingMethod:undefined}));
    await assert.rejects(placement.place(request,{
        findPlacement: async () => undefined, validateCart: async () => ({status:'VALID'}),
        calculateCart: async () => ({entries:[physical]}), preparePhysicalDelivery: async () => { throw Error('denied'); },
        reserveInventory: () => assert.fail('No inventory before delivery admission'), compensate: async checkpoint => {
            assert.equal(JSON.stringify(checkpoint).includes('private street'),false);
        }
    }),/denied/);
});

test('forward recovery creates only the exact scoped consignment and rejects any changed method or reference', async t => {
    let row;
    const scope={...request, payload:{confirmed:true}};
    owners(t,{
        DefaultCheckoutPlacementPortsService: { verifyDelivery: async (input, original) => {
            assert.equal(input,scope); assert.equal(original,order);return selected;
        },serviceAuthData:()=>({isSystem:true}),persistenceModel: model=>model },
        DefaultCheckoutCompensationRecoveryService:{
            failure:()=>Error('scope changed'), rows:async()=>row?[row]:[], one:async()=>row,
        },
        DefaultConsignmentService:{save:async input=>{
            assert.equal(input.options.insertOnly,true);row=input.model;
        }}
    });
    assert.deepEqual(await recovery.fulfillment(scope,order),row);
    assert.deepEqual(ports.deliverySelection(row),selected);
    assert(!JSON.stringify(row).includes('private street'));
    assert.deepEqual(await recovery.fulfillment(scope,order),row);
    row={...row,deliveryReference:'another'};
    await assert.rejects(recovery.fulfillment(scope,order),/scope changed/);
    row={...row,...selected,shippingMethod:'PICKUP'};
    await assert.rejects(recovery.fulfillment(scope,order),/scope changed/);
});

test('completed Checkout revalidates both the original owner receipt and consignment without reissuing a delivery',async t=>{
    const service=Object.create(ports);
    const receipt={ status:'COMPLETED',cartCode:'cart',orderCode:'order', evidence:{deliverySelection:selected} };
    service.get=async()=>[receipt];service.serviceAuthData=()=>({});service.retainedOrder=async()=>order;
    let attempts=0;
    owners(t,{
        DefaultCheckoutCompensationRecoveryService:{assertPlacementAllowed:async()=>{},one:async()=>({
            ...selected,orderCode:'order',idempotencyKey:'place-1:fulfillment',currency:'USD',totalAmount:'10'
        }),failure:()=>Error('unconfirmed')},
        DefaultCheckoutBundleRecoveryService:recovery, DefaultFulfillmentCheckoutDeliveryService:{
            retained:async (input,scope,bound)=>{
                attempts++;assert.deepEqual(scope,{orderCode:'order',cartCode:'cart',storeCode:'store'});
                if(input.payload.shippingMethod!==selected.shippingMethod)throw Error('selection changed');return bound;
            },select:()=>assert.fail('completed replay cannot admit new terms')
        }
    });
    const live=service.create();
    assert.equal(await live.findPlacement(request),receipt);
    await assert.rejects(live.findPlacement({...request,payload:{...request.payload,shippingMethod:'OTHER'}}),/selection changed/);
    assert.equal(attempts,2);
});

test('physical placement receives pre-parser privacy and the Order declares only the opaque owner projection',()=>{
    const route=require('../src/router/routers').checkoutCore.customer.place;
    assert.equal(route.requestPrivacy.sensitive,true);assert.equal(route.cache.enabled,false);
    const fields=require('../../order/src/schemas/schemas').order.commerceOrder.definition;
    for(const name of ['shippingMethod','deliveryReference'])assert.equal(fields[name].required,false);
    assert.equal(fields.shippingAddress,undefined);
});

test('a private original purchase uses Fulfillment, Order and consignment owners and replays their exact evidence', async t => {
    const fulfillmentRoot = '../../../../fulfillment/modules/fulfillmentCore/src/service/';
    const delivery = require(fulfillmentRoot + 'defaultFulfillmentCheckoutDeliveryService');
    const logger = require('../../../../../../nodics.foundation/modules/nConfig/src/service/DefaultLoggerService');
    const ownerRef = { module: 'profile', schema: 'customer', code: 'buyerA' };
    const actorRef = { principalType: 'customer', code: 'buyerA', loginId: 'buyerA', enterpriseCode: 'buyerEnterprise' };
    const merchantScope = { contractVersion: 1, storeCode: 'storeA', enterpriseCode: 'merchantA', revision: 1 };
    const authData = { principalType: 'customer', tokenType: 'access', loginId: 'buyerA', principalId: 'buyerA',
        tenant: 'tenantA', enterpriseCode: actorRef.enterpriseCode };
    const address = { line1: '14 Sample Street', city: 'Test City', postalCode: '00000', country: 'AE' };
    const method = { code: 'STANDARD', label: 'Standard', requiresAddress: true, price: '0.00', currency: 'AED',
        promise: 'Three days', returnEligible: true };
    const submission = { tenant: authData.tenant, enterpriseCode: merchantScope.enterpriseCode,
        ownerId: ownerRef.code, ownerRef, actorRef, authData, merchantScope,
        participantEnterpriseCode: actorRef.enterpriseCode, idempotencyKey: 'first-order',
        payload: { orderCode: 'orderA', cartCode: 'cartA', shippingMethod: method.code, shippingAddress: address } };
    const storedCart = { code: submission.payload.cartCode, currency: 'AED', tenant: submission.tenant, ownerId: submission.ownerId,
        storeCode: merchantScope.storeCode, ownerRef, merchantScope, enterpriseCode: submission.enterpriseCode,
        participantEnterpriseCode: submission.participantEnterpriseCode };
    const calculation = { currency: 'AED', totalAmount: '30.00', subtotal: '30.00', taxAmount: '0.00',
        entries: [{ ...physical, code: 'line-1', productCode: 'linen', sku: 'linen-1', quantity: '1' }] };

    function records(guard) {
        const rows = new Map();
        return {
            rows,
            get: async input => {
                guard?.guardRead(input);
                const result = [...rows.values()].filter(row =>
                    Object.entries(input.query).every(([key, value]) => row[key] === value));
                return { code: 'SUC_FIND_00000', result: structuredClone(result), count: result.length };
            },
            save: async input => {
                guard?.guardSave(input);
                assert(!rows.has(input.model.code));
                rows.set(input.model.code, structuredClone(input.model));
                return { code: 'SUC_SAVE_00000', result: structuredClone(input.model) };
            },
        };
    }

    const privateDelivery = records(delivery);
    const orders = records();
    const entries = records();
    const consignments = records();
    const previousConfig = global.CONFIG;
    const previousClasses = global.CLASSES;
    t.after(() => { global.CONFIG = previousConfig; global.CLASSES = previousClasses; });
    const bindings = require('../../../../../../nodics.foundation/modules/nConfig/src/service/defaultConfigurationBindingService');
    const { requestPrivacy } = require('../../../../../../nodics.foundation/modules/nConfig/config/properties').log;
    const log = bindings.resolve({ requestPrivacy }, {}, { environmentVariables: { NODICS_PRIVATE_CAPTURE_QUALIFIED: 'true' } });
    global.CONFIG = { get: key => key === 'log' ? log : undefined };
    global.CLASSES = { NodicsError: class extends Error {} };
    let catalogReads = 0;
    owners(t, {
        DefaultCartOperationService: { cartSnapshot: async () => storedCart },
        DefaultCartMerchantScopeService: require('../../cart/src/service/defaultCartMerchantScopeService'),
        DefaultFulfillmentCheckoutDeliveryService: delivery,
        DefaultFulfillmentOperationService: require(fulfillmentRoot + 'defaultFulfillmentOperationService'),
        DefaultFulfillmentReturnExecutionService: require(fulfillmentRoot + 'defaultFulfillmentReturnExecutionService'),
        DefaultFulfillmentMethodReviewService: { store: async (tenant, code) => {
            assert.equal(tenant, submission.tenant);
            assert.equal(code, merchantScope.storeCode);
            return { code, enterpriseCode: merchantScope.enterpriseCode, currency: method.currency };
        } },
        DefaultFulfillmentCustomerMethodsService: { get: async ({query}) => {
            catalogReads++;
            const code = 'customerMethods:' + merchantScope.storeCode;
            assert.deepEqual(query, {tenant: submission.tenant, code});
            return { code: 'SUC_FIND_00000', result: [{ code, tenant: submission.tenant,
                storeCode: merchantScope.storeCode, enterpriseCode: merchantScope.enterpriseCode,
                active: true, methods: [method], returnMethods: [] }] };
        } },
        DefaultFulfillmentCheckoutDeliveryRecordService: privateDelivery,
        DefaultCheckoutCompensationRecoveryService: require('../src/service/defaultCheckoutCompensationRecoveryService'),
        DefaultCheckoutPlacementPortsService: ports,
        DefaultCheckoutBundleRecoveryService: recovery,
        DefaultCommerceOrderService: orders,
        DefaultCommerceOrderEntryService: entries,
        DefaultConsignmentService: consignments,
        DefaultLoggerService: logger,
    });
    const http = { body: submission.payload };
    submission.httpRequest = http;
    await logger.runRequestPrivacy(http, async () => {
        logger.resolveRequestPrivacy(http, true);
        assert.equal(logger.admitPrivateRoute(http), true);
        await ports.withPrivateDeliveryInput(submission, async sanitized => {
            assert.equal(sanitized.payload.shippingAddress, undefined);
            assert.equal(sanitized.httpRequest.body.shippingAddress, undefined);
            const live = ports.create();
            const selected = await live.preparePhysicalDelivery(sanitized, calculation);
            const ordered = await live.createOrder(submission, calculation, [], { status: 'AUTHORIZED' }, [], selected);
            const released = await live.releaseFulfillment(submission, ordered);
            assert.equal(released.totalAmount, calculation.totalAmount);
            assert.deepEqual(ports.deliverySelection(ordered), selected);
            assert.deepEqual(ports.deliverySelection(released), selected);
            assert.deepEqual(privateDelivery.rows.get(selected.deliveryReference).destination, address);
            for (const publicRecords of [orders, entries, consignments])
                assert.doesNotMatch(JSON.stringify([...publicRecords.rows.values()]), /14 Sample Street|Test City|00000/);
            const resumed = { ...submission, payload: { cartCode: storedCart.code, orderCode: ordered.code } };
            assert.deepEqual(await live.preparePhysicalDelivery(resumed, calculation), selected);
            assert.equal((await live.releaseFulfillment(resumed, ordered)).deliveryReference, selected.deliveryReference);
            await assert.rejects(live.preparePhysicalDelivery({ ...resumed,
                payload: { ...resumed.payload, shippingAddress: { ...address, line1: 'Other Street' } } }, calculation));
            assert.equal(catalogReads, 1);
            assert.equal(privateDelivery.rows.size, 1);
            assert.equal(consignments.rows.size, 1);
        });
    });
});
