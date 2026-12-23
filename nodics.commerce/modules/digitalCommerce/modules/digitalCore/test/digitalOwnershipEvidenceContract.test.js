/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics. Copyright (c) 2026. Governed by the root LICENSE. */
"use strict";
/**
 * @module digitalCore/test/digitalOwnershipEvidenceContract
 * @description Actual Profile/runtime/privacy/schema admission with isolated generated persistence ports;
 *   not installed/native qualification.
 * @layer test
 * @owner digitalCore
 * @override Extend the digitalCore test fixtures and expectations when this owner contract changes.
 */
const test = require("node:test"), assert = require("node:assert/strict");
const path = require("node:path");
const root = path.resolve(__dirname, "../../../../../..");
const owner = require("../src/service/defaultDigitalCommerceOwnershipEvidenceService");
const logger = require(path.join(root, "nodics.foundation/modules/nConfig/src/service/DefaultLoggerService"));
const runtime = require(path.join(root, "nodics.platform/modules/profile/src/service/identity/defaultRuntimeAuthorizationService"));
const token = require(path.join(root, "nodics.foundation/modules/nAuth/src/service/identity/defaultServiceTokenService"));
const identity = require(path.join(root, "nodics.foundation/modules/nAuth/src/service/identity/defaultIdentityGovernanceService"));
const access = require(path.join(root, "nodics.foundation/modules/nDatabase/database/src/service/schema/defaultSchemaAccessHandlerService"));
const pipeline = require(path.join(root, "nodics.foundation/modules/nRouter/src/service/request/defaultSecuredRequestPipelineService"));
const authDefaults = require(path.join(root, "nodics.foundation/modules/nAuth/config/properties"));
const routes = require("../src/router/routers").digitalCore.ownershipEvidence;
const copy = value => structuredClone(value);
const hash = "a".repeat(64), version = "b".repeat(64), digest = "c".repeat(64);

async function fixture(t) {
  const keys = ["CONFIG", "NODICS", "SERVICE", "CLASSES", "UTILS", "FACADE"];
  const prior = keys.map(key => [key, Object.getOwnPropertyDescriptor(global, key)]);
  t.after(() => prior.forEach(([key, value]) => value ? Object.defineProperty(global, key, value) : delete global[key]));
  global.CLASSES = { NodicsError: class extends Error { constructor(input) { super(typeof input === "object" ? input.message : input); this.code = typeof input === "object" ? input.code : input; } } };
  global.UTILS = { ...require("../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils"), isBlank: object => !Object.keys(object).length };
  const decisions = { ownershipEvidence: [] };
  const policy = { enabled: true, bindingAdmission: {
    enabled: true, moduleName: "eWaste", connectionName: "waste", targetAuthority: { server: "wasteServer", publication: "OPERATIONAL" }, apiName: "/internal/digital-listings/plan",
  } };
  const config = { digitalCore: { ownershipEvidence: policy }, runtimeRole: { code: "COHOST", publication: "OPERATIONAL" },
    product: { publication: { target: { runtimeRole: "COMMERCE" } } },
    log: { requestPrivacy: { qualified: true, captureMode: "disabled" } },
    identityGovernance: authDefaults.identityGovernance, authSecurity: authDefaults.authSecurity, defaultAuthDetail: { entCode: "default" } };
  global.CONFIG = { get: key => config[key] };
  global.NODICS = { isModuleActive: name => ["digitalCore", "product"].includes(name), getSelectedEnvironmentName: () => "circaLocal", getServerState: () => "started" };
  const placement = { projectCode: "circa", environmentCode: "circaLocal", serverCode: "wasteCoreServer",
    instanceCode: "waste-instance", modules: ["digitalCore"] };
  const permissions = [config.authSecurity.internalToken.routePermission, "commerce.digital.own.read", "commerce.product.publish"];
  const principal = { code: "apiAdmin", loginId: "apiAdmin", principalType: "service", active: true,
    apiKeyStatus: "active", apiKeyScopes: permissions, authVersion: 1 };
  const groups = require("../config/properties").schemaPolicies.digitalCore.tenantOwned.accessGroups;
  const scope = { tenant: "default", enterpriseCode: "GREENPERKS_ONLINE" };
  const purchaseScope = { ...scope, ownerId: "circa-customer" };
  const providerReference = { assetCode: "asset", projectionCode: "waste-projection", storeCode: "circaMainStore",
    transferPolicyCode: "transfer-policy", rewardSettlementPolicyCode: "reward-policy", carbonSettlementPolicyCode: "carbon-policy",
    sellerRef: { module: "profile", schema: "customer", code: "seller" } };
  const pins = [{ locale: "en", code: "retained-product", sourceHash: hash, publicationVersion: version }];
  const records = {
    DefaultDigitalProductBindingService: [{ ...scope, code: "binding", active: true, revision: 0, status: "ACTIVE", productCode: "product", variantCode: "variant", sku: "sku",
      providerOwner: "wasteCore", digitalDeliveryType: "DIGITAL_OWNERSHIP", inventoryStrategy: "DIGITAL_COMMERCE", providerReference, evidence: { retainedProducts: pins } }],
    DefaultProductSearchProjectionService: [{ ...scope, code: "retained-product", active: true, status: "CURRENT", productCode: "product", storeCode: "circaMainStore", locale: "en",
      publicationVersion: version, sourceHash: hash, payload: { variantCodes: ["variant"], variantSkuMap: { variant: "sku" },
        localizedAttributes: { assetCode: "asset", productType: "DIGITAL", inventoryStrategy: "DIGITAL_COMMERCE", digitalDeliveryType: "DIGITAL_OWNERSHIP" } } }],
    DefaultStoreService: [{ tenant: "default", code: "circaMainStore", active: true, status: "ACTIVE", revision: 1,
      enterpriseRef: { module: "profile", schema: "enterprise", code: "GREENPERKS_ONLINE" } }],
    DefaultProductPublicationPointerService: [],
    DefaultCommerceOrderService: [{ ...purchaseScope, code: "order", active: true, status: "PLACED", cartCode: "cart", idempotencyKey: "checkout", evidence: { storeCode: "circaMainStore" } }],
    DefaultCommerceOrderEntryService: [{ ...purchaseScope, code: "order:original|entry", active: true, orderCode: "order", productCode: "product", sku: "sku", quantity: "1",
      idempotencyKey: "checkout:order-entry:original|entry", evidence: { digitalReservationCodes: ["transfer"] } }],
    DefaultPaymentTransactionEntryService: [{ ...purchaseScope, code: "order:capture", active: true, orderCode: "order", cartCode: "cart", status: "CAPTURED", evidence: { operation: "CAPTURE" } }],
    DefaultCheckoutCheckpointService: [{ ...purchaseScope, code: "checkout", active: true, idempotencyKey: "checkout", cartCode: "cart", status: "COMPLETED",
      evidence: { orderCode: "order", digitalReservationCodes: ["transfer"] } }],
    DefaultDigitalEntitlementService: [{ ...purchaseScope, code: "entitlement", active: true, orderCode: "order", orderEntryCode: "original|entry", productCode: "product", sku: "sku",
      digitalDeliveryType: "DIGITAL_OWNERSHIP", providerOwner: "wasteCore", providerCode: "transfer", evidence: { bindingCode: "binding", assetCode: "asset" } }],
    DefaultOrderLifecycleRequestService: [{ ...purchaseScope, code: "refund", active: true, orderCode: "order", requestType: "REFUND", status: "PENDING",
      evidence: { caseCode: "case", steps: { PAYMENT: { transactionCode: "refund-payment" } } } },
    { ...purchaseScope, code: "case", active: true, orderCode: "order", requestType: "DISPUTE", status: "OPEN" }],
    DefaultPaymentTransactionService: [{ ...purchaseScope, code: "refund-payment", active: true, orderCode: "order", status: "PENDING" }],
  };
  const calls = [], writes = [], remote = [];
  global.SERVICE = { DefaultRuntimeReceiverApprovalService: { ...require("./helpers/runtimeReceiverApprovalFixture"), decisions }, DefaultLoggerService: logger, DefaultIdentityGovernanceService: identity, DefaultServiceTokenService: token,
    DefaultPrincipalScopeAssignmentService: {},
    DefaultPrincipalScopeGovernanceService: require(path.join(root, "nodics.platform/modules/profile/src/service/identity/defaultPrincipalScopeGovernanceService")),
    DefaultPrincipalSecurityStampGovernanceService: { inventory: async (_service, tenant, query) => {
      const [scope] = SERVICE.DefaultDeploymentModuleOwnershipService.runtimePlacements();
      const code = SERVICE.DefaultMandatoryIdentityBootstrapService.runtimeDeploymentGrantCode(scope.environmentCode, scope.serverCode);
      assert.equal(query["runtimeScope.instanceCode"], scope.instanceCode);
      return [{ code, scopeCode: code, tenantCode: tenant, enterpriseCode: "default", scopeType: "RUNTIME_DEPLOYMENT",
        principalType: "service", principalCode: "apiAdmin", inheritanceMode: "DIRECT", active: true, effect: "ALLOW", status: "ACTIVE",
        runtimeScope: { ...scope, permissions: scope.permissions ? [config.authSecurity.internalToken.routePermission, ...scope.permissions] : permissions } }];
    } },
    DefaultProductPublicationTargetService: require(path.join(root, "nodics.commerce/modules/baseCommerce/modules/product/src/service/defaultProductPublicationTargetService")),
    DefaultProductPublicationGraphService: require(path.join(root, "nodics.commerce/modules/baseCommerce/modules/product/src/service/defaultProductPublicationGraphService")),
  };
  const pointerScope = { tenant: "default", productCode: "product", storeCode: "circaMainStore" };
  records.DefaultProductPublicationPointerService.push({ ...pointerScope, active: true, revision: 1, version, receipts: [],
    code: SERVICE.DefaultProductPublicationTargetService.scopeCode(pointerScope, { tenant: "default" }) });
  for (const name of Object.keys(records)) SERVICE[name] = { get: async request => {
    assert.equal(access.getAccessPoint(request.authData, groups), 10);
    assert.equal(request.authData.isSystem, true); assert.equal(request.options.recursive, false);
    calls.push({ name, request: copy(request) });
    const result = copy(records[name].filter(row => Object.entries(request.query).every(([key, value]) => row[key] === value)));
    return { code: 'SUC_FIND_00000', result, count: result.length };
  } };
  SERVICE.DefaultDigitalProductBindingService.save = async request => {
    assert.equal(request.options.insertOnly, true);
    assert.equal(access.getAccessPoint(request.authData, groups), 10);
    writes.push(copy(request));
    if (records.DefaultDigitalProductBindingService.some(row => row.code === request.model.code)) throw Error("duplicate");
    records.DefaultDigitalProductBindingService.push(copy(request.model));
    return { code: "SUC_TEST", result: copy(request.model) };
  };
  SERVICE.DefaultDeploymentModuleOwnershipService = { runtimePlacements: () => [placement],
      runtimeTopology() {
        return this.runtimePlacements().map(row => ({ ...row, standardIntegrations: [{
          name: row.modules[0], permissions: row.permissions ?? permissions.slice(1),
        }] }));
      } };
  SERVICE.DefaultMandatoryIdentityBootstrapService = require(path.join(root, "nodics.platform/modules/profile/src/service/identity/defaultMandatoryIdentityBootstrapService"));
  const claims = await runtime.authorize({ tenant: "default", authData: { tenant: "default", entCode: "default", person: principal,
    permissions }, headers: { "x-nodics-project": "circa", "x-nodics-environment": "circaLocal",
    "x-nodics-server": "wasteCoreServer", "x-nodics-runtime-instance": "waste-instance", "x-nodics-modules": "digitalCore" } });
  claims.tokenType = "service"; // ServiceToken.issue adds this field after Profile resolves the assignment.
  decisions.ownershipEvidence.push({ tenant: claims.tenant, principalEnterpriseCode: claims.entCode, enterpriseCode: scope.enterpriseCode, serviceId: claims.serviceId,
    ...claims.runtimeScope, kinds: ["LISTING", "BINDING", "PURCHASE", "REFUND", "ADMIT_BINDING"] });
  const bindingInput = { contractVersion: 1, kind: "BINDING", enterpriseCode: scope.enterpriseCode,
    bindingCode: "binding", productCode: "product", sku: "sku", storeCode: "circaMainStore", locale: "en" };
  const purchaseInput = { ...bindingInput, kind: "PURCHASE", ownerId: "circa-customer", orderCode: "order", entryCode: "original|entry", checkoutIdempotencyKey: "checkout", providerCode: "transfer" };
  const selectors = { assetCode: "asset", productCode: "product", variantCode: "variant", sku: "sku", storeCode: "circaMainStore", transferPolicyCode: "transfer-policy",
    rewardSettlementPolicyCode: "reward-policy", carbonSettlementPolicyCode: "carbon-policy", idempotencyKey: "listing", locales: ["en"], expectedAssetRevision: 2 };
  const plan = { state: "READ_ONLY_DOMAIN_LISTING_PLAN", planDigest: digest, productCode: "product", variantCode: "variant", sku: "sku", expectedAssetRevision: 2,
    providerOwner: "wasteCore", digitalDeliveryType: "DIGITAL_OWNERSHIP", inventoryStrategy: "DIGITAL_COMMERCE", providerReference: copy(providerReference), evidence: { retainedProducts: copy(pins) } };
  SERVICE.DefaultModuleService = { ...require(path.join(root, "nodics.foundation/modules/nService/src/service/module/defaultModuleService")), invokeModule: async options => {
    remote.push(options); assert.deepEqual(options.targetAuthority, policy.bindingAdmission.targetAuthority); assert.equal(options.moduleName, "eWaste");
    assert.equal(options.apiName, "/internal/digital-listings/plan"); assert.equal(options.maxAttempts, 1);
    assert.equal(options.request.authData, undefined); assert.equal(options.header?.Authorization, undefined);
    assert.equal(options.header?.["X-Enterprise-Code"], undefined);
    assert.deepEqual(options.requestBody, { ...selectors, enterpriseCode: scope.enterpriseCode });
    return { data: copy(plan) };
  } };
  const request = () => ({ tenant: claims.tenant, authData: copy(claims), httpRequest: { headers: { "x-enterprise-code": claims.entCode } } });
  const run = (input = bindingInput, r = request(), operation = "query") => logger.runSensitiveOperation(r, () => owner[operation](r, input));
  return { decisions, policy, config, records, calls, writes, remote, claims, groups, request, run, bindingInput, purchaseInput, selectors, plan,
    admission: { contractVersion: 1, kind: "ADMIT_BINDING", enterpriseCode: scope.enterpriseCode, selectors, reviewedPlanDigest: digest } };
}

test("actual Profile group-free runtime passes protected route; generated ACL remains closed to original principal", async t => {
  const f = await fixture(t), r = f.request();
  assert.deepEqual(r.authData.userGroups, []);
  assert.equal(access.getAccessPoint(r.authData, f.groups), 0);
  for (const [name, route] of Object.entries(routes)) {
    r.router = route; r.moduleName = "digitalCore";
    const category = name === "couponAcquisitionProof" ? "commerceCouponAcquisitionEvidence" : "commerceOwnershipEvidence";
    assert.deepEqual(route.apiExposure, { category, requireAdmission: true });
    assert.equal(pipeline.hasAcceptedTokenType(r), true);
    assert.equal(pipeline.hasAccessGroup(r), true);
    assert.equal(pipeline.hasRoutePermission(r), true);
    assert.deepEqual(route.requestPrivacy, { sensitive: true }); assert.equal(route.cache.enabled, false);
  }
  const before = copy(r.authData), result = await f.run(f.bindingInput, r);
  assert.equal(result.binding.code, "binding"); assert.deepEqual(r.authData, before); assert.equal(f.writes.length, 0);
  assert.deepEqual(Object.keys(owner).sort(), ["admitBinding", "query"]);
});

test("real nAuth service issuance and signature verification preserve Profile's group-free approved claims", async t => {
  const f = await fixture(t), jwt = require("jsonwebtoken");
  const security = require(path.join(root, "nodics.foundation/modules/nAuth/src/service/security/defaultAuthSecurityService"));
  const signing = require(path.join(root, "nodics.foundation/modules/nAuth/src/service/authentication/defaultAuthenticationProviderService"));
  f.config.authSecurity = copy(f.config.authSecurity);
  f.config.authSecurity.jwt.secret = require("node:crypto").randomBytes(64).toString("hex");
  SERVICE.DefaultAuthSecurityService = security; SERVICE.DefaultAuthenticationProviderService = signing;
  // Only the security-stamp persistence port is isolated; Profile resolution, issuance, payload construction and JWT crypto are real source owners.
  const stamps = [];
  SERVICE.DefaultPrincipalSecurityStampService = { register: async (...args) => stamps.push(args) };
  const credential = await token.issue(f.claims);
  const verified = jwt.verify(credential, security.getJwtSecret(CONFIG), security.getVerifyOptions(CONFIG));
  assert.deepEqual(stamps, [["default", "apiAdmin", 1]]);
  assert.deepEqual(verified.userGroups || [], []); assert.deepEqual(verified.runtimeScope, f.claims.runtimeScope);
  const request = f.request(); request.authData = verified;
  assert.equal((await f.run(f.purchaseInput, request)).orders[0].ownerId, "circa-customer");
  const parts = credential.split("."); const changed = JSON.parse(Buffer.from(parts[1], "base64url").toString()); changed.entCode = "foreign";
  parts[1] = Buffer.from(JSON.stringify(changed)).toString("base64url");
  assert.throws(() => jwt.verify(parts.join("."), security.getJwtSecret(CONFIG), security.getVerifyOptions(CONFIG)));
});

for (const [label, change] of Object.entries({
  disabled: f => f.policy.enabled = false,
  publication: f => f.config.runtimeRole.publication = "STAGED",
  grant: f => f.decisions.ownershipEvidence = [],
  duplicateGrant: f => f.decisions.ownershipEvidence.push(copy(f.decisions.ownershipEvidence[0])),
  permission: (f, r) => r.authData.permissions = [],
  module: (f, r) => r.authData.modules = ["eWaste"],
  human: (f, r) => r.authData.principalType = "customer",
  system: (f, r) => r.authData.isSystem = true,
  tenant: (f, r) => r.tenant = "foreign",
  tenantAlias: (f, r) => r.httpRequest.headers["x-tenant-code"] = "foreign",
  issuerAlias: (f, r) => r.httpRequest.headers["x-enterprise-code"] = "foreign",
  businessAsHeader: (f, r) => r.httpRequest.headers["x-enterprise-code"] = f.bindingInput.enterpriseCode,
  businessAsRequestEnterprise: (f, r) => r.enterpriseCode = f.bindingInput.enterpriseCode,
  businessAsRequestEntCode: (f, r) => r.entCode = f.bindingInput.enterpriseCode,
  deployment: (f, r) => r.authData.runtimeScope.assignmentCode = "foreign",
  staleInstance: (f, r) => r.authData.runtimeInstanceId = "foreign",
  foreignIssuer: (f, r, input) => input.enterpriseCode = "foreign",
  callerQuery: (f, r, input) => input.query = { tenant: "default" },
  callerSystem: (f, r, input) => input.authData = { isSystem: true },
  malformedSelector: (f, r, input) => input.bindingCode = { $ne: null },
})) test("refuses " + label + " before generated owner access", async t => {
  const f = await fixture(t), r = f.request(), input = copy(f.bindingInput); change(f, r, input);
  await assert.rejects(f.run(input, r)); assert.equal(f.calls.length, 0); assert.equal(f.writes.length, 0);
});

test("the signed digital tenant can veto ownership evidence before a generated read", async t => {
  const f = await fixture(t), request = f.request(), get = CONFIG.get;
  const scoped = { ...f.config.digitalCore, ownershipEvidence: { ...f.policy, enabled: false } };
  CONFIG.get = (key, tenant) => key === "digitalCore" && tenant === request.tenant ? scoped : get(key, tenant);
  await logger.runSensitiveOperation(request, () => assert.rejects(owner.query(request, f.bindingInput)));
  assert.equal(f.calls.length, 0);
  assert.equal(f.writes.length, 0);
});

test("privacy flag and copied private request cannot admit a read", async t => {
  const f = await fixture(t), r = f.request(); r.sensitive = true;
  await assert.rejects(owner.query(r, f.bindingInput));
  await logger.runSensitiveOperation(r, () => assert.rejects(owner.query({ ...r }, f.bindingInput)));
  assert.equal(f.calls.length, 0);
});

for (const [label, change] of Object.entries({
  missingBinding: f => f.records.DefaultDigitalProductBindingService = [],
  duplicateBinding: f => f.records.DefaultDigitalProductBindingService.push(copy(f.records.DefaultDigitalProductBindingService[0])),
  foreignStore: f => f.records.DefaultStoreService[0].enterpriseRef.code = "foreign",
  foreignProduct: f => f.records.DefaultProductSearchProjectionService[0].enterpriseCode = "foreign",
  wrongSku: f => f.records.DefaultProductSearchProjectionService[0].payload.variantSkuMap.variant = "other",
  changedPin: f => f.records.DefaultProductSearchProjectionService[0].sourceHash = "f".repeat(64),
  wrongAsset: f => f.records.DefaultProductSearchProjectionService[0].payload.localizedAttributes.assetCode = "other",
  wrongProvider: f => f.records.DefaultDigitalProductBindingService[0].providerOwner = "other",
  wrongBuyer: f => f.records.DefaultCommerceOrderEntryService[0].ownerId = "other",
  wrongTransfer: f => f.records.DefaultCommerceOrderEntryService[0].evidence.digitalReservationCodes = ["other"],
  extraEntry: f => f.records.DefaultCommerceOrderEntryService.push({ ...f.records.DefaultCommerceOrderEntryService[0], code: "unrelated" }),
  wrongCheckout: f => f.records.DefaultCommerceOrderService[0].idempotencyKey = "other",
  wrongCheckpoint: f => f.records.DefaultCheckoutCheckpointService[0].evidence.orderCode = "other",
})) test("refuses retained evidence drift: " + label, async t => {
  const f = await fixture(t); change(f); await assert.rejects(f.run(f.purchaseInput)); assert.equal(f.writes.length, 0);
});

test("exact purchase preserves original buyer and entry identity; historical pins do not read current publication", async t => {
  const f = await fixture(t); f.records.DefaultProductSearchProjectionService[0].status = "STALE";
  const result = await f.run(f.purchaseInput);
  assert.equal(result.orders[0].ownerId, "circa-customer"); assert.equal(result.entries[0].code, "order:original|entry");
  assert.equal(result.payments[0].status, "CAPTURED"); assert.equal(f.calls.some(call => call.name === "DefaultProductPublicationPointerService"), false); assert.equal(f.writes.length, 0);
});

test("compensation checkpoint uses retained intent rather than nonexistent enterprise/order columns", async t => {
  const f = await fixture(t); f.records.DefaultCommerceOrderService = []; f.records.DefaultCommerceOrderEntryService = [];
  f.records.DefaultCheckoutCheckpointService = [{ tenant: "default", ownerId: "circa-customer", code: "checkout", idempotencyKey: "checkout", status: "COMPENSATION_REQUIRED",
    evidence: { paymentCompensationIntent: { tenant: "default", enterpriseCode: "GREENPERKS_ONLINE", ownerId: "circa-customer", orderCode: "order", cartCode: "cart" },
      compensation: [{ type: "DIGITAL_OWNERSHIP_RELEASE", code: "transfer", status: "FAILED" }] } }];
  const result = await f.run(f.purchaseInput); assert.equal(result.orders.length, 0); assert.equal(result.checkpoints[0].status, "COMPENSATION_REQUIRED");
  f.records.DefaultCheckoutCheckpointService[0].evidence.paymentCompensationIntent.enterpriseCode = "foreign";
  await assert.rejects(f.run(f.purchaseInput));
});

test("compensation purchase reads require explicit original-order entitlement absence evidence", async t => {
  const f = await fixture(t);
  const checkpoint = f.records.DefaultCheckoutCheckpointService[0];
  checkpoint.status = "COMPENSATION_REQUIRED";
  checkpoint.evidence = { paymentCompensationIntent: { tenant: "default", enterpriseCode: "GREENPERKS_ONLINE",
    ownerId: "circa-customer", orderCode: "order", cartCode: "cart" },
    compensation: [{ type: "DIGITAL_OWNERSHIP_RELEASE", code: "transfer", status: "FAILED" }] };
  const present = await f.run(f.purchaseInput);
  assert.equal(present.entitlements[0].code, "entitlement");
  f.records.DefaultDigitalEntitlementService = [];
  assert.deepEqual((await f.run(f.purchaseInput)).entitlements, []);
  const read = f.calls.filter(call => call.name === "DefaultDigitalEntitlementService").at(-1);
  assert.deepEqual(read.request.query, { tenant: "default", enterpriseCode: "GREENPERKS_ONLINE", ownerId: "circa-customer", orderCode: "order" });
  assert.equal(f.writes.length, 0);
  const get = SERVICE.DefaultDigitalEntitlementService.get;
  for (const change of [result => { delete result.count; }, result => { result.count = "0"; }, result => { result.count = 1; },
    result => { result.code = "ERR_GET"; }, result => { result.acknowledged = false; }]) {
    SERVICE.DefaultDigitalEntitlementService.get = async request => { const result = await get(request); change(result); return result; };
    await assert.rejects(f.run(f.purchaseInput));
  }
});

test("compensation entitlement evidence refuses a different original reservation or duplicate order unit", async t => {
  const f = await fixture(t), checkpoint = f.records.DefaultCheckoutCheckpointService[0];
  checkpoint.status = "COMPENSATION_REQUIRED";
  checkpoint.evidence = { paymentCompensationIntent: { tenant: "default", enterpriseCode: "GREENPERKS_ONLINE",
    ownerId: "circa-customer", orderCode: "order", cartCode: "cart" },
    compensation: [{ type: "DIGITAL_OWNERSHIP_RELEASE", code: "transfer", status: "FAILED" }] };
  const entitlement = f.records.DefaultDigitalEntitlementService[0];
  entitlement.providerCode = "other-transfer";
  await assert.rejects(f.run(f.purchaseInput));
  entitlement.providerCode = "transfer";
  f.records.DefaultDigitalEntitlementService.push({ ...copy(entitlement), code: "other" });
  await assert.rejects(f.run(f.purchaseInput));
});

test("refund query reads persisted pending evidence without granting approval or mutating owners", async t => {
  const f = await fixture(t), result = await f.run({ ...f.purchaseInput, kind: "REFUND", entitlementCode: "entitlement", refundCode: "refund" });
  assert.equal(result.refunds[0].status, "PENDING"); assert.equal(result.cases[0].code, "case"); assert.equal(result.transactions[0].status, "PENDING");
  assert.equal(f.writes.length, 0); assert.equal(f.remote.length, 0);
});

test("foreign generated row, failed envelope and authorization drift refuse before success", async t => {
  const f = await fixture(t), original = SERVICE.DefaultStoreService.get;
  const readStore = SERVICE.DefaultStoreService.get;
  for (const refuse of [value => ({ ...value, code: "SUC_SAVE_00000" }), value => ({ ...value, failed: true }),
      value => ({ ...value, data: value.result })]) {
    SERVICE.DefaultStoreService.get = async input => refuse(await readStore(input));
    await assert.rejects(f.run(f.bindingInput));
    assert.equal(f.writes.length, 0);
  }
  SERVICE.DefaultStoreService.get = readStore;
  SERVICE.DefaultStoreService.get = async () => ({ code: "SUC_TEST", result: [{ ...copy(f.records.DefaultStoreService[0]), tenant: "foreign" }] });
  await assert.rejects(f.run());
  SERVICE.DefaultStoreService.get = async () => ({ code: "ERR_TEST", result: copy(f.records.DefaultStoreService) });
  await assert.rejects(f.run());
  const r = f.request(); SERVICE.DefaultStoreService.get = async request => { const result = await original(request); r.authData.permissions = []; return result; };
  await assert.rejects(f.run(f.bindingInput, r)); assert.equal(f.writes.length, 0);
});

test("LISTING reads current exact Product pins without requiring an existing binding", async t => {
  const f = await fixture(t); f.records.DefaultDigitalProductBindingService = [];
  const result = await f.run({ contractVersion: 1, kind: "LISTING", enterpriseCode: "GREENPERKS_ONLINE",
    productCode: "product", variantCode: "variant", sku: "sku", storeCode: "circaMainStore", assetCode: "asset", locales: ["en"] });
  assert.deepEqual(result.retainedProducts, f.plan.evidence.retainedProducts); assert.equal(f.calls.filter(value => value.name === "DefaultProductPublicationPointerService").length, 2);
  assert.equal(f.writes.length, 0);
});

test("binding admission without switches requires adopted operation scope", async t => {
  const f = await fixture(t);
  delete f.policy.enabled;
  delete f.policy.bindingAdmission.enabled;
  let adopted = false;
  const approvals = SERVICE.DefaultRuntimeReceiverApprovalService;
  SERVICE.DefaultRuntimeReceiverApprovalService = { ...approvals,
    open: async (request, moduleName, scope, options) => {
      assert.equal(options.requireAdopted, true);
      if (!adopted) throw new Error("No adopted Digital scope");
      return approvals.open(request, moduleName, scope);
    },
  };
  await assert.rejects(f.run(f.admission, f.request(), "admitBinding"));
  assert.equal(f.writes.length, 0);
  adopted = true;
  f.records.DefaultDigitalProductBindingService = [];
  const result = await f.run(f.admission, f.request(), "admitBinding");
  assert.equal(result.state, "BINDING_ADMITTED");
  f.policy.bindingAdmission.enabled = false;
  await assert.rejects(f.run(f.admission, f.request(), "admitBinding"));
  assert.equal(f.writes.length, 1);
});

test("binding admission persists insert-only exact domain-reviewed model, replays and recovers lost response", async t => {
  const f = await fixture(t); f.records.DefaultDigitalProductBindingService = [];
  const original = SERVICE.DefaultDigitalProductBindingService.save;
  SERVICE.DefaultDigitalProductBindingService.save = async request => { await original(request); throw Error("lost response"); };
  const result = await f.run(f.admission, f.request(), "admitBinding");
  assert.equal(result.state, "BINDING_ADMITTED"); assert.match(result.binding.code, /^digitalBinding:[a-f0-9]{64}$/);
  const again = await f.run(f.admission, f.request(), "admitBinding");
  assert.equal(again.binding.code, result.binding.code); assert.equal(f.writes.length, 1); assert.equal(f.remote.length, 2);
  const binding = await f.run({ ...f.bindingInput, bindingCode: result.binding.code }); assert.equal(binding.binding.code, result.binding.code);
});

test("outgoing listing and all sale/refund phases retain default runtime authority and exact body business scope", async t => {
  const f = await fixture(t);
  const ownership = require("../src/service/defaultDigitalCommerceOwnershipService");
  const sale = require(path.join(root, "nodics.accelerators/modules/waste/modules/eWaste/src/service/defaultEWasteDigitalSaleService"));
  const saleController = require(path.join(root, "nodics.accelerators/modules/waste/modules/eWaste/src/controller/defaultEWasteDigitalSaleController"));
  const listingController = require(path.join(root, "nodics.accelerators/modules/waste/modules/eWaste/src/controller/defaultEWasteDigitalListingController"));
  const approvals = require(path.join(root, "nodics.foundation/modules/nAuth/src/service/identity/defaultRuntimeReceiverApprovalService"));
  const wasteModule = path.join(root, "nodics.accelerators/modules/waste/modules/eWaste");
  const rawSchema = require(path.join(wasteModule, "src/schemas/schemas")).eWaste;
  const runtimeScope = { projectCode: "circa", environmentCode: "circaLocal", serverCode: "commerceServer", instanceCode: "commerce-instance",
    modules: ["eWaste"], permissions: ["waste.asset.sale.transfer", "waste.asset.marketplace.project"] };
  SERVICE.DefaultDeploymentModuleOwnershipService.runtimePlacements = () => [runtimeScope];
  const permissions = [f.config.authSecurity.internalToken.routePermission, ...runtimeScope.permissions];
  const person = { code: "apiAdmin", loginId: "apiAdmin", principalType: "service", active: true,
    apiKeyStatus: "active", apiKeyScopes: permissions, authVersion: 1 };
  const claims = await runtime.authorize({ tenant: "default", authData: { tenant: "default", entCode: "default", person,
    permissions }, headers: { "x-nodics-project": "circa", "x-nodics-environment": "circaLocal",
    "x-nodics-server": "commerceServer", "x-nodics-runtime-instance": "commerce-instance", "x-nodics-modules": "eWaste" } });
  claims.tokenType = "service";
  const before = copy(claims), calls = [];
  f.config.eWaste = require(path.join(wasteModule, "config/properties")).eWaste;
  Object.assign(NODICS, {
    getEnvironmentName: () => runtimeScope.projectCode,
    getServerName: () => "wasteServer",
    getModule: name => name === "eWaste" ? { rawSchema } : undefined,
  });
  const moduleService = SERVICE.DefaultModuleService;
  const local = moduleService.isLocalModuleActive;
  moduleService.isLocalModuleActive = name => name === "eWaste" || local.call(moduleService, name);
  const rows = new Map(), approvalReads = [];
  SERVICE.DefaultEWasteDelegationControlService = { get: async request => {
    approvals.guardRead(request);
    return { code: "SUC_FIND_00000", count: 0, result: [] };
  } };
  SERVICE.DefaultEWasteRuntimeReceiverApprovalService = { get: async command => {
    assert.equal(approvals.guardRead(command), true);
    const row = rows.get(command.query.code);
    const result = row?.tenant === command.tenant && row.tenant === command.query.tenant ? [copy(row)] : [];
    approvalReads.push(command.query.code);
    return { code: "SUC_FIND_00000", result, count: result.length };
  } };
  const adoptionSource = { moduleName: "fixture", releaseCode: "fixture:wasteApproval", version: "0.0.1", checksum: hash };
  const retain = (scopeCode, entries) => {
    const { code, tenant, receiver } = approvals.scope(claims.tenant, "eWaste", scopeCode);
    rows.set(code, { code, tenant, receiver, scopeCode, entries, digest: approvals.digest(entries),
      active: true, status: "APPROVED", adoptedBy: "operator", adoptionSource });
    return code;
  };
  const principalCode = retain("digitalOwnershipServicePrincipals", [claims.serviceId]);
  const delegatedCode = retain("digitalOwnership", [{
    tenant: claims.tenant, principalEnterpriseCode: claims.entCode, enterpriseCode: "GREENPERKS_ONLINE",
    serviceId: claims.serviceId, ...claims.runtimeScope, permissions: runtimeScope.permissions,
  }]);
  const digitalApprovals = SERVICE.DefaultRuntimeReceiverApprovalService;
  SERVICE.DefaultRuntimeReceiverApprovalService = {
    open: (request, ownerName, scope, options) => (ownerName === "eWaste" ? approvals : digitalApprovals)
      .open(request, ownerName, scope, options),
    assertCurrent: (proof, request, ownerName, scope) => (ownerName === "eWaste" ? approvals : digitalApprovals)
      .assertCurrent(proof, request, ownerName, scope),
  };
  f.config.digitalCore.digitalOwnership = { ...require("../config/properties").digitalCore.digitalOwnership,
    enabled: true, qualified: true, owner: { moduleName: "eWaste", connectionName: "waste",
    targetAuthority: { server: "wasteServer", publication: "OPERATIONAL" }, apiPrefix: "/internal/digital-sales" } };
  SERVICE.DefaultSecuredRequestPipelineService = pipeline;
  // Transport and domain dispatch are isolated; actual Profile claims, private provenance and eWaste admission execute.
  SERVICE.DefaultEWasteDigitalSaleService = { invoke: async (input, phase) => {
    const admitted = await sale.authority(input, "waste.asset.sale.transfer");
    await sale.recheckAuthority(admitted);
    assert.equal(admitted.enterpriseCode, "GREENPERKS_ONLINE"); assert.equal(admitted.authData.entCode, "default");
    return { phase, enterpriseCode: admitted.enterpriseCode };
  } };
  SERVICE.DefaultEWasteDigitalListingService = { plan: async input => {
    const admitted = await sale.authority(input, "waste.asset.marketplace.project");
    await sale.recheckAuthority(admitted);
    assert.deepEqual(admitted.payload, f.selectors);
    return copy(f.plan);
  } };
  SERVICE.DefaultModuleService.invokeModule = async options => {
    calls.push(copy(options));
    assert.deepEqual(options.secureTransport, { required: true });
    assert.equal(options.followRedirects, false);
    assert.equal(options.header?.["X-Enterprise-Code"], undefined); assert.equal(options.header?.["x-enterprise-code"], undefined);
    assert.equal(options.header?.Authorization, undefined); assert.equal(options.authToken, undefined);
    assert.deepEqual(options.request, { tenant: "default" }); assert.equal(options.requestBody.enterpriseCode, "GREENPERKS_ONLINE");
    assert.equal(options.maxAttempts, 1);
    const listing = options.apiName === "/internal/digital-listings/plan";
    const request = { tenant: "default", enterpriseCode: "default", entCode: "default", authData: claims,
      httpRequest: { headers: { "x-enterprise-code": "default" }, body: options.requestBody,
        params: { phase: listing ? "plan" : options.apiName.split("/").at(-1) } } };
    return logger.runSensitiveOperation(request, () => (listing ? listingController : saleController).invoke(request));
  };
  const request = { tenant: "default", enterpriseCode: "GREENPERKS_ONLINE",
    authData: { tenant: "default", entCode: "GREENPERKS_ONLINE", principalType: "customer", tokenType: "access", loginId: "circa-customer" } };
  const original = copy(request), payload = { idempotencyKey: "original-key" };
  for (const phase of ["availability", "reserve", "confirm", "deliver", "cancel", "refund-preview", "refund-prepare", "refund-settle", "refund-complete"])
    assert.equal((await ownership.remote(request, phase, payload)).phase, phase);
  assert.deepEqual(request, original); assert.deepEqual(payload, { idempotencyKey: "original-key" });
  const count = calls.length;
  await assert.rejects(ownership.remote(request, "reserve", { ...payload, enterpriseCode: "foreign" }), /business scope changed/);
  assert.equal(calls.length, count);
  f.records.DefaultDigitalProductBindingService = [];
  assert.equal((await f.run(f.admission, f.request(), "admitBinding")).state, "BINDING_ADMITTED");
  assert.equal(calls.length, count + 1); assert.deepEqual(claims, before); assert.deepEqual(claims.userGroups, []);
  const revoke = code => Object.assign(rows.get(code), {
    status: "REVOKED", active: false, revokedBy: "operator", revocationSource: adoptionSource,
  });
  const originalDelegation = copy(rows.get(delegatedCode));
  revoke(delegatedCode);
  const beforeDelegatedRefusal = approvalReads.length;
  await assert.rejects(ownership.remote(request, "reserve", payload), { code: "ERR_EWASTE_SALE_DIAGNOSTIC_041" });
  assert.deepEqual(approvalReads.slice(beforeDelegatedRefusal), [principalCode, delegatedCode]);
  rows.set(delegatedCode, originalDelegation);
  revoke(principalCode);
  const beforePrincipalRefusal = approvalReads.length;
  await assert.rejects(ownership.remote(request, "reserve", payload), { code: "ERR_EWASTE_SALE_DIAGNOSTIC_041" });
  assert.deepEqual(approvalReads.slice(beforePrincipalRefusal), [principalCode]);
});

for (const alias of ["enterpriseCode", "entCode", "header"]) test("binding admission rechecks original principal " + alias + " after domain await", async t => {
  const f = await fixture(t), request = f.request(); f.records.DefaultDigitalProductBindingService = [];
  const invoke = SERVICE.DefaultModuleService.invokeModule;
  SERVICE.DefaultModuleService.invokeModule = async options => {
    const result = await invoke(options);
    if (alias === "header") request.httpRequest.headers["x-enterprise-code"] = "GREENPERKS_ONLINE";
    else request[alias] = "GREENPERKS_ONLINE";
    return result;
  };
  await assert.rejects(f.run(f.admission, request, "admitBinding"), { code: "ERR_DIGITAL_OWNERSHIP_EVIDENCE" });
  assert.equal(f.calls.length, 0); assert.equal(f.writes.length, 0);
});

for (const [label, change] of Object.entries({
  digest: f => f.plan.planDigest = "f".repeat(64),
  assetRevision: f => f.plan.expectedAssetRevision = 3,
  policy: f => f.plan.providerReference.transferPolicyCode = "foreign",
  pins: f => f.plan.evidence.retainedProducts[0].sourceHash = "f".repeat(64),
  callerRecord: f => f.admission.selectors.model = { isSystem: true },
  disabledAdmission: f => f.policy.bindingAdmission.enabled = false,
  missingPublishPermission: f => f.claims.permissions = ["commerce.digital.own.read"],
  pointerDrift: () => { let calls = 0; const original = SERVICE.DefaultProductPublicationPointerService.get;
    SERVICE.DefaultProductPublicationPointerService.get = async request => { const result = await original(request); result.result[0].revision = ++calls; return result; }; },
  failedPointer: () => SERVICE.DefaultProductPublicationPointerService.get = async () => ({ code: "ERR_TEST", result: [] }),
  failedEnvelope: () => SERVICE.DefaultModuleService.invokeModule = async () => ({ code: "ERR_TEST", data: {} }),
})) test("binding admission refuses " + label + " without a write", async t => {
  const f = await fixture(t); f.records.DefaultDigitalProductBindingService = []; change(f);
  await assert.rejects(f.run(f.admission, f.request(), "admitBinding")); assert.equal(f.writes.length, 0);
});

test("conflicting existing binding and absent save readback cannot be admitted", async t => {
  const f = await fixture(t);
  await assert.rejects(f.run(f.admission, f.request(), "admitBinding")); assert.equal(f.writes.length, 0);
  f.records.DefaultDigitalProductBindingService = []; SERVICE.DefaultDigitalProductBindingService.save = async () => ({ code: "SUC_TEST", result: {} });
  await assert.rejects(f.run(f.admission, f.request(), "admitBinding"));
});

test("controller preserves exact private request and response is no-store; unprotected entry refuses", async t => {
  const f = await fixture(t), controller = require("../src/controller/defaultDigitalCommerceOwnershipEvidenceController");
  global.FACADE = { DefaultDigitalCommerceOwnershipEvidenceFacade: require("../src/facade/defaultDigitalCommerceOwnershipEvidenceFacade") };
  SERVICE.DefaultDigitalCommerceOwnershipEvidenceService = owner;
  const r = f.request(), headers = {}; r.httpRequest.body = f.bindingInput; r.httpResponse = { setHeader: (name, value) => headers[name] = value };
  assert.equal((await logger.runSensitiveOperation(r, () => controller.query(r))).data.binding.code, "binding");
  assert.equal(headers["Cache-Control"], "no-store");
  await assert.rejects(controller.query(f.request()), { code: "ERR_DIGITAL_OWNERSHIP_EVIDENCE" });
});

test("independent binding admissions race without updating an existing binding", async t => {
  const f = await fixture(t); f.records.DefaultDigitalProductBindingService = [];
  const results = await Promise.all([f.run(f.admission, f.request(), "admitBinding"), f.run(f.admission, f.request(), "admitBinding")]);
  assert.equal(results[0].binding.code, results[1].binding.code); assert.equal(f.records.DefaultDigitalProductBindingService.length, 1);
  assert(f.writes.every(write => write.options.insertOnly === true));
});

test("binding admission preserves canonical exact target server/publication selection and refuses incomplete authority", async t => {
  const f = await fixture(t); f.records.DefaultDigitalProductBindingService = [];
  f.policy.bindingAdmission.targetAuthority = { server: "wasteServer", publication: "OPERATIONAL" };
  assert.equal((await f.run(f.admission, f.request(), "admitBinding")).state, "BINDING_ADMITTED");
  assert.deepEqual(f.remote[0].targetAuthority, f.policy.bindingAdmission.targetAuthority);
  for (const authority of [{}, { server: "wasteServer" }, { server: "wasteServer", publication: "STAGED" }, { server: "wasteServer", publication: "ONLINE" }, "WASTE", { server: "wasteServer", runtimeRole: { code: "WASTE", publication: "OPERATIONAL" } }]) {
    f.policy.bindingAdmission.targetAuthority = authority;
    const before = f.remote.length; await assert.rejects(f.run(f.admission, f.request(), "admitBinding"));
    assert.equal(f.remote.length, before);
  }
});

test("qualified Digital ownership and binding reuse an exact discovered peer without changing signed admission", async t => {
  const f = await fixture(t);
  f.records.DefaultDigitalProductBindingService = [];
  const ownership = require("../src/service/defaultDigitalCommerceOwnershipService");
  const authority = { publication: "OPERATIONAL" };
  f.config.digitalCore.digitalOwnership = { enabled: true, qualified: true, timeoutMilliseconds: 15000,
    owner: { moduleName: "eWaste", connectionName: null, targetAuthority: authority, apiPrefix: "/internal/digital-sales" } };
  f.policy.bindingAdmission.connectionName = null;
  f.policy.bindingAdmission.targetAuthority = authority;
  let peer = { connectionName: "relocatedWaste", server: "relocatedWasteRuntime" };
  SERVICE.DefaultDeploymentModuleOwnershipService.staticModuleReceiver = (moduleName, selected) => {
    assert.equal(moduleName, "eWaste");
    assert.deepEqual(selected, authority);
    return peer;
  };
  assert.equal(ownership.settings().owner.connectionName, "relocatedWaste");
  let relocateOnResponse = false;
  SERVICE.DefaultModuleService.invokeModule = async call => {
    f.remote.push(call);
    assert.equal(call.connectionName, "relocatedWaste");
    assert.deepEqual(call.targetAuthority, { ...authority, server: "relocatedWasteRuntime" });
    assert.deepEqual(call.secureTransport, { required: true });
    assert.equal(call.followRedirects, false);
    assert.equal(call.requestBody.enterpriseCode, f.admission.enterpriseCode);
    if (relocateOnResponse) peer = { connectionName: "replacementWaste", server: "replacementWasteRuntime" };
    return { data: copy(f.plan) };
  };
  assert.equal((await f.run(f.admission, f.request(), "admitBinding")).state, "BINDING_ADMITTED");
  peer = undefined;
  assert.throws(() => ownership.settings(), /not qualified/);
  await assert.rejects(f.run(f.admission, f.request(), "admitBinding"), { code: "ERR_DIGITAL_OWNERSHIP_EVIDENCE" });
  assert.equal(f.remote.length, 1);
  peer = { connectionName: "relocatedWaste", server: "relocatedWasteRuntime" };
  relocateOnResponse = true;
  f.records.DefaultDigitalProductBindingService = [];
  const priorWrites = f.writes.length;
  await assert.rejects(f.run(f.admission, f.request(), "admitBinding"), { code: "ERR_DIGITAL_OWNERSHIP_EVIDENCE" });
  assert.equal(f.writes.length, priorWrites);
});

test("ownership uses the admitted Digital tenant before transport and rechecks its qualification before returning", async t => {
  const f = await fixture(t);
  const owner = require("../src/service/defaultDigitalCommerceOwnershipService");
  const request = { tenant: "dedicated", enterpriseCode: "buyer" };
  const selected = { enabled: true, qualified: true, timeoutMilliseconds: 1000,
    owner: { moduleName: "eWaste", connectionName: "originalWaste", targetAuthority: { publication: "OPERATIONAL" },
      apiPrefix: "/internal/digital-sales" } };
  let policy = { ...selected, enabled: false }, calls = 0;
  const originalGet = CONFIG.get;
  CONFIG.get = (key, tenant) => key === "digitalCore" ? { digitalOwnership: tenant === request.tenant ? policy : selected } : originalGet(key, tenant);
  const operation = () => owner.remote(request, "refund-preview", { idempotencyKey: "original" });
  SERVICE.DefaultModuleService.invokeModule = async options => {
    calls++;
    assert.equal(options.tenant, "dedicated");
    assert.equal(options.connectionName, "originalWaste");
    return { data: { receipt: "original" } };
  };
  await assert.rejects(operation(), /not qualified/);
  assert.equal(calls, 0);
  policy = structuredClone(selected);
  assert.equal((await operation()).receipt, "original");
  SERVICE.DefaultModuleService.invokeModule = async () => { policy.enabled = false; return { data: { receipt: "original" } }; };
  await assert.rejects(operation(), /not qualified/);
  policy = structuredClone(selected);
  for (const response of [
    { data: { failed: true, result: { receipt: "original" } } },
    { data: { receipt: "original" }, result: { receipt: "different" } },
    Array.from({ length: 6 }).reduce(inner => ({ data: inner }), { receipt: "original", acknowledged: false }),
  ]) {
    SERVICE.DefaultModuleService.invokeModule = async () => response;
    await assert.rejects(operation(), /owner failed/);
  }
});

test("current eWaste consumer selectors and fixed transport interoperate with actual protected Commerce owner", async t => {
  const f = await fixture(t);
  const sale = require(path.join(root, "nodics.accelerators/modules/waste/modules/eWaste/src/service/defaultEWasteDigitalSaleService"));
  const event = { code: "transfer", metadata: { digitalSale: { command: { ...f.purchaseInput, binding: { code: "binding" } } } } };
  SERVICE.DefaultModuleService.invokeModule = async options => {
    assert.equal(options.moduleName, "digitalCore"); assert.equal(options.apiName, "/internal/ownership/evidence/query");
    assert.equal(options.request.authData, undefined); assert.equal(options.header["X-Enterprise-Code"], undefined);
    assert.equal(options.requestBody.enterpriseCode, "GREENPERKS_ONLINE");
    return { data: await f.run(options.requestBody) };
  };
  const r = { tenant: "default", enterpriseCode: "GREENPERKS_ONLINE", settings: { targets: { commerce: "COMMERCE" } }, payload: { idempotencyKey: "checkout" } };
  const result = await sale.purchaseEvidence(r, event);
  assert.equal(result.orders[0].ownerId, "circa-customer"); assert.equal(result.entries[0].code, "order:original|entry");
  for (const response of [{ data: result, result }, { failed: true, result },
      Array.from({ length: 6 }).reduce(inner => ({ data: inner }), { ...result, success: false }),
      { count: 2, result: [result] }]) {
    SERVICE.DefaultModuleService.invokeModule = async () => response;
    await assert.rejects(sale.purchaseEvidence(r, event), /owner response failed|truncated/);
  }
  assert.equal(f.writes.length, 0);
});

test("actual generated insert-only initializer accepts admitted binding with create-only semantics", async t => {
  const f = await fixture(t); f.records.DefaultDigitalProductBindingService = [];
  const saveOwner = require(path.join(root, "nodics.foundation/modules/nDatabase/database/src/service/procs/save/defaultModelSaveInitializerService"));
  const operations = [];
  SERVICE.DefaultModelConcurrencyService = { getField: () => undefined };
  SERVICE.DefaultDigitalProductBindingService.save = async request => {
    assert.equal(access.getAccessPoint(request.authData, f.groups), 10);
    const schemaModel = { rawSchema: {}, versioned: false, compareAndSetItem: async operation => {
      operations.push(copy(operation)); f.records.DefaultDigitalProductBindingService.push(copy(operation.model));
      return { acknowledged: true, matchedCount: 1 };
    } };
    return saveOwner.insertModel({ ...request, schemaModel });
  };
  assert.equal((await f.run(f.admission, f.request(), "admitBinding")).state, "BINDING_ADMITTED");
  assert.equal(operations.length, 1); assert.equal(operations[0].insertOnly, true); assert.equal(operations[0].operation, "create");
});


test("local ownership and explicit publication override physical role labels without bypassing admission", async t => {
  const f = await fixture(t);
  SERVICE.DefaultRouterService = { getModuleServerConfig: () => ({ getOptions: () => ({ remoteOnly: true }) }) };
  await assert.rejects(f.run());
  assert.equal(f.calls.length, 0);
  SERVICE.DefaultRouterService = { getModuleServerConfig: () => ({ getOptions: () => ({ remoteOnly: false }) }) };
  for (const publication of [undefined, "STAGED", "ONLINE"]) {
    f.config.runtimeRole.publication = publication;
    await assert.rejects(f.run());
  }
  f.config.runtimeRole = { code: "UNRELATED_PHYSICAL_NAME", publication: "OPERATIONAL" };
  await f.run();
});


test("Digital ownership evidence refuses loss of local authority during its generated read", async t => {
  const f = await fixture(t), read = SERVICE.DefaultDigitalProductBindingService.get;
  let remoteOnly = false;
  SERVICE.DefaultRouterService = { getModuleServerConfig: () => ({ getOptions: () => ({ remoteOnly }) }) };
  SERVICE.DefaultDigitalProductBindingService.get = async input => { const result = await read(input); remoteOnly = true; return result; };
  await assert.rejects(f.run());
  assert.equal(f.writes.length, 0);
});

test("An adopted ownership decision works without configuration and loss of authority denies the read", async t => {
  const f = await fixture(t);
  delete f.config.digitalCore.ownershipEvidence;
  assert.equal((await f.run(f.bindingInput, f.request())).binding.code, "binding");
  for (const malformed of [{ enabled: false }, null, [], "on"]) {
    f.config.digitalCore.ownershipEvidence = malformed;
    await assert.rejects(f.run(f.bindingInput, f.request()));
  }
  f.config.digitalCore.ownershipEvidence = { enabled: true, callers: f.decisions.ownershipEvidence };
  f.decisions.ownershipEvidence = [];
  await assert.rejects(f.run(f.bindingInput, f.request()));
});
