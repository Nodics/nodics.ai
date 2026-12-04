/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module checkoutCore/test/checkoutPlacementOrigin.test
 * @description Checks persistence of verified application and sales channel during order placement.
 * @layer test
 * @owner checkoutCore
 * @override Extend the checkoutCore test fixtures and expectations when this owner contract changes.
 */

"use strict";

const assert = require("node:assert/strict");
const { test } = require("node:test");
const placement = require("../src/service/defaultOrderPlacementService");
const ports = require("../src/service/defaultCheckoutPlacementPortsService");
const auctionService = require("../src/service/defaultCheckoutAuctionService");
const recovery = require("../src/service/defaultCheckoutCompensationRecoveryService");
const guard = require("../../order/src/service/defaultOrderChannelEvidenceService");
const schema = require("../../order/src/schemas/schemas").order.commerceOrder.definition;

const { cartPort, checkpointRepository } = require("./basketClaimFixture");
const applicationCode = "CIRCA_EWASTE";
const placementOrigin = { applicationCode, channelCode: "TELEGRAM", salesChannelCode: "store-sales-channel:provider" };
const checkoutRequest = () => ({
  tenant: "tenant", enterpriseCode: "merchant", ownerId: "buyer",
  storeCode: "store", idempotencyKey: "checkout-key", correlationId: "trace",
  payload: { orderCode: "order", cartCode: "cart", applicationCode: "wrong", channelCode: "WRONG" },
  actorRef: { code: "actor" },
});
const calculation = { cartCode: "cart", cartRevision: 1, code: "calculation", currency: "AED", totalAmount: "10", entries: [] };
const payment = { status: "AUTHORIZED", evidence: { methodCode: "CASH_ON_DELIVERY", providerRequired: false }, correlationId: "original-authorization", orderCode: "order", cartCode: "cart", idempotencyKey: "checkout-key:payment" };

function fixture(t, source = { applicationCode, moduleName: "eWaste", code: "telegram" }) {
    global.UTILS = { ...global.UTILS, readScopedGeneratedRows: require('../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils').readScopedGeneratedRows };
  const previous = global.SERVICE;
  t.after(() => { if (previous === undefined) delete global.SERVICE; else global.SERVICE = previous; });
  const state = { orders: [], resolutions: 0, authorizations: 0, writes: 0, checkpoint: undefined, enabled: true };
  const owner = { ...ports, closeCart: async () => ({ cartCode: "cart", cartClosed: true }) };
  const order = {
    get: async ({ query }) => {
      const rows = state.orders.filter(row => Object.entries(query).every(([key, value]) => row[key] === value));
      return { code: "SUC_FIND_00000", count: rows.length, result: structuredClone(rows) };
    },
    save: async (request) => {
      state.writes++;
      guard.guardInsert(request);
      if (request.options?.insertOnly && state.orders.some(row => row.code === request.model.code)) throw Error("duplicate");
      state.orders.push(structuredClone(request.model));
      return { code: "SUC_SAVE_00000", result: request.model };
    },
  };
  global.SERVICE = {
    DefaultCheckoutPlacementPortsService: owner,
    DefaultCheckoutCompensationRecoveryService: { ...recovery, assertPlacementAllowed: async () => {} },
    DefaultCommerceOrderService: order,
    DefaultCheckoutCheckpointService: checkpointRepository(() => state.checkpoint, row => { state.checkpoint = row; }),
    DefaultCartOperationService: {
      ...cartPort(checkoutRequest()),
      cartSnapshot: async ({ cartCode }) => ({
        code: cartCode, ownerId: "buyer", enterpriseCode: "merchant", tenant: "tenant", storeCode: "store", channelCode: "LEGACY_WEB",
      }),
    },
    DefaultCheckoutSalesChannelIngressService: { resolve: async () => source },
    DefaultStoreSalesChannelService: { resolveForCheckout: async (_request, storeCode, trusted) => {
      state.resolutions++;
      assert.equal(storeCode, "store");
      assert.deepEqual(trusted, source);
      if (!state.enabled) throw Error("Store channel disabled");
      return { code: placementOrigin.salesChannelCode, storeCode, applicationCode, channelCode: "TELEGRAM" };
    } },
  };
  const execution = {
    ...owner.create(),
    validateCart: undefined,
    calculateCart: async () => calculation,
    reserveInventory: async () => [],
    reserveDigitalUnits: undefined,
    requiresPayment: undefined,
    authorizePayment: async () => { state.authorizations++; return payment; },
    capturePayment: undefined,
    commitPromotions: undefined,
    confirmDigitalSale: undefined,
    releaseFulfillment: async () => undefined,
    deliverDigitalUnits: undefined,
    notifyCommitted: undefined,
  };
  return { state, owner, execution };
}

test("new placement persists the verified application and semantic channel before replay", async t => {
  const { state, execution } = fixture(t);
  const result = await placement.place(checkoutRequest(), execution);
  assert.deepEqual(result.evidence.placementOrigin, placementOrigin);
  for (const key of Object.keys(placementOrigin)) assert.equal(state.orders[0][key], placementOrigin[key]);
  assert.equal(state.resolutions, 1);
  assert.equal(state.writes, 1);
  state.enabled = false;
  assert.deepEqual((await placement.place(checkoutRequest(), execution)).evidence.placementOrigin, placementOrigin);
  assert.equal(state.resolutions, 1);
  assert.equal(state.authorizations, 1);
});

test("managed legacy, inactive and missing channel evidence never invent attribution", async t => {
  const { state, execution } = fixture(t, null);
  SERVICE.DefaultCheckoutSalesChannelIngressService.resolve = async () => undefined;
  SERVICE.DefaultStoreSalesChannelService.resolveForCheckout = async () => ({
    code: "legacy-record", storeCode: "store", channelType: "WEB",
  });
  const initial = await placement.place(checkoutRequest(), execution);
  assert.equal(initial.evidence.placementOrigin, undefined);
  assert.equal(state.orders[0].channelCode, undefined);
  assert.equal(state.orders[0].applicationCode, undefined);
  state.checkpoint = undefined;
  SERVICE.DefaultStoreSalesChannelService.resolveForCheckout = async () => assert.fail("Historical purchases cannot reselect provenance");
  const replay = await execution.createOrder(checkoutRequest(), calculation, [], payment, []);
  assert.equal(replay.channelCode, undefined);
  assert.equal(state.writes, 1);
});

test("source-neutral direct Checkout records only a qualified managed WEB tuple", async t => {
  const { state, execution } = fixture(t);
  SERVICE.DefaultCheckoutSalesChannelIngressService.resolve = async () => undefined;
  SERVICE.DefaultStoreSalesChannelService.resolveForCheckout = async (_request, storeCode, source) => {
    assert.equal(source, undefined);
    return { code: "managed-web", storeCode, applicationCode: "MANAGED_STOREFRONT", channelCode: "WEB" };
  };
  await placement.place(checkoutRequest(), execution);
  assert.equal(state.orders[0].applicationCode, "MANAGED_STOREFRONT");
  assert.equal(state.orders[0].channelCode, "WEB");
  assert.equal(state.orders[0].salesChannelCode, "managed-web");
});

test("contradictory ingress attribution refuses before any payment or Order write", async t => {
  const { state, execution } = fixture(t);
  SERVICE.DefaultStoreSalesChannelService.resolveForCheckout = async () => ({
    code: "other", storeCode: "store", applicationCode: "foreign", channelCode: "WEB",
  });
  await assert.rejects(placement.place(checkoutRequest(), execution), /placement origin is unconfirmed/);
  assert.equal(state.authorizations, 0);
  assert.equal(state.writes, 0);
});

test("auction retry reuses the immutable first placement origin after a lost Order response", async t => {
  const { state, execution } = fixture(t);
  const request = { ...checkoutRequest(), auctionFunds: { commitmentCode: "commitment" } };
  let row = { code: "commitment", terms: { storeCode: "store" } };
  const owner = {
    ...auctionService,
    read: async (_r, service) => {
      if (service === SERVICE.DefaultCommerceOrderService) return state.orders[0];
      if (service === SERVICE.DefaultCheckoutCheckpointService) return state.checkpoint;
      return structuredClone(row);
    },
    paymentTerms: async () => ({ row: structuredClone(row), request }),
    update: async (_r, original, model) => {
      assert.deepEqual(original, row);
      row = { ...row, ...structuredClone(model) };
      return structuredClone(row);
    },
  };
  SERVICE.DefaultCheckoutAuctionService = owner;
  SERVICE.DefaultOrderPlacementService = placement;
  SERVICE.DefaultCheckoutAuctionCommitmentService = {};
  const createOrder = execution.createOrder;
  let interrupted = true;
  execution.createOrder = async (...args) => {
    const order = await createOrder(...args);
    if (interrupted) { interrupted = false; throw Error("lost Order response"); }
    return order;
  };
  await assert.rejects(owner.place(request, execution), /lost Order response/);
  assert.deepEqual(row.placement.placementOrigin, placementOrigin);
  state.enabled = false;
  const result = await owner.place(request, execution);
  assert.deepEqual(result.evidence.placementOrigin, placementOrigin);
  assert.equal(state.resolutions, 1);
  assert.equal(state.writes, 1);
});

test("placement origin fields permit Checkout creation and reject updates, removal and partial tuples", () => {
  for (const name of Object.keys(placementOrigin)) assert.equal(schema[name].readOnlyOnUpdate, true);
  const admitted = { authData: { principalType: "service", principalId: "commerceCheckoutPlacementService" }, options: { insertOnly: true } };
  assert.equal(guard.guardInsert({ ...admitted, model: placementOrigin }), true);
  assert.equal(guard.guardInsert({ model: { code: "historical" } }), true);
  assert.equal(guard.guardUpdate({ model: { $set: { status: "REFUNDED", evidence: { refundCode: "refund" } } } }), true);
  const failure = { code: "ERR_ORDER_CHANNEL_IMMUTABLE" };
  assert.throws(() => guard.guardInsert({ ...admitted, model: { channelCode: "WEB" } }), failure);
  assert.throws(() => guard.guardInsert({ model: placementOrigin }), failure);
  assert.throws(() => guard.guardUpdate({ model: { $unset: { applicationCode: true } } }), failure);
  assert.throws(() => guard.guardUpdate({ model: { $rename: { unknown: "salesChannelCode" } } }), failure);
  assert.throws(() => guard.guardUpdate({ model: { channelCode: "WEB" } }), failure);
});

require("node:test")("Checkout and calculation projection readers preserve the admitted tenant", async () => {
  const checkout = require("../src/service/defaultCheckoutPlacementPortsService");
  const calculation = require("../../cart/src/service/defaultCommerceCalculationPortsService");
  let calls = 0;
  const repository = { get: async request => {
    calls++;
    assert.equal(request.tenant, "approved");
    assert.equal(request.authData.tenant, "approved");
    assert.deepEqual(request.query, { code: "item", tenant: "approved" });
    return { code: "SUC_FIND_00000", count: 1, result: [{ code: "item", tenant: "approved" }] };
  } };
  const auth = { tenant: "approved" }, filters = { code: "item", tenant: "different" };
  for (const read of [
    tenant => checkout.get(repository, tenant, filters, auth, 1),
    tenant => calculation.list(repository, tenant, filters, 1, auth),
  ]) {
    assert.deepEqual(await read("approved"), [{ code: "item", tenant: "approved" }]);
    await assert.rejects(read("different"), /matching .* tenant/);
  }
  assert.equal(calls, 2);
  assert.equal(filters.tenant, "different");
});
