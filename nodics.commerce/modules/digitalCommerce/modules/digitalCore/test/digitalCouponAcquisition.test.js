/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
const source = require("../src/service/defaultDigitalCommerceCouponAcquisitionService");
const entitlement = require("../src/service/defaultDigitalCommerceEntitlementService");
const defaults = require("../config/properties").digitalCore;
/**
 * @module digitalCore/test/digitalCouponAcquisition
 * @description Exercises actual coupon acquisition readers against isolated generated persistence and domain
 *   receipts; not installed-provider acceptance.
 * @layer test
 * @owner digitalCore
 * @override Extend the digitalCore test fixtures and expectations when this owner contract changes.
 */
function fixture(type = "REWARDS", enterprise = false) {
  const ownerRef = { type: enterprise ? "ENTERPRISE" : "CUSTOMER", code: enterprise ? "shop" : "customer" };
  const canonical = { module: "profile", schema: ownerRef.type.toLowerCase(), code: ownerRef.code };
  const ownerId = enterprise ? "shop" : "login";
  const r = { tenant: "t", enterpriseCode: "shop", ownerId, ownerRef, authorization: "Bearer original",
    authData: { tenant: "t", enterpriseCode: "shop", principalType: enterprise ? "human" : "customer", tokenType: "access", loginId: "actor" },
    idempotencyKey: "checkout:digital:entry:0", couponCode: "coupon", payload: { couponCode: "coupon", orderCode: "order",
      cartCode: "cart", entryCode: "entry", productCode: "product", sku: "sku", certificateCodes: type === "REWARDS" ? [] : ["certificate"] } };
  const settings = structuredClone(defaults), db = {}, owner = { ...source }, calls = [];
  const scope = { tenant: "t", enterpriseCode: "shop", ownerId, active: true };
  db.DefaultCartService = [{ ...scope, code: "cart", status: "PLACED", ownerRef: canonical, channelCode: "channel" }];
  db.DefaultCartEntryService = [{ ...scope, code: "entry", cartCode: "cart", status: "ACTIVE", ownerRef: canonical, productCode: "product", sku: "sku" }];
  db.DefaultCommerceOrderService = [{ ...scope, code: "order", cartCode: "cart", status: "PLACED", totalAmount: type === "CERTIFICATES" ? "0" : "10", currency: "PTS",
    evidence: { ownerRef: canonical, calculationCode: "calculation", storeCode: "store" } }];
  db.DefaultCartCalculationService = [{ ...scope, code: "calculation", cartCode: "cart", entries: [{ code: "entry", productCode: "product", sku: "sku",
    priceDecision: { tenant: "t", productCode: "product", currency: "PTS", storeCode: "store", priceRowCode: "price" } }] }];
  db.DefaultPaymentTransactionEntryService = type === "CERTIFICATES" ? [] : [{ ...scope, code: "capture", cartCode: "cart", orderCode: "order",
    status: "CAPTURED", currency: "PTS", totalAmount: "10", methodCode: "LOYALTY_REWARD", evidence: { operation: "CAPTURE" } }];
  db.DefaultCheckoutCheckpointService = [{ ...scope, code: "checkout", ownerId, idempotencyKey: "checkout", status: "COMPENSATION_REQUIRED",
    evidence: { completed: ["DIGITAL_RESERVED"], compensation: [] } }];
  const coupon = { ...scope, code: "coupon", offerAllocationCode: "allocation", status: "RESERVED", idempotencyKey: r.idempotencyKey,
    cartCode: "cart", orderCode: "order", sku: "sku" };
  const allocation = { code: "allocation", tenant: 't', enterpriseCode: 'shop', evidence: { status: "RESERVED", couponCode: "coupon", identity: { tenant: "t", ownerId, ownerRef,
    orderCode: "order", entryCode: "entry", productCode: "product", promotionCode: "offer", idempotencyKey: r.idempotencyKey,
    certificateCodes: r.payload.certificateCodes.slice() }, campaign: { code: 'offer',
      issuerEnterpriseRef: { moduleName: 'profile', schemaName: 'enterprise', code: 'shop' },
      vendorEnterpriseRef: { moduleName: 'profile', schemaName: 'enterprise', code: 'shop' },
      couponOffer: { requirements: { type, ...(type !== "CERTIFICATES" ? { priceRef: "price" } : {}) } } } } };
  let consumed = false, reserved = false;
  global.CONFIG = { get: name => name === "digitalCore" ? settings : undefined };
  global.FACADE = { DefaultCartCustomerFacade: { resolveContext: async input => ({ ...input, ownerRef: canonical, ownerId }) } };
  global.CLASSES = { NodicsError: class extends Error { constructor(code) { super(code); this.code = code; } } };
  global.SERVICE = { DefaultModuleService: { isLocalModuleActive: moduleName => ["digitalCore"].includes(moduleName), }, DefaultIdentityGovernanceService: { getSystemAuthData: () => ({ isSystem: true }) },
    DefaultCouponOfferService: { normalizeOffer: value => structuredClone(value) },
    DefaultPromotionOperationService: { readLifecycleCoupon: async () => structuredClone(coupon) },
    DefaultCouponAcquisitionPersistenceService: { read: async () => structuredClone(allocation) },
    DefaultCouponOfferAllocationService: { fenceInputs: async (_r, _coupon, direction) => {
      allocation.evidence.inputDisposition ||= direction; return allocation.evidence.inputDisposition;
    } },
    DefaultExactAmountService: { compare: (a, b) => Math.sign(Number(a) - Number(b)) },
    DefaultServiceTokenService: { requireRuntimePrincipal: input => input.authData },
    DefaultDigitalCommerceOwnershipService: { remote: async (input, phase, command) => {
      calls.push({ phase, command });
      if (phase === "coupon-reserve") reserved = true;
      if (phase === "coupon-consume") { if (!reserved) throw new Error("No original hold"); consumed = true; }
      if (phase === "coupon-release") { if (consumed) throw new Error("Already consumed"); reserved = false; }
      return { contractVersion: 1, tenant: input.tenant, enterpriseCode: input.enterpriseCode, ownerRef: command.ownerRef,
        operationKey: command.operationKey, orderCode: command.orderCode, certificates: command.certificateCodes.map(code => ({ code, ownerRef,
          valid: true, consumed, available: !consumed && !reserved, ...(reserved && !consumed ? { reservationCode: command.operationKey } : {}),
          ...(consumed ? { consumedBy: command.operationKey, consumedOrderCode: command.orderCode } : {}),
          categoryCode: "electronics", milestoneCodes: ["RECYCLED"] })) };
    } } };
  const install = name => { SERVICE[name] = { get: async input => {
    const selected = (db[name] || []).filter(row => Object.entries(input.query).every(([k, v]) => k.split(".").reduce((o, key) => o?.[key], row) === v))
      .sort((a, b) => a.code.localeCompare(b.code));
    const start = (input.searchOptions.pageNumber - 1) * input.searchOptions.pageSize;
    return { code: 'SUC_FIND_00000', acknowledged: true, count: selected.length, result: structuredClone(selected.slice(start, start + input.searchOptions.pageSize)) };
  } }; };
  for (const name of [...Object.keys(db), "DefaultDigitalEntitlementService", "DefaultDigitalDeliveryService"]) install(name);
  return { r, owner, settings, db, coupon, allocation, calls, ownerRef, scope, install };
}
test("framework bounds are complete and later-layer narrowing is enforced", () => {
  const f = fixture(); assert.equal(f.owner.settings().maximumCertificates, 100);
  f.settings.couponAcquisition.maximumCertificates = 1;
  assert.throws(() => f.owner.certificates(["a", "b"]));
  delete f.settings.couponAcquisition.maximumSourcePages; assert.throws(() => f.owner.settings());
});
test("actual authorization derives customer and Enterprise owners from fresh participant and persisted Cart evidence", async () => {
  for (const enterprise of [false, true]) {
    const f = fixture("REWARDS", enterprise);
    assert.deepEqual(await f.owner.authorize(f.r), { tenant: "t", ownerRef: f.ownerRef, ownerId: f.r.ownerId, orderCode: "order" });
    f.r.ownerRef.code = "actor"; await assert.rejects(f.owner.authorize(f.r));
  }
});
test("foreign Cart, failed generated envelopes, stale actor and changed owner evidence never grant acquisition", async () => {
  let f = fixture(); f.db.DefaultCartService[0].ownerRef.code = "foreign"; await assert.rejects(f.owner.authorize(f.r));
  f = fixture(); SERVICE.DefaultCartService.get = async () => ({ code: "ERR_READ", count: 0, result: [] }); await assert.rejects(f.owner.authorize(f.r));
  f = fixture(); FACADE.DefaultCartCustomerFacade.resolveContext = async () => { throw new Error("DENY"); }; await assert.rejects(f.owner.authorize(f.r));
  f = fixture(); const get = SERVICE.DefaultCartService.get; SERVICE.DefaultCartService.get = async r => { const rows = await get(r); f.r.authData.loginId = "other"; return rows; };
  await assert.rejects(f.owner.authorize(f.r));
});
test("rewards completion uses actual persisted capture and immutable Pricing row, without requiring a usable coupon", async () => {
  const f = fixture(); const result = await f.owner.completion(f.r);
  assert.equal(result.rewardCaptureReference, "capture"); assert.equal(f.coupon.status, "RESERVED"); assert.deepEqual(result.certificateCodes, []);
  f.db.DefaultCartCalculationService[0].entries[0].priceDecision.priceRowCode = "other";
  await assert.rejects(f.owner.completion(f.r));
});
test("certificate-only consumption creates no payment and BOTH requires captured points before consumption", async () => {
  for (const type of ["CERTIFICATES", "BOTH"]) {
    const f = fixture(type);
    await assert.rejects(f.owner.completion(f.r));
    await f.owner.reserveInputs(f.r);
    if (type === "BOTH") {
      f.db.DefaultPaymentTransactionEntryService[0].status = "PENDING";
      await assert.rejects(f.owner.completeInputs(f.r)); assert.equal(f.calls.some(c => c.phase === "coupon-consume"), false);
      f.db.DefaultPaymentTransactionEntryService[0].status = "CAPTURED";
    }
    const result = await f.owner.completeInputs(f.r);
    assert.equal(result.status, "COMPLETED"); assert.deepEqual(result.certificateCodes, ["certificate"]);
    assert.equal("rewardCaptureReference" in result, type === "BOTH");
    await assert.rejects(f.owner.releaseInputs(f.r));
  }
});
test("certificate evidence cannot substitute a different selected code or consumed order", async () => {
  const f = fixture("CERTIFICATES"), remote = SERVICE.DefaultDigitalCommerceOwnershipService.remote;
  SERVICE.DefaultDigitalCommerceOwnershipService.remote = async (...args) => { const value = await remote(...args); value.certificates[0].code = "foreign"; return value; };
  await assert.rejects(f.owner.readCertificateEligibility({ ...f.r, promotionCode: "offer", certificateCodes: ["certificate"], requirements: {} }));
});
test("unconfirmed recovery keeps holds; original persisted no-payment failure can release an unconsumed hold", async () => {
  const f = fixture("CERTIFICATES"); await f.owner.reserveInputs(f.r);
  f.db.DefaultCheckoutCheckpointService[0].status = "PROCESSING";
  await assert.rejects(f.owner.releaseInputs(f.r)); assert.equal(f.calls.some(c => c.phase === "coupon-release"), false);
  f.db.DefaultCheckoutCheckpointService[0].status = "COMPENSATION_REQUIRED";
  assert.deepEqual(await f.owner.releaseInputs(f.r), { status: "FAILED", orderCode: "order", couponUsable: false, inputsReconciled: true });
  f.allocation.evidence.status = "COMPLETED"; await assert.rejects(f.owner.failed(f.r));
});
test("full generated history is paginated, owner typed, actual redeemer retained, and late writes invalidate a snapshot", async () => {
  const f = fixture("REWARDS", true), when = "2026-01-01T00:00:00.000Z";
  f.settings.couponAcquisition.sourcePageSize = 2;
  const policy = { version: 2, promotionCode: "offer", originalOwnerRef: f.ownerRef, issuerEnterpriseRef: { code: "issuer" } };
  f.db.DefaultDigitalEntitlementService = ["a", "b", "c"].map(code => ({ ...f.scope, code, cartCode: "cart", orderCode: "order", providerCode: code,
    digitalDeliveryType: "COUPON_CODE", providerOwner: "promotion", purchasedAt: when, purchasePolicy: policy }));
  f.db.DefaultCartService[0].active = false;
  f.db.DefaultCheckoutCheckpointService.push({ ...f.scope, code: "order", orderCode: "order", status: "COMPLETED", evidence: { orderCode: "order", digitalDeliveryCodes: ["a", "b", "c"] } });
  f.db.DefaultDigitalDeliveryService = ["a", "b", "c"].map(code => ({ ...f.scope, code: "delivery:" + code, entitlementCode: code,
    orderCode: "order", providerCode: code, status: "DELIVERED", deliveryType: "COUPON_CODE" }));
  const marker = { receiptCode: "receipt", code: "redemption", enterpriseRef: { code: "redeemer" }, storeRef: { code: "outlet" }, confirmedAt: when };
  Object.assign(f.db.DefaultDigitalEntitlementService[0], { claimStatus: "REDEEMED", evidence: { merchantRedemption: marker } });
  f.db.DefaultDigitalDeliveryService.push({ ...f.scope, code: "receipt", entitlementCode: "a", orderCode: "order", providerCode: "a",
    status: "DELIVERED", deliveryType: "MERCHANT_RECEIPT", deliveredAt: when,
    evidence: { ...marker, redemptionCode: marker.code, fulfillmentStatus: "COMPLETED" } });
  const r = { tenant: "t", channelCode: "channel", pageSize: 2, authData: { tenant: "t", principalType: "service",
    modules: ["digitalCore", "promotion"], permissions: ["commerce.promotion.analytics"] } };
  const first = await f.owner.reportingEvents(r); assert.equal(first.events.length, 2); assert.equal(first.complete, false);
  const last = await f.owner.reportingEvents({ ...r, snapshotId: first.snapshotId, cursor: first.nextCursor });
  const redemption = last.events.find(e => e.kind === "REDEMPTION");
  assert.equal(redemption.redeemerEnterpriseCode, "redeemer"); assert.deepEqual(redemption.ownerRef, f.ownerRef); assert.equal(redemption.historyKnown, true);
  assert.equal(last.complete, true); assert.equal(JSON.stringify(last).includes("actor"), false);
  f.db.DefaultDigitalEntitlementService[1].purchasedAt = "2025-01-01T00:00:00.000Z";
  await assert.rejects(f.owner.reportingEvents({ ...r, snapshotId: first.snapshotId, cursor: first.nextCursor }));
  await assert.rejects(f.owner.reportingEvents({ ...r, authData: { ...r.authData, principalType: "customer" } }));
});
test("explicit NONE retains validity, missing legacy expiry is not NONE, and v2 cannot refund", () => {
  fixture(); const rights = { ...entitlement };
  const item = { purchasedAt: "2026-01-01T00:00:00.000Z", purchasePolicy: { version: 2, purchasedAt: "2026-01-01T00:00:00.000Z",
    couponOffer: { expiry: { mode: "NONE" } }, finality: { refundable: false, transferable: false, singleUse: true } } };
  assert.deepEqual(rights.couponWindow(item), { mode: "NONE", expired: false });
  assert.equal(rights.revocationPolicy(item, "REFUND").policyDecision, "BLOCKED");
  assert.throws(() => rights.couponWindow({ purchasedAt: item.purchasedAt }));
  item.validTo = "2027-01-01T00:00:00.000Z"; assert.throws(() => rights.couponWindow(item));
});

/** Uses the actual merchant writer's Date-valued receipt, rather than a string-only reporting double. */
function persistedReportFixture() {
  const f = fixture('REWARDS', true), when = '2026-01-01T00:00:00.697Z';
  const marker = { receiptCode: 'receipt', code: 'redemption', merchantCode: 'redeemer', mode: 'STAFF', confirmationKey: 'confirm',
    enterpriseRef: { moduleName: 'profile', schemaName: 'enterprise', code: 'redeemer' },
    storeRef: { moduleName: 'store', schemaName: 'store', code: 'outlet' }, confirmedAt: when };
  const item = { ...f.scope, code: 'entitlement', cartCode: 'cart', orderCode: 'order', providerCode: 'coupon',
    digitalDeliveryType: 'COUPON_CODE', providerOwner: 'promotion', purchasedAt: new Date('2026-01-01T00:00:00.123Z'),
    purchasePolicy: { version: 2, promotionCode: 'offer', originalOwnerRef: f.ownerRef, issuerEnterpriseRef: { code: 'issuer' } },
    claimStatus: 'REDEEMED', evidence: { merchantRedemption: marker } };
  f.db.DefaultDigitalEntitlementService = [item];
  f.db.DefaultCartService[0].active = false;
  f.db.DefaultCheckoutCheckpointService.push({ ...f.scope, code: 'completed', orderCode: 'order', status: 'COMPLETED',
    evidence: { orderCode: 'order', digitalDeliveryCodes: ['coupon'] } });
  const merchant = require('../src/service/defaultDigitalCommerceMerchantService');
  const receipt = merchant.merchantReceiptModel({ tenant: 't' }, item, marker,
    { code: 'redeemer', mode: 'STAFF', store: { code: 'outlet' } }, 'confirm');
  assert(receipt.deliveredAt instanceof Date);
  f.db.DefaultDigitalDeliveryService = [{ ...f.scope, code: 'delivery', entitlementCode: item.code, orderCode: 'order',
    providerCode: 'coupon', status: 'DELIVERED', deliveryType: 'COUPON_CODE' }, receipt];
  return { ...f, item, marker, receipt, when, reportRequest: { tenant: 't', channelCode: 'channel' } };
}

test('report preserves milliseconds from actual persisted merchant receipt model', async () => {
  const f = persistedReportFixture();
  const events = await f.owner.reportSource(f.reportRequest, '2026-01-01T00:00:01.000Z');
  assert.equal(events.find(e => e.kind === 'PURCHASE').confirmedAt, '2026-01-01T00:00:00.123Z');
  assert.equal(events.find(e => e.kind === 'REDEMPTION').confirmedAt, f.when);
  f.receipt.deliveredAt = new Date('2026-01-01T00:00:00.698Z');
  await assert.rejects(f.owner.reportSource(f.reportRequest, '2026-01-01T00:00:01.000Z'));
});

test('report cutoff preserves subsecond boundaries for persisted purchases and receipts', async () => {
  const f = persistedReportFixture();
  assert.deepEqual(await f.owner.reportSource(f.reportRequest, '2026-01-01T00:00:00.122Z'), []);
  const events = await f.owner.reportSource(f.reportRequest, '2026-01-01T00:00:00.696Z');
  assert.deepEqual(events.map(e => e.kind), ['PURCHASE']);
  f.receipt.deliveredAt = new Date(NaN);
  await assert.rejects(f.owner.reportSource(f.reportRequest, '2026-01-01T00:00:01.000Z'));
});

/** Builds canonical Pricing and Payment records over this suite's isolated generated-row repository. */
function ordinaryPaymentFixture(methodCode = "CARD") {
  const f = fixture("PAYMENT"), { r, owner, db } = f;
  const execution = require("../../../../payment/modules/paymentCore/src/service/defaultPaymentExecutionService");
  const selector = require("../../../../payment/modules/paymentCore/src/service/defaultPaymentProviderSelectionService");
  const stripe = require("../../../../payment/modules/paymentProviders/modules/stripeProvider/src/service/defaultStripeSandboxAdapterService");
  const wallet = { code: "wallet", execute() { throw Error("No provider mutation in a receipt proof"); } };
  const adapter = methodCode === "CARD" ? stripe : wallet;
  const exact = require("../../../../baseCommerce/modules/pricing/src/service/defaultExactAmountService");
  const pricing = require("../../../../baseCommerce/modules/pricing/src/service/defaultPricingDecisionService");
  SERVICE.DefaultPaymentExecutionService = execution;
  SERVICE.DefaultPaymentProviderSelectionService = { ...selector, configuration: () => ({ providerBindings: {
    [adapter.code]: { serviceName: "DefaultTestPaymentService", methods: [methodCode], operations: ["AUTHORIZE", "CAPTURE"] }
  } }) };
  SERVICE.DefaultTestPaymentService = adapter;
  SERVICE.DefaultPaymentRefundExecutionService = { ...require("../../../../payment/modules/paymentCore/src/service/defaultPaymentRefundExecutionService"),
    serviceAuthData: () => ({ isSystem: true }) };
  SERVICE.DefaultExactAmountService = exact;
  const order = db.DefaultCommerceOrderService[0], calc = db.DefaultCartCalculationService[0], entry = calc.entries[0];
  r.ownerId = "customer";
  for (const rows of Object.values(db)) for (const row of rows) if (row.ownerId === "login") row.ownerId = r.ownerId;
  f.allocation.evidence.identity.ownerId = r.ownerId;
  const original = { principalType: "customer", code: "signed-subject", loginId: "actor", enterpriseCode: "shop" };
  r.actorRef = original; r.participantEnterpriseCode = "shop"; r.storeCode = "store";
  r.payload.certificateCodes = []; f.allocation.evidence.identity.certificateCodes = [];
  db.DefaultCartService[0].storeCode = "store";
  FACADE.DefaultCartCustomerFacade.resolveContext = async input => ({ ...input, actorRef: structuredClone(original),
    ownerRef: order.evidence.ownerRef, ownerId: r.ownerId });
  const request = { tenant: "t", enterpriseCode: "shop", ownerId: r.ownerId, actorRef: original,
    ownerRef: order.evidence.ownerRef, participantEnterpriseCode: "shop", orderCode: "order", cartCode: "cart",
    methodCode, currency: "USD", amount: "10", ...(adapter.paymentMode ? { paymentMode: adapter.paymentMode } : {}) };
  const authorizationRef = "sim_" + "a".repeat(24);
  const authorization = { ...request, operation: "AUTHORIZE", idempotencyKey: "checkout:payment" };
  const capture = { ...request, operation: "CAPTURE", idempotencyKey: "checkout:payment:capture", providerReference: authorizationRef,
    ...(adapter.paymentMode ? { sandboxMode: adapter.paymentMode } : {}) };
  db.DefaultPaymentTransactionEntryService = [
    { ...execution.transactionModel(authorization, adapter, { status: "AUTHORIZED", reference: authorizationRef }), active: true, code: "order:authorization" },
    { ...execution.transactionModel(capture, adapter, methodCode === "CARD" ? adapter.captureOriginal(capture)
      : { status: "CAPTURED", reference: "walletCapture" }), active: true, code: "order:capture" }
  ];
  Object.assign(order, { currency: "USD", idempotencyKey: "checkout" });
  Object.assign(order.evidence, { actorRef: original, participantEnterpriseCode: "shop",
    digitalReservationCodes: ["coupon"], paymentMethod: methodCode, paymentProvider: adapter.code, paymentReference: authorizationRef });
  Object.assign(calc, { currency: "USD", totalAmount: "10", discountAmount: "0", status: "CURRENT" });
  entry.quantity = "1";
  entry.priceDecision = pricing.decide({ tenant: "t", productCode: "product", storeCode: "store", currency: "USD", quantity: "1" },
    { code: "price", tenant: "t", currency: "USD", unitAmount: "10" }, exact);
  db.DefaultCommerceOrderEntryService = [{ tenant: "t", enterpriseCode: "shop", ownerId: r.ownerId, code: "order:entry",
    cartCode: "cart", orderCode: "order", idempotencyKey: "checkout:order-entry:entry", active: true, status: "PLACED",
    sku: "sku", productCode: "product", quantity: "1", unitAmount: entry.priceDecision.unitAmount,
    evidence: { actorRef: original, ownerRef: order.evidence.ownerRef, participantEnterpriseCode: "shop", digitalReservationCodes: ["coupon"],
      lineAmount: entry.priceDecision.totalAmount, priceDecision: structuredClone(entry.priceDecision) } }];
  f.install("DefaultCommerceOrderEntryService");
  return { ...f, order, calc, entry, capture: db.DefaultPaymentTransactionEntryService[1], requirements: f.allocation.evidence.campaign.couponOffer.requirements };
}

test("ordinary CARD rechecks Payment's offline receipt, WALLET rechecks its retained provider, and neither uses rewards or certificates", async () => {
  for (const method of ["CARD", "WALLET"]) {
    const f = ordinaryPaymentFixture(method);
    assert.equal(f.owner.assertPricedCouponPayment(f.requirements, f.entry, f.calc, method, { tenant: "t", storeCode: "store" }), true);
    assert.deepEqual(await f.owner.reserveInputs(f.r), { status: "RESERVED", orderCode: "order", certificateCodes: [] });
    const proof = { status: "COMPLETED", orderCode: "order", ownerRef: f.ownerRef, certificateCodes: [], paymentCaptureReference: "order:capture" };
    assert.deepEqual(await f.owner.completeInputs(f.r), proof);
    assert.deepEqual(await f.owner.completion(f.r), proof);
    assert.deepEqual(f.calls, []);
    assert.equal(f.db.DefaultPaymentTransactionEntryService.length, 2);
  }
});

test("paid coupon preflight rejects noncash methods, substituted Pricing, scope and zero price before reservation commit", () => {
  const f = ordinaryPaymentFixture();
  const scope = { tenant: "t", storeCode: "store" };
  for (const method of ["LOYALTY_REWARD", "CASH_ON_DELIVERY", undefined])
    assert.throws(() => f.owner.assertPricedCouponPayment(f.requirements, f.entry, f.calc, method, scope));
  for (const change of [{ priceRowCode: "different" }, { tenant: "other" }, { storeCode: "other" },
    { productCode: "other" }, { currency: "AED" }, { quantity: "2" }, { unitAmount: "0" }, { totalAmount: "9" }])
    assert.throws(() => f.owner.assertPricedCouponPayment(f.requirements, { ...f.entry, priceDecision: { ...f.entry.priceDecision, ...change } }, f.calc, "CARD", scope));
  assert.throws(() => f.owner.assertPricedCouponPayment(f.requirements, f.entry, { ...f.calc, totalAmount: "0" }, "CARD", scope));
});

test("paid coupon commitment refuses changed actor, merchant, Store, entry, SKU, price, provider, mode and reversed receipts", async () => {
  const changes = [
    f => { f.r.actorRef = { ...f.r.actorRef, code: "other" }; }, f => { f.r.storeCode = "other"; },
    f => { f.capture.tenant = "other"; }, f => { f.capture.enterpriseCode = "other"; }, f => { f.capture.cartCode = "other"; },
    f => { f.capture.ownerId = "other"; }, f => { f.capture.orderCode = "other"; }, f => { f.capture.currency = "AED"; },
    f => { f.capture.totalAmount = "11"; }, f => { f.capture.methodCode = "LOYALTY_REWARD"; },
    f => { f.capture.evidence.participant.actorRef.code = "other"; }, f => { f.capture.evidence.paymentIntent.providerReference = "other"; },
    f => { f.capture.evidence.originalCaptureReceipt.reference = "other"; }, f => { f.capture.status = "PENDING"; },
    f => { f.capture.reconciliationRequired = true; }, f => { f.order.evidence.paymentProvider = "other"; },
    f => { f.order.evidence.paymentReference = "other"; }, f => { f.order.totalAmount = "11"; },
    f => { f.db.DefaultCommerceOrderEntryService[0].sku = "other"; },
    f => { f.db.DefaultCommerceOrderEntryService[0].evidence.digitalReservationCodes = []; },
    f => { f.db.DefaultCommerceOrderEntryService[0].evidence.priceDecision.priceRowCode = "other"; },
    f => { f.allocation.evidence.identity.certificateCodes = ["certificate"]; },
    f => { f.db.DefaultPaymentTransactionEntryService.pop(); },
    f => { f.db.DefaultPaymentTransactionEntryService.push({ ...f.capture, code: "reversed", evidence: { operation: "REFUND" } }); },
    f => { f.db.DefaultPaymentTransactionEntryService.push({ ...f.capture, code: "voided", evidence: { operation: "VOID" } }); }
  ];
  for (const [index, change] of changes.entries()) {
    const f = ordinaryPaymentFixture();
    change(f);
    await assert.rejects(f.owner.completeInputs(f.r), undefined, "changed proof " + index);
    assert.equal(f.allocation.evidence.inputDisposition, undefined, "no commit for changed proof " + index);
    assert.deepEqual(f.calls, []);
  }
});

test("shared cart discounts require provable positive coupon consideration before charge and on recovery", async () => {
  const f = ordinaryPaymentFixture(), scope = { tenant: "t", storeCode: "store" };
  const admit = () => f.owner.assertPricedCouponPayment(f.requirements, f.entry, f.calc, "CARD", scope);
  f.calc.discountAmount = "1";
  assert.equal(admit(), true);
  f.calc.discountAmount = "10";
  assert.throws(admit, { code: "ERR_DIGITAL_COUPON_DISCOUNT_VALUE" });
  f.calc.entries.push({ code: "another" });
  assert.throws(admit, { code: "ERR_DIGITAL_COUPON_DISCOUNT_SCOPE" });
  await assert.rejects(f.owner.completeInputs(f.r), { code: "ERR_DIGITAL_COUPON_DISCOUNT_SCOPE" });
  assert.equal(f.allocation.evidence.inputDisposition, undefined);
  f.calc.discountAmount = "0";
  assert.equal(admit(), true);
  f.calc.entries.pop();
  f.entry.quantity = "2";
  f.entry.priceDecision = { ...f.entry.priceDecision, quantity: "2", totalAmount: "20" };
  f.calc.discountAmount = "1";
  assert.throws(admit, { code: "ERR_DIGITAL_COUPON_DISCOUNT_SCOPE" });
});

test("current paid coupon read fails after reversal but original completed proof remains available for historical inspection", async () => {
  const f = ordinaryPaymentFixture();
  const promise = { version: 2, originalOwnerRef: f.ownerRef, couponOffer: structuredClone(f.allocation.evidence.campaign.couponOffer) };
  const original = await f.owner.completeInputs(f.r);
  Object.assign(f.coupon, { soldTo: f.r.ownerId, purchasePolicy: promise });
  Object.assign(f.allocation.evidence, { status: "COMPLETED", completion: original });
  const item = { tenant: "t", enterpriseCode: "shop", ownerId: f.r.ownerId, purchasePolicy: promise, providerCode: "coupon",
    orderCode: "order", productCode: "product", orderEntryCode: "entry" };
  const expected = { ...original, requirementsType: "PAYMENT" };
  assert.deepEqual(await f.owner.purchasedCompletion(f.r, item, f.order), expected);
  f.db.DefaultPaymentTransactionEntryService.push({ ...f.capture, code: "refund", evidence: { operation: "REFUND" } });
  await assert.rejects(f.owner.purchasedCompletion(f.r, item, f.order));
  assert.deepEqual(await f.owner.purchasedCompletion(f.r, item), expected);
  f.allocation.evidence.completion.rewardCaptureReference = "malformed";
  await assert.rejects(f.owner.purchasedCompletion(f.r, item));
  assert.deepEqual(f.calls, []);
});

test("failed paid reservations release only after the original participant's terminal reversal, and spend no certificate", async () => {
  const f = ordinaryPaymentFixture(), checkpoint = f.db.DefaultCheckoutCheckpointService[0], evidence = checkpoint.evidence;
  const participant = f.capture.evidence.participant;
  const refund = { ...f.capture, code: "refund", status: "REFUNDED", idempotencyKey: "checkout:payment:refund", operation: "REFUND",
    evidence: { ...f.capture.evidence, operation: "REFUND", participant: structuredClone(participant) } };
  f.db.DefaultPaymentTransactionEntryService.push(refund);
  Object.assign(evidence, { ...structuredClone(participant), completed: ["AUTHORIZED", "PAYMENT_CAPTURED"],
    couponAcquisitionRecovery: { paymentAttemptUnconfirmed: false },
    paymentCompensationIntent: { tenant: "t", enterpriseCode: "shop", ownerId: f.r.ownerId, orderCode: "order", cartCode: "cart",
      ...structuredClone(participant), methodCode: "CARD", operation: "REFUND", idempotencyKey: refund.idempotencyKey },
    compensation: [{ type: "PAYMENT_REFUND", status: "COMPLETED", idempotencyKey: refund.idempotencyKey, paymentTransactionCode: refund.code }] });
  refund.evidence.participant.actorRef.code = "anotherActor";
  await assert.rejects(f.owner.releaseInputs(f.r));
  assert.equal(f.allocation.evidence.inputDisposition, undefined);
  refund.evidence.participant = structuredClone(participant);
  assert.deepEqual(await f.owner.releaseInputs(f.r), { status: "FAILED", orderCode: "order", couponUsable: false, inputsReconciled: true });
  assert.equal(f.allocation.evidence.inputDisposition, "RELEASE");
  assert.deepEqual(f.calls, []);
});
