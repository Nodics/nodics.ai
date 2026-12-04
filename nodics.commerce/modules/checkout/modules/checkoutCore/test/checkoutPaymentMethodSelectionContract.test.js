/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");

/**
 * @module checkoutCore/test/checkoutPaymentMethodSelectionContract
 * @description Verifies Checkout placement delegates payment method validation to Payment-owned services.
 * @layer test
 * @owner checkoutCore
 * @override Extend the checkoutCore test fixtures and expectations when this owner contract changes.
 */

const ports = require("../src/service/defaultCheckoutPlacementPortsService");

test.beforeEach(() => {
  global.SERVICE = {
      DefaultPaymentProviderSelectionService: require('./paymentOwnerFixture').selection, DefaultModuleService: { isLocalModuleActive: moduleName => ["checkoutCore"].includes(moduleName), },
    DefaultCardPaymentMethodService: {
      prepare: (request) => Object.assign({ methodCode: "CARD" }, request),
    },
    DefaultWalletPaymentMethodService: {
      prepare: (request) => Object.assign({ methodCode: "WALLET" }, request),
    },
    DefaultLoyaltyRewardPaymentMethodService: {
      prepare: (request) =>
        Object.assign({}, request, {
          methodCode: "LOYALTY_REWARD",
          providerToken: undefined,
          currency: request.rewardCurrency || "POINTS",
          amount: request.rewardAmount || request.amount,
        }),
    },
    DefaultCashOnDeliveryPaymentMethodService: require("../../../../payment/modules/paymentMethods/modules/cashOnDeliveryPayment/src/service/defaultCashOnDeliveryPaymentMethodService"),
    DefaultPaymentTransactionEntryService: {
      save: async (request) => ({ code: "SUC_SAVE_00000", result: request.model }),
    },
  };
});

test("Checkout delegates method preparation and refuses unimplemented customer methods", async () => {
  const calculation = { totalAmount: "141.00", currency: "USD" };
  const base = {
    tenant: "default",
    ownerId: "customer-1",
    idempotencyKey: "checkout-1",
    correlationId: "corr-1",
    authData: {},
    payload: {
      orderCode: "order-1",
      cartCode: "cart-1",
      providerToken: "tok_test_storefront_4242",
    },
  };

  assert.equal(
    ports.preparePaymentMethod(
      Object.assign({}, base, {
        payload: Object.assign({}, base.payload, { paymentMethod: "CARD" }),
      }),
      calculation,
    ).methodCode,
    "CARD",
  );
  assert.equal(
    ports.preparePaymentMethod(
      Object.assign({}, base, {
        payload: Object.assign({}, base.payload, { paymentMethod: "WALLET" }),
      }),
      calculation,
    ).methodCode,
    "WALLET",
  );
  for (const paymentMethod of [null, "", "BANK_TRANSFER", "invalid"]) {
    assert.throws(() => ports.preparePaymentMethod({ ...base, payload: { ...base.payload, paymentMethod } }, calculation));
  }
  assert.throws(() => SERVICE.DefaultPaymentProviderSelectionService.newIntent("WALLET"), /available/);
  const loyaltyReward = ports.preparePaymentMethod(
    Object.assign({}, base, {
      payload: Object.assign({}, base.payload, {
        paymentMethod: "LOYALTY_REWARD",
        walletCode: "wallet-1",
        rewardAmount: "25.00",
      }),
    }),
    calculation,
  );
  assert.equal(loyaltyReward.methodCode, "LOYALTY_REWARD");
  assert.equal(loyaltyReward.providerCode, undefined);
  assert.equal(loyaltyReward.providerToken, undefined);
  assert.equal(loyaltyReward.walletCode, "wallet-1");
  assert.equal(loyaltyReward.amount, "25.00");
  assert.equal(loyaltyReward.currency, "POINTS");

  for (const acceptTerms of [undefined, false, "true", 1]) {
    assert.throws(() => ports.preparePaymentMethod({
      ...base, payload: { ...base.payload, paymentMethod: "CASH_ON_DELIVERY", acceptTerms },
    }, calculation), /Cash on delivery requirements/);
  }

  const cod = ports.preparePaymentMethod(
    Object.assign({}, base, {
      payload: Object.assign({}, base.payload, {
        paymentMethod: "CASH_ON_DELIVERY",
        acceptTerms: true,
      }),
    }),
    calculation,
  );
  assert.equal(cod.methodCode, "CASH_ON_DELIVERY");
  assert.equal(cod.providerToken, undefined);

  const recorded = await ports.recordOfflineAuthorization(base, cod);
  assert.equal(recorded.status, "AUTHORIZED");
  assert.equal(recorded.evidence.providerRequired, false);
});

test("Checkout authorization routes Loyalty reward payment through the Loyalty reward provider", async t => {
  const calls = [];
  global.CONFIG = { get: () => ({ enabled: true }) };
  global.SERVICE.DefaultPaymentExecutionService = {
    execute: async (request, adapter, repository) => {
      calls.push({ request, adapter });
      const response = await adapter.execute(request);
      return repository.record(require("./paymentOwnerFixture").receipt(request, response.status, response.reference));
    },
  };
  global.SERVICE.DefaultLoyaltyRewardPaymentProviderService = {
    code: "loyalty-reward-points",
    admitNew: () => true,
    execute: async (request) => ({
      status: "AUTHORIZED",
      reference: "reservation-1",
      walletCode: request.walletCode,
    }),
  };
  global.SERVICE.DefaultPaymentTransactionEntryService.get = async () => ({ code: "SUC_FIND_00000", count: 0, result: [] });

  const previous = { NODICS: global.NODICS, UTILS: global.UTILS };
  t.after(() => Object.assign(global, previous));
  const rows = [];
  global.UTILS = { createModelName: name => name };
  global.NODICS = { getModels: () => ({ checkoutCheckpoint: { primaryKey: "code",
    rawSchema: { definition: { revision: { type: "int" } } }, compareAndSetItem() {}, updateItems() {} } }) };
  SERVICE.DefaultModelConcurrencyService = { getField: () => undefined };
  SERVICE.DefaultDatabaseModelHandlerService = { inspectIndexes: async () => ({ versioned: false,
    indexes: [{ unique: true, key: { code: 1 } }] }) };
  SERVICE.DefaultCheckoutCheckpointService = {
    save: async r => {
      assert.equal(r.options.insertOnly, true);
      if (rows.some(row => row.code === r.model.code)) throw new Error("duplicate journal");
      rows.push(structuredClone(r.model));
      return { code: "SUC_SAVE_00000", result: structuredClone(r.model) };
    },
    get: async r => {
      const result = rows.filter(row => Object.entries(r.query).every(([key, value]) => row[key] === value));
      return { code: "SUC_FIND_00000", count: result.length, result: structuredClone(result) };
    },
  };
  SERVICE.DefaultCheckoutPlacementPortsService = ports;
  SERVICE.DefaultCheckoutCompensationRecoveryService = require("../src/service/defaultCheckoutCompensationRecoveryService");
  const created = ports.create();
  const request = {
    tenant: "default", enterpriseCode: "merchant", ownerId: "customer-1",
    ownerRef: { module: "profile", schema: "customer", code: "customer-1" },
    actorRef: { principalType: "customer", code: "customer-1" }, participantEnterpriseCode: "participant",
    idempotencyKey: "checkout-1", correlationId: "corr-1",
    authData: { tenant: "default", enterpriseCode: "participant" },
    payload: { orderCode: "order-1", cartCode: "cart-1", paymentMethod: "LOYALTY_REWARD",
      walletCode: "wallet-1", programCode: "rewards", rewardTypeCode: "points", rewardAmount: "25.00" },
  };
  const checkpoint = { ...structuredClone(request), completed: ["VALIDATED", "CALCULATED", "RESERVED", "DIGITAL_RESERVED"],
    results: { reservation: [] } };
  const calculation = { totalAmount: "141.00", currency: "USD" };
  await assert.rejects(created.authorizePayment(request, calculation), /Original Payment checkpoint/);
  assert.equal(calls.length, 0); assert.equal(rows.length, 0);
  const execute = SERVICE.DefaultPaymentExecutionService.execute;
  SERVICE.DefaultPaymentExecutionService.execute = async (...args) => {
    assert.equal(rows.length, 1, "original journal must precede provider dispatch");
    assert.equal(rows[0].evidence.originalPaymentDispatch.paymentKey, "checkout-1:payment");
    assert.deepEqual(rows[0].evidence.ownerRef, request.ownerRef);
    assert.deepEqual(rows[0].evidence.actorRef, request.actorRef);
    assert.equal(rows[0].evidence.originalAuthorization.amount, "25.00");
    return execute(...args);
  };
  const authorization = await created.authorizePayment(request, calculation, [], checkpoint);
  await assert.rejects(created.authorizePayment(request, calculation, [], checkpoint), /duplicate journal/);
  assert.equal(calls.length, 1, "a duplicate journal cannot redispatch Payment");

  assert.equal(calls[0].adapter.code, "loyalty-reward-points");
  assert.equal(calls[0].request.methodCode, "LOYALTY_REWARD");
  assert.equal(calls[0].request.walletCode, "wallet-1");
  assert.equal(authorization.providerReference, "reservation-1");
  delete global.CONFIG;
});

test("Checkout placement requests internal Cart calculation evidence for reservation", async () => {
  let calculateRequest;
  global.SERVICE.DefaultCartOperationService = {
    calculate: async (request) => {
      calculateRequest = request;
      return { entries: [{ code: "cart-entry", quantity: "1" }] };
    },
  };
  const created = ports.create();
  const request = {
    tenant: "default",
    ownerId: "customer-1",
    payload: {
      cartCode: "cart-1",
      expectedCartRevision: "1",
      calculationCode: "calc-1",
    },
  };
  await created.calculateCart(request);
  assert.equal(calculateRequest.internalUse, true);
  assert.equal(calculateRequest.cartCode, "cart-1");
});

test("Checkout order creation persists promotion summary evidence for backoffice views", async () => {
  const saved = [];
  const persistedCart = { code: "cart-1", tenant: "default", enterpriseCode: "enterprise-x",
    ownerId: "customer-1", storeCode: "published-store", currency: "USD", revision: 1 };
  global.SERVICE.DefaultCartOperationService = {
    cartSnapshot: async request => {
      assert.equal(request.cartCode, persistedCart.code);
      assert.equal(request.tenant, persistedCart.tenant);
      assert.equal(request.enterpriseCode, persistedCart.enterpriseCode);
      assert.equal(request.ownerId, persistedCart.ownerId);
      return { ...persistedCart };
    },
  };
  global.SERVICE.DefaultCommerceOrderService = {
    save: async (request) => {
      saved.push({ service: "order", model: request.model });
      return { code: "SUC_SAVE_00000", result: request.model };
    },
  };
  global.SERVICE.DefaultCommerceOrderEntryService = {
    save: async (request) => {
      saved.push({ service: "entry", model: request.model });
      return { code: "SUC_SAVE_00000", result: request.model };
    },
  };
  const created = ports.create();
  const order = await created.createOrder(
    {
      tenant: "default",
      enterpriseCode: "enterprise-x",
      ownerId: "customer-1",
      idempotencyKey: "checkout-1",
      correlationId: "corr-1",
      payload: { orderCode: "order-1", cartCode: "cart-1" },
    },
    {
      code: "calc-1",
      enterpriseCode: "enterprise-x",
      subtotal: "129.00",
      discountAmount: "6.45",
      taxAmount: "6.13",
      totalAmount: "128.68",
      currency: "USD",
      decisions: {
        discount: {
          promotionCode: "coupon5",
          couponCode: "coupon-row-1",
          discountAmount: "6.45",
        },
      },
      entries: [
        {
          code: "entry-1",
          productCode: "dress-1",
          sku: "DRESS-1",
          quantity: "1",
          unitAmount: "129.00",
        },
      ],
    },
    [],
    { providerReference: "pay-1" },
    [],
  );

  assert.equal(order.promotionDiscountAmount, "6.45");
  assert.equal(order.subtotalAmount, "129.00");
  assert.equal(order.taxAmount, "6.13");
  assert.equal(order.promotionCode, "coupon5");
  assert.equal(order.couponCode, "coupon-row-1");
  assert.equal(order.evidence.storeCode, persistedCart.storeCode);
  assert.equal(
    saved.find((item) => item.service === "order").model.enterpriseCode,
    "enterprise-x",
  );
});

test("Checkout completion retires customer Cart intake and active entries", async t => {
  const updates = [];
  const repository = (service, row) => ({
    get: async ({ query }) => {
      const result = Object.entries(query).every(([key, value]) => row[key] === value) ? [structuredClone(row)] : [];
      return { code: "SUC_FIND_00000", count: result.length, result };
    },
    update: async request => {
      assert.equal(request.options.upsert, false);
      assert.ok(Object.entries(request.query).every(([key, value]) => row[key] === value));
      updates.push({ service, query: request.query, model: request.model });
      Object.assign(row, request.model.$set);
      return { code: "SUC_UPD_00000", result: { acknowledged: true, matchedCount: 1, modifiedCount: 1 } };
    },
  });
  const scope = { tenant: 'default', ownerId: 'customer-1', enterpriseCode: 'merchant' };
  const input = { ...scope, authData: { tenant: scope.tenant }, idempotencyKey: 'checkout-1',
    correlationId: 'corr-1', payload: { cartCode: 'cart-1', orderCode: 'order-1' } };
  global.SERVICE.DefaultCartService = repository('cart', { ...scope, code: 'cart-1', storeCode: 'store',
    status: 'ACTIVE', active: true, revision: 3 });
  global.SERVICE.DefaultCartEntryService = repository('entry', { ...scope, code: 'entry-1', cartCode: 'cart-1',
    status: 'ACTIVE', active: true, revision: 1 });
  const oldConfig = global.CONFIG;
  const oldUtils = global.UTILS;
  const oldNodics = global.NODICS;
  t.after(() => { global.CONFIG = oldConfig; global.UTILS = oldUtils; global.NODICS = oldNodics; });
  global.CONFIG = { get: () => undefined };
  SERVICE.DefaultStoreContextService = require('../../../../baseCommerce/modules/store/src/service/defaultStoreContextService');
  const cart = require('../../cart/src/service/defaultCartOperationService');
  SERVICE.DefaultCartOperationService = cart;
  require('../../cart/test/helpers/cartWriteClaimFixture').installCartWriteClaimFixture();
  let row;
  SERVICE.DefaultCheckoutCheckpointService = require('./basketClaimFixture').checkpointRepository(() => row, value => { row = value; });
  const claim = await cart.acquireCheckoutClaim(input, 'order-1');
  await cart.startCheckoutEffects(input, claim);
  const completed = await ports.create().complete({ ...input, cartWriteClaim: claim, results: {}, completed:
    ['VALIDATED','CALCULATED','RESERVED','DIGITAL_RESERVED','AUTHORIZED','ORDERED','DIGITAL_SOLD','RELEASED','DIGITAL_DELIVERED'] },
    { order: { code: 'order-1', cartCode: 'cart-1' } });
  assert.equal(
    updates.some(
      (update) =>
        update.service === "entry" && update.model.$set.status === "REMOVED",
    ),
    true,
  );
  assert.equal(
    updates.some(
      (update) =>
        update.service === "cart" && update.model.$set.active === false,
    ),
    true,
  );
  assert.equal(completed.evidence.cartClosure.orderedEntryCount, 1);
});

test("Checkout rejects unsuccessful authorization before order creation and compensates reservations", async () => {
  const placement = require("../src/service/defaultOrderPlacementService");
  const adapter = require("../../../../payment/modules/paymentProviders/modules/stripeProvider/src/service/defaultStripeSandboxAdapterService");
  const execution = require("../../../../payment/modules/paymentCore/src/service/defaultPaymentExecutionService");
  global.CONFIG = { get: key => key === "runtimeRole" ? { publication: "OPERATIONAL" }
    : key === "environment" ? { class: "LOCAL" } : {} };
  global.SERVICE.DefaultStripeSandboxAdapterService = adapter;
  global.SERVICE.DefaultPaymentExecutionService = execution;
  for (const [token, expectedStatus, errorCode] of [
    ["0002", "DECLINED", "ERR_CHECKOUT_PAYMENT_DECLINED"],
    ["0000", "CANCELLED", "ERR_CHECKOUT_PAYMENT_CANCELLED"],
  ]) {
    const entries = [];
    global.SERVICE.DefaultPaymentTransactionEntryService = {
      get: async ({ query }) => {
        const result = entries.filter(row => Object.entries(query).every(([key, value]) => row[key] === value));
        return { code: "SUC_FIND_00000", count: result.length, result };
      },
      save: async (request) => {
        entries.push(request.model);
        return { code: "SUC_SAVE_00000", result: request.model };
      },
    };
    const request = {
      tenant: "default",
      ownerId: "customer-1",
      idempotencyKey: `negative-${token}`,
      correlationId: `test-${token}`,
      authData: { tenant: "default" },
      payload: {
        orderCode: `order-${token}`,
        cartCode: "cart-1",
        paymentMethod: "CARD",
        providerToken: `tok_test_storefront_${token}`,
      },
    };
    const ownerPorts = ports.create();
    let created = false,
      compensated;
    await assert.rejects(
      placement.place(request, {
        findPlacement: async () => undefined,
        calculateCart: async () => ({ totalAmount: "10.00", currency: "AED" }),
        reserveInventory: async () => [{ code: "reservation-1" }],
        authorizePayment: ownerPorts.authorizePayment,
        createOrder: async () => {
          created = true;
        },
        compensate: async (checkpoint) => {
          compensated = checkpoint;
        },
      }),
      { code: errorCode },
    );
    assert.equal(created, false);
    assert.equal(entries[0].status, expectedStatus);
    assert.deepEqual(compensated.results.reservation, [
      { code: "reservation-1" },
    ]);
    assert.equal(compensated.completed.includes("AUTHORIZED"), false);
  }
  delete global.CONFIG;
});

test("a confirmed original Card authorization replays without a fresh selection or dispatch", async () => {
  const owner = require("./paymentOwnerFixture");
  const request = {
    tenant: "tenant", enterpriseCode: "enterprise", ownerId: "buyer", idempotencyKey: "attempt",
    payload: { orderCode: "order", cartCode: "cart", providerToken: "tok_test_card" },
  };
  const original = owner.receipt({ ...request, ...request.payload, idempotencyKey: "attempt:payment",
    operation: "AUTHORIZE", methodCode: "CARD", providerCode: "stripe-sandbox",
    paymentMode: "LOCAL_SANDBOX_DEMO", amount: "12.00", currency: "USD" }, "AUTHORIZED", "original");
  const saved = [[original], [original, original], []];
  SERVICE.DefaultPaymentProviderSelectionService = {
    ...owner.selection, newIntent: () => assert.fail("Fresh eligibility cannot select a prior payment"),
  };
  SERVICE.DefaultPaymentExecutionService = { execute: async () => assert.fail("No provider dispatch is allowed") };
  SERVICE.DefaultPaymentTransactionEntryService.get = async lookup => {
    assert.deepEqual(lookup.query, { tenant: "tenant", idempotencyKey: "attempt:payment",
      enterpriseCode: "enterprise", ownerId: "buyer" });
    assert.equal(lookup.options.skipItemCache, true);
    const result = saved.shift();
    return { code: result.length ? "SUC_FIND_00000" : "ERR_READ", result, count: result.length };
  };
  const calculation = { totalAmount: "12.00", currency: "USD" };
  const placement = ports.create();
  assert.deepEqual(await placement.authorizePayment(request, calculation), original);
  await assert.rejects(placement.authorizePayment(request, calculation), /Original Payment lookup is unconfirmed/);
  await assert.rejects(placement.authorizePayment(request, calculation), /Original Payment lookup is unconfirmed/);
});

test("Native Cart closure confirms the original Cart and entry, preserves an unrelated Cart and replays after reconnect", {
  skip: !process.env.NODICS_COMMERCE_NATIVE_MONGO_URI,
}, async t => {
  const persistence = require("../../../../baseCommerce/modules/promotion/test/helpers/nativePersistenceFixture");
  const native = await persistence.create(t, "cart");
  const tenant = native.tenant, auth = { tenant }, original = { tenant, ownerId: "buyer", enterpriseCode: "merchant" };
  const request = { ...original, idempotencyKey: 'placement', authData: auth, payload: { cartCode: 'cart-one', orderCode: 'order-one' } };
  const owner = require('../../cart/src/service/defaultCartOperationService');
  SERVICE.DefaultCartOperationService = owner;
  SERVICE.DefaultCartWriteClaimService = require('../../cart/src/service/defaultCartWriteClaimService');
  SERVICE.DefaultStoreContextService = require('../../../../baseCommerce/modules/store/src/service/defaultStoreContextService');
  const cart = { ...original, code: "cart-one", storeCode: "store", channelCode: "WEB", locale: "en",
    jurisdiction: "AE", currency: "AED", status: "ACTIVE", active: true, revision: 3, correlationId: "checkout-proof" };
  const entry = { ...original, cartCode: cart.code, code: "entry-one", productCode: "product", sku: "sku",
    quantity: "1", status: "ACTIVE", active: true, revision: 5, correlationId: "checkout-proof" };
  await ports.save(SERVICE.DefaultCartService, tenant, cart, auth);
  await ports.save(SERVICE.DefaultCartEntryService, tenant, entry, auth);
  await ports.save(SERVICE.DefaultCartService, tenant, { ...cart, code: "unrelated", ownerId: "another" }, auth);
  const orphan = { ...entry, code: "orphan-entry", cartCode: "missing-cart" };
  await ports.save(SERVICE.DefaultCartEntryService, tenant, orphan, auth);
  await assert.rejects(owner.acquireCheckoutClaim({ ...request, payload: { ...request.payload, cartCode: orphan.cartCode } }, 'order-one'));
  const [retained] = await ports.get(SERVICE.DefaultCartEntryService, tenant, { code: orphan.code }, auth, 1);
  assert.equal(retained.status, "ACTIVE"); assert.equal(retained.revision, orphan.revision);
  const claim = await owner.acquireCheckoutClaim(request, 'order-one');
  await owner.startCheckoutEffects(request, claim);
  const closed = await owner.finishCheckoutClaim(request, claim);
  assert.equal(closed.orderedEntryCount, 1);
  await native.reconnect();
  const read = async (service, code) => (await ports.get(service, tenant, { code }, auth, 1))[0];
  assert.equal((await read(SERVICE.DefaultCartService, cart.code)).revision, 4);
  assert.equal((await read(SERVICE.DefaultCartEntryService, entry.code)).revision, 6);
  assert.equal((await read(SERVICE.DefaultCartService, "unrelated")).status, "ACTIVE");
  const retainedClaim = await owner.retainedCheckoutClaim(request, 'order-one');
  assert.equal((await owner.finishCheckoutClaim(request, retainedClaim)).orderedEntryCount, 1);
  assert.equal((await read(SERVICE.DefaultCartService, cart.code)).revision, 4);
  await assert.rejects(ports.update(SERVICE.DefaultCartService, tenant, cart, { status: "ACTIVE" }, auth), /unconfirmed/);
  assert.equal((await read(SERVICE.DefaultCartService, cart.code)).status, "PLACED");
});

test("Native Cart serializes overlapping edits, retains the first receipt and finishes an interrupted checkout once after reconnect", {
  skip: !process.env.NODICS_COMMERCE_NATIVE_MONGO_URI,
}, async t => {
  const native = await require("../../../../baseCommerce/modules/promotion/test/helpers/nativePersistenceFixture").create(t, "cart");
  const tenant = native.tenant, cartCode = "reviewed-basket", orderCode = "reviewed-order";
  const authenticated = { tenant, ownerId: "buyer", enterpriseCode: "merchant", authData: { tenant } };
  const request = { ...authenticated, cartCode, idempotencyKey: "place", payload: { cartCode, orderCode, expectedCartRevision: "1" } };
  const service = require("../../cart/src/service/defaultCartOperationService");
  const writer = require("../../cart/src/service/defaultCartWriteClaimService");
  SERVICE.DefaultCartOperationService = service;
  SERVICE.DefaultCartWriteClaimService = writer;
  SERVICE.DefaultStoreContextService = require("../../../../baseCommerce/modules/store/src/service/defaultStoreContextService");
  const base = { tenant, enterpriseCode: "merchant", ownerId: "buyer", status: "ACTIVE", active: true, revision: 0,
    correlationId: "checkout-race-proof" };
  await ports.save(SERVICE.DefaultCartService, tenant, { ...base, code: cartCode, storeCode: "store", channelCode: "WEB",
    locale: "en", jurisdiction: "AE", currency: "AED" }, request.authData);
  await ports.save(SERVICE.DefaultCartEntryService, tenant, { ...base, code: "line", cartCode, productCode: "product",
    sku: "sku", quantity: "1" }, request.authData);
  const edit = key => ({ ...authenticated, cartCode, idempotencyKey: key, payload: { expectedRevision: "0" } });
  const original = SERVICE.DefaultCartWriteClaimRecordService.save;
  let enter, release;
  const savedEntry = new Promise(resolve => { enter = resolve; }), pause = new Promise(resolve => { release = resolve; });
  SERVICE.DefaultCartWriteClaimRecordService.save = async input => {
    if (input.model.state === "DONE") { enter(); await pause; throw Error("worker interrupted"); }
    return original(input);
  };
  const first = writer.edit(edit("first-edit"), "UPDATE", "line", { quantity: "2" });
  try {
    await savedEntry;
    await assert.rejects(writer.edit(edit("competitor"), "UPDATE", "line", { quantity: "3" }), { code: "ERR_CART_WRITE_CONFLICT" });
    await assert.rejects(service.acquireCheckoutClaim(request, orderCode), { code: "ERR_CART_WRITE_CONFLICT" });
  } finally { release(); }
  await assert.rejects(first, /worker interrupted/);
  SERVICE.DefaultCartWriteClaimRecordService.save = original;
  await native.reconnect();
  await writer.edit(edit("first-edit"), "UPDATE", "line", { quantity: "2" });
  await writer.edit(edit("first-edit"), "UPDATE", "line", { quantity: "2" });
  const read = async (service, query) => (await ports.get(service, tenant, query, request.authData, 1))[0];
  assert.equal((await read(SERVICE.DefaultCartService, { code: cartCode })).revision, 1);
  const changed = await read(SERVICE.DefaultCartEntryService, { code: "line" });
  assert.equal(changed.revision, 1); assert.equal(changed.quantity, "2");

  const handle = await service.acquireCheckoutClaim(request, orderCode);
  const starts = await Promise.allSettled([service.startCheckoutEffects(request, handle), service.startCheckoutEffects(request, handle)]);
  assert.equal(starts.filter(result => result.status === "fulfilled").length, 1);
  assert.equal(starts.filter(result => result.status === "rejected" && result.reason.code === "ERR_CART_WRITE_CONFLICT").length, 1);
  const update = SERVICE.DefaultCartService.update;
  SERVICE.DefaultCartService.update = async () => { throw Error("stop before basket close"); };
  await assert.rejects(service.finishCheckoutClaim(request, handle), /stop before basket close/);
  assert.equal((await read(SERVICE.DefaultCartEntryService, { code: "line" })).status, "REMOVED");
  assert.equal((await read(SERVICE.DefaultCartService, { code: cartCode })).status, "ACTIVE");
  await assert.rejects(writer.edit(edit("late-edit"), "UPDATE", "line", { quantity: "4" }), { code: "ERR_CART_WRITE_CONFLICT" });
  SERVICE.DefaultCartService.update = update;
  await native.reconnect();
  const retained = await service.retainedCheckoutClaim(request, orderCode);
  const closed = await service.finishCheckoutClaim(request, retained);
  assert.deepEqual(closed, { cartCode, cartClosed: true, orderedEntryCount: 1 });
  assert.deepEqual(await service.finishCheckoutClaim(request, retained), closed);
  assert.equal((await read(SERVICE.DefaultCartEntryService, { code: "line" })).revision, 2);
  assert.equal((await read(SERVICE.DefaultCartService, { code: cartCode })).revision, 2);
});
