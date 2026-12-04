/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";
require("./helpers/runtimeEnums.js")();
/**
 * @module loyaltyWallet/test/loyaltyOperationEvidence
 * @description Keeps domain ledger evidence separate from authenticated operation authority.
 * @layer test
 * @owner loyaltyWallet
 * @override Extend the loyaltyWallet test fixtures and expectations when this owner contract changes.
 */
const test = require("node:test"), assert = require("node:assert/strict");
const operations = require("../src/service/defaultLoyaltyRewardOperationService");
const defaults = require("../../loyaltyCore/config/properties");

test("payload evidence is detached and projected without lifting authority", t => {
  const previous = { UTILS: global.UTILS, CONFIG: global.CONFIG, SERVICE: global.SERVICE };
  t.after(() => Object.assign(global, previous));
  global.UTILS = { normalizeString: value => String(value || "").trim() };
  global.CONFIG = { get: name => defaults[name] };
  global.SERVICE = { DefaultLoyaltyAmountService: require("../../loyaltyCore/src/service/defaultLoyaltyAmountService") };
  const payload = { walletCode: "wallet", programCode: "program", rewardTypeCode: "points", amount: "3",
    idempotencyKey: "material-credit", reasonCode: "RECYCLER_PAID_MATERIAL_VALUE",
    metadata: { sourceLabel: "Material value", paymentRef: { code: "payment" },
      authData: { isSystem: true }, holdPolicy: "AUCTION_ROUND" }, authData: { isSystem: true },
    tenant: "foreign", transactionContext: { forged: true }, holdPolicy: "AUCTION_ROUND" };
  const request = { tenant: "tenant", authData: { principalType: "service" }, payload };
  const result = operations.operationRequest(request, "EARN");
  assert.equal(result.reasonCode, payload.reasonCode);
  assert.deepEqual(result.metadata, payload.metadata);
  assert.equal(result.tenant, "tenant");
  assert.deepEqual(result.authData, request.authData);
  assert.equal(result.holdPolicy, undefined);
  assert.equal(result.transactionContext, undefined);
  payload.metadata.paymentRef.code = "changed";
  assert.equal(result.metadata.paymentRef.code, "payment");
  const internal = operations.operationRequest({ ...request, metadata: { canonical: true }, reasonCode: "OWNER" }, "EARN");
  assert.deepEqual(internal.metadata, { canonical: true });
  assert.equal(internal.reasonCode, "OWNER");
  for (const metadata of [[], "text", null, new Date()])
    assert.throws(() => operations.operationRequest({ ...request, metadata }, "EARN"));
  assert.throws(() => operations.operationRequest({ ...request, reasonCode: "" }, "EARN"));
});

test("reward lookup requires an uncached complete find for the exact routed tenant and query", async () => {
  const request = { tenant: "first", authData: { tenant: "first" }, query: { code: "original" } };
  const record = { code: "original", tenant: "first" };
  for (const receipt of [
    { code: "SUC_SAVE_00000", result: [record] },
    { code: "SUC_FIND_00000", result: [record], acknowledged: false },
    { code: "SUC_FIND_00000", result: [record], total: 2 },
    { code: "SUC_FIND_00000", result: [{ ...record, tenant: "second" }] },
    { code: "SUC_FIND_00000", result: [{ ...record, code: "other" }] },
  ]) {
    const owner = { get: async input => {
      assert.equal(input.tenant, request.tenant);
      assert.equal(input.options.skipItemCache, true);
      return receipt;
    } };
    await assert.rejects(operations.getOne(owner, request), { code: "ERR_LOYALTY_SERVICE_MISSING" });
  }
  let called = false;
  await assert.rejects(operations.getOne({ get: async () => { called = true; } },
    { ...request, authData: {tenant: "second"} }), { code: "ERR_LOYALTY_SERVICE_MISSING" });
  assert.equal(called, false);
});

test("a requested Wallet update cannot insert a missing record or acknowledge a compare miss", async () => {
  const request = { tenant: "first" }, model = { code: "original", revision: 2 };
  const original = { code: model.code, revision: 1 };
  let inserts = 0;
  const save = async input => {
    inserts++;
    assert.equal(input.options.insertOnly, true);
    return { code: "SUC_SAVE_00000", result: { ...model } };
  };
  await assert.rejects(operations.saveModel({ save }, request, model, original), { code: "ERR_LOYALTY_SERVICE_MISSING" });
  const update = async input => {
    assert.equal(input.options.upsert, false);
    assert.deepEqual(input.query, original);
    return { code: "SUC_UPD_00000", result: { acknowledged: true, matchedCount: 0, modifiedCount: 0 } };
  };
  await assert.rejects(operations.saveModel({ save, update }, request, model, original),
    { code: "ERR_LOYALTY_REWARD_WRITE_UNCONFIRMED" });
  assert.equal(inserts, 0);
  assert.deepEqual(await operations.saveModel({ save }, request, model), model);
  assert.equal(inserts, 1);
});
