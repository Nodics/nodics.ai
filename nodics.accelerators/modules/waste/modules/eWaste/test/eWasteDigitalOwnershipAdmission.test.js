/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics. Copyright (c) 2026. Governed by the root LICENSE. */
"use strict";
/** @module eWaste/test/eWasteDigitalOwnershipAdmission
 * @description Source-only admission and canonical original-sale refund route regression tests; no native signed transport or financial acceptance is claimed.
 * @layer test @owner eWaste
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const test = require("node:test"), assert = require("node:assert/strict");
const defaults = require("../config/properties");
const sale = require("../src/service/defaultEWasteDigitalSaleService");
const routers = require("../src/router/routers");
const controller = require("../src/controller/defaultEWasteDigitalSaleController");
const orderRoutes = require("../../../../../../nodics.commerce/modules/checkout/modules/order/src/router/routers");

function fixture(t) {
  const previous = { CONFIG: global.CONFIG, SERVICE: global.SERVICE };
  t.after(() => { for (const [key, value] of Object.entries(previous)) if (value === undefined) delete global[key]; else global[key] = value; });
  const decision = { entries: [] };
  const settings = structuredClone(defaults.eWaste), ownership = settings.marketplace.digitalOwnership;
  const request = { tenant: "test_tenant", authData: { tenant: "test_tenant", enterpriseCode: "test_enterprise",
    principalType: "service", tokenType: "service", principalId: "test_commerce_service" }, payload: {} };
  global.CONFIG = { get: key => key === "eWaste" ? settings : undefined };
  global.SERVICE = { DefaultRuntimeReceiverApprovalService: {
      open: () => structuredClone(decision),
      assertCurrent: async proof => assert.deepEqual(proof, decision),
    },
    DefaultEWasteMarketplaceService: { readBinding: async () => settings.marketplace },
    DefaultSecuredRequestPipelineService: {
    getGrantedPermissions: () => ["waste.asset.sale.transfer"],
    isPermissionGranted: (required, granted) => granted.includes(required),
  } };
  return { decision, settings, ownership, request };
}
test("admission flags are explicit selection, not a circular completed-sale requirement", async t => {
  const f = fixture(t);
  assert.equal(f.ownership.enabled, null); assert.equal(f.ownership.qualified, null);
  f.decision.entries = [f.request.authData.principalId];
  await assert.rejects(sale.context(f.request), /authority/);
  f.ownership.enabled = true;
  await assert.rejects(sale.context(f.request), /authority/);
  f.ownership.qualified = true;
  const context = await sale.context(f.request);
  assert.equal(context.tenant, f.request.tenant);
  assert.equal(context.enterpriseCode, f.request.authData.enterpriseCode);
  assert.deepEqual(context.payload, {});
  assert.equal(Object.hasOwn(context, "payment"), false);
});
test("the signed tenant can veto digital ownership and revoke a previously admitted policy", async t => {
  const f = fixture(t);
  Object.assign(f.ownership, { enabled: true, qualified: true });
  f.decision.entries = [f.request.authData.principalId];
  const dedicated = structuredClone(f.settings);
  CONFIG.get = (key, tenant) => key === "eWaste" && (tenant === f.request.tenant ? dedicated : f.settings);
  const context = await sale.context(f.request);
  dedicated.marketplace.digitalOwnership.qualified = false;
  await assert.rejects(sale.recheckAuthority(context), /authority changed/);
  await assert.rejects(sale.context(f.request), /authority/);
  assert.equal(f.ownership.qualified, true);
});

test("selected admission never bypasses signed type, allowlist, permission or conflicting scope", async t => {
  const f = fixture(t);
  Object.assign(f.ownership, { enabled: true, qualified: true });
  f.decision.entries = [f.request.authData.principalId];
  for (const auth of [{ tokenType: "access" }, { principalType: "human" }, { principalId: "other" }, { tenantCode: "foreign" }, { entCode: "foreign" }])
    await assert.rejects(sale.context({ ...f.request, authData: { ...f.request.authData, ...auth } }), /authority/);
  SERVICE.DefaultSecuredRequestPipelineService.getGrantedPermissions = () => [];
  await assert.rejects(sale.context(f.request), /authority/);
});
test("canonical serviceId-only admission requires original nAuth runtime scope without manufacturing a principal ID", async t => {
  const f = fixture(t);
  const previous = { CLASSES: global.CLASSES, NODICS: global.NODICS };
  t.after(() => { for (const [key, value] of Object.entries(previous))
    if (value === undefined) delete global[key]; else global[key] = value; });
  global.CLASSES = { NodicsError: class extends Error {} };
  global.NODICS = { getSelectedEnvironmentName: () => "local" };
  SERVICE.DefaultServiceTokenService = require("../../../../../../nodics.foundation/modules/nAuth/src/service/identity/defaultServiceTokenService");
  SERVICE.DefaultLoggerService = { hasPrivateCaptureProtection: request => request === f.request.privateRequest };
  const auth = f.request.authData;
  delete auth.principalId;
  Object.assign(auth, { entCode: auth.enterpriseCode, serviceId: "test_commerce_service", isSystem: false,
    modules: ["eWaste"], permissions: ["waste.asset.sale.transfer"], userGroups: [], groups: [],
    runtimeInstanceId: "instance", runtimeScope: { projectCode: "project", environmentCode: "local", serverCode: "commerce",
      instanceCode: "instance", assignmentCode: "assignment" } });
  f.request.privateRequest = { tenant: f.request.tenant, enterpriseCode: auth.entCode, authData: auth };
  Object.assign(f.ownership, { enabled: true, qualified: true });
  f.decision.entries = [auth.serviceId];
  const before = structuredClone(auth), admitted = await sale.context(f.request);
  assert.equal(admitted.authData.serviceId, auth.serviceId);
  assert.equal(Object.hasOwn(admitted.authData, "principalId"), false);
  assert.deepEqual(admitted.authData, before); assert.deepEqual(auth, before);
  await sale.recheckAuthority(admitted);
  for (const change of [{ principalId: "unapproved" }, { principalId: null }, { principalType: "human" },
    { tokenType: "access" }, { serviceId: "foreign" }, { modules: [] }, { runtimeInstanceId: "stale" },
    { runtimeScope: { ...auth.runtimeScope, assignmentCode: undefined } }, { permissions: [] }, { isSystem: true }]) {
    const altered = { ...auth, ...change };
    await assert.rejects(sale.context({ ...f.request, authData: altered,
      privateRequest: { ...f.request.privateRequest, authData: altered } }));
  }
  await assert.rejects(sale.context({ ...f.request, privateRequest: undefined }), /authority/);
  await assert.rejects(sale.context({ ...f.request, privateRequest: { ...f.request.privateRequest, authData: structuredClone(auth) } }), /authority/);
  SERVICE.DefaultLoggerService.hasPrivateCaptureProtection = () => false;
  await assert.rejects(sale.context(f.request), /authority/);
  SERVICE.DefaultLoggerService.hasPrivateCaptureProtection = request => request === f.request.privateRequest;
  auth.serviceId = "changed";
  await assert.rejects(sale.recheckAuthority(admitted), /authority changed/);
});
test("digital evidence retains service-only authority without a legacy reversal route; generic staff refunds remain Order-owned", () => {
  const route = routers.eWaste.internalDigitalSale.internalDigitalSaleInvoke;
  assert.equal(route.key, "/internal/digital-sales/:phase");
  assert.equal(route.secured, true);
  assert.deepEqual(route.authTokenTypes, ["service"]);
  assert.deepEqual(route.accessGroups, ["serviceAccountUserGroup"]);
  assert.equal(route.permission, "waste.asset.sale.transfer");
  assert.equal(route.apiExposure, "wasteInternal");
  assert.equal(routers.eWaste.internalOrderReversal, undefined);
  assert.equal(orderRoutes.order.disputes.refundPreview.permission, "commerce.dispute.review");
  assert.equal(orderRoutes.order.disputes.refundExecute.permission, "commerce.refund.execute");
  assert.deepEqual(orderRoutes.order.disputes.refundExecute.authTokenTypes, ["access"]);
});
test("all original-sale refund phases preserve router-derived authority and cannot select legacy adapters", async t => {
  fixture(t);
  const calls = [];
  SERVICE.DefaultEWasteDigitalSaleService = { invoke: async (input, phase) => { calls.push({ input, phase }); return {}; } };
  for (const phase of ["refund-preview", "refund-prepare", "refund-settle", "refund-complete"])
    await controller.invoke({ tenant: "signed_tenant", authData: { principalId: "signed_service" }, requestId: "original_correlation",
      httpRequest: { params: { phase }, body: { tenant: "body_tenant", authData: { principalId: "body_actor" }, qualified: true } } });
  assert.equal(calls.length, 4);
  assert.ok(calls.every(({ input }) => input.tenant === "signed_tenant" && input.authData.principalId === "signed_service"));
  await assert.rejects(controller.invoke({ httpRequest: { params: { phase: "legacy-refund" } } }), /Unsupported/);
  assert.equal(calls.length, 4);
});

test("adopted application Store qualification narrows signed sale authority and rechecks revocation", async t => {
  const f = fixture(t);
  f.decision.entries = [f.request.authData.principalId];
  const binding = { storeCode: "active-store", digitalOwnership: { enabled: true, qualified: true } };
  SERVICE.DefaultEWasteMarketplaceService.readBinding = async () => binding;
  const request = { ...f.request, payload: { storeCode: "active-store" } };
  const context = await sale.context(request);
  await assert.rejects(sale.context({ ...request, payload: { storeCode: "foreign-store" } }), /authority/);
  binding.digitalOwnership.qualified = false;
  await assert.rejects(sale.recheckAuthority(context), /authority changed/);
  await assert.rejects(sale.context(request), /authority/);
});

test('canonical evidence paths match their real protected capability router declarations', () => {
  const loyaltyRoutes = require('../../../../../../nodics.loyalty/modules/loyaltyApi/src/router/routers').loyaltyApi.internal;
  const wasteRoutes = require('../../../../../../nodics.waste/modules/wasteApi/src/router/routers').wasteApi.internal;
  const commerceRoutes = require('../../../../../../nodics.commerce/modules/digitalCommerce/modules/digitalCore/src/router/routers').digitalCore.ownershipEvidence;
  const profileEvidenceRoute = require('../../../../../../nodics.platform/modules/profile/src/router/routers').profile.references.customerEvidence;
  const wasteEvidenceRoute = require('../src/router/routers').eWaste.internalDigitalSale.internalDigitalSaleInvoke;
  assert.equal(loyaltyRoutes.wallet.key, '/wallets/:walletCode');
  assert.equal(loyaltyRoutes.wallet.method, 'GET');
  assert.equal(loyaltyRoutes.wallet.secured, true);
  assert.ok(loyaltyRoutes.wallet.authTokenTypes.includes('access'));
  assert.equal(loyaltyRoutes.wallet.permission, 'loyalty.wallet.read');
  assert.equal(loyaltyRoutes.ownerWalletProjection.method, 'POST');
  assert.deepEqual(loyaltyRoutes.ownerWalletProjection.authTokenTypes, ['service']);
  assert.equal(wasteRoutes.inspectInstalledData.key, '/waste/installed-data/inspect');
  assert.equal(wasteRoutes.inspectInstalledData.method, 'POST');
  assert.equal(wasteRoutes.inspectInstalledData.secured, true);
  assert.deepEqual(wasteRoutes.inspectInstalledData.accessGroups, ['adminGroup']);
  assert.equal(wasteRoutes.inspectInstalledData.permission, 'waste.audit.read');
  assert.equal(commerceRoutes.queryOwnershipEvidence.key, '/internal/ownership/evidence/query');
  assert.equal(commerceRoutes.queryOwnershipEvidence.permission, 'commerce.digital.own.read');
  assert.deepEqual(commerceRoutes.queryOwnershipEvidence.authTokenTypes, ['service']);
  assert.equal(loyaltyRoutes.walletEvidence.key, '/wallet-evidence');
  assert.equal(loyaltyRoutes.ledgerEvidence.key, '/reward-ledger-evidence');
  assert.equal(profileEvidenceRoute.key, '/internal/customer-evidence');
  assert.equal(profileEvidenceRoute.permission, 'profile.customer.reference.read');
  assert.equal(profileEvidenceRoute.requestPrivacy.sensitive, true);
  assert.equal(wasteEvidenceRoute.key, '/internal/digital-sales/:phase');
  assert.equal(wasteEvidenceRoute.permission, 'waste.asset.sale.transfer');
  assert.equal(wasteEvidenceRoute.requestPrivacy.sensitive, true);
});
