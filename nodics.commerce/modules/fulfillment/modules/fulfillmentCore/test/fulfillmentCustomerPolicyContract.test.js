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
 * @module fulfillmentCore/test/fulfillmentCustomerPolicyContract
 * @description Verifies customer-safe Fulfillment shipping and return method policies.
 * @layer test
 * @owner fulfillmentCore
 * @override Extend the fulfillmentCore test fixtures and expectations when this owner contract changes.
 */

const properties = require("../config/properties");
const routers = require("../src/router/routers");
const controller = require("../src/controller/defaultFulfillmentCustomerController");
const service = require("../src/service/defaultFulfillmentOperationService");
const execution = require("../src/service/defaultFulfillmentReturnExecutionService");

test.beforeEach(() => {
  global.CONFIG = {
    get: (key) =>
      key === "fulfillmentCore" ? properties.fulfillmentCore : undefined,
  };
  global.SERVICE = { DefaultFulfillmentOperationService: service, DefaultFulfillmentReturnExecutionService: execution,
    DefaultFulfillmentCustomerMethodsService: { get: async () => ({ code: 'SUC_DBS_00000', result: [] }) } };
  global.CLASSES = { NodicsError: class extends Error {
    constructor(code) { super(code); this.code = code; }
  } };
});

test("Fulfillment customer routes expose shipping and return methods as customer-safe policy", () => {
  assert.equal(
    routers.fulfillmentCore.customer.shippingMethods.key,
    "/shipping/methods",
  );
  assert.equal(
    routers.fulfillmentCore.customer.returnMethods.key,
    "/returns/methods",
  );
  assert.equal(routers.fulfillmentCore.customer.shippingMethods.secured, false);
  assert.equal(
    routers.fulfillmentCore.customer.shippingMethods.publicAccess,
    true,
  );
  assert.deepEqual(
    routers.fulfillmentCore.customer.shippingMethods.accessGroups,
    ["userGroup"],
  );
  assert.equal(
    routers.fulfillmentCore.customer.shippingMethods.apiExposure,
    "commerceCustomer",
  );
});

test("Fulfillment never offers commercial methods without an explicit store policy", async () => {
  assert.deepEqual((await controller.shippingMethods({ tenant: "tenantA" })).data.methods, []);
  assert.deepEqual((await controller.returnMethods({ tenant: "tenantA" })).data.methods, []);
});

test("Fulfillment customer API returns only the configured store methods and eligibility metadata", async () => {
  global.CONFIG = {
    get: (key, tenant) => {
      assert.equal(key, 'fulfillmentCore');
      assert.equal(tenant, 'tenantA');
      return { customerShipping: {
        methods: [
          { code: "COURIER", requiresAddress: true, returnEligible: true, internalReference: "private" },
          {
            code: "STORE_PICKUP",
            requiresAddress: false,
            returnEligible: true,
          },
        ],
        returnMethods: [{ code: "STORE_RETURN", requiresAddress: false }],
      } };
    },
  };
  const shipping = await controller.shippingMethods({ tenant: "tenantA" });
  assert.equal(Object.hasOwn(shipping.data.methods[0], "internalReference"), false);
  assert.deepEqual(
    shipping.data.methods.map((item) => item.code),
    ["COURIER", "STORE_PICKUP"],
  );
  assert.equal(
    shipping.data.methods.find((item) => item.code === "STORE_PICKUP")
      .requiresAddress,
    false,
  );
  assert.equal(
    shipping.data.methods.every((item) => item.returnEligible),
    true,
  );

  const returns = await controller.returnMethods({ tenant: "tenantA" });
  assert.deepEqual(
    returns.data.methods.map((item) => item.code),
    ["STORE_RETURN"],
  );
});

test("the routed tenant's adopted record takes precedence and only offers public method fields", async () => {
  const shipping = { code: "STANDARD", label: "Standard", currency: "AED", price: "0.00",
    promise: "3-5 business days", requiresAddress: true, returnEligible: true };
  const returnMethod = { code: "STORE_RETURN", label: "Store return", requiresAddress: false };
  global.CONFIG = { get: () => ({ customerShipping: { methods: [{ code: "LEGACY" }], returnMethods: [{ code: "LEGACY" }] } }) };
  const record = { code: "customerMethods", tenant: "tenantA", methods: [{ ...shipping, internalReference: "private" }], returnMethods: [returnMethod] };
  SERVICE.DefaultFulfillmentReturnExecutionService = execution;
  SERVICE.DefaultFulfillmentCustomerMethodsService = { get: async request => {
    assert.equal(request.tenant, "tenantA");
    assert.deepEqual(request.query, { tenant: "tenantA", code: "customerMethods" });
    assert.equal(request.options.skipItemCache, true);
    return { code: "SUC_DBS_00000", result: [record] };
  } };
  const actual = { tenant: "tenantA", authData: { tenant: "tenantA" } };
  assert.deepEqual((await controller.shippingMethods(actual)).data.methods, [shipping]);
  assert.deepEqual((await controller.returnMethods(actual)).data.methods, [returnMethod]);
  record.active = false;
  assert.deepEqual((await controller.shippingMethods(actual)).data.methods, []);
  record.active = true;
  record.methods = [];
  record.returnMethods = [];
  assert.deepEqual((await controller.shippingMethods(actual)).data.methods, []);
  assert.deepEqual((await controller.returnMethods(actual)).data.methods, []);
  record.tenant = "tenantB";
  await assert.rejects(controller.shippingMethods(actual), { code: "ERR_FULFILLMENT_CUSTOMER_METHODS_UNAVAILABLE" });
  await assert.rejects(controller.returnMethods({ ...actual, authData: { tenant: "tenantB" } }), { code: "ERR_FULFILLMENT_CUSTOMER_METHODS_UNAVAILABLE" });
  record.tenant = "tenantA";
  record.methods = [shipping, shipping];
  await assert.rejects(controller.shippingMethods(actual), { code: "ERR_FULFILLMENT_CUSTOMER_METHODS_UNAVAILABLE" });
  SERVICE.DefaultFulfillmentCustomerMethodsService.get = async () => ({ code: "ERR_DBS_00001", result: [] });
  await assert.rejects(controller.shippingMethods(actual), { code: "ERR_FULFILLMENT_CUSTOMER_METHODS_UNAVAILABLE" });
  SERVICE.DefaultFulfillmentCustomerMethodsService.get = async () => ({ code: "SUC_DBS_00000", result: [] });
  assert.deepEqual((await controller.shippingMethods(actual)).data.methods, [{ code: "LEGACY" }]);
});

test("unavailable, ambiguous and inconsistent owner reads cannot restore legacy methods", async () => {
  CONFIG.get = () => { throw new Error("legacy fallback must not be consulted"); };
  const request = { tenant: "tenantA", authData: { tenant: "tenantA" } };
  delete SERVICE.DefaultFulfillmentCustomerMethodsService;
  const denied = { code: "ERR_FULFILLMENT_CUSTOMER_METHODS_UNAVAILABLE" };
  await assert.rejects(service.shippingMethods(request), denied);
  for (const response of [{ result: null }, { result: [], count: 1 }, { result: [], failed: true },
    { result: [], acknowledged: false }, { result: [], errors: {} }]) {
    SERVICE.DefaultFulfillmentCustomerMethodsService = { get: async () => ({ code: "SUC_DBS_00000", ...response }) };
    await assert.rejects(service.shippingMethods(request), denied);
  }
});
