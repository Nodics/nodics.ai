/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";
/** @module eWaste/test/eWasteRequestContract @description Verifies trusted context survives API relocation and project adapters reuse the same mapper. @layer test @owner eWaste
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const mapper = require("../src/service/defaultEWasteRequestService");
const xp = require("../src/service/defaultEWasteExperienceService");
test.afterEach(() => {
  delete global.SERVICE;
  delete global.CONFIG;
});
test("the public reveal proxy marks both the token request and its response private", async () => {
  const controller = require("../src/controller/defaultEWasteExperienceController");
  const route = require("../src/router/routers").eWaste.experience.revealCoupon;
  const digital = require("../../../../../../nodics.commerce/modules/digitalCommerce/modules/digitalCore/src/router/routers");
  const ownerRoute = digital.digitalCore.customer.revealEntitlement;
  assert.deepEqual(route.requestPrivacy, ownerRoute.requestPrivacy);
  assert.deepEqual(route.cache, ownerRoute.cache);
  const headers = {}, request = { httpResponse: { setHeader: (name, value) => { headers[name] = value; } } };
  const value = await controller.revealCoupon.call({ invoke: (op, original) => {
    assert.equal(op, "revealCoupon"); assert.equal(original, request);
    return Promise.resolve("accepted");
  } }, request);
  assert.equal(value, "accepted");
  assert.deepEqual(headers, { "Cache-Control": "no-store", "Pragma": "no-cache" });
});
test("reveal keeps exact private admission across mapping and rechecks it before releasing the result", async () => {
  const marketplace = require("../src/service/defaultEWasteMarketplaceService");
  const admitted = new WeakSet();
  const req = { authData: { tenant: "tenant" }, httpRequest: { params: { code: "entitlement" } } };
  let reads = 0, withdraw = false;
  const owner = { ...marketplace, customerRemote: async (r, module, path, method, body) => {
    assert.equal(module, "digitalCore"); assert.equal(path, "/entitlements/entitlement/reveal");
    assert.equal(method, "POST"); assert.deepEqual(body, {});
    reads++;
    if (withdraw) admitted.delete(r);
    return { status: "REVEAL_DEFERRED" };
  } };
  global.SERVICE = {
    DefaultLoggerService: {
      assertSensitiveRequest: r => { if (!admitted.has(r)) throw Error("Private request required"); },
      inheritRequestPrivacy: (target, source) => { assert.ok(admitted.has(source)); admitted.add(target); },
    },
    DefaultEWasteExperienceService: { resolveCustomer: async r => r, revealCoupon: r => owner.reveal(r) },
  };
  await assert.rejects(mapper.invoke("revealCoupon", req), /Private request required/);
  assert.equal(reads, 0);
  admitted.add(req);
  assert.deepEqual(await mapper.invoke("revealCoupon", req), { data: { status: "REVEAL_DEFERRED" } });
  withdraw = true;
  await assert.rejects(mapper.invoke("revealCoupon", req), /Private request required/);
});
test("body fields cannot replace authenticated owner/context or select a service", async () => {
  const auth = { tenant: "isolated", loginId: "customer@example.test" };
  global.CONFIG = { get: () => "default" };
  global.SERVICE = {
    DefaultWasteItemDescriptorService: { projectResponse: async (data) => data },
    DefaultEWasteExperienceService: {
      resolveCustomer: async (input) => {
        assert.equal(input.authData, auth);
        return input;
      },
      account: async (input) => {
        assert.equal(input.tenant, "isolated");
        assert.equal(input.code, "asset-1");
        assert.equal(input.idempotencyKey, "header-key");
        assert.equal(input.confirmed, false);
        return { owner: input.authData.loginId };
      },
    },
  };
  const result = await mapper.invoke("account", {
    authData: auth,
    httpRequest: {
      params: { code: "asset-1" },
      headers: { "idempotency-key": "header-key" },
      body: {
        tenant: "other",
        authData: { loginId: "victim" },
        serviceName: "unsafe",
        confirmed: "true",
        idempotencyKey: "body-key",
      },
    },
  });
  assert.equal(result.data.owner, "customer@example.test");
});
test("settlement consumes persisted confirmed Rules evidence and missing evidence fails closed", async () => {
  const assessment = {
    code: "reward-assessment",
    assetCode: "asset",
    submissionCode: "submission",
    sourceVerificationRef: { module: "wasteVerification", schema: "wasteVerification", code: "decision" },
    assessmentType: "CONFIRMED",
    rewardTypeCode: "points",
    rewardAmount: "12.00",
    rewardOutcome: { programCode: "original", scale: 2 },
    policyCode: "EWASTE_REWARD",
    policyVersion: 2,
    bandSetCode: "EWASTE_BANDS",
    bandSetVersion: 1,
    scoreBandCode: "STANDARD",
    sourceHash: "source-hash",
  };
  global.CONFIG = {
    get: () => ({ rewardRules: { loyaltyProgramCode: "default", rewardScale: 2 } }),
  };
  global.SERVICE = {
    DefaultEWasteRewardAssessmentOperationService: require("../src/service/defaultEWasteRewardAssessmentOperationService"),
    DefaultWastePersistenceService: {
      list: async () => [{ code: "submission", submissionStatus: "APPROVED",
        verificationRef: assessment.sourceVerificationRef,
        submitterRef: { module: "profile", schema: "customer", code: "owner" } }],
      one: async () => assessment,
      fail: (code) => {
        throw Error(code);
      },
      update: async (_s, _r, asset, patch) => ({ ...asset, ...patch }),
    },
  };
  const calls = [];
  const scoped = Object.assign({}, xp, {
    remote: async (_request, _module, _connection, route, _method, body) => {
      calls.push({ route, body });
      return route === "/wallets"
        ? { ...body, code: "wallet", status: "OPEN", active: true }
        : { operation: "EARN", ledgerEntry: { ...body, code: "ledger-entry", entryType: "EARN" } };
    },
  });
  const result = await scoped.settle(
    { tenant: "tenant-a", authData: { tenant: "tenant-a" } },
    {
      code: "asset",
      sourceSubmissionCode: "submission",
      verificationRef: assessment.sourceVerificationRef,
      originalOwnerRef: { module: "profile", schema: "customer", code: "owner" },
      ownerRef: { code: "owner" },
      metadata: {
        confirmedRewardAssessmentRef: { code: assessment.code },
        settlementStatus: "PENDING",
      },
    },
  );
  assert.equal(result.metadata.rewardSettlement.assessmentCode, assessment.code);
  assert.equal(calls[1].body.sourceCode, assessment.code);
  await assert.rejects(
    () => scoped.settle({}, { metadata: {} }),
    /ERR_EWASTE_REWARD_ASSESSMENT_REQUIRED/,
  );
});

test("customer resolution preserves its bearer, authenticated login and Profile canonical code", async () => {
  let calls = [];
  global.CONFIG = { get: () => ({}) };
  global.SERVICE = {
    DefaultWastePersistenceService: { fail: (code) => { throw Error(code); } },
    DefaultModuleService: { invokeModule: async input => { calls.push(input); return { data: [{ code: 'canonical-customer', loginId: 'self@example.test' }] }; } },
  };
  const request = { tenant: 'isolated', authorization: 'Bearer customer-token', authData: { principalType: 'customer', loginId: 'self@example.test' }, payload: { loginId: 'other@example.test', code: 'forged' } };
  await xp.resolveCustomer(request);
  assert.equal(request.authData.code, 'canonical-customer');
  assert.equal(calls[0].header.Authorization, 'Bearer customer-token');
  assert.deepEqual(calls[0].requestBody.query, { loginId: 'self@example.test' });
  await assert.rejects(() => xp.resolveCustomer({ ...request, authorization: undefined }), /ERR_WASTE_CUSTOMER_REQUIRED/);
  assert.equal(calls.length, 1);
  SERVICE.DefaultWastePersistenceService.customer = r => r.authData;
  Object.assign(request.authData, { tenant: request.tenant, entCode: 'shop' });
  const owner = { ownerType: 'CUSTOMER', ownerCode: 'canonical-customer' };
  SERVICE.DefaultModuleService.invokeModule = async input => {
    assert.equal(input.apiName, '/participant/wallet');
    assert.equal(input.header.Authorization, request.authorization);
    assert.equal(input.requireInternalAuth, false);
    assert.deepEqual(input.requestBody, {});
    return { data: { owner, wallet: null, balances: [], entries: [] } };
  };
  assert.deepEqual(await xp.wallet(request), { wallet: null, balances: [], entries: [] });
  await assert.rejects(() => xp.wallet({ ...request, authorization: undefined }), /CUSTOMER_REQUIRED/);
  owner.ownerCode = 'other';
  await assert.rejects(() => xp.wallet(request), /EVIDENCE_INVALID/);
});


test("preparation automatically assesses both singles and bundles with the saved revision", async () => {
 for (const submissionUnit of [undefined,"BUNDLE"]) {
  const draft={code:"D",revision:7,submissionStatus:"METADATA_SUGGESTED",submittedFacts:{submissionUnit}};
  global.SERVICE={DefaultEWasteSubmissionPreparationService:{prepare:async()=>draft}};
  let calls=0;
  const scoped={...xp,estimate:async request=>{calls++;assert.equal(request.code,"D");assert.equal(request.expectedRevision,7);assert.equal(request.tenant,"tenant");return {...draft,revision:8,metadata:{estimate:{}}}}};
  assert.equal((await scoped.prepareSubmission({tenant:"tenant",expectedRevision:0})).revision,8);
  assert.equal(calls,1);
  scoped.estimate=async()=>{throw Error("provider unavailable")};
  await assert.rejects(scoped.prepareSubmission({}),/provider unavailable/);
  draft.submissionStatus="SUBMITTED";
  assert.equal(await scoped.prepareSubmission({}),draft);
 }
});

test("eWaste preserves distinct tenant and enterprise authority and rejects ambiguous Profile customers", async () => {
  const calls = [];
  const customer = { code: "customer", tenant: "tenant-a", loginId: "self" };
  let records = [customer];
  const request = { tenant: "tenant-a", authorization: "Bearer customer-token",
    authData: { tenant: "tenant-a", principalType: "customer", loginId: "self", enterpriseCode: "enterprise-b" } };
  global.CONFIG = { get: () => ({}) };
  global.SERVICE = {
    DefaultWastePersistenceService: { fail: code => { throw Error(code); } },
    DefaultModuleService: { invokeModule: async call => { calls.push(call); return { data: records }; } },
    DefaultEWasteExperienceService: xp,
  };
  await xp.resolveCustomer(request);
  assert.equal(calls[0].tenant, "tenant-a");
  assert.equal(calls[0].header["X-Enterprise-Code"], "enterprise-b");
  assert.equal(calls[0].requestBody.searchOptions.pageSize, 2);
  records = [customer, { ...customer, code: "different" }];
  await assert.rejects(xp.resolveCustomer(request), /ERR_WASTE_CUSTOMER_REQUIRED/);
  records = [{ ...customer, tenant: "other" }];
  await assert.rejects(xp.resolveCustomer(request), /ERR_WASTE_CUSTOMER_REQUIRED/);
  records = [{ ...customer, active: false }];
  await assert.rejects(xp.resolveCustomer(request), /ERR_WASTE_CUSTOMER_REQUIRED/);
  for (const status of [{ success: false }, { code: "ERR_PROFILE" }, { errors: ["refused"] }]) {
    const envelope = { ...status, data: [customer] };
    SERVICE.DefaultModuleService.invokeModule = async call => { calls.push(call); return { result: envelope }; };
    await assert.rejects(xp.resolveCustomer(request), /ERR_WASTE_EVIDENCE_INVALID/);
  }
  SERVICE.DefaultModuleService.invokeModule = async call => { calls.push(call); return { data: [] }; };
  const previousCalls = calls.length;
  await assert.rejects(xp.resolveCustomer({ ...request, tenant: "other" }), /ERR_WASTE_CUSTOMER_REQUIRED/);
  await assert.rejects(xp.resolveCustomer({ ...request, authData: { ...request.authData, entCode: "different" } }), /ERR_WASTE_EVIDENCE_INVALID/);
  assert.equal(calls.length, previousCalls);
  await xp.remote({ tenant: "tenant-a" }, "profile", "profile", "/customer", "POST", {});
  assert.equal(Object.hasOwn(calls.at(-1).header, "X-Enterprise-Code"), false);
});
