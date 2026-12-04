/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";
require("./../../loyaltyWallet/test/helpers/runtimeEnums.js")();

/**
 * @module loyaltyApi/test/loyaltyWalletReadContext
 * @description Verifies authorized wallet reads use Loyalty-owned storage context without changing the
 *   runtime credential.
 * @layer test
 * @owner loyaltyApi
 * @override Extend the loyaltyApi test fixtures and expectations when this owner contract changes.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const facade = require("../src/facade/defaultLoyaltyInternalFacade");
const operations = require("../../loyaltyWallet/src/service/defaultLoyaltyRewardOperationService");

test("wallet read uses the same owner storage context as reward operations", async () => {
  const authData = Object.freeze({
    principalType: "service", tenant: "tenant-a", entCode: "enterprise-a",
    userGroups: [], groups: [], permissions: ["loyalty.wallet.read"],
    runtimeScope: { serverCode: "commerceServer" },
  });
  global.SERVICE = { DefaultLoyaltyAmountService: require("../../loyaltyCore/src/service/defaultLoyaltyAmountService"),
    DefaultLoyaltyRewardOperationService: operations,
    DefaultLoyaltyWalletService: { get: async request => {
      assert.equal(request.tenant, "tenant-a");
      assert.equal(request.authData.entCode, "enterprise-a");
      assert.equal(request.authData.principalId, "loyaltyRewardOperationService");
      assert.deepEqual(request.authData.userGroups, ["serviceAccountUserGroup"]);
      assert.deepEqual(request.query, { code: "wallet-a" });
      assert.equal(request.pageSize, 2);
      return { code: "SUC_FIND_00000", result: [{ code: "wallet-a", ownerType: "CUSTOMER", ownerCode: "customer-a" }] };
    } },
  };
  try {
    assert.equal((await facade.wallet({ tenant: "tenant-a", authData, walletCode: "wallet-a" })).ownerCode, "customer-a");
    assert.deepEqual(authData.userGroups, []);
    assert.deepEqual(authData.permissions, ["loyalty.wallet.read"]);
    for (const receipt of [
      { code: "SUC_SAVE_00000", result: [] },
      { code: "SUC_FIND_00000", count: 2, result: [{ code: "wallet-a" }] },
      { code: "SUC_FIND_00000", result: [{ code: "wallet-a", tenant: "tenant-b" }] }
    ]) {
      SERVICE.DefaultLoyaltyWalletService.get = async () => receipt;
      await assert.rejects(facade.wallet({ tenant: "tenant-a", authData, walletCode: "wallet-a" }), /not confirmed/);
    }
    await assert.rejects(facade.wallet({ tenant: "tenant-a", authData }), /walletCode is required/);
  } finally {
    delete global.SERVICE;
  }
});
