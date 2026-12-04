/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module checkoutCore/test/checkoutPaymentAvailability.test
 * @description Checks that Checkout returns only the payment choices admitted for its signed customer.
 * @layer test
 * @owner checkoutCore
 * @override Extend the checkoutCore test fixtures and expectations when this owner contract changes.
 */

"use strict";

const assert = require("node:assert/strict");
const { test } = require("node:test");
const controller = require("../src/controller/defaultCheckoutCustomerController");
const facade = require("../src/facade/defaultCheckoutCustomerFacade");
const availability = require("../src/service/defaultCheckoutPaymentAvailabilityService");
const placement = require("../src/service/defaultCheckoutPlacementPortsService");
const digital = require("../../../../digitalCommerce/modules/digitalCore/src/service/defaultDigitalCommerceCheckoutService");
const route = require("../src/router/routers").checkoutCore.customer.paymentMethods;

function fixture(t) {
  const prior = { SERVICE: global.SERVICE, FACADE: global.FACADE, CLASSES: global.CLASSES };
  t.after(() => {
    for (const [key, value] of Object.entries(prior)) {
      if (value === undefined) delete global[key];
      else global[key] = value;
    }
  });
  const sound = { code: "cart-1", tenant: "tenant", enterpriseCode: "merchant", ownerId: "buyer",
    storeCode: "store", status: "CALCULATED", revision: 7 };
  const state = { entries: [{ code: "entry", cartCode: sound.code, tenant: sound.tenant, enterpriseCode: sound.enterpriseCode,
    ownerId: sound.ownerId, sku: "sku", productCode: "product", quantity: "1" }],
    decisions: { entry: { inventoryStrategy: "PHYSICAL_STOCK", available: true } }, cart: sound, mode: "LOCAL_SANDBOX_DEMO", authorized: true, private: true, calls: [] };
  global.CLASSES = { NodicsError: class extends Error { constructor(code) { super(code); this.code = code; } } };
  global.FACADE = {
    DefaultCheckoutCustomerFacade: facade,
    DefaultCartCustomerFacade: {
      resolveContext: async (input, permission) => {
        state.calls.push(permission);
        assert.equal(permission, "commerce.checkout.place");
        if (!state.authorized) throw new CLASSES.NodicsError("ERR_AUTH_00003");
        return { ...input, tenant: "tenant", ownerId: "buyer", participantEnterpriseCode: "customer-enterprise" };
      },
    },
  };
  global.SERVICE = {
    DefaultLoggerService: {
      assertSensitiveRequest: () => {
        if (!state.private) throw new CLASSES.NodicsError("ERR_AUTH_00003");
      },
    },
    DefaultCheckoutMerchantScopeService: {
      resolve: async input => ({ ...input, storeCode: "store", enterpriseCode: "merchant", auctionFunds: state.auctionFunds }),
    },
    DefaultCheckoutPaymentAvailabilityService: availability,
    DefaultCheckoutPlacementPortsService: placement,
    DefaultDigitalCommerceCheckoutService: digital,
    DefaultCommerceCalculationPortsService: { create: () => ({ inventory: async ({ entryCode }) => state.decisions[entryCode] }) },
    DefaultCartOperationService: {
      loadEntries: async () => state.entries,
      loadCart: async input => {
        assert.equal(input.cartCode, "cart-1");
        assert.equal(input.participantEnterpriseCode, "customer-enterprise");
        assert.equal(input.enterpriseCode, "merchant");
        return state.cart;
      },
    },
    DefaultPaymentProviderSelectionService: {
      newIntent: (code, operation) => {
        state.calls.push(code, operation);
        if (!state.mode) throw Error("provider unavailable");
        return { paymentMode: state.mode, providerCode: "private", adapter: { private: true } };
      },
    },
    DefaultCardPaymentMethodService: { prepare: () => assert.fail("never prepare a customer credential during discovery") },
    DefaultCashOnDeliveryPaymentMethodService: { prepare: () => assert.fail("never record an authorization during discovery") },
    DefaultWalletPaymentMethodService: { prepare: () => assert.fail("never select an incompatible Wallet flow") },
  };
  const headers = {};
  const request = {
    httpRequest: { params: { cartCode: "cart-1" }, body: {}, query: {} },
    httpResponse: { setHeader: (key, value) => { headers[key] = value; } },
  };
  return { headers, request, state };
}

test("secured Checkout route projects only admitted read-only customer data", async t => {
  const { headers, request, state } = fixture(t);
  assert.equal(route.key, "/checkouts/carts/:cartCode/payment-methods");
  assert.equal(route.method, "GET");
  assert.equal(route.permission, "commerce.checkout.place");
  assert.equal(route.apiExposure, "commerceCustomer");
  assert.equal(route.requestPrivacy.sensitive, true);
  assert.equal(route.cache.enabled, false);
  assert.deepEqual(await controller.paymentMethods(request), {
    data: { cartCode: "cart-1", cartRevision: 7, requiresPhysicalDelivery: true, methods: [
      { code: "CARD", label: "Card", collectionMode: "OFFLINE_CARD_TEST" },
      { code: "CASH_ON_DELIVERY", label: "Cash on Delivery", collectionMode: "NONE" },
    ] },
  });
  assert.equal(headers["Cache-Control"], "no-store");
  assert.deepEqual(state.calls, ["commerce.checkout.place", "CARD", "AUTHORIZE"]);
});

test("discovery omits unqualified or missing method owners and leaves auction funding with Checkout", async t => {
  const { request, state } = fixture(t);
  state.mode = "LIVE";
  assert.deepEqual((await controller.paymentMethods(request)).data.methods.map(method => method.code), ["CASH_ON_DELIVERY"]);
  state.mode = undefined;
  delete SERVICE.DefaultCashOnDeliveryPaymentMethodService;
  assert.deepEqual((await controller.paymentMethods(request)).data.methods, []);
  state.mode = "LOCAL_SANDBOX_DEMO";
  state.auctionFunds = { commitmentCode: "commitment" };
  assert.deepEqual((await controller.paymentMethods(request)).data.methods, []);
});

test("foreign or malformed Cart and untrusted selectors are refused before projecting methods", async t => {
  const { request, state } = fixture(t);
  state.private = false;
  const denial = { code: "ERR_AUTH_00003" };
  await assert.rejects(controller.paymentMethods(request), denial);
  state.private = true;
  request.httpRequest.query = { paymentMethod: "CARD" };
  await assert.rejects(controller.paymentMethods(request), denial);
  request.httpRequest.query = {};
  state.authorized = false;
  await assert.rejects(controller.paymentMethods(request), denial);
  state.authorized = true;
  state.cart = { ...state.cart, tenant: "foreign" };
  await assert.rejects(controller.paymentMethods(request), denial);
  assert.deepEqual(state.calls, ["commerce.checkout.place", "commerce.checkout.place"]);
});

test("owned coupon, mixed, physical and unproven Cart lines select delivery without ever reserving or authorizing", async t => {
  const { state, request } = fixture(t);
  const read = async () => (await controller.paymentMethods(request)).data;
  state.decisions.entry = { inventoryStrategy: "COUPON_CODE_POOL", available: true };
  assert.deepEqual(await read(), { cartCode: "cart-1", cartRevision: 7, requiresPhysicalDelivery: false,
    methods: [{ code: "CARD", label: "Card", collectionMode: "OFFLINE_CARD_TEST" }] });
  state.entries.push({ ...state.entries[0], code: "second", sku: "physical" });
  state.decisions.second = { inventoryStrategy: "PHYSICAL_STOCK", available: true };
  assert.equal((await read()).requiresPhysicalDelivery, true);
  assert.deepEqual((await read()).methods.map(row => row.code), ["CARD"]);
  state.decisions.entry = undefined;
  const unknown = await read();
  assert.equal(Object.hasOwn(unknown, "requiresPhysicalDelivery"), false);
  assert.deepEqual(unknown.methods.map(row => row.code), ["CARD"]);
  state.entries = [];
  assert.equal(Object.hasOwn(await read(), "requiresPhysicalDelivery"), false);
});

test("current owner calculation matches every live line, Store and currency before classifying a coupon-only Cart", async t => {
  const { state, request } = fixture(t);
  const originalUtils = global.UTILS;
  t.after(() => { if (originalUtils === undefined) delete global.UTILS; else global.UTILS = originalUtils; });
  global.UTILS = require("../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils");
  state.cart.currency = "USD";
  const retained = { code: "calculation", tenant: state.cart.tenant, enterpriseCode: state.cart.enterpriseCode,
    ownerId: state.cart.ownerId, cartCode: state.cart.code, cartRevision: state.cart.revision,
    active: true, status: "CURRENT", currency: "USD",
    entries: [{ ...state.entries[0], availability: { inventoryStrategy: "COUPON_CODE_POOL", available: true },
      priceDecision: { tenant: state.cart.tenant, storeCode: state.cart.storeCode, currency: "USD", productCode: "product" } }] };
  SERVICE.DefaultCartOperationService.persistenceAuthData = () => ({ tenant: state.cart.tenant });
  SERVICE.DefaultCartCalculationService = { get: async input => {
    assert.equal(input.query.cartRevision, state.cart.revision);
    return { code: "SUC_FIND_00000", acknowledged: true, count: 1, result: [structuredClone(retained)] };
  } };
  let freshReads = 0;
  SERVICE.DefaultCommerceCalculationPortsService.create = () => ({ inventory: async () => {
    freshReads++; return { inventoryStrategy: "PHYSICAL_STOCK", available: true };
  } });
  const read = async () => (await controller.paymentMethods(request)).data;
  assert.equal((await read()).requiresPhysicalDelivery, false);
  assert.equal(freshReads, 0);
  retained.entries[0].priceDecision.storeCode = "wrong";
  assert.equal((await read()).requiresPhysicalDelivery, true);
  assert.equal(freshReads, 1);
  retained.entries[0].priceDecision.storeCode = state.cart.storeCode;
  retained.entries[0].sku = "old";
  assert.equal((await read()).requiresPhysicalDelivery, true);
  assert.equal(freshReads, 2);
  SERVICE.DefaultCommerceCalculationPortsService.create = () => { throw Error("missing authority"); };
  const unavailable = await read();
  assert.equal(Object.hasOwn(unavailable, "requiresPhysicalDelivery"), false);
  assert.ok(!unavailable.methods.some(m => m.code === "CASH_ON_DELIVERY"));
});

test("a Cart revision change while owner availability is read invalidates the delivery proof", async t => {
  const { state, request } = fixture(t);
  const original = SERVICE.DefaultCartOperationService.loadCart;
  let reads = 0;
  SERVICE.DefaultCartOperationService.loadCart = async input => ({ ...(await original(input)), revision: ++reads === 1 ? 7 : 8 });
  state.decisions.entry = { inventoryStrategy: "COUPON_CODE_POOL", available: true };
  const result = (await controller.paymentMethods(request)).data;
  assert.equal(result.cartRevision, 7);
  assert.equal(Object.hasOwn(result, "requiresPhysicalDelivery"), false);
  assert.ok(!result.methods.some(m => m.code === "CASH_ON_DELIVERY"));
});
