/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics. Copyright (c) 2026. Governed by the root LICENSE. */
"use strict";
require("./../../loyaltyWallet/test/helpers/runtimeEnums.js")();
/**
 * @module loyaltyApi/test/loyaltyReadEvidence
 * @description Source-only owner-generated evidence and original groupless runtime-context tests. No JWT
 *   issuance, native provider or live acceptance claim.
 * @layer test
 * @owner loyaltyApi
 * @override Extend the loyaltyApi test fixtures and expectations when this owner contract changes.
 */
const test = require("node:test"), assert = require("node:assert/strict");
const evidence = require("../../loyaltyWallet/src/service/defaultLoyaltyReadEvidenceService");
const operations = require("../../loyaltyWallet/src/service/defaultLoyaltyRewardOperationService");
const runtime = require("../../../../nodics.foundation/modules/nAuth/src/service/identity/defaultServiceTokenService");
const security = require("../../../../nodics.foundation/modules/nRouter/src/service/request/defaultSecuredRequestPipelineService");
const routes = require("../src/router/routers").loyaltyApi.internal;
const facade = require("../src/facade/defaultLoyaltyInternalFacade");
const controller = require("../src/controller/defaultLoyaltyInternalController");
function fixture(t) {
  const previous = Object.fromEntries(["SERVICE", "CONFIG", "CLASSES", "FACADE", "NODICS"].map(key => [key, global[key]]));
  t.after(() => { for (const [key, value] of Object.entries(previous)) if (value === undefined) delete global[key]; else global[key] = value; });
  global.CLASSES = { NodicsError: class extends Error { constructor(code, message) { super(message); this.code = code; } } };
  const authData = { tokenType: "service", principalType: "service", serviceId: "runtime", principalId: "runtime", tenant: "tenant",
    entCode: "enterprise", runtimeInstanceId: "instance", runtimeScope: { projectCode: "project", environmentCode: "local",
      serverCode: "waste", instanceCode: "instance", assignmentCode: "grant" }, modules: ["loyaltyApi"], permissions: ["loyalty.wallet.read"], userGroups: [], groups: [] };
  const p = { ownerType: "CUSTOMER", ownerCode: "customer", programCode: "program", rewardTypeCode: "points" };
  const record = value => ({ tenant: "tenant", active: true, revision: 1, ...value });
  const rows = {
    DefaultLoyaltyProgramService: [record({ code: 'program', status: 'ACTIVE', spendEnabled: true, defaultRewardTypeCode: 'points' })],
    DefaultLoyaltyRewardTypeService: [record({ code: 'points', status: 'ACTIVE', precision: 3 })],
    DefaultLoyaltyWalletService: [record({ code: "wallet", ownerType: "CUSTOMER", ownerCode: "customer", status: "OPEN", metadata: { private: true } })],
    DefaultLoyaltyWalletRewardBalanceService: [record({ code: "balance", walletCode: "wallet", programCode: "program", rewardTypeCode: "points", available: "118.00", reserved: "0.00" })],
    DefaultRewardLedgerEntryService: [record({ code: "capture", walletCode: "wallet", programCode: "program", rewardTypeCode: "points",
      entryType: "CAPTURE", amount: "16.00", sourceType: "PAYMENT", sourceCode: "order", targetType: "ORDER", targetCode: "order",
      reservationCode: "reservation", redemptionCode: "redemption", idempotencyKey: "checkout:payment:capture" }),
    record({ code: "refund", walletCode: "wallet", programCode: "program", rewardTypeCode: "points", entryType: "REVERSE", amount: "16.00",
      sourceType: "PAYMENT", sourceCode: "order", reversalOfEntryCode: "capture", idempotencyKey: "original-refund" })],
    DefaultRewardReservationService: [record({ code: "reservation", walletCode: "wallet", programCode: "program", rewardTypeCode: "points",
      amount: "16.00", status: "CAPTURED", sourceType: "PAYMENT", sourceCode: "order", targetType: "ORDER", targetCode: "order",
      ledgerEntryCodes: ["reserve", "capture"], idempotencyKey: "checkout:payment:authorize", correlationId: "checkout" })],
    DefaultRewardRedemptionService: [record({ code: "redemption", walletCode: "wallet", programCode: "program", rewardTypeCode: "points",
      amount: "16.00", status: "CAPTURED", targetType: "ORDER", targetCode: "order", reservationCode: "reservation",
      captureLedgerEntryCode: "capture", idempotencyKey: "checkout:payment:capture", correlationId: "checkout" })],
  };
  const reads = [], state = { truncate: false, foreign: false };
  global.NODICS = { isModuleActive: name => name === "loyaltyWallet", getSelectedEnvironmentName: () => "local" };
  global.CONFIG = { get: key => key === "runtimeRole" ? { code: "COHOST", publication: "OPERATIONAL" } : key === "authSecurity" ? { internalToken: { runtimeAccessGroups: ["serviceAccountUserGroup"] } } : undefined };
  global.SERVICE = { DefaultModuleService: require("../../../../nodics.foundation/modules/nService/src/service/module/defaultModuleService.js"), DefaultLoyaltyAmountService: require("../../loyaltyCore/src/service/defaultLoyaltyAmountService"), DefaultServiceTokenService: runtime, DefaultLoyaltyRewardOperationService: operations, DefaultLoyaltyReadEvidenceService: evidence,
    DefaultRuntimeReceiverApprovalService: {
      open: async (_request, ownerName, scopeCode) => {
        assert.equal(ownerName, "loyaltyWallet"); assert.equal(scopeCode, "readEvidence");
        return { entries: structuredClone(state.approvedEntries ?? CONFIG.get("loyalty")?.api?.readEvidence?.callers ?? []) };
      },
      assertCurrent: async proof => {
        if (state.approvalRevoked) throw new Error("Exact authorized Loyalty evidence is unavailable");
        assert.deepEqual(proof.entries, state.approvedEntries ?? CONFIG.get("loyalty")?.api?.readEvidence?.callers ?? []);
      },
    },
    DefaultLoggerService: { hasPrivateCaptureProtection: () => true } };
  global.FACADE = { DefaultLoyaltyInternalFacade: facade };
  for (const name of Object.keys(rows)) SERVICE[name] = {
    get: async input => {
      reads.push({ name, input });
      assert.equal(input.tenant, "tenant"); assert.equal(input.authData.principalId, "loyaltyRewardOperationService");
      assert.equal(input.options.recursive, false); assert.equal(input.options.skipItemCache, true);
      assert.equal(input.searchOptions.pageSize, 2); assert.equal(input.searchOptions.pageNumber, 1);
      const selected = structuredClone(rows[name].filter(row => Object.entries(input.query).every(([key, value]) => row[key] === value)));
      if (state.foreign && selected[0]) selected[0].tenant = "foreign";
      return { code: "SUC_GET", result: selected, ...(state.omitCount ? {} : { count: state.truncate ? 20 : selected.length }) };
    },
    save: () => assert.fail("Read evidence must not save"), update: () => assert.fail("Read evidence must not update"),
  };
  return { authData, p, rows, reads, state, request: payload => ({ tenant: "tenant", authData, payload }) };
}
test("original groupless runtime receives one existing wallet/balance through the established owner storage context without credential mutation", async t => {
  const f = fixture(t), before = structuredClone(f.authData);
  Object.freeze(f.authData.userGroups); Object.freeze(f.authData.groups); Object.freeze(f.authData);
  const result = await evidence.walletEvidence(f.request({ ...f.p, walletCode: "wallet" }));
  assert.equal(result.balance.available, "118.00"); assert.equal(result.wallet.ownerCode, "customer");
  assert.equal(result.wallet.metadata, undefined); assert.deepEqual(f.authData, before);
  f.rows.DefaultLoyaltyWalletRewardBalanceService = [];
  assert.equal((await evidence.walletEvidence(f.request({ ...f.p, walletCode: "wallet" }))).balance, null);
});
test('exact reward-unit evidence derives precision from active canonical records without reading or creating a wallet', async t => {
  const f = fixture(t), auth = structuredClone(f.authData), before = structuredClone(f.rows);
  f.rows.DefaultLoyaltyWalletService = [];
  let cache;
  const result = await controller.rewardUnitEvidence({ tenant: 'tenant', authData: f.authData,
    httpRequest: { body: { programCode: 'program', rewardTypeCode: 'points' } },
    httpResponse: { setHeader: (name, value) => { assert.equal(name, 'Cache-Control'); cache = value; } } });
  assert.deepEqual(result.data, { contractVersion: 1, tenant: 'tenant', enterpriseCode: 'enterprise', programCode: 'program',
    rewardTypeCode: 'points', scale: 3, programRevision: 1, rewardTypeRevision: 1 });
  assert.equal(cache, 'no-store'); assert.deepEqual(f.authData, auth);
  assert.deepEqual(f.reads.map(r => r.name), ['DefaultLoyaltyProgramService', 'DefaultLoyaltyRewardTypeService',
    'DefaultLoyaltyProgramService', 'DefaultLoyaltyRewardTypeService']);
  assert.deepEqual(f.rows.DefaultLoyaltyProgramService, before.DefaultLoyaltyProgramService);
  assert.equal(routes.rewardUnitEvidence.key, '/reward-unit-evidence');
  assert.deepEqual(routes.rewardUnitEvidence.authTokenTypes, ['service']);
  assert.equal(routes.rewardUnitEvidence.permission, 'loyalty.wallet.read');
});
test('reward-unit evidence refuses missing precision, inactive program/type, invalid windows and incomplete provider counts', async t => {
  for (const change of [f => { delete f.rows.DefaultLoyaltyRewardTypeService[0].precision; },
    f => { f.rows.DefaultLoyaltyRewardTypeService[0].precision = 9; },
    f => { f.rows.DefaultLoyaltyRewardTypeService[0].active = false; },
    f => { f.rows.DefaultLoyaltyProgramService[0].spendEnabled = false; },
    f => { f.rows.DefaultLoyaltyProgramService[0].status = 'PAUSED'; },
    f => { f.rows.DefaultLoyaltyProgramService[0].startsAt = '2999-01-01'; },
    f => { f.rows.DefaultLoyaltyProgramService[0].endsAt = '2000-01-01'; },
    f => { f.rows.DefaultLoyaltyProgramService[0].endsAt = 'invalid'; },
    f => { f.state.omitCount = true; }, f => { f.state.truncate = true; }, f => { f.state.foreign = true; }]) {
    const f = fixture(t); change(f);
    await assert.rejects(evidence.rewardUnitEvidence(f.request({ programCode: 'program', rewardTypeCode: 'points' })));
  }
});
test('reward-unit evidence refuses foreign selectors, changed precision and runtime identity drift', async t => {
  const f = fixture(t), payload = { programCode: 'program', rewardTypeCode: 'points' };
  for (const p of [{ ...payload, scale: 2 }, { ...payload, ownerCode: 'customer' }, { ...payload, programCode: { $ne: null } }])
    await assert.rejects(evidence.rewardUnitEvidence(f.request(p)), /unavailable/);
  assert.equal(f.reads.length, 0);
  const get = SERVICE.DefaultLoyaltyRewardTypeService.get; let first = true;
  SERVICE.DefaultLoyaltyRewardTypeService.get = async input => { const value = await get(input);
    if (first) { first = false; f.rows.DefaultLoyaltyRewardTypeService[0].precision = 4; } return value; };
  await assert.rejects(evidence.rewardUnitEvidence(f.request(payload)), /unavailable/);
  SERVICE.DefaultLoyaltyRewardTypeService.get = async input => { const value = await get(input); f.authData.permissions = []; return value; };
  await assert.rejects(evidence.rewardUnitEvidence(f.request(payload)), /unavailable/);
});
test("tenant-scoped generated reads project runtime tenant onto canonical rows without persisting it", async t => {
  const f = fixture(t);
  const schemas = require("../../loyaltyWallet/src/schemas/schemas").loyaltyWallet;
  const baseSchemas = require("../../../../nodics.foundation/modules/nDatabase/database/src/schemas/schemas").default;
  for (const schema of [schemas.loyaltyWallet, schemas.loyaltyWalletRewardBalance, baseSchemas.base, baseSchemas.super])
    assert.equal(schema.definition.tenant, undefined);
  for (const rows of Object.values(f.rows)) for (const row of rows) delete row.tenant;
  const before = structuredClone(f.rows), auth = structuredClone(f.authData);
  const wallet = await evidence.walletEvidence(f.request({ ...f.p, walletCode: "wallet" }));
  assert.equal(wallet.tenant, "tenant"); assert.equal(wallet.wallet.tenant, "tenant"); assert.equal(wallet.balance.tenant, "tenant");
  const ledger = await evidence.ledgerEvidence(f.request({ ...f.p, entryCode: "capture", sourceType: "PAYMENT", sourceCode: "order" }));
  assert.equal(ledger.wallet.tenant, "tenant"); assert.equal(ledger.entries[0].tenant, "tenant");
  assert.deepEqual(f.rows, before); assert.deepEqual(f.authData, auth);
});
test("optional walletCode resolves one existing exact CUSTOMER owner without opening or deriving a wallet", async t => {
  const f = fixture(t);
  for (const rows of Object.values(f.rows)) for (const row of rows) delete row.tenant;
  const before = structuredClone(f.rows), auth = structuredClone(f.authData);
  SERVICE.DefaultLoyaltyWalletOperationService = { open: () => assert.fail("No wallet opening"), projection: () => assert.fail("No wallet projection") };
  const result = await evidence.walletEvidence(f.request(f.p));
  assert.equal(result.wallet.code, "wallet"); assert.equal(result.wallet.tenant, "tenant");
  assert.equal(result.ownerType, "CUSTOMER"); assert.equal(result.ownerCode, "customer");
  assert.equal(result.programCode, "program"); assert.equal(result.rewardTypeCode, "points");
  assert.deepEqual(f.reads[0].input.query, { ownerType: "CUSTOMER", ownerCode: "customer" });
  assert.deepEqual(f.reads[1].input.query, { walletCode: "wallet", programCode: "program", rewardTypeCode: "points" });
  assert.deepEqual(f.rows, before); assert.deepEqual(f.authData, auth);
  f.rows.DefaultLoyaltyWalletRewardBalanceService = [];
  const missing = await evidence.walletEvidence(f.request(f.p));
  assert.equal(missing.balance, null); assert.equal(missing.programCode, "program");
});
test("exact owner lookup rejects missing, ambiguous, foreign, inactive or closed wallets without creating records", async t => {
  for (const change of [f => { f.rows.DefaultLoyaltyWalletService = []; },
    f => { f.rows.DefaultLoyaltyWalletService.push({ ...f.rows.DefaultLoyaltyWalletService[0], code: "second" }); },
    f => { f.rows.DefaultLoyaltyWalletService[0].ownerCode = "foreign"; },
    f => { f.rows.DefaultLoyaltyWalletService[0].ownerType = "EMPLOYEE"; },
    f => { f.rows.DefaultLoyaltyWalletService[0].status = "CLOSED"; },
    f => { f.rows.DefaultLoyaltyWalletService[0].active = false; },
    f => { f.rows.DefaultLoyaltyWalletService[0].tenant = "foreign"; }]) {
    const f = fixture(t); change(f); const before = structuredClone(f.rows);
    await assert.rejects(evidence.walletEvidence(f.request(f.p)), /unavailable/);
    assert.deepEqual(f.rows, before);
  }
});
test("optional exact owner selection does not accept a general query or malformed explicit walletCode", async t => {
  const f = fixture(t);
  for (const payload of [{ ...f.p, walletCode: undefined }, { ...f.p, walletCode: null }, { ...f.p, walletCode: "" },
    { ...f.p, query: {} }, { ...f.p, ownerType: "EMPLOYEE" }, { ...f.p, ownerCode: ["customer"] },
    { ownerType: "CUSTOMER", ownerCode: "customer", rewardTypeCode: "points" },
    { ownerType: "CUSTOMER", ownerCode: "customer", programCode: "program" }]) {
    await assert.rejects(evidence.walletEvidence(f.request(payload)), /unavailable/); assert.equal(f.reads.length, 0);
  }
  assert.equal((await evidence.walletEvidence(f.request({ ...f.p, walletCode: "wallet" }))).wallet.code, "wallet");
  await assert.rejects(evidence.walletEvidence(f.request({ ...f.p, walletCode: "missing" })), /unavailable/);
});
test("optional wallet owner selection cannot substitute for a missing original ledger wallet", async t => {
  for (const walletCode of [undefined, null, "", ["wallet"]]) {
    const f = fixture(t); f.rows.DefaultRewardLedgerEntryService[0].walletCode = walletCode;
    await assert.rejects(evidence.ledgerEvidence(f.request({ ...f.p, entryCode: "capture", sourceType: "PAYMENT", sourceCode: "order" })), /unavailable/);
    assert.equal(f.reads.some(read => read.name === "DefaultLoyaltyWalletService" && !Object.hasOwn(read.input.query, "code")), false);
  }
});
test("protected reads accept only the actual generated first-page normalization", async t => {
  const initializer = require("../../../../nodics.foundation/modules/nDatabase/database/src/service/procs/get/defaultModelsGetInitializerService");
  for (const drift of [null, { limit: 3 }, { skip: 1 }, { snapshot: true }, { projection: { code: 1 } }]) {
    const f = fixture(t);
    for (const name of Object.keys(f.rows)) {
      const get = SERVICE[name].get;
      SERVICE[name].get = async request => {
        const result = await get(request);
        initializer.buildOptions.call({ LOG: { debug() {} } }, request, {}, { nextSuccess() {}, error(_r, _s, error) { throw error; } });
        if (drift) Object.assign(request.searchOptions, drift);
        return result;
      };
    }
    if (drift) await assert.rejects(evidence.walletEvidence(f.request(f.p)), /unavailable/);
    else {
      assert.equal((await evidence.walletEvidence(f.request(f.p))).wallet.code, "wallet");
      assert.equal((await evidence.walletEvidence(f.request({ ...f.p, walletCode: "wallet" }))).wallet.code, "wallet");
      assert.equal((await evidence.ledgerEvidence(f.request({ ...f.p, entryCode: "capture", sourceType: "PAYMENT", sourceCode: "order" }))).entries[0].code, "capture");
      assert(f.reads.every(read => read.input.searchOptions.limit === 2 && read.input.searchOptions.skip === 0));
    }
  }
});
test("owner lookup retains original business grant and rejects selector/storage drift across awaits", async t => {
  for (const change of [(f, request) => { request.tenant = "foreign"; },
    (_f, _request, generated) => { generated.query.ownerCode = "foreign"; },
    (_f, _request, generated) => { generated.authData.tenant = "foreign"; },
    (f, request) => { request.payload.programCode = "foreign"; },
    (_f, _request, generated) => { generated.options.skipItemCache = false; },
    (_f, _request, generated) => { generated.searchOptions.pageSize = 100; },
    (_f, request) => { request.query = { ownerCode: "foreign" }; },
    (_f, request) => { request.tenantCode = "foreign"; },
    () => { SERVICE.DefaultLoggerService.hasPrivateCaptureProtection = () => false; },
    f => { f.authData.permissions = []; }, f => { f.policy.callers = []; }]) {
    const f = fixture(t), originalGet = CONFIG.get;
    f.policy = { callers: [{ tenant: "tenant", principalEnterpriseCode: "enterprise", enterpriseCode: "business",
      serviceId: "runtime", ...f.authData.runtimeScope }] };
    global.CONFIG = { get: key => key === "loyalty" ? { api: { readEvidence: f.policy } } : key === "runtimeRole" ? { code: "COHOST", publication: "OPERATIONAL" } : originalGet(key) };
    global.NODICS = { getSelectedEnvironmentName: () => "local" };
    const request = f.request({ ...f.p, enterpriseCode: "business" }), get = SERVICE.DefaultLoyaltyWalletService.get;
    SERVICE.DefaultLoyaltyWalletService.get = async generated => { const result = await get(generated); change(f, request, generated); return result; };
    await assert.rejects(evidence.walletEvidence(request), /unavailable/);
  }
});
test("generated read tenant drift refuses even when returned domain rows carry no tenant field", async t => {
  const f = fixture(t), get = SERVICE.DefaultLoyaltyWalletService.get;
  delete f.rows.DefaultLoyaltyWalletService[0].tenant;
  SERVICE.DefaultLoyaltyWalletService.get = async request => {
    const result = await get(request); request.tenant = "foreign"; return result;
  };
  await assert.rejects(evidence.walletEvidence(f.request({ ...f.p, walletCode: "wallet" })), /unavailable/);
});
test("canonical route and controller admit the original groupless principal without assigning token groups", async t => {
  const f = fixture(t);
  for (const route of [routes.walletEvidence, routes.ledgerEvidence, routes.reservationEvidence, routes.redemptionEvidence]) {
    assert.equal(route.secured, true); assert.deepEqual(route.authTokenTypes, ["service"]);
    assert.equal(route.permission, "loyalty.wallet.read"); assert.equal(route.cache.enabled, false);
    assert.equal(route.requestPrivacy.sensitive, true);
    assert.equal(security.hasAccessGroup({ authData: f.authData, router: route }), true);
    assert.equal(security.hasAcceptedTokenType({ authData: f.authData, router: route }), true);
  }
  const result = await controller.walletEvidence({ tenant: "tenant", authData: f.authData,
    httpRequest: { body: { ...f.p, walletCode: "wallet" } } });
  assert.equal(result.data.balance.available, "118.00"); assert.deepEqual(f.authData.userGroups, []);
});
test("exact reservation and redemption evidence independently bind captured records to the typed wallet owner", async t => {
  const f = fixture(t), before = structuredClone(f.rows), auth = structuredClone(f.authData);
  const reservation = await controller.reservationEvidence({ tenant: "tenant", authData: f.authData,
    httpRequest: { body: { ...f.p, reservationCode: "reservation" } } });
  assert.equal(reservation.data.reservation.status, "CAPTURED");
  assert.equal(reservation.data.reservation.walletCode, "wallet");
  assert.equal(reservation.data.reservation.targetCode, "order");
  const redemption = await controller.redemptionEvidence({ tenant: "tenant", authData: f.authData,
    httpRequest: { body: { ...f.p, redemptionCode: "redemption" } } });
  assert.equal(redemption.data.redemption.status, "CAPTURED");
  assert.equal(redemption.data.redemption.reservationCode, "reservation");
  assert.equal(redemption.data.redemption.captureLedgerEntryCode, "capture");
  assert.equal(routes.reservationEvidence.key, "/reward-reservation-evidence");
  assert.equal(routes.redemptionEvidence.key, "/reward-redemption-evidence");
  assert.deepEqual(f.rows, before); assert.deepEqual(f.authData, auth);
});
test("reservation and redemption evidence refuse foreign owners, malformed selectors, ambiguity and lifecycle read drift", async t => {
  for (const kind of ["reservation", "redemption"]) {
    const codeField = kind + "Code", serviceName = kind === "reservation" ? "DefaultRewardReservationService" : "DefaultRewardRedemptionService";
    const method = evidence[kind + "Evidence"];
    for (const mutate of [
      f => { f.rows[serviceName][0].walletCode = "missing"; },
      f => { f.rows[serviceName].push({ ...f.rows[serviceName][0], code: f.rows[serviceName][0].code }); },
      f => { f.rows.DefaultLoyaltyWalletService[0].ownerCode = "foreign"; },
      f => { f.rows[serviceName][0].active = false; },
    ]) {
      const f = fixture(t); mutate(f);
      await assert.rejects(method.call(evidence, f.request({ ...f.p, [codeField]: kind })), /unavailable/);
    }
    const f = fixture(t);
    for (const payload of [{ ...f.p, [codeField]: { $ne: null } }, { ...f.p, [codeField]: kind, walletCode: "wallet" },
      { ...f.p, [codeField]: kind, ownerType: "EMPLOYEE" }]) {
      await assert.rejects(method.call(evidence, f.request(payload)), /unavailable/);
      assert.equal(f.reads.length, 0);
    }
    const request = f.request({ ...f.p, [codeField]: kind }), get = SERVICE[serviceName].get;
    SERVICE[serviceName].get = async input => { const result = await get(input); request.payload.ownerCode = "foreign"; return result; };
    await assert.rejects(method.call(evidence, request), /unavailable/);
  }
});
test("exact original Order capture and its exact source-scoped reversal retain native identities, with no ledger history enumeration", async t => {
  const f = fixture(t), source = { ...f.p, sourceType: "PAYMENT", sourceCode: "order" };
  assert.equal((await evidence.ledgerEvidence(f.request({ ...source, entryCode: "capture" }))).entries[0].code, "capture");
  assert.equal((await evidence.ledgerEvidence(f.request({ ...source, reversalOfEntryCode: "capture" }))).entries[0].code, "refund");
  f.rows.DefaultRewardLedgerEntryService.pop();
  assert.deepEqual((await evidence.ledgerEvidence(f.request({ ...source, reversalOfEntryCode: "capture" }))).entries, []);
});
test("wrong tenant, enterprise aliases, runtime instance, module, token and permission refuse before generated reads", async t => {
  const f = fixture(t);
  for (const change of [{ tenant: "foreign" }, { entCode: "foreign", enterpriseCode: "enterprise" }, { runtimeInstanceId: "other" },
    { modules: [] }, { tokenType: "access" }, { principalType: "customer" }, { permissions: [] }, { runtimeScope: {} }]) {
    await assert.rejects(evidence.walletEvidence({ ...f.request({ ...f.p, walletCode: "wallet" }), authData: { ...f.authData, ...change } }));
    assert.equal(f.reads.length, 0);
  }
  await assert.rejects(evidence.walletEvidence({ ...f.request({ ...f.p, walletCode: "wallet" }), enterpriseCode: "foreign" }));
  assert.equal(f.reads.length, 0);
});
test("query operators, body scope, provider overrides, array selectors and ambiguous selectors refuse before reads", async t => {
  const f = fixture(t), payload = { ...f.p, entryCode: "capture", sourceType: "PAYMENT", sourceCode: "order" };
  for (const extra of [{ query: {} }, { tenant: "foreign" }, { ownerCode: { $ne: null } }, { sourceCode: ["order"] },
    { reversalOfEntryCode: "capture" }, { serviceName: "DefaultCustomerService" }]) {
    await assert.rejects(evidence.ledgerEvidence(f.request({ ...payload, ...extra })));
    assert.equal(f.reads.length, 0);
  }
});
test("foreign customer, program, reward type, Order source or suspended wallet never discloses entries", async t => {
  const f = fixture(t), payload = { ...f.p, entryCode: "capture", sourceType: "PAYMENT", sourceCode: "order" };
  for (const extra of [{ ownerCode: "foreign" }, { ownerType: "ENTERPRISE" }, { programCode: "foreign" }, { rewardTypeCode: "foreign" }, { sourceCode: "foreign-order" }])
    await assert.rejects(evidence.ledgerEvidence(f.request({ ...payload, ...extra })), /unavailable/);
  f.rows.DefaultLoyaltyWalletService[0].status = "SUSPENDED";
  await assert.rejects(evidence.ledgerEvidence(f.request(payload)), /unavailable/);
});
test("duplicate, truncated and cross-tenant provider rows cannot qualify exact evidence", async t => {
  const f = fixture(t), payload = { ...f.p, walletCode: "wallet" };
  f.rows.DefaultLoyaltyWalletService.push(structuredClone(f.rows.DefaultLoyaltyWalletService[0]));
  await assert.rejects(evidence.walletEvidence(f.request(payload)), /unavailable/);
  f.rows.DefaultLoyaltyWalletService.pop(); f.state.truncate = true;
  await assert.rejects(evidence.walletEvidence(f.request(payload)), /unavailable/);
  f.state.truncate = false; f.state.foreign = true;
  await assert.rejects(evidence.walletEvidence(f.request(payload)), /unavailable/);
});
test("foreign-order reversal and competing same-original reversals refuse rather than hide contradictory movements", async t => {
  const f = fixture(t), payload = { ...f.p, reversalOfEntryCode: "capture", sourceType: "PAYMENT", sourceCode: "order" };
  f.rows.DefaultRewardLedgerEntryService[1].sourceCode = "foreign-order";
  await assert.rejects(evidence.ledgerEvidence(f.request(payload)), /unavailable/);
  f.rows.DefaultRewardLedgerEntryService[1].sourceCode = "order";
  f.rows.DefaultRewardLedgerEntryService.push({ ...f.rows.DefaultRewardLedgerEntryService[1], code: "second-refund", sourceCode: "foreign-order" });
  await assert.rejects(evidence.ledgerEvidence(f.request(payload)), /unavailable/);
});
test("mid-read signed identity drift and copied unadmitted owner contexts refuse", async t => {
  const f = fixture(t), original = SERVICE.DefaultLoyaltyWalletService.get;
  SERVICE.DefaultLoyaltyWalletService.get = async request => { const value = await original(request); f.authData.entCode = "foreign"; return value; };
  await assert.rejects(evidence.walletEvidence(f.request({ ...f.p, walletCode: "wallet" })), /unavailable/);
  await assert.rejects(evidence.authorize(f.request(f.p)), /unavailable/);
  await assert.rejects(evidence.rows({ tenant: "tenant", authData: f.authData }, "DefaultLoyaltyWalletService", {}), /unavailable/);
});
test("effective read helpers dispatch through the selected owner while captured contexts expire outside the public call", async t => {
  const f = fixture(t), request = f.request({ ...f.p, walletCode: "wallet" });
  let context, projections = 0;
  const customized = { ...evidence,
    async authorize(input) { context = await evidence.authorize.call(this, input); return context; },
    project(record, fields) { projections++; return evidence.project.call(this, record, fields); }
  };
  const before = structuredClone(request);
  assert.equal((await customized.walletEvidence(request)).wallet.code, "wallet");
  assert.equal(projections, 2);
  assert.deepEqual(request, before);
  const count = f.reads.length;
  await assert.rejects(customized.rows(context, "DefaultLoyaltyWalletService", { code: "wallet" }), /unavailable/);
  await assert.rejects(customized.rows({ ...context }, "DefaultLoyaltyWalletService", { code: "wallet" }), /unavailable/);
  assert.equal(f.reads.length, count);
});
test("detached continuations cannot retain private invocation authority after the public read completes", async t => {
  const f = fixture(t), request = f.request({ ...f.p, walletCode: "wallet" });
  let resume, continuation;
  const gate = new Promise(resolve => { resume = resolve; });
  const customized = { ...evidence, async authorize(input) {
    const context = await evidence.authorize.call(this, input);
    continuation = gate.then(() => this.rows(context, "DefaultLoyaltyWalletService", { code: "wallet" }));
    return context;
  } };
  await customized.walletEvidence(request);
  const count = f.reads.length;
  resume();
  await assert.rejects(continuation, /unavailable/);
  assert.equal(f.reads.length, count);
});
test("wallet lifecycle comparisons use the effective enum while preserving the canonical wire key", async t => {
  const f = fixture(t), original = ENUMS.LoyaltyWalletStatus;
  let reads = 0;
  global.ENUMS.LoyaltyWalletStatus = { OPEN: { get key() { reads++; return original.OPEN.key; } } };
  t.after(() => { global.ENUMS.LoyaltyWalletStatus = original; });
  const result = await evidence.walletEvidence(f.request({ ...f.p, walletCode: "wallet" }));
  assert.equal(result.wallet.status, "OPEN");
  assert.ok(reads > 0);
});
test("provider errors remain content-free and cannot expose private rows or credentials", async t => {
  const f = fixture(t);
  SERVICE.DefaultLoyaltyWalletService.get = async () => { throw new Error("private customer and Bearer secret"); };
  await assert.rejects(evidence.walletEvidence(f.request({ ...f.p, walletCode: "wallet" })), error => {
    assert.equal(error.code, "ERR_LOYALTY_EVIDENCE_UNAVAILABLE");
    assert.equal(/private|Bearer|secret/.test(error.message), false); return true;
  });
});
test("unqualified private entry refuses before any provider read; a copied payload capture flag does not qualify it", async t => {
  const f = fixture(t); SERVICE.DefaultLoggerService.hasPrivateCaptureProtection = () => false;
  await assert.rejects(evidence.walletEvidence({ ...f.request({ ...f.p, walletCode: "wallet" }), privateCaptureQualified: true }), /unavailable/);
  assert.equal(f.reads.length, 0);
});

test("business enterprise evidence requires one exact deployment grant, preserves principal enterprise and rejects header-only delegation", async t => {
  const f = fixture(t), grant = { tenant: "tenant", principalEnterpriseCode: "enterprise", enterpriseCode: "business", serviceId: "runtime", ...f.authData.runtimeScope };
  for (const rows of Object.values(f.rows)) for (const row of rows) delete row.tenant;
  const policy = { callers: [grant] }, originalGet = CONFIG.get;
  global.CONFIG = { get: k => k === "loyalty" ? { api: { readEvidence: policy } } : k === "runtimeRole" ? { code: "COHOST", publication: "OPERATIONAL" } : originalGet(k) };
  global.NODICS = { getSelectedEnvironmentName: () => "local" };
  const request = { ...f.request({ ...f.p, enterpriseCode: "business", walletCode: "wallet" }),
    enterpriseCode: "enterprise", entCode: "enterprise", httpRequest: { headers: { "x-enterprise-code": "enterprise" } } }, original = structuredClone(f.authData);
  assert.equal((await evidence.walletEvidence(request)).enterpriseCode, "business"); assert.deepEqual(f.authData, original);
  f.state.approvedEntries = [];
  await assert.rejects(evidence.walletEvidence(request), /unavailable/);
  f.state.approvedEntries = [structuredClone(grant)];
  assert.equal((await evidence.walletEvidence(request)).enterpriseCode, "business");
  f.state.approvedEntries = undefined;
  for (const aliases of [{ enterpriseCode: "business" }, { entCode: "business" }, { httpRequest: { headers: { "x-enterprise-code": "business" } } }])
    await assert.rejects(evidence.walletEvidence({ ...request, ...aliases }));
  policy.callers.push(structuredClone(grant)); await assert.rejects(evidence.walletEvidence(request)); policy.callers.pop();
  grant.instanceCode = "other"; await assert.rejects(evidence.walletEvidence(request)); grant.instanceCode = "instance";
  await assert.rejects(evidence.walletEvidence({ ...f.request({ ...f.p, walletCode: "wallet" }), httpRequest: { headers: { "x-enterprise-code": "business" } } }));
  const get = SERVICE.DefaultLoyaltyWalletService.get;
  SERVICE.DefaultLoyaltyWalletService.get = async r => { const value = await get(r); f.state.approvalRevoked = true; return value; };
  await assert.rejects(evidence.walletEvidence(request));
});

test("exact earning evidence confirms source-scoped absence without creating a wallet or posting rewards", async t => {
  const f = fixture(t), before = structuredClone(f.rows), auth = structuredClone(f.authData);
  const payload = { ...f.p, sourceType: "WASTE_ASSET_SALE", sourceCode: "transfer", earningIdempotencyKey: "transfer:sale-proceeds" };
  const result = await evidence.ledgerEvidence(f.request(payload));
  assert.deepEqual(result.entries, []);
  assert.deepEqual(result.ledgerSelection, { entryType: "EARN", sourceType: "WASTE_ASSET_SALE", sourceCode: "transfer",
    idempotencyKey: "transfer:sale-proceeds", programCode: "program", rewardTypeCode: "points" });
  assert.deepEqual(f.reads[1].input.query, { walletCode: "wallet", programCode: "program", rewardTypeCode: "points",
    entryType: "EARN", sourceType: "WASTE_ASSET_SALE", sourceCode: "transfer" });
  assert.deepEqual(f.rows, before); assert.deepEqual(f.authData, auth);
  f.state.omitCount = true;
  await assert.rejects(evidence.ledgerEvidence(f.request(payload)), /unavailable/);
});

test("source-scoped earning reads expose the original earning but reject another key and ambiguous source rows", async t => {
  const f = fixture(t), payload = { ...f.p, sourceType: "WASTE_ASSET_SALE", sourceCode: "transfer", earningIdempotencyKey: "transfer:sale-proceeds" };
  const row = { ...f.rows.DefaultRewardLedgerEntryService[0], code: "earning", entryType: "EARN", sourceType: "WASTE_ASSET_SALE",
    sourceCode: "transfer", idempotencyKey: payload.earningIdempotencyKey };
  f.rows.DefaultRewardLedgerEntryService.push(row);
  assert.equal((await evidence.ledgerEvidence(f.request(payload))).entries[0].code, "earning");
  row.idempotencyKey = "other-key";
  await assert.rejects(evidence.ledgerEvidence(f.request(payload)), /unavailable/);
  row.idempotencyKey = payload.earningIdempotencyKey;
  f.rows.DefaultRewardLedgerEntryService.push({ ...row, code: "another" });
  await assert.rejects(evidence.ledgerEvidence(f.request(payload)), /unavailable/);
});

test("earning absence never accepts failed, truncated, foreign or drifting evidence", async t => {
  for (const change of [result => { delete result.count; }, result => { result.count = 1; },
    result => { result.count = "0"; }, result => { result.acknowledged = false; }, result => { result.code = "ERR_GET"; },
    result => { result.success = false; }, result => { result.error = true; }]) {
    const f = fixture(t), get = SERVICE.DefaultRewardLedgerEntryService.get;
    SERVICE.DefaultRewardLedgerEntryService.get = async input => { const result = await get(input); change(result); return result; };
    await assert.rejects(evidence.ledgerEvidence(f.request({ ...f.p, sourceType: "WASTE_ASSET_SALE", sourceCode: "transfer",
      earningIdempotencyKey: "transfer:sale-proceeds" })), /unavailable/);
  }
  const f = fixture(t), payload = { ...f.p, sourceType: "WASTE_ASSET_SALE", sourceCode: "transfer", earningIdempotencyKey: "transfer:sale-proceeds" };
  for (const extra of [{ entryCode: "capture" }, { reversalOfEntryCode: "capture" }, { query: {} }, { sourceCode: { $ne: null } }]) {
    await assert.rejects(evidence.ledgerEvidence(f.request({ ...payload, ...extra })), /unavailable/);
    assert.equal(f.reads.length, 0);
  }
  const request = f.request(payload), get = SERVICE.DefaultRewardLedgerEntryService.get;
  SERVICE.DefaultRewardLedgerEntryService.get = async input => { const result = await get(input); request.payload.sourceCode = "foreign"; return result; };
  await assert.rejects(evidence.ledgerEvidence(request), /unavailable/);
});

test("Enterprise exact wallet, capture, reversal and earning evidence never selects a same-code Customer", async t => {
  const f = fixture(t), customer = structuredClone(f.rows.DefaultLoyaltyWalletService[0]);
  f.rows.DefaultLoyaltyWalletService[0].ownerType = "ENTERPRISE";
  f.rows.DefaultLoyaltyWalletService.push({ ...customer, code: "customer-wallet" });
  const p = { ...f.p, ownerType: "ENTERPRISE" }, source = { ...p, sourceType: "PAYMENT", sourceCode: "order" };
  const before = structuredClone(f.rows), auth = structuredClone(f.authData);
  for (const walletCode of [undefined, "wallet"]) {
    const value = await evidence.walletEvidence(f.request({ ...p, ...(walletCode ? { walletCode } : {}) }));
    assert.equal(value.wallet.code, "wallet"); assert.equal(value.ownerType, "ENTERPRISE");
    assert.equal(value.ownerCode, "customer"); assert.equal(value.customerCode, undefined);
  }
  const capture = await controller.ledgerEvidence({ tenant: "tenant", authData: f.authData,
    httpRequest: { body: { ...source, entryCode: "capture" } } });
  assert.equal(capture.data.entries[0].code, "capture"); assert.equal(capture.data.wallet.ownerType, "ENTERPRISE");
  assert.equal((await evidence.ledgerEvidence(f.request({ ...source, reversalOfEntryCode: "capture" }))).entries[0].code, "refund");
  assert.deepEqual((await evidence.ledgerEvidence(f.request({ ...source, earningIdempotencyKey: "earning-key" }))).entries, []);
  await assert.rejects(evidence.ledgerEvidence(f.request({ ...source, ownerType: "CUSTOMER", entryCode: "capture" })), /unavailable/);
  await assert.rejects(evidence.walletEvidence(f.request({ ...p, walletCode: "customer-wallet" })), /unavailable/);
  assert.deepEqual(f.rows, before); assert.deepEqual(f.authData, auth);
});

test("typed evidence refuses fabricated customer aliases, incomplete owners and nonparticipant types before reads", async t => {
  const f = fixture(t);
  for (const payload of [{ customerCode: "customer", programCode: "program", rewardTypeCode: "points" },
    { ...f.p, customerCode: "customer" }, { ...f.p, ownerType: undefined }, { ...f.p, ownerCode: undefined },
    { ...f.p, ownerType: "enterprise" }, { ...f.p, ownerType: "SYSTEM" }, { ...f.p, ownerType: "EMPLOYEE" },
    { ...f.p, ownerType: ["ENTERPRISE"] }, { ...f.p, ownerCode: { $ne: null } }]) {
    await assert.rejects(evidence.walletEvidence(f.request(payload)), /unavailable/);
    await assert.rejects(evidence.ledgerEvidence(f.request({ ...payload, entryCode: "capture", sourceType: "PAYMENT", sourceCode: "order" })), /unavailable/);
    assert.equal(f.reads.length, 0);
  }
});

test("Enterprise exact ledger admission retains every original runtime grant coordinate and owner selector", async t => {
  const f = fixture(t), get = CONFIG.get;
  f.rows.DefaultLoyaltyWalletService[0].ownerType = "ENTERPRISE";
  const grant = { tenant: "tenant", principalEnterpriseCode: "enterprise", enterpriseCode: "business",
    serviceId: "runtime", ...f.authData.runtimeScope }, policy = { callers: [grant] };
  global.CONFIG = { get: key => key === "loyalty" ? { api: { readEvidence: policy } } : key === "runtimeRole" ? { code: "COHOST", publication: "OPERATIONAL" } : get(key) };
  global.NODICS = { getSelectedEnvironmentName: () => "local" };
  const request = f.request({ ...f.p, ownerType: "ENTERPRISE", enterpriseCode: "business", entryCode: "capture", sourceType: "PAYMENT", sourceCode: "order" });
  const original = structuredClone(f.authData);
  const value = await evidence.ledgerEvidence(request);
  assert.equal(value.enterpriseCode, "business"); assert.equal(value.ownerType, "ENTERPRISE");
  assert.deepEqual(f.authData, original);
  for (const key of Object.keys(grant)) {
    const saved = grant[key], count = f.reads.length; grant[key] = "foreign";
    await assert.rejects(evidence.ledgerEvidence(request), /unavailable/);
    assert.equal(f.reads.length, count); grant[key] = saved;
  }
  policy.callers.push(structuredClone(grant));
  await assert.rejects(evidence.ledgerEvidence(request), /unavailable/); policy.callers.pop();
  const read = SERVICE.DefaultRewardLedgerEntryService.get;
  SERVICE.DefaultRewardLedgerEntryService.get = async r => { const result = await read(r); request.payload.ownerType = "CUSTOMER"; return result; };
  await assert.rejects(evidence.ledgerEvidence(request), /unavailable/);
  assert.deepEqual(f.authData, original);
});


test("Wallet evidence refuses remote-only ownership even for the principal's own enterprise", async t => {
  const f = fixture(t), request = f.request({ ...f.p, walletCode: "wallet" });
  let remoteOnly = true;
  SERVICE.DefaultRouterService = { getModuleServerConfig: () => ({ getOptions: () => ({ remoteOnly }) }) };
  await assert.rejects(evidence.walletEvidence(request));
  assert.equal(f.reads.length, 0);
  remoteOnly = false;
  const read = SERVICE.DefaultLoyaltyWalletService.get;
  SERVICE.DefaultLoyaltyWalletService.get = async input => { const result = await read(input); remoteOnly = true; return result; };
  await assert.rejects(evidence.walletEvidence(request));
});

test("delegated Wallet evidence rechecks the original tenant policy after storage returns", async t => {
  const f = fixture(t);
  const Config = require("../../../../nodics.foundation/modules/nConfig/bin/config");
  const registry = new Config();
  const runtime = { runtimeRole: CONFIG.get("runtimeRole"), authSecurity: CONFIG.get("authSecurity") };
  const grant = { tenant: f.authData.tenant, principalEnterpriseCode: f.authData.entCode,
    enterpriseCode: "business", serviceId: f.authData.serviceId, ...f.authData.runtimeScope };
  const policy = { callers: [structuredClone(grant)] };
  registry.setProperties({ ...runtime, loyalty: { api: { readEvidence: { callers: [] } } } });
  registry.setProperties({ ...runtime, loyalty: { api: { readEvidence: policy } } }, f.authData.tenant);
  global.CONFIG = registry;
  f.state.approvedEntries = [grant];
  const request = f.request({ ...f.p, enterpriseCode: "business", walletCode: "wallet" });
  assert.equal((await evidence.walletEvidence(request)).enterpriseCode, "business");
  const get = SERVICE.DefaultLoyaltyWalletService.get;
  SERVICE.DefaultLoyaltyWalletService.get = async r => {
    const response = await get(r);
    policy.callers = [];
    return response;
  };
  await assert.rejects(evidence.walletEvidence(request), /unavailable/);
});

test("Wallet admits an exact adopted caller with the API defaults alone and still refuses subsequent revocation", async t => {
  const f = fixture(t);
  const defaults = require("../config/properties");
  assert.equal(defaults.loyalty, undefined);
  const original = CONFIG.get;
  CONFIG.get = (key, tenant) => key === "loyalty" ? defaults.loyalty : original(key, tenant);
  const grant = { tenant: f.authData.tenant, principalEnterpriseCode: f.authData.entCode,
    enterpriseCode: "business", serviceId: f.authData.serviceId, ...f.authData.runtimeScope };
  const request = f.request({ ...f.p, enterpriseCode: "business", walletCode: "wallet" });
  await assert.rejects(evidence.walletEvidence(request), /unavailable/);
  f.state.approvedEntries = [grant];
  assert.equal((await evidence.walletEvidence(request)).enterpriseCode, "business");
  f.state.approvalRevoked = true;
  await assert.rejects(evidence.walletEvidence(request), /unavailable/);
});
