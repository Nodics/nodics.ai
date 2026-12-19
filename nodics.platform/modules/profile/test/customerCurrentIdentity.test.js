/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module profile/test/customerCurrentIdentity
 * @description Tests self-only identity projection and the actual Commerce consumer without granting generic
 *   Profile schema access.
 * @layer test
 * @owner profile
 * @override Extend the profile test fixtures and expectations when this owner contract changes.
 */
"use strict";
const test = require("node:test"),
  assert = require("node:assert/strict");
const service = require("../src/service/customer/defaultCustomerService");
const facade = require("../src/facade/customer/DefaultCustomerFacade");
const controller = require("../src/controller/customer/DefaultCustomerController");
const routes = require("../src/router/routers");
const bidding = require("../../../../nodics.commerce/modules/bidding/src/service/defaultBiddingIdentityService");
const biddingDefaults = require("../../../../nodics.commerce/modules/bidding/config/properties");
let customer, reads, verified, request;
test.beforeEach(() => {
  customer = {
    _id: "id",
    code: "customer-code",
    loginId: "login",
    active: true,
    authVersion: 1,
    password: "never-return",
    userGroups: [],
  };
  reads = [];
  verified = 0;
  request = {
    tenant: "tenant",
    authData: {
      tokenType: "access",
      principalType: "customer",
      tenant: "tenant",
      entCode: "enterprise",
      loginId: "login",
      authVersion: 1,
    },
  };
  global.CLASSES = {
    NodicsError: class extends Error {
      constructor(code) {
        super(code);
        this.code = code;
      }
    },
  };
  global.UTILS = {
    getUserGroupCodes: () => [],
    getUserGroupPermissions: () => [],
  };
  global.SERVICE = {
    DefaultLoggerService: { assertSensitiveRequest: () => {} },
    DefaultEnterpriseMembershipService: {
      verifyAuthenticatedActor: async () => {
        verified++;
      },
      groups: async () => [],
    },
    DefaultIdentityGovernanceService: {
      getSystemAuthData: () => ({ isSystem: true }),
    },
    DefaultCustomerService: {
      ...service,
      get: async (r) => {
        reads.push(r);
        return { code: "SUC_FIND_00000", count: 1, result: [customer] };
      },
    },
    DefaultBiddingService: {
      fail: (message) => {
        throw Error(message);
      },
    },
  };
  global.FACADE = { DefaultCustomerFacade: facade };
});
test("controller and facade return only the current customer identity from a fresh bounded Profile read", async () => {
  let cache;
  request.httpResponse = {
    setHeader: (key, value) => {
      assert.equal(key, "Cache-Control");
      cache = value;
    },
  };
  const result = await controller.currentIdentity(request);
  assert.deepEqual(result, {
    code: "SUC_PRFL_00000",
    data: {
      contractVersion: 1,
      tenant: "tenant",
      enterpriseCode: "enterprise",
      customer: { code: "customer-code", loginId: "login" },
    },
  });
  assert.equal(cache, "no-store");
  assert.equal(verified, 1);
  assert.equal(reads.length, 1);
  assert.deepEqual(reads[0].query, { loginId: "login" });
  assert.deepEqual(reads[0].searchOptions, { pageSize: 2, pageNumber: 1 });
  assert.equal(reads[0].options.skipItemCache, true);
  assert.equal(reads[0].options.recursive, false);
});
test("router is customer access-only, sensitive and uncached", () => {
  const route = routes.profile.customerIdentity.current;
  assert.equal(route.secured, true);
  assert.deepEqual(route.authTokenTypes, ["access"]);
  assert.deepEqual(route.accessGroups, ["customerUserGroup"]);
  assert.equal(route.requestPrivacy.sensitive, true);
  assert.equal(route.cache.enabled, false);
});
test("service and human actors, tenant mismatches and caller-selected identities refuse before reads", async () => {
  const original = structuredClone(request);
  for (const mutate of [
    (r) => (r.authData.principalType = "human"),
    (r) => (r.authData.principalType = "service"),
    (r) => (r.authData.tokenType = "service"),
    (r) => (r.authData.isSystem = true),
    (r) => (r.tenant = "other"),
    (r) => (r.authData.loginId = ""),
    (r) => (r.authData.entCode = ""),
    ...["query", "body", "payload"].map(
      (key) => (r) => (r[key] = { loginId: "other" }),
    ),
    (r) => (r.httpRequest = { query: { tenant: "other" } }),
    (r) => (r.httpRequest = { body: { code: "other" } }),
    (r) => (r.tenantCode = "other"),
    (r) => (r.enterpriseCode = "other"),
    (r) => (r.authData.enterpriseCode = "other"),
    (r) => (r.httpRequest = { headers: { "x-enterprise-code": "other" } }),
    (r) => (r.body = []),
  ]) {
    const r = structuredClone(original);
    mutate(r);
    await assert.rejects(
      service.currentIdentity.call(SERVICE.DefaultCustomerService, r),
    );
  }
  assert.equal(reads.length, 0);
  assert.equal(verified, 0);
});
test("retargeting during actor verification refuses before target reads", async () => {
  SERVICE.DefaultEnterpriseMembershipService.verifyAuthenticatedActor =
    async () => {
      request.tenant = "other";
    };
  await assert.rejects(SERVICE.DefaultCustomerService.currentIdentity(request));
  assert.equal(reads.length, 0);
});
test("current actor revocation, failed storage, duplicate rows and inactive or mismatched customer fail closed", async () => {
  SERVICE.DefaultEnterpriseMembershipService.verifyAuthenticatedActor =
    async () => {
      throw Error("revoked");
    };
  await assert.rejects(SERVICE.DefaultCustomerService.currentIdentity(request));
  assert.equal(reads.length, 0);
  SERVICE.DefaultEnterpriseMembershipService.verifyAuthenticatedActor =
    async () => {};
  const original = { ...customer };
  for (const patch of [
    { active: false },
    { code: "" },
    { loginId: "other" },
    { tenant: "other" },
  ]) {
    customer = { ...original, ...patch };
    await assert.rejects(
      SERVICE.DefaultCustomerService.currentIdentity(request),
    );
  }
  for (const response of [
    { code: "ERR_READ", count: 1, result: [original] },
    { code: "SUC_FIND_00000", count: 2, result: [original, original] },
  ]) {
    SERVICE.DefaultCustomerService.get = async () => response;
    await assert.rejects(
      SERVICE.DefaultCustomerService.currentIdentity(request),
    );
  }
});
test("Commerce forwards the original customer proof and validates Profile placement without generic queries", async (t) => {
  const originalConfig = Object.getOwnPropertyDescriptor(global, "CONFIG");
  t.after(() => {
    if (originalConfig) Object.defineProperty(global, "CONFIG", originalConfig);
    else delete global.CONFIG;
  });
  const config = structuredClone(biddingDefaults);
  global.CONFIG = { get: (key) => config[key] };
  SERVICE.DefaultModuleService = {
    invokeModule: async (r) => {
      assert.equal(r.apiName, "/customer/identity");
      assert.equal(r.methodName, "GET");
      assert.equal(r.header.Authorization, "Bearer artificial");
      assert.equal(r.requestBody, undefined);
      for (const [key, value] of Object.entries(config.bidding.profileTransport))
        assert.deepEqual(r[key], value);
      return controller.currentIdentity(request);
    },
  };
  const input = { ...request, authorization: "Bearer artificial" };
  const result = await bidding.resolve(input);
  assert.equal(result.customerCode, "customer-code");
  assert.deepEqual(result.sellerRefs, [
    { module: "profile", schema: "customer", code: "customer-code" },
  ]);
  await assert.rejects(bidding.resolve({ ...request }));
  for (const patch of [
    { contractVersion: 2 },
    { tenant: "other" },
    { enterpriseCode: "other" },
    { customer: { code: "other", loginId: "other" } },
    { customer: { code: {}, loginId: "login" } },
    { customer: { code: " ", loginId: "login" } },
    { customer: { code: "x".repeat(192), loginId: "login" } },
  ]) {
    SERVICE.DefaultModuleService.invokeModule = async () => ({
      data: {
        contractVersion: 1,
        tenant: "tenant",
        enterpriseCode: "enterprise",
        customer: { code: "customer-code", loginId: "login" },
        ...patch,
      },
    });
    await assert.rejects(bidding.resolve(input));
  }
  SERVICE.DefaultModuleService.invokeModule = async () => ({
    code: "ERR_REFUSED",
    data: {
      contractVersion: 1,
      tenant: "tenant",
      enterpriseCode: "enterprise",
      customer: { code: "customer-code", loginId: "login" },
    },
  });
  await assert.rejects(bidding.resolve(input));
});

test("account editing pins identity, projection and expected name without exposing credentials", async () => {
  customer.name = { firstName: "Alice", lastName: "Shopper" };
  const admitted = new WeakSet([request]);
  SERVICE.DefaultLoggerService.assertSensitiveRequest = entry => assert(admitted.has(entry));
  const before = (await controller.readAccount(request)).data;
  assert.deepEqual(Object.keys(before).sort(), ["firstName", "lastName", "version"]);
  let writes = 0;
  SERVICE.DefaultCustomerService.update = async command => {
    assert.equal(command.query.code, customer.code);
    assert.deepEqual(Object.keys(command.model.$set), ["name.firstName", "name.lastName"]);
    customer.name.firstName = command.model.$set["name.firstName"];
    writes++;
    return { code: "SUC_UPD_00000", result: { acknowledged: true, matchedCount: 1, modifiedCount: 1 } };
  };
  const body = { firstName: "Alicia", lastName: "Shopper", expectedVersion: before.version };
  const save = input => {
    const entry = { ...request, body: input };
    admitted.add(entry);
    return controller.updateAccountName(entry);
  };
  await assert.rejects(save({ ...body, loginId: "other" }));
  assert.equal((await save(body)).data.firstName, "Alicia");
  await assert.rejects(save(body));
  assert.equal(writes, 1);
});

test("saved destinations require the signed owner, an unchanged book and atomic linkage without overwriting history", async () => {
  const rows = new Map();
  const tx = {};
  SERVICE.DefaultDatabaseTransactionService = { capabilities:() => ({ multiRecordAtomic:true, contextPropagation:true }),
    execute:async (_, work) => work(tx) };
  SERVICE.DefaultAddressService = {
    save:async ({transactionContext, model}) => {
      assert.equal(transactionContext, tx);
      rows.set(model.code, model);
      return { code:"SUC_SAVE_00000", result:model };
    },
    get:async ({query}) => ({ code:"SUC_FIND_00000", result:[rows.get(query.code)] })
  };
  SERVICE.DefaultCustomerService.update = async ({ query, transactionContext, model }) => {
    assert.equal(transactionContext, tx);
    assert.deepEqual(query.addresses, customer.addresses ? { $eq:customer.addresses } : { $exists:false });
    customer.addresses = model.$set.addresses;
    return { code:"SUC_UPD_00000", result:{ acknowledged:true, matchedCount:1, modifiedCount:1 } };
  };
  const change = async body => (await controller.changeAddress({ ...request, body })).data;
  const before = (await controller.addresses(request)).data;
  const address = { addressLine1:"One Street", city:"London", state:"London", countryCode:"GB", postalCode:"SW1" };
  const input = { action:"ADD", address, expectedVersion:before.version };
  await assert.rejects(change({ ...input, customer:"other" }));
  const added = await change(input);
  await assert.rejects(change(input));
  const code = added.addresses[0].code;
  assert.equal(added.addresses[0].ownerId, undefined);
  const updated = await change({ action:"REPLACE", code, expectedVersion:added.version, address:{ ...address, city:"York" } });
  assert.equal(rows.get(code).city, "London");
  const current = updated.addresses[0].code;
  const row = rows.get(current);
  row.ownerId = "other";
  await assert.rejects(controller.addresses(request));
  row.ownerId = "login";
  assert.deepEqual((await change({ action:"REMOVE", code:current, expectedVersion:updated.version })).addresses, []);
  assert.equal(rows.size, 2);
});
