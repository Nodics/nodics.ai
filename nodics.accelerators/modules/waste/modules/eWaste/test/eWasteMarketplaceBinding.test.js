/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";
/** @module eWaste/test/eWasteMarketplaceBinding @description Tests framework-owned binding defaults and safe complete Commerce DTOs. @owner eWaste @layer test
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const test = require("node:test"), assert = require("node:assert/strict");
const marketplace = require("../src/service/defaultEWasteMarketplaceService");
const defaults = require("../config/properties").eWaste.marketplace;
const identities = ["storeCode", "currency", "jurisdiction", "programCode", "rewardTypeCode"];
const selected = () => ({ ...structuredClone(defaults), storeCode: "store", currency: "POINTS", jurisdiction: "AE",
  programCode: "governed-program", rewardTypeCode: "governed-points" });
const product = () => ({ productCode: "product", variantCodes: ["variant"], price: { currency: "POINTS", unitAmount: "2.5" },
  availability: { available: true }, localizedAttributes: { kind: "BUNDLE",
    bundleRef: { module: "digitalCore", schema: "digitalBundleManifest", code: "manifest" } } });
const fixture = settings => ({ ...marketplace, readBinding: async () => settings, experience: () => ({ settings: () => ({ marketplace: settings }) }) });

test("framework defines required runtime-specific binding identities as null without activating listing or ownership", async () => {
  for (const key of identities) assert.equal(defaults[key], null, key);
  for (const key of ["catalogVersion", "priceBookCode", "warehouseCode", "transferPolicyCode",
    "rewardSettlementPolicyCode", "carbonSettlementPolicyCode", "saleMode"])
    assert.equal(Object.hasOwn(defaults, key), false, key);
  assert.equal(Object.hasOwn(defaults, "listingPresentation"), false);
  assert.equal(defaults.locale, "en"); assert.equal(Object.hasOwn(defaults, "autoPublishListings"), false);
  assert.equal(defaults.digitalOwnership.enabled, null); assert.equal(defaults.digitalOwnership.qualified, null);
  assert.equal(fixture(defaults).commerceBinding(product()), null);
  await assert.rejects(fixture(defaults).products({}, "/products/discovery"), /binding is unavailable/);
});

test("adopted application binding supplies Product and reward selections only inside the exact tenant", async t => {
  const oldService = global.SERVICE;
  t.after(() => { global.SERVICE = oldService; });
  let row = { code: "app", tenant: "t", active: true, storeCode: "store",
    programCode: "governed-program", rewardTypeCode: "governed-points" };
  const reads = [], transport = [];
  const settings = { ...selected(), storeCode: null, programCode: null, rewardTypeCode: null };
  const service = {
    ...marketplace,
    experience: () => ({
      settings: tenant => tenant === "t" ? { applicationCode: "app", marketplace: settings } : {},
      store: () => ({ context: () => ({ authData: { isSystem: true } }) }),
      remote: async (...args) => { transport.push(args); return {}; },
    }),
  };
  global.SERVICE = { DefaultEWasteMarketplaceBindingService: { get: async input => {
    reads.push(input);
    return { code: "SUC_FIND_00000", count: row ? 1 : 0, result: row ? [row] : [] };
  } } };
  const request = { tenant: "t", payload: { storeCode: "untrusted" } };
  await service.products(request, "/products/discovery");
  const dto = await service.offer(request, product());
  assert.deepEqual(reads.map(read => read.query), [{ tenant: "t", code: "app" }]);
  assert.equal(transport[0][3], "/products/discovery");
  assert.deepEqual(Object.fromEntries(transport[0][7].params), { storeCode: "store", locale: "en" });
  assert.deepEqual([dto.commerce.storeCode, dto.commerce.programCode, dto.commerce.rewardTypeCode],
    ["store", "governed-program", "governed-points"]);
  await assert.rejects(service.products({ tenant: "foreign", authData: { tenant: "t" } }, "/test"), /binding is unavailable/);
  assert.equal(reads.length, 1);
  await assert.rejects(service.products({ tenant: "foreign" }, "/test"), /binding is unavailable/);
  settings.storeCode = "store";
  row.active = false;
  await assert.rejects(service.products({ tenant: "t" }, "/test"), /binding is unavailable/);
  row = undefined;
  await service.products({ tenant: "t" }, "/legacy");
  assert.equal(transport.length, 2);
  row = { code: "app", tenant: "t", active: true, storeCode: "store",
    programCode: "governed-program", rewardTypeCode: "governed-points",
    listingHandoffEnabled: true, digitalOwnership: { enabled: true, qualified: false } };
  let binding = await service.readBinding({ tenant: "t" });
  assert.equal(binding.listingHandoff.enabled, true);
  assert.equal(binding.digitalOwnership.enabled, true);
  assert.equal(binding.digitalOwnership.qualified, false);
  settings.listingHandoff = { enabled: false };
  binding = await service.readBinding({ tenant: "t" });
  assert.equal(binding.listingHandoff.enabled, false);
  const get = SERVICE.DefaultEWasteMarketplaceBindingService.get;
  for (const changed of [{ failed: true }, { total: 2 }, { code: "SUC_SAVE_00000" }]) {
    SERVICE.DefaultEWasteMarketplaceBindingService.get = async input => ({ ...await get(input), ...changed });
    await assert.rejects(service.readBinding({ tenant: "t" }), /binding is unavailable/);
  }
  SERVICE.DefaultEWasteMarketplaceBindingService.get = get;
  row.digitalOwnership.qualified = "true";
  await assert.rejects(service.readBinding({ tenant: "t" }), /binding is unavailable/);
});

test("configured locale drives discovery and missing Product locale; retained Product locale takes precedence", async () => {
  const settings = { ...selected(), locale: "ar-AE" }, service = fixture(settings), calls = [];
  service.experience = () => ({ settings: () => ({ marketplace: settings }), remote: async (...args) => { calls.push(args); return {}; } });
  await service.products({ query: { locale: "injected" } }, "/products/discovery", { locale: "injected" });
  assert.equal(calls[0][7].params.get("locale"), "ar-AE");
  const first = await service.marketplaceOffer({}, product());
  assert.equal(first.commerce.locale, "ar-AE"); assert.equal(first.kind, "ASSET");
  assert.deepEqual(first.commerce, { storeCode: "store", currency: "POINTS", jurisdiction: "AE",
    programCode: "governed-program", rewardTypeCode: "governed-points", variantCode: "variant", locale: "ar-AE" });
  const localized = product(); localized.locale = "fr-CA";
  assert.equal((await service.offer({}, localized)).commerce.locale, "fr-CA");
  assert.equal(fixture(selected()).commerceBinding(product()).locale, defaults.locale);
});

test("marketplace reuses the exact HTTPS owner terms once per request without replacing current published pricing", async t => {
  const settings = { ...selected(), currency: null, jurisdiction: null }, service = fixture(settings), calls = [];
  const terms = { tenant: "tenant", storeCode: "store", currency: "POINTS", jurisdiction: "AE" };
  const oldService = global.SERVICE;
  t.after(() => { global.SERVICE = oldService; });
  const moduleOwner = { isLocalModuleActive: () => false };
  global.SERVICE = { DefaultModuleService: moduleOwner };
  service.experience = () => ({ settings: () => ({ marketplace: settings }), remote: async (...args) => {
    calls.push(args);
    return terms;
  } });
  const request = { tenant: "tenant", payload: { storeCode: "callerValue", currency: "OTHER", jurisdiction: "fake" } };
  const [first, second] = await Promise.all([service.offer(request, product()), service.offer(request, product())]);
  assert.deepEqual(first.commerce, second.commerce);
  assert.equal(first.commerce.currency, "POINTS");
  assert.equal(first.commerce.jurisdiction, "AE");
  assert.deepEqual(calls, [[request, "bidding", "commerce", "/internal/auctions/store-terms", "POST",
    { storeCode: "store" }, undefined, { secureTransport: { required: true } }]]);
  assert.equal(await service.offer(request, { ...product(), price: { currency: "OTHER", unitAmount: "2" } }), null);
  terms.storeCode = "other";
  await assert.rejects(service.offer({ ...request }, product()), /checkout terms are unavailable/);
  const authority = { publication: "OPERATIONAL" };
  Object.assign(moduleOwner, { isLocalModuleActive: name => name === "bidding", isCurrentRuntimeAuthority: value => value === authority });
  const experience = service.experience();
  service.experience = () => ({ ...experience, targetAuthority: name => name === "commerce" && authority });
  SERVICE.DefaultBiddingStorePolicyService = { customerTerms: async (tenant, storeCode) => ({ ...terms, tenant, storeCode }) };
  assert.equal((await service.offer({ ...request }, product())).commerce.storeCode, "store");
  assert.equal(calls.length, 2);
});

test("missing or malformed binding selectors never expose a partial purchase DTO", async () => {
  for (const key of identities) for (const value of [null, undefined, "", " bad", {}, "x".repeat(193)]) {
    const settings = selected(); settings[key] = value;
    assert.equal(await fixture(settings).offer({}, product()), null, key + " " + String(value));
    assert.equal(await fixture(settings).marketplaceOffer({}, product()), null);
  }
  for (const value of [null, undefined, "", "bad/locale", {}, "x".repeat(65)]) {
    const settings = selected(); settings.locale = value;
    assert.equal(fixture(settings).commerceBinding(product()), null);
    await assert.rejects(fixture(settings).products({}, "/products/discovery"), /binding is unavailable/);
  }
});

test("retained variant, currency and locale cannot be replaced by caller checkout selectors", async () => {
  const service = fixture(selected());
  for (const patch of [{ variantCodes: [] }, { variantCodes: [null] }, { locale: "" },
    { locale: "bad/locale" }, { price: { currency: "OTHER", unitAmount: "2.5" } }]) {
    assert.equal(await service.offer({ payload: { variantCode: "injected", locale: "en" } }, { ...product(), ...patch }), null);
  }
  const coupon = product(); coupon.localizedAttributes = { kind: "COUPON", acquisitionRequirements: { purchaseType: "REWARDS_ONLY" } };
  const offer = await service.marketplaceOffer({}, coupon);
  assert.equal(offer.commerce.programCode, "governed-program");
  assert.equal(offer.acquisitionRequirements, null);
  assert.equal(offer.available, false);
  coupon.availability.acquisitionRequirements = { type: 'REWARDS' };
  assert.deepEqual((await service.marketplaceOffer({}, coupon)).acquisitionRequirements, { type: 'REWARDS' });
});

test('unknown or malformed owner requirements stay explicit and unavailable despite copied Product attributes', async () => {
  const service = fixture(selected());
  for (const value of [undefined, null, {}, { type: 'UNKNOWN' }, { type: 'REWARDS', priceRef: 'private' },
    { type: 'CERTIFICATES' }, { type: 'BOTH', certificates: { quantity: 0, categoryCode: 'x', milestoneCode: 'y' } }]) {
    const coupon = product();
    coupon.localizedAttributes = { kind: 'COUPON', acquisitionRequirements: { type: 'REWARDS' } };
    coupon.availability.acquisitionRequirements = value;
    for (const dto of [await service.offer({}, coupon), await service.marketplaceOffer({}, coupon)]) {
      assert.equal(dto.acquisitionRequirements, null); assert.equal(dto.available, false);
    }
  }
});

test('coupon validity uses only structured owner expiry across detail and list, including layered overrides', async t => {
  t.mock.method(Date, 'now', () => Date.parse('2026-10-24T00:00:00.000Z'));
  const service = fixture(selected()), coupon = product();
  coupon.localizedAttributes = { kind: 'COUPON', expiresAt: '2099-01-01T00:00:00.000Z',
    terms: ['Valid through 2099'], listingWindow: { endsAt: '2099-01-01T00:00:00.000Z' } };
  coupon.availability.acquisitionRequirements = { type: 'REWARDS' };
  let calls = 0;
  const layered = { ...service, couponExpiry(value) { calls++; return service.couponExpiry.call(this, value); } };
  for (const expiry of [{ mode: 'FIXED', at: '2026-11-08T19:59:59.999Z' }, { mode: 'NONE' }]) {
    coupon.availability.expiry = expiry;
    const before = structuredClone(coupon);
    for (const dto of [await layered.offer({}, coupon), await layered.marketplaceOffer({}, coupon)]) {
      assert.equal(dto.expiresAt, expiry.at); assert.deepEqual(dto.expiry, expiry); assert.equal(dto.available, true);
      assert.notEqual(dto.expiry, expiry);
    }
    assert.deepEqual(coupon, before);
  }
  assert.equal(calls, 4);
  for (const expiry of [undefined, null, {}, { mode: 'RELATIVE', days: 30 }, { mode: 'NONE', at: '2099-01-01' },
    { mode: 'FIXED', at: 'not-a-date' }, { mode: 'FIXED', at: '2026-11-08' }, { mode: 'NONE', private: 'secret' }]) {
    coupon.availability.expiry = expiry;
    const dto = await layered.offer({}, coupon);
    assert.equal(dto.expiry, null); assert.equal(dto.expiresAt, undefined); assert.equal(dto.available, false);
  }
  coupon.availability.expiry = { mode: 'FIXED', at: '2026-10-24T00:00:00.000Z' };
  assert.equal(await layered.offer({}, coupon), null);
  assert.equal(await layered.marketplaceOffer({}, coupon), null);
});

test("history joins on exact retained Store and signed Order evidence across pages", async t => {
  const request = { tenant: "t", authorization: "Bearer original-buyer",
    authData: { tenant: "t", principalType: "customer", code: "buyer", loginId: "user", enterpriseCode: "shopper" } };
  const settings = { ...selected(), storeCode: "selectedStore" };
  const service = fixture(settings);
  const experience = require("../src/service/defaultEWasteExperienceService");
  service.experience = () => ({ settings: () => ({ targetAuthorities: { commerce: { publication: "OPERATIONAL" } } }),
    targetAuthority: experience.targetAuthority, unwrap: experience.unwrap,
    store: () => ({ customer: value => { assert.equal(value, request); return { module: "profile", schema: "customer", code: value.authData.code }; } }) });
  const owner = { tenant: request.tenant, enterpriseCode: "merchant", ownerId: "buyer" };
  const createOrder = (code, storeCode) => ({ code, ...owner, evidence: { storeCode } });
  const current = createOrder("current", settings.storeCode);
  current.evidence.ownerRef = { module: "profile", schema: "customer", code: owner.ownerId };
  const outside = createOrder("older:purchase", settings.storeCode);
  const foreignOutside = createOrder("older:otherStore", "differentStore");
  const orders = [current, createOrder("CIRCA_ORDER_foreign", "differentStore"), createOrder("CIRCA_ORDER_unbound")];
  const entitlement = orderCode => ({ orderCode, enterpriseCode: owner.enterpriseCode, ownerId: owner.ownerId });
  const entitlements = [...orders.map(order => entitlement(order.code)),
    entitlement(outside.code), entitlement(outside.code), entitlement(foreignOutside.code),
    entitlement("missing"), entitlement("missing"), entitlement("../invalid"),
    { ...entitlement(outside.code), enterpriseCode: "otherMerchant" },
    { ...entitlement(current.code), ownerId: "otherBuyer" },
    { ...entitlement("foreign"), tenant: "foreign" },
    { ...entitlement("wrongCustomer"), ownerRef: { type: "CUSTOMER", code: "foreign" } }];
  const calls = [];
  const denial = Object.assign(new Error("Order unavailable"), {
    metadata: { remoteHttpFailure: { httpStatus: 403, code: "ERR_AUTH_00003" } },
  });
  let detail = outside;
  let missingError = denial;
  const previous = global.SERVICE;
  t.after(() => { global.SERVICE = previous; });
  global.SERVICE = { DefaultModuleService: { invokeModule: async call => {
    calls.push(call.apiName);
    assert.equal(call.tenant, request.tenant);
    assert.equal(call.header.Authorization, request.authorization);
    assert.equal(call.methodName, "GET");
    if (call.apiName === "/orders") {
      assert.deepEqual(Object.fromEntries(call.params), { limit: "100" });
      return { data: orders };
    }
    if (call.apiName === "/entitlements") return { data: { entitlements } };
    assert.deepEqual(call.secureTransport, { required: true });
    assert.equal(call.followRedirects, false);
    const code = decodeURIComponent(call.apiName.slice("/orders/".length));
    if (code === "missing") throw missingError;
    return { result: { data: { order: code === outside.code ? detail : foreignOutside } } };
  } } };

  assert.deepEqual(await service.purchases(request), {
    orders: [current], entitlements: [entitlements[0], entitlements[3], entitlements[4]],
  });
  assert.deepEqual(calls, ["/orders", "/entitlements", "/orders/older%3Apurchase",
    "/orders/older%3AotherStore", "/orders/missing"]);
  for (const change of [{ ownerId: "otherBuyer" }, { evidence: { storeCode: settings.storeCode, ownerRef: { code: "wrong" } } }, { enterpriseCode: undefined }, { ownerId: undefined }]) {
    orders[0] = { ...current, ...change };
    await assert.rejects(service.purchases(request), /Marketplace purchase history is unavailable/);
    orders[0] = current;
    detail = { ...outside, ...change };
    await assert.rejects(service.purchases(request), /Marketplace purchase history is unavailable/);
  }
  let reads = 0;
  service.readBinding = async () => ++reads === 1 ? settings : { storeCode: "elsewhere" };
  await assert.rejects(service.purchases(request), /Marketplace purchase history is unavailable/);
  service.readBinding = async () => settings;
  detail = { ...outside, tenant: "foreign" };
  await assert.rejects(service.purchases(request), /Marketplace purchase history is unavailable/);
  detail = { ...outside, code: "incorrect" };
  await assert.rejects(service.purchases(request), /Marketplace purchase history is unavailable/);
  detail = outside;
  missingError = Object.assign(new Error("Transport refused"), {
    metadata: { remoteHttpFailure: { httpStatus: 403, code: "ERR_RTR_00005" } },
  });
  await assert.rejects(service.purchases(request), error => error === missingError);
  service.customerRemote = async () => { request.authData.code = "replacement"; return []; };
  await assert.rejects(service.purchases(request), /Marketplace purchase history is unavailable/);
  request.authData.code = "buyer";
  service.customerRemote = marketplace.customerRemote;
  orders.push(current);
  await assert.rejects(service.purchases(request), /Marketplace purchase history is unavailable/);
});
