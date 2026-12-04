/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module loyaltyRewardProvider/test/loyaltyRewardCheckoutAcceptance
 * @description API-only success and rejection conformance.
 * @layer test
 * @owner loyaltyRewardProvider
 * @override Extend the loyaltyRewardProvider test fixtures and expectations when this owner contract
 *   changes.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  loyaltyRewardCheckoutAcceptanceArgument,
  runLoyaltyRewardCheckoutAcceptance,
  selectLoyaltyRewardCheckoutAcceptance,
} from "../src/service/acceptance/defaultLoyaltyRewardCheckoutAcceptanceService.mjs";

const fixture = {
  customerCode: "partner-customer",
  walletCode: "partner-wallet",
  productCode: "partner-pass",
  variantCode: "partner-digital",
  programCode: "partner-program",
  rewardTypeCode: "partner-reward",
  rewardCurrency: "CREDITS",
  rewardScale: 2,
  providerCode: "partner-loyalty-provider",
  maximumRewardAmount: "10.00",
  cart: {
    storeCode: "partner-store",
    channelCode: "web",
    locale: "en",
    jurisdiction: "GB",
    currency: "GBP",
  },
  customer: {
    email: "customer@example.test",
    firstName: "Test",
    lastName: "Customer",
  },
  shippingAddress: {
    line1: "1 Test Street",
    city: "London",
    region: "London",
    postalCode: "TEST",
    country: "GB",
  },
};
const configuration = {
  topology: {
    groups: {
      backends: ["PLATFORM", "COMMERCE", "LOYALTY"].map((role, i) => ({
        code: role,
        role,
        host: "127.0.0.1",
        protocol: "https",
        port: 19000 + i,
      })),
    },
  },
};
const environment = {
  NODICS_ACCEPTANCE_ORIGIN: "http://127.0.0.1:18000",
  AXIS_AUTH_TOKEN: "employee-token",
  NODICS_LOYALTY_ACCEPTANCE_SERVICE_TOKEN: "service-token",
  NODICS_LOYALTY_CHECKOUT_CUSTOMER_TOKEN: "customer-token",
};

test('every required fixture string rejects missing or empty values before owner API access', async () => {
  const fields = Object.entries(fixture).flatMap(([key, value]) => typeof value === 'string' ? [key]
    : value && typeof value === 'object' ? Object.keys(value).map(child => key + '.' + child) : []);
  let calls = 0;
  for (const field of fields) {
    for (const value of [undefined, '']) {
      const invalid = structuredClone(fixture);
      const keys = field.split('.');
      const target = keys.length === 1 ? invalid : invalid[keys[0]];
      if (value === undefined) delete target[keys.at(-1)];
      else target[keys.at(-1)] = value;
      await assert.rejects(runLoyaltyRewardCheckoutAcceptance({
        execute: true, fixture: invalid, configuration, environment,
        fetch: async () => { calls++; throw new Error('Unexpected request'); },
      }), /fixture\./, field);
    }
  }
  assert.equal(calls, 0);
});

function harness(mode = "") {
  const calls = [];
  let projected = 0;
  const cartCode = "loyalty_reward_cart_test";
  const orderCode = "loyalty_reward_order_test";
  const checkpoint = {
    code: orderCode,
    status: "COMPLETED",
    evidence: {
      orderCode,
      completed: ["AUTHORIZED", "PAYMENT_CAPTURED", "DIGITAL_DELIVERED"],
      digitalDeliveryCodes: ["delivery-test"],
    },
  };
  const wallet = {
    code: fixture.walletCode,
    ownerType: "CUSTOMER",
    ownerCode: fixture.customerCode,
    status: "OPEN",
  };
  const fetch = async (url, options) => {
    const route = url.pathname;
    const body = options.body ? JSON.parse(options.body) : undefined;
    calls.push({
      role: url.port,
      route,
      body,
      headers: options.headers,
      method: options.method || "GET",
    });
    if (mode === "denied" && route.endsWith("/wallet-projections"))
      return Response.json({ error: "Permission denied" }, { status: 403 });
    if (mode === "checkout-denied" && route.endsWith("/checkouts/place"))
      return Response.json({ error: "Wallet owner denied" }, { status: 403 });
    let result;
    if (route.endsWith("/contract/openapi")) {
      result = {
        paths: Object.fromEntries(
          [
            "/nodics/cart/v0/carts",
            "/nodics/cart/v0/carts/{cartCode}/entries",
            "/nodics/cart/v0/carts/{cartCode}/calculations",
            "/nodics/checkoutCore/v0/checkouts/place",
            "/nodics/checkoutCore/v0/checkouts/{orderCode}",
            "/nodics/order/v0/orders/{orderCode}",
            "/nodics/digitalCore/v0/entitlements",
            "/nodics/digitalCore/v0/entitlements/delivery-evidence",
            "/nodics/paymentCore/v0/internal/evidence/query",
            "/nodics/loyaltyApi/v0/wallets/{walletCode}",
            "/nodics/loyaltyApi/v0/wallet-projections",
            "/nodics/loyaltyApi/v0/reward-reservation-evidence",
            "/nodics/loyaltyApi/v0/reward-redemption-evidence",
            "/nodics/loyaltyApi/v0/reward-reservations",
            "/nodics/loyaltyApi/v0/reward-reservations/{reservationCode}/capture",
          ].map((key) => [key, {}]),
        ),
        "x-nodics": {
          activeModules: ["loyaltyRewardPayment", "loyaltyRewardProvider"],
        },
      };
      if (mode === "contract")
        delete result.paths["/nodics/checkoutCore/v0/checkouts/place"];
    } else if (route.includes("/wallets/")) {
      result = {
        ...wallet,
        ...(mode === "owner" ? { ownerCode: "someone-else" } : {}),
      };
    } else if (route.endsWith("/wallet-projections")) {
      projected++;
      result = {
        wallet,
        balances: [
          {
            walletCode: fixture.walletCode,
            programCode: fixture.programCode,
            rewardTypeCode: fixture.rewardTypeCode,
            available:
              mode === "unfunded"
                ? "0.00"
                : projected === 1
                  ? "100.00"
                  : mode === "balance"
                    ? "96.00"
                    : "95.00",
            reserved: "0.00",
            spent: projected === 1 ? "20.00" : "25.00",
          },
        ],
        entries:
          projected === 1
            ? []
            : ["RESERVE", "CAPTURE"].map((entryType) => ({
                code: entryType,
                entryType,
                walletCode: fixture.walletCode,
                programCode: fixture.programCode,
                rewardTypeCode: fixture.rewardTypeCode,
                targetCode:
                  mode === "correlation" ? "another-order" : orderCode,
                targetType: "ORDER",
                sourceType: "PAYMENT",
                sourceCode: "payment-test",
                amount: mode === "ledger-amount" ? "1.00" : "5.00",
                reservationCode: "reservation-test",
                redemptionCode:
                  entryType === "CAPTURE" ? "redemption-test" : undefined,
              })),
      };
      if (mode === "context")
        result.balances[0].authData = { token: "must-not-leak" };
    } else if (route.endsWith("/reward-reservation-evidence")) {
      result = {
        wallet,
        reservation: {
          code: body.reservationCode,
          walletCode: fixture.walletCode,
          programCode: fixture.programCode,
          rewardTypeCode: fixture.rewardTypeCode,
          amount: mode === "reservation-evidence" ? "4.00" : "5.00",
          status: "CAPTURED",
          sourceType: "PAYMENT",
          sourceCode: "payment-test",
          targetType: "ORDER",
          targetCode: orderCode,
        },
      };
    } else if (route.endsWith("/reward-redemption-evidence")) {
      result = {
        wallet,
        redemption: {
          code: body.redemptionCode,
          walletCode: fixture.walletCode,
          programCode: fixture.programCode,
          rewardTypeCode: fixture.rewardTypeCode,
          amount: "5.00",
          status: "CAPTURED",
          reservationCode: "reservation-test",
          captureLedgerEntryCode: mode === "redemption-evidence" ? "foreign" : "CAPTURE",
          targetType: "ORDER",
          targetCode: orderCode,
        },
      };
    } else if (route.endsWith("/internal/evidence/query")) {
      result = {
        contractVersion: 1,
        orderCode,
        cartCode,
        ownerId: fixture.customerCode,
        transactions: [
          {
            code: "payment-authorize",
            operation: "AUTHORIZE",
            status: mode === "authorization-status" ? "DECLINED" : "AUTHORIZED",
            methodCode: "LOYALTY_REWARD",
            providerCode: fixture.providerCode,
            providerReference: "reservation-test",
            walletCode: fixture.walletCode,
            programCode: fixture.programCode,
            rewardTypeCode: fixture.rewardTypeCode,
            totalAmount: mode === "payment-evidence" ? "4.00" : "5.00",
          },
          {
            code: "payment-capture",
            operation: "CAPTURE",
            status: mode === "capture-status" ? "RECONCILIATION_REQUIRED" : "CAPTURED",
            methodCode: "LOYALTY_REWARD",
            providerCode: fixture.providerCode,
            providerReference: mode === "capture-reference" ? "redemption-test" : "CAPTURE",
            walletCode: fixture.walletCode,
            programCode: fixture.programCode,
            rewardTypeCode: fixture.rewardTypeCode,
            totalAmount: "5.00",
          },
        ],
      };
    } else if (route.endsWith("/entitlements/delivery-evidence")) {
      result = {
        contractVersion: 1,
        entitlementCode: body.entitlementCode,
        delivery: {
          code: mode === "delivery-evidence" ? "foreign-delivery" : "delivery-test",
          status: "DELIVERED",
          orderCode,
          deliveryType: "COUPON_CODE",
          providerOwner: "promotion",
          providerCode: "coupon-test",
        },
      };
    } else if (route === "/nodics/cart/v0/carts") {
      result = { cart: { code: cartCode } };
    } else if (route.endsWith("/entries")) {
      result = {
        cart: { code: cartCode, revision: 1 },
        entries: [{ code: "entry", productCode: fixture.productCode }],
      };
    } else if (route.endsWith("/calculations")) {
      result = {
        totalAmount: mode === "over-limit" ? "50.00" : "5.00",
        currency: "GBP",
        entries: [
          {
            productCode: fixture.productCode,
            availability: { inventoryStrategy: "COUPON_CODE_POOL" },
          },
        ],
      };
    } else if (
      route.endsWith("/checkouts/place") ||
      route.includes("/checkouts/")
    ) {
      result = structuredClone(checkpoint);
      if (mode === "checkpoint") result.evidence.completed = ["AUTHORIZED"];
    } else if (route.includes("/orders/")) {
      result = {
        order: {
          code: orderCode,
          cartCode,
          evidence: {
            paymentMethod: "LOYALTY_REWARD",
            paymentProvider:
              mode === "provider" ? "wrong-provider" : fixture.providerCode,
          },
        },
      };
    } else if (route.endsWith("/entitlements")) {
      result = {
        entitlements: [
          {
            code: "entitlement-test",
            orderCode,
            productCode: fixture.productCode,
            ownerId:
              mode === "entitlement"
                ? "another-customer"
                : fixture.customerCode,
            status: "ACTIVE",
          },
        ],
      };
    } else throw new Error("Unexpected route " + route);
    return Response.json({ data: result });
  };
  return {
    calls,
    run: (overrides) =>
      runLoyaltyRewardCheckoutAcceptance({
        execute: true,
        fixture,
        configuration,
        environment,
        fetch,
        journeyId: "test",
        ...overrides,
      }),
  };
}

test("uses partner fixtures, scoped credentials and independent owner evidence for full API acceptance", async () => {
  const { run, calls } = harness();
  const result = await run();
  assert.equal(result.status, "PASSED");
  assert.equal(result.fullAcceptance, true);
  assert.deepEqual(result.evidenceGaps, []);
  assert.equal(result.amount, "5.00");
  assert.deepEqual(result.ledgerCodes, ["RESERVE", "CAPTURE"]);
  assert.equal(result.reservationEvidenceCode, "reservation-test");
  assert.equal(result.redemptionEvidenceCode, "redemption-test");
  assert.deepEqual(result.paymentTransactionCodes, ["payment-authorize", "payment-capture"]);
  assert.deepEqual(result.deliveryReferences, ["delivery-test"]);
  assert.ok(
    calls
      .filter(
        (call) => call.role === "19002" && !call.route.endsWith("/openapi"),
      )
      .every((call) => call.headers.Authorization === "Bearer service-token"),
  );
  assert.ok(
    calls
      .filter(
        (call) => call.role === "19001" && !call.route.endsWith("/openapi") &&
          !call.route.endsWith("/internal/evidence/query"),
      )
      .every((call) => call.headers.Authorization === "Bearer customer-token"),
  );
  assert.equal(
    calls.find((call) => call.route.endsWith("/internal/evidence/query")).headers.Authorization,
    "Bearer service-token",
  );
  assert.ok(
    calls.every(
      (call) =>
        !/signup|reward-earnings|\/permissions|\/auth\/token/.test(call.route),
    ),
  );
  assert.ok(!JSON.stringify(result).includes("token"));
  assert.equal(
    calls.find((call) => call.route.endsWith("/checkouts/place")).body
      .programCode,
    "partner-program",
  );
});

test("Loyalty evidence uses its unique Operational receiver, including when it shares Commerce", async () => {
  const [platform, commerce, loyalty] = configuration.topology.groups.backends;
  const commerceOwner = { ...commerce, functionalModules: ["loyaltyApi"], publication: "OPERATIONAL" };
  const staged = { ...loyalty, role: "COMMERCE_STAGED", functionalModules: ["loyaltyApi"], publication: "STAGED" };
  const disabled = { ...loyalty, functionalModules: ["loyaltyApi"], publication: "OPERATIONAL", enabled: false };
  const topology = backends => ({ topology: { groups: { backends } } });
  const success = harness();
  const result = await success.run({ configuration: topology([platform, commerceOwner, staged, disabled]) });
  assert.equal(result.fullAcceptance, true);
  const calls = success.calls.filter(call => call.route.includes("/loyaltyApi/"));
  assert.ok(calls.length > 0);
  assert.ok(calls.every(call => call.role === String(commerce.port) && call.headers.Authorization === "Bearer service-token"));
  const secondOwner = { ...loyalty, functionalModules: ["loyaltyApi"], publication: "OPERATIONAL" };
  for (const receivers of [[platform, staged, disabled], [platform, commerceOwner, secondOwner]]) {
    const denied = harness();
    await assert.rejects(denied.run({ configuration: topology(receivers) }), /exactly one Operational receiver/);
    assert.equal(denied.calls.length, 0);
  }
  const ambiguousRole = { ...loyalty, role: commerce.role, functionalModules: [], publication: "OPERATIONAL" };
  const denied = harness();
  await assert.rejects(denied.run({ configuration: topology([platform, commerceOwner, ambiguousRole]) }), /Select one configured endpoint/);
  assert.equal(denied.calls.length, 0);
});

test("execution and credential prerequisites reject before API activity", async () => {
  for (const overrides of [
    { execute: false },
    {
      environment: {
        ...environment,
        NODICS_LOYALTY_ACCEPTANCE_SERVICE_TOKEN: "",
      },
    },
    { fixture: { ...fixture, maximumRewardAmount: "0" } },
  ]) {
    const { run, calls } = harness();
    await assert.rejects(run(overrides));
    assert.equal(calls.length, 0);
  }
});

test("selects a bounded acceptance profile while preserving the default", () => {
  const acceptance = {
    loyaltyRewardCheckout: { productCode: "default-product" },
    partnerRewardCheckout: { productCode: "selected-product" },
  };
  assert.equal(
    selectLoyaltyRewardCheckoutAcceptance(acceptance).productCode,
    "default-product",
  );
  assert.equal(
    selectLoyaltyRewardCheckoutAcceptance(
      acceptance,
      "partnerRewardCheckout",
    ).productCode,
    "selected-product",
  );
  assert.equal(
    loyaltyRewardCheckoutAcceptanceArgument(["--execute"]),
    "loyaltyRewardCheckout",
  );
  assert.equal(
    loyaltyRewardCheckoutAcceptanceArgument([
      "--execute",
      "--acceptance=partnerRewardCheckout",
    ]),
    "partnerRewardCheckout",
  );
});

test("rejects absent, unbounded and prototype acceptance selections", () => {
  for (const acceptanceName of [
    "missingFixture",
    "../loyaltyRewardCheckout",
    "constructor",
    "a".repeat(129),
  ]) {
    assert.throws(
      () =>
        selectLoyaltyRewardCheckoutAcceptance(
          { loyaltyRewardCheckout: fixture },
          acceptanceName,
        ),
      /acceptance|profile/,
    );
  }
  assert.throws(
    () =>
      loyaltyRewardCheckoutAcceptanceArgument([
        "--acceptance=partnerRewardCheckout",
        "--acceptance=loyaltyRewardCheckout",
      ]),
    /accepts one/,
  );
  assert.throws(
    () =>
      loyaltyRewardCheckoutAcceptanceArgument([
        "--execute",
        "--fixture-selection=partnerRewardCheckout",
      ]),
    /Unsupported reward checkout argument/,
  );
});

for (const [mode, pattern] of [
  ["denied", /HTTP 403/],
  ["checkout-denied", /HTTP 403/],
  ["contract", /contract is missing/],
  ["owner", /wallet is missing or mismatched/],
  ["unfunded", /fund the test wallet/],
  ["balance", /balance delta/],
  ["correlation", /ledger entries/],
  ["ledger-amount", /Ledger amount/],
  ["context", /forbidden request context/],
  ["checkpoint", /PAYMENT_CAPTURED/],
  ["provider", /Order payment evidence/],
  ["entitlement", /entitlement is missing/],
  ["reservation-evidence", /reservation evidence mismatch/],
  ["redemption-evidence", /redemption evidence mismatch/],
  ["payment-evidence", /Payment transaction evidence mismatch/],
  ["capture-reference", /Payment transaction evidence mismatch/],
  ["authorization-status", /Payment transaction evidence mismatch/],
  ["capture-status", /Payment transaction evidence mismatch/],
  ["delivery-evidence", /Digital delivery evidence mismatch/],
  ["over-limit", /spending limit/],
])
  test(
    "rejects " + mode + " without suppressing errors or repairing authority",
    async () => {
      const { run, calls } = harness(mode);
      await assert.rejects(run(), pattern);
      if (["denied", "owner", "contract", "unfunded", "context"].includes(mode))
        assert.ok(
          !calls.some((call) => call.route === "/nodics/cart/v0/carts"),
        );
      if (mode === "over-limit")
        assert.ok(
          !calls.some((call) => call.route.endsWith("/checkouts/place")),
        );
    },
  );

test("module import and CLI help are inert without project configuration or credentials", () => {
  const file = fileURLToPath(
    new URL(
      "../src/service/acceptance/defaultLoyaltyRewardCheckoutAcceptanceService.mjs",
      import.meta.url,
    ),
  );
  const imported = execFileSync(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      `globalThis.fetch = () => { throw new Error('network forbidden'); }; await import(${JSON.stringify(file)});`,
    ],
    { cwd: "/tmp", encoding: "utf8" },
  );
  assert.equal(imported, "");
  const help = execFileSync(process.execPath, [file, "--help"], {
    cwd: "/tmp",
    encoding: "utf8",
  });
  assert.match(help, /--execute/);
  assert.match(help, /--acceptance=<name>/);
  assert.doesNotMatch(help, /exit 2/);
});
