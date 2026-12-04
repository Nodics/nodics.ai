/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics. Copyright (c) 2026. Governed by the root LICENSE. */
/**
 * @module digitalCore/test/merchantStoreScopeContract
 * @description Injected outlet-scope and validation binding fixtures; not installed Store/Promotion
 *   acceptance.
 * @layer test
 * @owner digitalCore
 * @override Extend the digitalCore test fixtures and expectations when this owner contract changes.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const owner = require("../src/service/defaultDigitalCommerceMerchantService");
test("first adoption verifies Enterprise decisions against their current Profile placement", async t => {
  const previous = global.SERVICE;
  t.after(() => { global.SERVICE = previous; });
  const placements = new Map([["seller.A", "tenant"], ["buyer.B", "tenant"]]);
  const lookups = [];
  global.SERVICE = { DefaultEnterpriseProviderService: { resolveEnterpriseTenant: async code => {
    lookups.push(code);
    return placements.get(code);
  } } };
  const schema = require("../src/schemas/schemas").digitalCore.digitalCoreRuntimeReceiverApproval;
  assert.equal(schema.runtimeReceiverApprovalValidators.merchantRedemption,
    "DefaultDigitalCommerceMerchantService.validateRedemptionEnrollment");
  const tenant = "tenant";
  const first = Object.freeze({ enterpriseCode: "seller.A", outletPolicy: "STORE_REQUIRED" });
  const second = Object.freeze({ enterpriseCode: "buyer.B", outletPolicy: "ENTERPRISE_ONLY" });
  const validate = entries => owner.validateRedemptionEnrollment({ tenant, entries });
  assert.equal(await validate(Object.freeze([first, second])), true);
  assert.deepEqual(lookups, ["seller.A", "buyer.B"]);
  lookups.length = 0;
  for (const entries of [
    null, {}, [], [first, null], [first, , second], [first, first],
    [first, { ...first, outletPolicy: "ENTERPRISE_ONLY" }],
    [first, { ...second, tenant: "other" }], [first, { ...second, tenant: "" }],
    [{ ...first, tenant }],
    [{ ...first, enterpriseCode: "" }], [{ ...first, enterpriseCode: "*" }],
    [{ ...first, enterpriseCode: true }], [{ ...first, enterpriseCode: "A".repeat(129) }],
    [{ tenant, enterpriseCode: "seller.A" }], [{ ...first, outletPolicy: "ANY" }],
    [{ ...first, storeCode: "outlet" }],
  ]) assert.equal(await validate(entries), false);
  assert.deepEqual(lookups, []);
  placements.set("seller.A", "differentTenant");
  assert.equal(await validate([first]), false);
  placements.delete("seller.A");
  assert.equal(await validate([first]), false);
  SERVICE.DefaultEnterpriseProviderService.resolveEnterpriseTenant = async () => { throw new Error("held"); };
  assert.equal(await validate([first]), false);
});
test("store fulfillment requires a positive exact Store scope and retains enterprise DENY", () => {
  global.SERVICE = {
    DefaultSecuredRequestPipelineService: { isPermissionGranted: () => true },
  };
  const merchant = {
    enterpriseCode: "merchant",
    store: { code: "outlet", revision: 2 },
  };
  const r = {
    tenant: "tenant",
    scopes: {
      scopes: [{ scopeType: "ENTERPRISE", scopeCode: "merchant" }],
      deniedScopes: [],
    },
  };
  assert.equal(owner.scoped(r, merchant), false);
  r.scopes.scopes.push({ scopeType: "STORE", scopeCode: "outlet" });
  assert.equal(owner.scoped(r, merchant), true);
  r.scopes.deniedScopes.push({
    scopeType: "ENTERPRISE",
    scopeCode: "merchant",
  });
  assert.equal(owner.scoped(r, merchant), false);
});
test("validation evidence changes with outlet revision, outlet code and employee identity", () => {
  const item = { code: "coupon", revision: 4 },
    m = {
      code: "merchant",
      coupon: { tokenHash: "secret-hash" },
      store: { code: "outlet", revision: 2 },
    };
  const code = owner.validationCode(item, m, "expiry", "staff");
  for (const other of [
    { code: "other", revision: 2 },
    { code: "outlet", revision: 3 },
  ])
    assert.notEqual(
      owner.validationCode(item, { ...m, store: other }, "expiry", "staff"),
      code,
    );
  assert.notEqual(owner.validationCode(item, m, "expiry", "other-staff"), code);
});
