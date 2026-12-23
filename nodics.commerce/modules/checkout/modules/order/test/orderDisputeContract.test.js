/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
"use strict";
/**
 * @module order/test/orderDisputeContract
 * @description Verifies manual order review ownership, confirmation, idempotency, scope, immutable decisions
 *   and absence of downstream financial side effects.
 * @layer test
 * @owner order
 * @override Extend the order test fixtures and expectations when this owner contract changes.
 */
const test = require("node:test"),
  assert = require("node:assert/strict"),
  service = require("../src/service/defaultOrderDisputeService"),
  lifecycle = require("../src/service/defaultOrderLifecycleOperationService");
const accessFixture = require("./helpers/orderBusinessAccessFixture");
let rows, scope;
function match(r, q) {
  return Object.entries(q).every(([k, v]) => r[k] === v);
}
function input(extra = {}) {
  return {
    tenant: "runtime",
    code: "ORDER_1",
    authData: {
      principalType: "customer",
      code: "buyer",
      loginId: "buyer@local",
      entCode: "enterprise",
    },
    payload: {
      confirmed: true,
      requestedResolution: "REFUND",
      comment: "Please review this purchased asset.",
    },
    idempotencyKey: "review-request-key",
    ...extra,
  };
}
function staff(extra = {}) {
  return input({
    authData: {
      principalType: "human",
      loginId: "moderator",
      entCode: "enterprise",
    },
    authorization: "Bearer example",
    ...extra,
  });
}
test.beforeEach(() => {
  rows = new Map();
  scope = {
    principalCode: "moderator",
    scopes: [{ scopeType: "ENTERPRISE", scopeCode: "enterprise" }],
    deniedScopes: [],
  };
  global.CONFIG = {
    get: () => ({ disputes: { enabled: true, storeCodes: { shop: true } } }),
  };
  global.CLASSES = {
    NodicsError: class extends Error {
      constructor(code, message) {
        super(message);
        this.code = code;
      }
    },
  };
  global.SERVICE = {
    DefaultOrderDisputeService: service,
    DefaultCartService: { get: async () => ({ code: "SUC_FIND_00000", count: 1, result: [
      { code: "cart", tenant: "runtime", enterpriseCode: "enterprise", ownerId: "buyer", storeCode: "shop" },
    ] }) },
    DefaultOrderRefundExceptionService: require("../src/service/defaultOrderRefundExceptionService"),
    DefaultOrderReviewAdmissionService: { decision: async () => undefined },
    DefaultOrderReviewPolicyService: { firstUse: async (_request, _operation, policy) => ({ policy, governed: false }) },
    DefaultDigitalCommerceEntitlementService: {
      listEntitlements: async () => [],
      revocationPolicy: require("../../../../digitalCommerce/modules/digitalCore/src/service/defaultDigitalCommerceEntitlementService").revocationPolicy,
    },
    DefaultOrderLifecycleOperationService: lifecycle,
    DefaultOrderOperationService: {
      read: async (r) => {
        if (r.ownerId !== "buyer" || r.orderCode !== "ORDER_1")
          throw Error("not found");
        return { order: { code: "ORDER_1", ownerId: "buyer", enterpriseCode: "enterprise", cartCode: "cart", evidence: { storeCode: "shop" } } };
      },
    },
    DefaultOrderLifecycleRequestService: {
      get: async (r) => {
        const result = [...rows.values()].filter(x => match(x, r.query)).map(value => structuredClone(value));
        return { code: "SUC_FIND_00000", count: result.length, result: result.slice(0, r.searchOptions.pageSize) };
      },
      save: async (r) => {
        if (rows.has(r.model.code)) throw Error("duplicate");
        rows.set(r.model.code, structuredClone(r.model));
        assert.equal(r.options.insertOnly, true);
        return { code: "SUC_SAVE_00000", result: structuredClone(r.model) };
      },
      update: async (r) => {
        const row = rows.get(r.query.code);
        if (!row || !match(row, r.query)) throw Error("conflict");
        rows.set(row.code, {
          ...row,
          ...structuredClone(r.model),
          revision: row.revision + 1,
        });
        assert.equal(r.options.upsert, false);
        return { code: "SUC_UPD_00000", result: { acknowledged: true, matchedCount: 1, modifiedCount: 1 } };
      },
    },
    DefaultModuleService: { invokeModule: async () => ({ data: scope }) },
    DefaultSecuredRequestPipelineService: {
      getGrantedPermissions: () => ["commerce.dispute.review"],
      isPermissionGranted: (p, grants) => grants.includes(p),
    },
  };
});
test("final coupon owner policy hides review and refuses new cases without changing history", async () => {
  const existing = await service.create(input());
  SERVICE.DefaultDigitalCommerceEntitlementService.listEntitlements = async () => [{
    tenant: "runtime", enterpriseCode: "enterprise", ownerId: "buyer", orderCode: "ORDER_1",
    digitalDeliveryType: "COUPON_CODE", claimStatus: "REDEEMED", purchasePolicy: { version: 2 },
  }];
  const before = structuredClone([...rows.values()]);
  const history = await service.listOwn(input());
  assert.deepEqual(history.reviewEligibility, { eligible: false, resolutions: [], reasonCode: "DIGITAL_COUPON_PURCHASE_FINAL" });
  assert.equal(history.cases[0].code, existing.code);
  await assert.rejects(service.create(input({ idempotencyKey: "new-review-key" })), /not eligible/);
  assert.equal((await service.create(input())).code, existing.code);
  assert.deepEqual([...rows.values()], before);
});
test("missing, failed and foreign Digital owner evidence never enables review", async () => {
  for (const read of [async () => { throw Error("unavailable"); }, async () => [{ tenant: "foreign" }]]) {
    SERVICE.DefaultDigitalCommerceEntitlementService.listEntitlements = read;
    assert.equal((await service.listOwn(input())).reviewEligibility.eligible, false);
  }
  delete SERVICE.DefaultDigitalCommerceEntitlementService;
  assert.equal((await service.listOwn(input())).reviewEligibility.eligible, false);
});
test("Order history projects the current owner decision without changing persisted orders", async () => {
  const operation = require('../src/service/defaultOrderOperationService');
  const row = { tenant: 'runtime', enterpriseCode: 'enterprise', ownerId: 'buyer', code: 'ORDER_1', status: 'COMPLETED' };
  const original = structuredClone(row);
  SERVICE.DefaultCommerceOrderService = { get: async () => ({ result: [row] }) };
  SERVICE.DefaultOrderDisputeService = service;
  SERVICE.DefaultDigitalCommerceEntitlementService.listEntitlements = async (request, query) => {
    assert.equal(request.enterpriseCode, row.enterpriseCode);
    assert.deepEqual(query, { ownerId: row.ownerId, orderCode: row.code });
    return [{ ...row, orderCode: row.code, digitalDeliveryType: 'COUPON_CODE', purchasePolicy: { version: 2 }, claimStatus: 'REDEEMED' }];
  };
  const projected = await operation.listOwn(service.context(input()));
  assert.equal(projected[0].reviewEligibility.eligible, false);
  assert.deepEqual(row, original);
  assert.equal(rows.size, 0);
});
test("redeemed legacy coupon review offers dispute only, not refund intent", async () => {
  SERVICE.DefaultDigitalCommerceEntitlementService.listEntitlements = async () => [{
    tenant: 'runtime', enterpriseCode: 'enterprise', ownerId: 'buyer', orderCode: 'ORDER_1',
    digitalDeliveryType: 'COUPON_CODE', claimStatus: 'REDEEMED',
  }];
  assert.deepEqual((await service.listOwn(input())).reviewEligibility.resolutions, ['DISPUTE']);
  await assert.rejects(service.create(input()), /not eligible/);
  assert.equal(rows.size, 0);
});
test("a Cart-backed review requires one acknowledged Cart in the original scope", async () => {
  const request = { tenant: "tenant", enterpriseCode: "merchant" };
  const order = { ownerId: "buyer", cartCode: "cart" };
  const row = { ...request, code: order.cartCode, ownerId: order.ownerId, storeCode: "store" };
  const receipt = { code: "SUC_FIND_00000", result: [row], count: 1, total: 1 };
  SERVICE.DefaultCartService = { get: async () => receipt };
  assert.equal(await service.retainedStore(request, order), row.storeCode);
  for (const incomplete of [{ ...receipt, total: 2 }, { ...receipt, acknowledged: false }]) {
    SERVICE.DefaultCartService.get = async () => incomplete;
    await assert.rejects(service.retainedStore(request, order), /Store evidence is unavailable/);
  }
  delete SERVICE.DefaultCartService;
  await assert.rejects(service.retainedStore(request, order), /Store evidence is unavailable/);
  assert.equal(await service.retainedStore(request, { ownerId: order.ownerId }), undefined);
});
test("unadmitted purchase-prefix history reports Digital finality without granting manual review", async () => {
  const operation = require('../src/service/defaultOrderOperationService');
  const order = { tenant: 'runtime', enterpriseCode: 'merchant', ownerId: 'buyer',
    code: 'purchase-11111111-1111-4111-8111-111111111111', cartCode: 'fixture-cart',
    evidence: { storeCode: 'circaMainStore' } };
  const policy = { enabled: true, orderCodePrefixes: ['CIRCA_ORDER_'], storeCodes: {} };
  const original = structuredClone({ order, policy });
  CONFIG.get = () => ({ disputes: policy });
  SERVICE.DefaultOrderDisputeService = service;
  SERVICE.DefaultCommerceOrderService = { get: async () => ({ result: [order] }) };
  SERVICE.DefaultOrderOperationService.read = async () => ({ order });
  SERVICE.DefaultCartService = { get: async () => ({ code: 'SUC_FIND_00000', count: 1, result: [{
    code: order.cartCode, tenant: order.tenant, enterpriseCode: order.enterpriseCode,
    ownerId: order.ownerId, storeCode: order.evidence.storeCode,
  }] }) };
  const item = { tenant: order.tenant, enterpriseCode: order.enterpriseCode,
    ownerId: order.ownerId, orderCode: order.code, digitalDeliveryType: 'COUPON_CODE',
    claimStatus: 'REDEEMED', purchasePolicy: { version: 2 } };
  let reads = 0;
  SERVICE.DefaultDigitalCommerceEntitlementService.listEntitlements = async (request, query) => {
    reads++;
    assert.equal(request.enterpriseCode, order.enterpriseCode);
    assert.deepEqual(query, { ownerId: order.ownerId, orderCode: order.code });
    return [item];
  };
  for (const enterpriseCode of ['default', 'merchant']) {
    const request = { tenant: order.tenant, ownerId: order.ownerId,
      enterpriseCode, authData: { principalType: 'customer' } };
    const result = await operation.listOwn(request);
    assert.deepEqual(result[0].reviewEligibility,
      { eligible: false, resolutions: [], reasonCode: 'DIGITAL_COUPON_PURCHASE_FINAL' });
  }
  assert.equal(reads, 2);
  const command = input({ code: order.code,
    authData: { principalType: 'customer', code: 'buyer', entCode: 'merchant' } });
  await assert.rejects(service.create(command), /outside the review policy/);
  item.purchasePolicy = { version: 1 };
  item.claimStatus = 'UNCLAIMED';
  const request = { tenant: order.tenant, ownerId: order.ownerId,
    enterpriseCode: 'default', authData: { principalType: 'customer' } };
  assert.deepEqual((await operation.listOwn(request))[0].reviewEligibility,
    { eligible: false, resolutions: [], reasonCode: 'ORDER_REVIEW_UNAVAILABLE' });
  await assert.rejects(service.create(command), /outside the review policy/);
  assert.equal(rows.size, 0);
  assert.deepEqual({ order, policy }, original);
});
test("manual request and moderator outcome preserve one case without invoking payment or ownership services", async () => {
  const first = await service.create(input());
  assert.equal(first.status, "SUBMITTED");
  assert.equal(first.automaticReversal, false);
  assert.equal((await service.create(input())).code, first.code);
  const command = staff({
    code: first.code,
    idempotencyKey: "review-decision-key",
    payload: {
      confirmed: true,
      expectedRevision: first.revision,
      outcome: "RESOLVED",
      reason: "Reviewed with the customer; no refund was requested.",
    },
  });
  const final = await service.resolve(command);
  assert.equal(final.status, "RESOLVED");
  assert.equal((await service.resolve(command)).revision, final.revision);
  assert.equal(rows.size, 1);
  assert.equal(
    (await service.listOwn(input())).cases[0].decision.reason,
    command.payload.reason,
  );
});
test("unconfirmed requests, changed idempotent content and another customer order are rejected", async () => {
  await assert.rejects(
    service.create(input({ payload: { confirmed: false } })),
  );
  await service.create(input());
  await assert.rejects(
    service.create(
      input({
        payload: {
          ...input().payload,
          comment: "Changed details using the same identity",
        },
      }),
    ),
    /different details/,
  );
  await assert.rejects(
    service.create(
      input({
        authData: {
          principalType: "customer",
          code: "other",
          loginId: "other@local",
          entCode: "enterprise",
        },
      }),
    ),
    /not found/,
  );
  assert.equal(rows.size, 1);
});
test("scope denial and customer identities cannot enter moderator operations", async () => {
  await service.create(input());
  await assert.rejects(service.queue(input()), /not permitted/);
  scope.deniedScopes = [{ scopeType: "ENTERPRISE", scopeCode: "enterprise" }];
  await assert.rejects(service.queue(staff()), /outside/);
  scope.deniedScopes = [];
  scope.scopes = [{ scopeType: "ENTERPRISE", scopeCode: "another" }];
  await assert.rejects(service.queue(staff()), /outside/);
});
test("a stale outcome cannot overwrite a resolved request and generic lifecycle actions cannot bypass manual review", async () => {
  const first = await service.create(input());
  await assert.rejects(
    service.resolve(
      staff({
        code: first.code,
        idempotencyKey: "review-decision-key",
        payload: {
          confirmed: true,
          expectedRevision: 99,
          outcome: "REJECTED",
          reason: "The request needs further supporting evidence.",
        },
      }),
    ),
    /changed/,
  );
  SERVICE.DefaultOrderLifecycleRepositoryService = {
    ...accessFixture.repository,
    get: async () => rows.get(first.code),
  };
  accessFixture.install();
  await assert.rejects(
    lifecycle.action({
      tenant: "runtime",
      authData: accessFixture.employeeAuth({ tenant: "runtime", enterpriseCode: "enterprise", actorId: "moderator" }),
      requestCode: first.code,
      actorId: "moderator",
      actionCode: "APPROVE",
      payload: { refundAmount: "99" },
    }),
    /scoped manual/,
  );
});

test("governed first use and individual review hold exact legacy eligibility, ownership and revocation", async (t) => {
  const owner = require("../src/service/defaultOrderReviewAdmissionService");
  const reviewPolicy = require("../src/service/defaultOrderReviewPolicyService");
  const { matchesContributionTenant } = require("../../../../../../nodics.foundation/modules/nData/nImport/import/src/service/release/defaultDataReleaseService");
  const previous = global.NODICS;
  t.after(() => { global.NODICS = previous; });
  global.NODICS = {
    getEnvironmentName: () => "project",
    getSelectedEnvironmentName: () => "local",
    getServerName: () => "commerce",
  };
  const applicationStores = [{ storeCode: "digitalStore", applicationCode: "application" }];
  const disputes = { enabled: true, applicationStores };
  const refunds = { enabled: true, storeCodes: { apparelStore: true }, ownerByStore: { apparelStore: "fulfillmentCore" } };
  const runtimeRole = { code: "COMMERCE", publication: "OPERATIONAL" };
  let vetoTenant;
  CONFIG.get = (key, tenant) => ({ runtimeRole,
    defaultTenant: "default", order: vetoTenant && tenant === vetoTenant ? { disputes: { enabled: false }, refunds: { enabled: false } } : { disputes, refunds } })[key];
  const historical = { tenant: "runtime", enterpriseCode: "enterprise", ownerId: "buyer", code: "CIRCA_ORDER_22",
    totalAmount: "12", currency: "POINTS", revision: 3, cartCode: "digital-cart", evidence: { storeCode: "digitalStore" },
    applicationCode: "application", channelCode: "WEB", salesChannelCode: "firstChannel" };
  const physical = { ...historical, code: "APPAREL_23", cartCode: "cart", evidence: { storeCode: "apparelStore" } };
  const orders = [historical, physical];
  const before = structuredClone(orders), admissions = new Map();
  const policyRows = new Map();
  const { isDeepStrictEqual } = require("node:util");
  const scoped = (row, query) => Object.entries(query).every(([key, value]) => isDeepStrictEqual(row[key], value));
  const response = records => ({ code: "SUC_FIND_00000", count: records.length, result: structuredClone(records) });
  Object.assign(SERVICE, {
    DefaultOrderDisputeService: service,
    DefaultOrderReviewAdmissionService: owner,
    DefaultOrderReviewPolicyService: reviewPolicy,
    DefaultOrderReviewPolicyRecordService: {
      get: async request => {
        reviewPolicy.guardRead(request);
        return response([...policyRows.values()].filter(row => scoped(row, request.query)));
      },
      save: async request => {
        reviewPolicy.guardSave(request);
        assert.equal(policyRows.has(request.model.code), false);
        policyRows.set(request.model.code, structuredClone(request.model));
        return { code: "SUC_SAVE_00000", result: structuredClone(request.model) };
      },
    },
    DefaultOrderRefundRecoveryService: require("../src/service/defaultOrderRefundRecoveryService"),
    DefaultOrderRefundExceptionService: require("../src/service/defaultOrderRefundExceptionService"),
    DefaultOrderRefundExceptionApprovalGovernanceService: require("../src/service/defaultOrderRefundExceptionApprovalGovernanceService"),
    DefaultCommerceOrderService: { get: async ({ query }) => response(orders.filter(order => scoped(order, query))) },
    DefaultCartService: { get: async ({ query }) => response([
      { code: "cart", tenant: "runtime", enterpriseCode: "enterprise", ownerId: "buyer", storeCode: "apparelStore" },
      { code: "digital-cart", tenant: "runtime", enterpriseCode: "enterprise", ownerId: "buyer", storeCode: "digitalStore" },
    ].filter(cart => scoped(cart, query))) },
    DefaultOrderReviewAdmissionRecordService: {
      get: async request => {
        owner.guardRead(request);
        return response([...admissions.values()].filter(row => scoped(row, request.query)));
      },
      save: async request => {
        owner.guardWrite(request);
        assert.equal(request.options.insertOnly, true);
        assert.equal(admissions.has(request.model.code), false);
        admissions.set(request.model.code, structuredClone(request.model));
        return { code: "SUC_SAVE_00000", result: structuredClone(request.model) };
      },
      update: async request => {
        owner.guardWrite(request);
        assert.equal(request.options.upsert, false);
        const row = admissions.get(request.query.code);
        if (!row || !scoped(row, request.query)) throw Error("stale");
        admissions.set(row.code, { ...row, ...structuredClone(request.model) });
        return { code: "SUC_UPD_00000", result: { acknowledged: true, matchedCount: 1, modifiedCount: 1 } };
      },
    },
  });
  let apparelActive = true;
  SERVICE.DefaultModuleService.isLocalModuleActive = name => name === "order" || name === "apparel" && apparelActive;
  Object.assign(SERVICE.DefaultSecuredRequestPipelineService, {
    getEffectiveUserGroupCodes: groups => groups,
    hasPlatformFullAccess: () => false,
    getAuthorizationView(request) {
        return { permissions: this.getGrantedPermissions(request), platform: this.hasPlatformFullAccess(request) };
    },
    getGrantedPermissions: () => ["commerce.dispute.review", "commerce.refund.execute"],
  });
  const command = staff({ code: historical.code, operation: "DISPUTE", idempotencyKey: "approve-review-admission",
    authData: { ...staff().authData, tenant: "runtime", tokenType: "access", userGroups: ["adminGroup"] },
    payload: { confirmed: true, reason: "Reviewed exact retained purchase", expectedRevision: 3 } });
  const customer = { ...input(), enterpriseCode: "enterprise" };
  assert.throws(() => owner.guardRead({}), { code: "ERR_ORDER_DISPUTE_INVALID" });
  assert.throws(() => owner.guardWrite({}), { code: "ERR_ORDER_DISPUTE_INVALID" });
  const preflight = { ...command, payload: undefined, idempotencyKey: undefined };
  await assert.rejects(owner.preflight(preflight), "a caller configuration does not approve an application and Store");
  await assert.rejects(owner.preflight({ ...preflight, authData: { ...preflight.authData, principalType: "service" } }));
  await assert.rejects(owner.preflight({ ...preflight, payload: { storeCode: "callerStore" } }));
  assert.equal(admissions.size, 0);
  await assert.rejects(owner.approve({ ...command, payload: { ...command.payload, storeCode: "callerStore" } }));
  const payload = { contractVersion: 1, tenant: "runtime", placement: owner.placement(), decisions: {
    DISPUTE: { applicationStores, stores: [] },
    REFUND: { orderCodePrefixes: [], stores: [{ storeCode: "apparelStore", ownerPort: "fulfillmentCore", moduleName: "apparel" }] },
  } };
  SERVICE.DefaultDataReleaseService = { matchesContributionTenant, readContributionPayload: async (_release, _installer, file) => {
    assert.equal(file, "orderReviewPolicy.json");
    return structuredClone(payload);
  } };
  const adoption = { ...command, contribution: {
    installer: "ORDER_REVIEW_ADMISSION_POLICY", moduleName: "projectCore", owningDomain: "order",
    dataType: "sample", selectionPolicy: "EXPLICIT", lifecycle: "REFERENCE", destinationRole: "COMMERCE",
    version: "0.0.1", checksum: "a".repeat(64), releaseCode: "projectCore:orderReviewPolicy",
  } };
  const security = SERVICE.DefaultSecuredRequestPipelineService;
  security.hasPlatformFullAccess = () => true;
  security.getGrantedPermissions = () => ["import.sample.run", "commerce.dispute.review"];
  await assert.rejects(reviewPolicy.preflightContribution(adoption));
  security.getGrantedPermissions = () => ["import.sample.run", "commerce.dispute.review", "commerce.refund.execute"];
  apparelActive = false;
  await assert.rejects(reviewPolicy.preflightContribution(adoption), "first adoption must match existing active Store admission");
  apparelActive = true;
  assert.equal((await reviewPolicy.preflightContribution(adoption)).data.status, "READY");
  assert.equal((await reviewPolicy.installContribution(adoption)).data.status, "INSTALLED");
  delete disputes.enabled;
  delete refunds.enabled;
  delete disputes.applicationStores;
  delete refunds.storeCodes;
  delete refunds.ownerByStore;
  assert.equal((await reviewPolicy.installContribution(adoption)).data.status, "CURRENT");
  security.hasPlatformFullAccess = () => false;
  security.getGrantedPermissions = () => ["import.sample.run", "commerce.dispute.review", "commerce.refund.execute", "profile.enterpriseAccess.assign"];
  const dedicated = { ...adoption, tenant: "retailer-tenant", authData: {
    ...adoption.authData, tenant: "retailer-tenant", authenticationMethod: "PASSWORD",
  } };
  await assert.rejects(reviewPolicy.preflightContribution(dedicated));
  Object.assign(payload, { contractVersion: 2, tenants: [dedicated.tenant] });
  delete payload.tenant;
  await assert.rejects(reviewPolicy.preflightContribution({ ...dedicated, tenant: "another-tenant" }));
  await assert.rejects(reviewPolicy.preflightContribution({ ...dedicated, authData: { ...dedicated.authData, userGroups: [] } }));
  await assert.rejects(reviewPolicy.preflightContribution({ ...dedicated, authData: { ...dedicated.authData, sessionContext: { type: "browser" } } }));
  vetoTenant = dedicated.tenant;
  await assert.rejects(reviewPolicy.preflightContribution(dedicated));
  assert.equal(policyRows.size, 1);
  vetoTenant = undefined;
  payload.decisions.DISPUTE = { orderCodePrefixes: ["OLD_"], stores: [] };
  payload.decisions.REFUND.orderCodePrefixes = ["OLD_"];
  assert.equal((await reviewPolicy.installContribution(dedicated)).data.status, "INSTALLED");
  assert.deepEqual([...policyRows.values()].map(row => row.tenant).sort(), ["retailer-tenant", "runtime"]);
  assert.equal((await owner.preflight(preflight)).status, "READY");
  await assert.rejects(owner.preflight({ ...preflight, operation: "REFUND" }));
  const physicalPreflight = { ...preflight, code: physical.code, operation: "REFUND" };
  vetoTenant = physical.tenant;
  await assert.rejects(owner.preflight(physicalPreflight));
  vetoTenant = undefined;
  assert.equal((await owner.preflight(physicalPreflight)).status, "READY");
  apparelActive = false;
  await assert.rejects(owner.preflight(physicalPreflight));
  apparelActive = true;
  refunds.enabled = false;
  await assert.rejects(owner.preflight(physicalPreflight), "owner policy cannot enable an independently disabled action");
  delete refunds.enabled;
  const approved = await owner.approve(command);
  assert.deepEqual(await owner.approve(command), approved);
  assert.deepEqual(await owner.preflight(preflight), approved);
  const approvedRow = [...admissions.values()][0];
  assert.equal(approvedRow.decision.basis, "APPLICATION_STORE");
  assert.equal(await service.policyAdmission(customer, historical, {}), "digitalStore");
  await assert.rejects(service.policyAdmission(customer, { ...historical, channelCode: "MOBILE" }, {}));
  // Earlier signed individual decisions retain their original proof, even after policy retirement.
  const currentDecision = structuredClone(approvedRow.decision);
  approvedRow.decision = { basis: "LEGACY_ORDER", storeAllowed: false, physicalAllowed: false, ownerPort: null };
  assert.equal(await service.policyAdmission(customer, historical, {}), "digitalStore");
  approvedRow.decision = currentDecision;
  await assert.rejects(service.resolvePolicyAdmission(customer, historical, {}, "REFUND"));

  await owner.approve({ ...command, code: physical.code, operation: "REFUND",
    idempotencyKey: "approve-physical-admission" });
  assert.deepEqual(await service.resolvePolicyAdmission(customer, physical, {}, "REFUND"),
    { storeCode: "apparelStore", storeAllowed: true, ownerPort: "fulfillmentCore", physicalAllowed: true, adopted: true });
  runtimeRole.publication = "STAGED";
  await assert.rejects(service.resolvePolicyAdmission(customer, physical, {}, "REFUND"));
  await assert.rejects(owner.preflight(physicalPreflight));
  assert.throws(() => reviewPolicy.migration(payload.decisions, physical.tenant));
  runtimeRole.publication = "OPERATIONAL";
  await assert.rejects(service.resolvePolicyAdmission(customer, { ...physical, totalAmount: "13" }, refunds, "REFUND"));

  const revoke = { ...command, idempotencyKey: "revoke-review-admission", payload: { ...command.payload, expectedRevision: 0 } };
  const revoked = await owner.revoke(revoke);
  assert.equal(revoked.status, "REVOKED");
  assert.deepEqual(await owner.preflight(preflight), revoked);
  assert.equal((await owner.revoke(revoke)).status, "REVOKED");
  await assert.rejects(service.policyAdmission(customer, historical, disputes));
  await assert.rejects(owner.approve(command));
  const retainedCases = structuredClone([...admissions.entries()]);
  const successor = { ...dedicated, contribution: { ...dedicated.contribution, version: "0.0.3", checksum: "c".repeat(64) } };
  const priorSource = reviewPolicy.release(dedicated.contribution);
  const ownerCode = reviewPolicy.identity(dedicated.tenant, owner.placement());
  const priorRecord = structuredClone(policyRows.get(ownerCode));
  const body = { confirmed: true, releaseCode: successor.contribution.releaseCode,
    fromModule: "apparel", toModule: "shop",
    previous: { version: priorSource.version, checksum: priorSource.checksum },
    successor: { version: successor.contribution.version, checksum: successor.contribution.checksum } };
  const original = { ...dedicated, httpRequest: { headers: { authorization: "Bearer contract-fixture" }, body } };
  const releases = SERVICE.DefaultDataReleaseService;
  let claimed = false, concurrent = false, moduleOwner = "shop", available = true, loseAcknowledgement = false;
  SERVICE.DefaultDeploymentModuleOwnershipService = {
    selectedModuleMetadata: (key, publication) => {
      assert.equal(key, "orderReviewSelectorPredecessor");
      assert.equal(publication, "OPERATIONAL");
      return [{ moduleName: moduleOwner, value: "apparel" }];
    },
  };
  SERVICE.DefaultModuleService.isLocalModuleActive = name => name === "order" || name === "shop" && available;
  const originalInstallation = { executionId: "original-execution", revision: 2 };
  const receipt = { ...priorSource, ...originalInstallation, code: "owner-policy-receipt", active: true, dataType: "sample", tenant: dedicated.tenant,
    environment: owner.placement().environment, destinationRole: "COMMERCE", owningDomain: "order", status: "CURRENT",
    availableVersion: successor.contribution.version, availableChecksum: successor.contribution.checksum };
  Object.assign(releases, {
    compareVersions: require("../../../../../../nodics.foundation/modules/nData/nImport/import/src/service/release/defaultDataReleaseService").compareVersions,
    installationCode: () => receipt.code, getInstallations: async () => [structuredClone(receipt)],
    isContributionExecution: (request, installer) => request === successor && installer === "ORDER_REVIEW_ADMISSION_POLICY" && claimed,
  });
  SERVICE.DefaultOrderReviewPolicyRecordService.update = async input => {
    reviewPolicy.guardUpdate(input);
    assert.equal(input.options.upsert, false);
    const current = policyRows.get(input.query.code);
    const matched = !concurrent && scoped(current, input.query);
    if (matched) policyRows.set(input.query.code, { ...current, ...structuredClone(input.model) });
    return { code: "SUC_UPD_00000", result: { acknowledged: true, matchedCount: Number(matched), modifiedCount: Number(matched) } };
  };
  payload.decisions.REFUND.stores[0].moduleName = "shop";
  releases.discoverReleases = () => [successor.contribution];
  releases.dispatchGovernedRelease = async ({ originalRequest, authorization, releaseRequest, dataType, mode }) => {
    assert.equal(originalRequest, original);
    assert.equal(authorization, original.httpRequest.headers.authorization);
    assert.equal(dataType, "sample");
    assert.deepEqual(releaseRequest, { releaseCodes: [body.releaseCode],
      expectedReleases: { [body.releaseCode]: body.successor.version } });
    if (mode === "preflight") {
      const preflight = await reviewPolicy.preflightContribution(successor);
      const status = receipt.status === "CURRENT" && receipt.version !== successor.contribution.version
        ? "UPDATE_AVAILABLE" : receipt.status;
      return { data: { tenant: successor.tenant, releases: [{ ...successor.contribution, status,
        installedVersion: receipt.version, installedChecksum: receipt.checksum }],
        validation: { ready: preflight.ready, skipped: ["RUNNING", "CURRENT"].includes(status) },
        outcome: preflight.data.status } };
    }
    assert.equal(mode, "execute");
    claimed = true; receipt.status = "RUNNING"; receipt.revision++; receipt.executionId = "attempt-" + receipt.revision;
    try {
      const result = await reviewPolicy.installContribution(successor);
      if (loseAcknowledgement) throw Error("Owner write committed; import receipt pending");
      Object.assign(receipt, { version: body.successor.version, checksum: body.successor.checksum, status: "CURRENT" });
      return result;
    } finally {
      claimed = false;
      if (receipt.status === "RUNNING") receipt.status = "FAILED";
    }
  };
  const verify = () => reviewPolicy.approvedTransition(original, false);
  const adopt = () => reviewPolicy.approvedTransition(original, true);
  await assert.rejects(reviewPolicy.preflightContribution(successor), "the normal Sample path has no approval for replacement");
  await assert.rejects(reviewPolicy.installContribution(successor));
  assert.throws(() => reviewPolicy.guardUpdate({}));
  assert.equal((await verify()).data.outcome, "READY");
  moduleOwner = "unrelated";
  await assert.rejects(verify());
  moduleOwner = "shop"; available = false;
  await assert.rejects(verify());
  available = true; receipt.checksum = "d".repeat(64);
  await assert.rejects(verify());
  receipt.checksum = priorSource.checksum;
  payload.decisions.REFUND.stores[0].ownerPort = "foreign";
  await assert.rejects(verify());
  payload.decisions.REFUND.stores[0].ownerPort = "fulfillmentCore";
  concurrent = true;
  await assert.rejects(adopt());
  assert.deepEqual(policyRows.get(ownerCode), priorRecord);
  concurrent = false;
  // Start the independent lost-acknowledgement scenario from its actual original CURRENT receipt.
  Object.assign(receipt, originalInstallation, { status: "CURRENT" });
  loseAcknowledgement = true;
  await assert.rejects(adopt(), /receipt pending/);
  const committedPolicy = structuredClone(policyRows.get(ownerCode));
  assert.equal(receipt.status, "FAILED");
  assert.equal(committedPolicy.selectorHistory.length, 1);
  assert.deepEqual(committedPolicy.selectorHistory[0].originalInstallation, originalInstallation);
  loseAcknowledgement = false; receipt.status = "RUNNING";
  await assert.rejects(adopt(), "a skipped, still-running receipt cannot complete this transition");
  receipt.status = "FAILED"; receipt.availableChecksum = "d".repeat(64);
  await assert.rejects(adopt(), "an unrelated failed attempt cannot recover this transition");
  receipt.availableChecksum = successor.contribution.checksum;
  assert.equal((await adopt()).data.status, "CURRENT");
  assert.deepEqual(policyRows.get(ownerCode), committedPolicy, "finalizing the receipt never repeats the owner write");
  assert.equal((await adopt()).data.outcome, "CURRENT");
  body.previous.checksum = "0".repeat(64);
  await assert.rejects(adopt());
  body.previous.checksum = priorSource.checksum;
  body.successor.checksum = "0".repeat(64);
  await assert.rejects(adopt());
  body.successor.checksum = successor.contribution.checksum;
  assert.equal(policyRows.get(ownerCode).decisions.REFUND.stores[0].moduleName, "shop");
  assert.deepEqual(policyRows.get(ownerCode).selectorHistory[0].source, priorSource);
  assert.deepEqual(policyRows.get(ownerCode).selectorHistory[0].decisions, priorRecord.decisions);
  assert.deepEqual([...admissions.entries()], retainedCases);
  assert.deepEqual(orders, before);
  // The origin decision installs as a distinct family, even when Release 0 follows a later pre-release.
  const previousReleaseCode = committedPolicy.source.releaseCode;
  const previousReceipt = { ...structuredClone(receipt), code: previousReleaseCode, sectionCode: previousReleaseCode.split(":")[1] };
  const previousImage = structuredClone(previousReceipt);
  const applicationStore = { storeCode: "digitalStore", applicationCode: "application" };
  Object.assign(successor.contribution, { releaseCode: "projectCore:orderOriginPolicy", sectionCode: "orderOriginPolicy",
    checksum: "e".repeat(64), version: "0.0.0" });
  Object.assign(body, { previousReleaseCode, releaseCode: successor.contribution.releaseCode, replacePrefix: "OLD_",
    applicationStore, previous: { version: previousReceipt.version, checksum: previousReceipt.checksum },
    successor: { version: successor.contribution.version, checksum: successor.contribution.checksum } });
  delete body.fromModule;
  delete body.toModule;
  for (const decision of Object.values(payload.decisions)) {
    delete decision.orderCodePrefixes;
    decision.applicationStores = [applicationStore];
  }
  payload.contractVersion = 3;
  payload.previousReleaseCode = previousReleaseCode;
  delete payload.placement;
  let receiverAvailable = true;
  SERVICE.DefaultRuntimeReceiverApprovalService = { matchesDeploymentReceiver(role, modules, physical) {
    assert.equal(role, runtimeRole.code);
    assert.deepEqual(modules, ["order"]);
    const { project, environment, server } = owner.placement();
    assert.deepEqual(physical, { project, environment, server });
    return receiverAvailable;
  } };
  let newReceipt;
  releases.installationCode = (_tenant, release) => release.releaseCode;
  releases.getInstallations = async () => [previousReceipt, ...(newReceipt ? [newReceipt] : [])].map(row => structuredClone(row));
  releases.dispatchGovernedRelease = async ({ originalRequest, authorization, dataType, mode }) => {
    assert.equal(originalRequest, original);
    assert.equal(authorization, original.httpRequest.headers.authorization);
    assert.equal(dataType, "sample");
    if (mode === "preflight") {
      const checked = await reviewPolicy.preflightContribution(successor);
      const status = newReceipt?.status || "NOT_INSTALLED";
      return { data: { tenant: successor.tenant, releases: [{ ...successor.contribution, status,
        installedVersion: newReceipt?.version, installedChecksum: newReceipt?.checksum }],
        validation: { ready: checked.ready, skipped: ["CURRENT", "RUNNING"].includes(status) } } };
    }
    assert.equal(mode, "execute");
    claimed = true;
    newReceipt = { ...previousReceipt, ...successor.contribution, code: body.releaseCode, status: "RUNNING",
      version: undefined, checksum: undefined, availableVersion: body.successor.version, availableChecksum: body.successor.checksum,
      executionId: "new-family-execution", revision: (newReceipt?.revision || 0) + 1 };
    try {
      const result = await reviewPolicy.installContribution(successor);
      if (loseAcknowledgement) throw Error("new family receipt pending");
      Object.assign(newReceipt, body.successor, { status: "CURRENT" });
      return result;
    } finally {
      claimed = false;
      if (newReceipt.status === "RUNNING") newReceipt.status = "FAILED";
    }
  };
  await assert.rejects(reviewPolicy.installContribution(successor), "ordinary selection cannot replace a retained owner policy");
  const originalPrivatePolicy = structuredClone(policyRows.get(ownerCode));
  policyRows.delete(ownerCode);
  await assert.rejects(reviewPolicy.preflightContribution(successor), "an existing installation with missing owner evidence stays held");
  policyRows.set(ownerCode, originalPrivatePolicy);
  receiverAvailable = false;
  await assert.rejects(verify());
  receiverAvailable = true;
  body.previousReleaseCode = body.releaseCode;
  await assert.rejects(verify());
  body.previousReleaseCode = previousReleaseCode;
  body.replacePrefix = "WRONG_";
  await assert.rejects(verify());
  body.replacePrefix = "OLD_";
  previousReceipt.checksum = "0".repeat(64);
  await assert.rejects(verify());
  previousReceipt.checksum = previousImage.checksum;
  assert.equal((await verify()).data.validation.ready, true);
  loseAcknowledgement = true;
  await assert.rejects(adopt(), /receipt pending/);
  const originPolicy = structuredClone(policyRows.get(ownerCode));
  const last = originPolicy.selectorHistory.at(-1);
  assert.deepEqual(last.source, committedPolicy.source);
  assert.deepEqual(last.decisions, committedPolicy.decisions);
  assert.deepEqual(last.successor, reviewPolicy.release(successor.contribution));
  assert.deepEqual(last.originalInstallation, { revision: previousImage.revision, executionId: previousImage.executionId });
  assert.equal(last.reviewedBy, original.authData.loginId);
  assert.equal(last.enterpriseCode, original.authData.entCode);
  assert.equal(newReceipt.status, "FAILED");
  newReceipt.status = "RUNNING";
  await assert.rejects(adopt());
  newReceipt.status = "FAILED";
  loseAcknowledgement = false;
  await adopt();
  await adopt();
  assert.deepEqual(policyRows.get(ownerCode), originPolicy);
  assert.deepEqual(previousReceipt, previousImage);
  assert.equal(newReceipt.status, "CURRENT");
  assert.deepEqual([...admissions.entries()], retainedCases);
  const restarted = { ...reviewPolicy, read: async () => null };
  releases.getInstallations = async () => [previousImage];
  await assert.rejects(restarted.preflightContribution(successor), "a restarted process still detects lost private owner evidence");
  releases.getInstallations = async () => [];
  assert.equal((await restarted.preflightContribution(successor)).data.status, "READY");
  await assert.rejects(restarted.installContribution(successor), "a new owner insert requires the live nImport claim");
  const stagedPayload = structuredClone(payload);
  delete stagedPayload.decisions.REFUND;
  runtimeRole.code = "COMMERCE_STAGED";
  runtimeRole.publication = "STAGED";
  successor.contribution.destinationRole = runtimeRole.code;
  releases.readContributionPayload = async () => stagedPayload;
  assert.equal((await restarted.preflightContribution(successor)).data.status, "READY");
  stagedPayload.decisions.REFUND = structuredClone(payload.decisions.REFUND);
  await assert.rejects(restarted.preflightContribution(successor), "Staged admits disputes only");
  runtimeRole.code = "COMMERCE";
  runtimeRole.publication = "OPERATIONAL";
  delete SERVICE.DefaultOrderReviewAdmissionService;
  await assert.rejects(service.policyAdmission(customer, historical, disputes), /admission is unavailable/);
  SERVICE.DefaultOrderReviewAdmissionService = { decision: async () => null };
  await assert.rejects(service.policyAdmission(customer, historical, disputes), /admission is unavailable/);
});

test("application review needs a matching original Store, channel and application and never grants a physical action", async () => {
  const owner = require("../src/service/defaultOrderReviewPolicyService");
  const applicationStores = [{ storeCode: "store", applicationCode: "APP" }];
  const decisions = { DISPUTE: { applicationStores, stores: [] } };
  const policy = { ...owner.project(owner.decisions(decisions).DISPUTE), enabled: true };
  const original = { code: "purchase-any-code", tenant: "tenant", enterpriseCode: "merchant", ownerId: "buyer",
    evidence: { storeCode: "store" }, applicationCode: "APP", channelCode: "WEB", salesChannelCode: "appWeb" };
  for (const channelCode of ["WEB", "TELEGRAM"]) {
    const order = { ...original, channelCode };
    assert.deepEqual(service.configuredAdmission(order, policy, "store"), {
      basis: "APPLICATION_STORE", storeAllowed: false, physicalAllowed: false, ownerPort: null,
      origin: { applicationCode: "APP", channelCode, salesChannelCode: original.salesChannelCode },
    });
  }
  const historicalOrigin = { ...original };
  delete historicalOrigin.salesChannelCode;
  assert.deepEqual(service.configuredAdmission(historicalOrigin, policy, "store").origin, { applicationCode: "APP", channelCode: "WEB" });
  for (const different of [{ applicationCode: "OTHER" }, { channelCode: "" }, { salesChannelCode: null },
    { evidence: { storeCode: "other" } }, { evidence: {} }, { applicationCode: undefined, code: "CIRCA_ORDER_1" }]) {
    assert.throws(() => service.configuredAdmission({ ...original, ...different }, policy, "store"), /outside/);
  }
  assert.throws(() => service.configuredAdmission(original, policy, "other"), /outside/);
  const retired = { enabled: true, orderCodePrefixes: ["CIRCA_ORDER_"], storeCodes: {} };
  assert.throws(() => service.configuredAdmission({ code: "CIRCA_ORDER_1" }, retired), /outside/);
  SERVICE.DefaultOrderReviewPolicyService = { firstUse: async () => ({ policy, governed: true }) };
  await assert.rejects(service.firstUseAdmission({ tenant: "other", enterpriseCode: "merchant" }, original, "store", "DISPUTE", {}));
  await assert.rejects(service.firstUseAdmission({ tenant: "tenant", enterpriseCode: "other" }, original, "store", "DISPUTE", {}));
});

test("an original case and exact command remain readable when first use closes, while a revocation denies replay", async () => {
  const original = await service.create(input());
  CONFIG.get = () => ({ disputes: { enabled: true, storeCodes: {} } });
  assert.equal((await service.listOwn(input())).cases[0].code, original.code);
  assert.equal((await service.listOwn(input())).reviewEligibility.eligible, false);
  assert.deepEqual(await service.create(input()), original);
  await assert.rejects(service.create(input({ idempotencyKey: "another-review-command" })), /outside/);
  await assert.rejects(service.create(input({ payload: { ...input().payload, comment: "different details" } })), /different details/);
  SERVICE.DefaultOrderReviewAdmissionService.decision = async () => service.fail("revoked");
  await assert.rejects(service.create(input()), /revoked/);
  await assert.rejects(service.listOwn(input()), /revoked/);
  assert.equal(rows.size, 1);
});

test("the Order policy Mongo validator accepts the selector-history array on new and existing collections", async t => {
  const provider = require("../../../../../../nodics.foundation/modules/nDatabase/mongodb/src/service/model/defaultMongodbDatabaseModelHandlerService");
  const schema = structuredClone(require("../src/schemas/schemas").order.orderReviewPolicyRecord);
  const formerUtilities = global.UTILS;
  t.after(() => { global.UTILS = formerUtilities; });
  global.UTILS = { ...formerUtilities, isBlank: value => value == null || typeof value === "object" && !Object.keys(value).length };
  const schemaName = "orderReviewPolicyRecord", modelName = "OrderReviewPolicyRecordModel";
  const moduleObject = { rawSchema: { [schemaName]: schema } };
  const options = { moduleObject, moduleName: "order", schemaName, modelName, tntCode: "tenant",
    dataBase: { master: { getOptions: () => ({ schemaProperties: {} }) } } };
  await provider.prepareDatabaseOptions(options);
  const desired = schema.schemaOptions.tenant.options.validator;
  assert.equal(desired.$jsonSchema.properties.selectorHistory.bsonType, "array");
  assert.equal(desired.$jsonSchema.required.includes("selectorHistory"), false);
  const commands = [];
  const database = { getCollectionList: () => [modelName], getConnection: () => ({
    collection: () => ({}), command: async command => { commands.push(command); return { ok: 1 }; },
  }) };
  const handler = { ...provider, LOG: { debug() {}, error() {} }, createIndexes: async () => true };
  await handler.retrieveModel(options, database);
  assert.equal(commands.length, 1);
  assert.equal(commands[0].collMod, modelName);
  assert.deepEqual(commands[0].validator, desired);
});

test("a scoped dispute query rejects explicitly failed owner reads and foreign or duplicate cases", async () => {
  const request = { tenant: "runtime", enterpriseCode: "enterprise" };
  const query = { code: "case", ownerId: "buyer" };
  const row = { ...request, ...query, requestType: "DISPUTE" };
  const original = SERVICE.DefaultOrderLifecycleRequestService.get;
  try {
    for (const receipt of [{ code: "SUC_SAVE_00000", count: 1, result: [row] },
      { code: "SUC_FIND_00000", result: [row] }, { code: "SUC_FIND_00000", count: 1, result: [{ ...row, tenant: "foreign" }] },
      { failed: true, result: [row] }, { result: [{ ...row, enterpriseCode: "other" }] },
      { result: [row, row] }, { count: 2, result: [row] }]) {
      SERVICE.DefaultOrderLifecycleRequestService.get = async () => receipt;
      await assert.rejects(service.records(request, query), /unconfirmed/);
    }
    SERVICE.DefaultOrderLifecycleRequestService.get = async () => ({ code: "SUC_FIND_00000", count: 1, result: [row] });
    assert.deepEqual(await service.records(request, query), [row]);
  } finally { SERVICE.DefaultOrderLifecycleRequestService.get = original; }
});

test("review scope honors enterprise qualifiers, wildcard denials and the bearer presented to Profile", async () => {
  const r = staff(), originalScope = structuredClone(scope);
  const globalAssignment = { scopeType: "GLOBAL", scopeCode: "*", capabilityCode: "*", enterpriseCode: "enterprise" };
  scope.scopes = [globalAssignment];
  scope.deniedScopes = [{ ...globalAssignment, enterpriseCode: "other" }];
  assert.equal((await service.staff(r)).enterpriseCode, "enterprise");
  scope.deniedScopes.push(globalAssignment);
  await assert.rejects(service.staff(r), /outside/);
  SERVICE.DefaultModuleService.invokeModule = async () => ({ data: { ...originalScope, failed: true } });
  await assert.rejects(service.staff(r), /unavailable/);
  SERVICE.DefaultModuleService.invokeModule = async () => {
    r.authorization = "Bearer changed";
    return { data: originalScope };
  };
  await assert.rejects(service.staff(r), /not permitted/);
});

test("a returned review decision must reflect the original adjudication in the original case", async () => {
  const first = await service.create(input());
  const command = staff({ code: first.code, idempotencyKey: "original-review-command",
    payload: { confirmed: true, expectedRevision: 0, outcome: "REJECTED", reason: "Original reviewed decision" } });
  const owner = SERVICE.DefaultOrderLifecycleRequestService, update = owner.update;
  owner.update = async request => {
    request.model.evidence.decision.reason = "Substituted review decision";
    return update(request);
  };
  await assert.rejects(service.resolve(command), /unconfirmed/);
});
