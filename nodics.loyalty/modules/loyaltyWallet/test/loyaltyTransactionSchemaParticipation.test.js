/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
"use strict";
/**
 * @module loyaltyWallet/test/loyaltyTransactionSchemaParticipation
 * @description Verifies inert schema eligibility and opaque transaction propagation without changing signed
 *   callers or enabling financial authority.
 * @layer test
 * @owner loyaltyWallet
 * @override Extend the loyaltyWallet test fixtures and expectations when this owner contract changes.
 */
const test = require("node:test"), assert = require("node:assert/strict");
const operations = require("../src/service/defaultLoyaltyRewardOperationService");
test("Loyalty participant schemas are side-effect-safe without selecting a transaction provider", () => {
  for (const moduleName of ["loyaltyWallet", "loyaltyLedger", "loyaltyReservation", "loyaltyRedemption"]) {
    for (const [name, schema] of Object.entries(require("../../" + moduleName + "/src/schemas/schemas")[moduleName])) {
      if (name === "loyaltyWalletDelegationControl") {
        assert.equal(schema.super, "runtimeDelegationControl");
        assert.equal(schema.router.enabled, false);
        continue;
      }
      if (name === "loyaltyWalletOperationControl") {
        assert.equal(schema.super, "runtimeOperationControl");
        assert.equal(schema.router.enabled, false);
        assert.equal(schema.transaction, undefined);
        continue;
      }
      if (name === "loyaltyWalletRuntimeReceiverApproval") {
        assert.equal(schema.transaction, undefined);
        continue;
      }
      assert.deepEqual(schema.transaction, { enabled: true, sideEffects: "none" });
      assert.equal(schema.cache.enabled, false); assert.equal(schema.event.enabled, false);
    }
  }
  assert.equal(require("../config/properties").loyalty.transactions.enabled, null);
  assert.equal(require("../config/properties").loyalty.sampleCredits.enabled, undefined);
});
test("generated owner requests forward the exact opaque token without changing the original actor", () => {
  const token = Object.freeze({ transactionId: "opaque", moduleName: "loyaltyWallet", tenant: "tenant" });
  const request = { tenant: "tenant", authData: { code: "original", principalType: "service", permissions: ["loyalty.rewards.earn"], userGroups: [] }, transactionContext: token };
  const before = structuredClone(request.authData);
  const generated = operations.serviceRequest(request, { query: { code: "wallet" } });
  assert.equal(generated.transactionContext, token); assert.deepEqual(request.authData, before);
  assert.equal(generated.authData.code, "loyaltyRewardOperationService", "Established private storage actor remains private");
  assert.equal(operations.serviceRequest({ tenant: "tenant", authData: before }).transactionContext, undefined);
});
test("the generated database initializer receives the owner's actual first-page bound", t => {
  const database = require("../../../../nodics.foundation/modules/nDatabase/database/src/service/procs/get/defaultModelsGetInitializerService");
  const previous = global.CONFIG;
  t.after(() => { global.CONFIG = previous; });
  global.CONFIG = {get: key => ({defaultPageSize: 100, defaultPageNumber: 4})[key]};
  const receiver = {...database, LOG: {debug() {}}};
  for (const size of [1, 2]) {
    const request = operations.serviceRequest({tenant: "tenant", authData: {}}, {query: {code: "wallet"}, pageSize: size});
    assert.equal(request.pageSize, size);
    receiver.buildOptions(request, {}, {nextSuccess() {}});
    assert.equal(request.searchOptions.limit, size);
    assert.equal(request.searchOptions.skip, 0);
    assert.deepEqual(request.query, {code: "wallet"});
  }
  assert.equal(operations.serviceRequest({tenant: "tenant", authData: {}}).searchOptions, undefined);
});
