/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module promotion/test/promotionCouponTokenCompatibilityContract
 * @description Verifies the inherited coupon lookup compatibility, canonical issuance and fail-closed
 *   ambiguity.
 * @layer test
 * @owner promotion
 * @override Extend the promotion test fixtures and expectations when this owner contract changes.
 */
const test = require("node:test"),
  assert = require("node:assert/strict"),
  crypto = require("node:crypto"),
  service = require("../src/service/defaultPromotionOperationService"),
  defaults = require("../config/properties"),
  binding = require("../../../../../../nodics.foundation/modules/nConfig/src/service/defaultConfigurationBindingService");
test.beforeEach(() => {
  global.CONFIG = { get: key => defaults[key] };
});
test("Promotion inherits canonical and historical lookup while issuance keeps the canonical hash", () => {
  const canonical = crypto
    .createHash("sha256")
    .update("tenant|TOKEN")
    .digest("hex");
  assert.deepEqual(defaults.promotion.legacyTokenHashPolicies, ["TENANT_COLON_UPPERCASE_SHA256"]);
  assert.deepEqual(service.tokenHashSelector("tenant", " token "), {
    $in: [
      canonical,
      crypto.createHash("sha256").update("tenant:TOKEN").digest("hex"),
    ],
  });
  assert.equal(service.hashToken("tenant", " token "), canonical);
});
test("canonical-only lookup follows the token's original tenant", () => {
  global.CONFIG.get = (name, tenant) => name === "promotion" && tenant === "private"
    ? { ...defaults.promotion, legacyTokenHashPolicies: [] } : defaults[name];
  assert.equal(service.tokenHashSelector("private", " token "), service.hashToken("private", " token "));
  assert.equal(service.tokenHashSelector("other", " token ").$in.length, 2);
});
test("an empty nConfig replacement selects canonical-only lookup and rejects unknown policies", () => {
  const canonical = service.hashToken("tenant", " token ");
  for (const policies of [[], ["UNKNOWN"]]) {
    const effective = binding.merge(defaults, {
      promotion: { legacyTokenHashPolicies: { $config: "replace", value: policies } },
    });
    global.CONFIG = { get: key => effective[key] };
    if (policies.length === 0) assert.equal(service.tokenHashSelector("tenant", " token "), canonical);
    else assert.throws(() => service.tokenHashSelector("tenant", "token"), /Unsupported/);
  }
});
test("legacy and canonical records sharing a presented token are rejected instead of choosing a customer purchase", async () => {
  const owner = {
    ...service,
    enterpriseQuery: (_, q) => q,
    serviceAuthData: () => ({}),
    listFromService: async (_, request) => {
      assert.equal(request.tenant, "tenant");
      assert.equal(request.query.tokenHash.$in.length, 2);
      return [
        { code: "one", soldTo: "buyer", status: "DELIVERED" },
        { code: "two", soldTo: "other", status: "DELIVERED" },
      ];
    },
  };
  global.SERVICE = { DefaultCouponService: {} };
  await assert.rejects(
    owner.merchantCoupon({ tenant: "tenant", couponToken: "token" }),
    /unavailable/,
  );
});
