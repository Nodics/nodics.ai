/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
"use strict";
require("./helpers/runtimeEnums.js")();
/**
 * @module loyaltyWallet/test/loyaltySampleCreditContribution
 * @description Verifies qualified nImport credit instructions, exact replay and transactional rollback with
 *   real Loyalty amount/posting logic.
 * @layer test
 * @owner loyaltyWallet
 * @override Extend the loyaltyWallet test fixtures and expectations when this owner contract changes.
 */
const test = require("node:test"), assert = require("node:assert/strict");
const owner = require("../src/service/defaultLoyaltySampleCreditContributionService");
const approvals = require("../src/service/defaultLoyaltySampleCreditApprovalService");
const operations = require("../src/service/defaultLoyaltyRewardOperationService");
let policy, request, payload, stores, writes, approvalWrites, token, failLedger, requireToken, database;
const source = { releaseCode: "example.app:localDemoCredit", version: "0.0.1", checksum: "a".repeat(64) };
const approvedBinding = { ...source, environmentCode: "exampleLocal", tenantCode: "tenant", enterpriseCode: "merchant",
  installer: "LOYALTY_SAMPLE_CREDITS", instructionCode: "demo-credit", approvalReference: "approved-demo-credit" };
const approvalRecord = (binding = approvedBinding) => ({ ...binding, code: approvals.codeFor(binding),
  active: true, status: "APPROVED", createdBy: "administrator", revision: 0 });
const clone = value => structuredClone(value);
const match = (row, query) => Object.entries(query).every(([key, value]) => row[key] === value);
function storage(name) {
  return {
    get: async r => {
      if (name === "approval") approvals.guardRead(r);
      if (requireToken) assert.equal(r.transactionContext, token);
      assert.equal(r.authData.tenant, "tenant");
      assert.equal(r.searchOptions.pageSize, 2);
      return { code: "SUC_FIND_00000", result: stores[name].filter(row => match(row, r.query)).map(clone) };
    },
    update: async r => {
      if (name === "approval") approvals.guardWrite(r);
      assert.equal(r.transactionContext, token);
      const index = stores[name].findIndex(row => match(row, r.query));
      if (index < 0) return { code: "SUC_UPD_00000", result: { acknowledged: true, matchedCount: 0, modifiedCount: 0 } };
      stores[name][index] = { ...stores[name][index], ...clone(r.model) };
      if (name === "approval") approvalWrites++; else writes++;
      return { code: "SUC_UPD_00000", result: { acknowledged: true, matchedCount: 1, modifiedCount: 1 } };
    },
    save: async r => {
      if (name === "approval") approvals.guardWrite(r);
      assert.equal(r.transactionContext, token);
      assert.equal(r.options.insertOnly, true);
      if (name === "ledger" && failLedger) throw Error("ledger unavailable");
      if (stores[name].some(row => row.code === r.model.code)) throw Error("duplicate");
      stores[name].push(clone(r.model));
      if (name === "approval") approvalWrites++; else writes++;
      return { code: "SUC_SAVE_00000", result: clone(r.model) };
    },
  };
}
test.beforeEach(() => {
  policy = { environment: { class: "LOCAL" }, runtimeRole: { code: "COHOST", publication: "OPERATIONAL" }, loyalty: {
    transactions: { enabled: true }, sampleCredits: { enabled: true, maximumInstructions: 100,
      allowedEnvironments: ["exampleLocal"] } } };
  request = { tenant: "tenant", authData: { tenant: "tenant", entCode: "merchant", loginId: "operator",
    principalType: "human", tokenType: "access", permissions: ["loyalty.sampleCredit.apply"] },
    contribution: { ...source, destinationRole: "LOYALTY", lifecycle: "OPERATIONAL_VERSIONED", selectionPolicy: "EXPLICIT",
      dataType: "sample", installer: "LOYALTY_SAMPLE_CREDITS" } };
  payload = { contractVersion: 1, credits: [{ code: "demo-credit", customerCode: "buyer", walletCode: "wallet",
    programCode: "program", rewardTypeCode: "points", amount: "7645", approvalReference: "approved-demo-credit",
    expectedBalance: { available: "118", reserved: "0", earned: "118", spent: "0", expired: "0", reversed: "0", revision: 0 } }] };
  stores = { wallet: [{ code: "wallet", ownerType: "CUSTOMER", ownerCode: "buyer", status: "OPEN", active: true, metadata: { sample: true } }],
    balance: [{ code: "balance", walletCode: "wallet", programCode: "program", rewardTypeCode: "points", ...clone(payload.credits[0].expectedBalance), active: true, metadata: { sample: true } }],
    ledger: [], approval: [approvalRecord()], program: [{ code: "program", status: "ACTIVE", earningEnabled: true }],
    reward: [{ code: "points", status: "ACTIVE", unitType: "POINT", precision: 2 }] };
  writes = 0; approvalWrites = 0; failLedger = false; requireToken = false;
  global.CONFIG = { get: key => policy[key] };
  global.UTILS = { ...require("../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils"), createModelName: name => name };
  database = {};
  global.NODICS = { isModuleActive: name => name === "loyaltyWallet", getSelectedEnvironmentName: () => "exampleLocal", getModels: () => Object.fromEntries(
    ["loyaltyWallet", "loyaltyWalletRewardBalance", "rewardLedgerEntry", "loyaltySampleCreditApprovalRecord"].map(name => [name, { versioned: false, dataBase: database,
      compareAndSetItem() {}, rawSchema: { transaction: { enabled: true, sideEffects: "none" }, cache: { enabled: false }, event: { enabled: false } } }])) };
  global.SERVICE = { DefaultModuleService: require("../../../../nodics.foundation/modules/nService/src/service/module/defaultModuleService.js"), DefaultLoyaltyAmountService: require("../../loyaltyCore/src/service/defaultLoyaltyAmountService"), DefaultLoyaltyRewardOperationService: operations,
    DefaultLoyaltySampleCreditContributionService: owner, DefaultLoyaltySampleCreditApprovalService: approvals,
    DefaultLoyaltySampleCreditApprovalRecordService: storage("approval"),
    DefaultDataReleaseService: { readContributionPayload: async (contribution, installer, basename) => {
      assert.deepEqual(contribution, request.contribution); assert.equal(installer, "LOYALTY_SAMPLE_CREDITS");
      assert.equal(basename, "loyaltyCredits.json"); return clone(payload);
    } },
    DefaultSecuredRequestPipelineService: { getAuthorizationView(request) {
            return { permissions: this.getGrantedPermissions(request), platform: this.hasPlatformFullAccess(request) };
        },
        getGrantedPermissions: r => r.authData.permissions,
      isPermissionGranted: (permission, grants) => grants.includes(permission) },
    DefaultDatabaseModelHandlerService: { inspectIndexes: async () => ({ versioned: false, indexes: [{ key: { code: 1 }, unique: true }] }) },
    DefaultLoyaltyWalletService: storage("wallet"), DefaultLoyaltyWalletRewardBalanceService: storage("balance"),
    DefaultRewardLedgerEntryService: storage("ledger"), DefaultLoyaltyProgramService: storage("program"),
    DefaultLoyaltyRewardTypeService: storage("reward"),
    DefaultLoyaltyTransactionService: { qualify() {
      if (policy.loyalty.transactions.enabled === false) throw Error("unqualified transaction");
      return { scope: { moduleName: "loyaltyWallet", tenant: "tenant" },
      owner: { resolve(scope) { assert.deepEqual(scope, { moduleName: "loyaltyWallet", tenant: "tenant" }); return { database }; } } }; }, runRequired: async (r, work) => {
      if (policy.loyalty.transactions.enabled === false) throw Error("unqualified transaction");
      const before = clone(stores); token = Object.freeze({ token: true }); r.transactionContext = token; requireToken = true;
      try { return await work(); } catch (error) { stores = before; throw error; }
      finally { delete r.transactionContext; requireToken = false; }
    } },
  };
});
test.afterEach(() => { for (const key of ["CONFIG", "UTILS", "NODICS", "SERVICE"]) delete global[key]; });

test("preflight exposes only fixed gate labels and never provider diagnostics or records", async () => {
  policy.loyalty.sampleCredits.enabled = false;
  assert.deepEqual(await owner.preflightContribution(request), { ready: false,
    blocker: { owner: "loyaltyWallet", code: "ERR_LOYALTY_SAMPLE_CREDIT_UNAVAILABLE", gate: "HUMAN_CONTEXT" } });
  policy.loyalty.sampleCredits.enabled = true;
  stores.wallet[0].metadata.sample = false;
  const result = await owner.preflightContribution(request);
  assert.equal(result.blocker.gate, "SAMPLE_WALLET_ELIGIBILITY");
  assert.equal(writes, 0);
  assert.equal(JSON.stringify(result).includes('walletCode'), false);
});

test("read-only preflight and atomic credit preserve caller and original balance snapshots", async () => {
  const before = clone(request);
  assert.equal((await owner.preflightContribution(request)).ready, true);
  assert.equal(writes, 0);
  const result = await owner.installContribution(request);
  assert.equal(result.data.receipts[0].action, "CREDITED");
  assert.equal(stores.balance[0].available, "7763.00");
  assert.equal(stores.balance[0].earned, "7763.00");
  assert.equal(stores.balance[0].revision, 1);
  assert.equal(stores.ledger.length, 1);
  assert.equal(stores.ledger[0].amount, "7645.00");
  assert.equal(stores.ledger[0].entryType, "EARN");
  assert.equal(stores.ledger[0].metadata.sampleCredit.localDemoOnly, true);
  assert.equal(stores.ledger[0].metadata.operatorCode, "operator");
  assert.deepEqual(request, before);
  assert.deepEqual(payload.credits[0].expectedBalance, { available: "118", reserved: "0", earned: "118", spent: "0", expired: "0", reversed: "0", revision: 0 });
});
test("schema qualification reports only the failed fixed condition before writes", async () => {
  const models = NODICS.getModels();
  NODICS.getModels = () => models;
  for (const [gate, change] of [
    ["SCHEMA_MODEL", model => delete models.loyaltyWalletRewardBalance],
    ["SCHEMA_DATABASE", model => { model.dataBase = {}; }],
    ["SCHEMA_VERSIONING", model => { model.versioned = true; }],
    ["SCHEMA_TRANSACTION", model => { model.rawSchema.transaction.enabled = false; }],
    ["SCHEMA_CACHE", model => { model.rawSchema.cache.enabled = true; }],
    ["SCHEMA_EVENT", model => { model.rawSchema.event.enabled = true; }],
    ["SCHEMA_COMPARE_AND_SET", model => { delete model.compareAndSetItem; }],
  ]) {
    const original = models.loyaltyWalletRewardBalance;
    models.loyaltyWalletRewardBalance = { ...original, rawSchema: clone(original.rawSchema) };
    change(models.loyaltyWalletRewardBalance);
    assert.deepEqual(await owner.preflightContribution(request), { ready: false,
      blocker: { owner: "loyaltyWallet", code: "ERR_LOYALTY_SAMPLE_CREDIT_UNAVAILABLE", gate,
        schema: "loyaltyWallet.loyaltyWalletRewardBalance" } });
    models.loyaltyWalletRewardBalance = original;
    assert.equal(writes, 0);
  }
});
test("original replay remains once-only even after spending and rejects changed intent", async () => {
  await owner.installContribution(request);
  stores.balance[0].available = "100.00"; stores.balance[0].revision = 9;
  const result = await owner.installContribution(request);
  assert.equal(result.data.receipts[0].action, "CURRENT"); assert.equal(writes, 2);
  payload.credits[0].amount = "7646";
  await assert.rejects(owner.installContribution(request), { code: "ERR_LOYALTY_SAMPLE_CREDIT_CONFLICT" });
  assert.equal(stores.balance[0].available, "100.00"); assert.equal(writes, 2);
});
test("ledger interruption rolls back the balance and original retry posts once", async () => {
  failLedger = true;
  await assert.rejects(owner.installContribution(request), /ledger unavailable/);
  assert.equal(stores.balance[0].available, "118"); assert.equal(stores.balance[0].revision, 0); assert.equal(stores.ledger.length, 0);
  failLedger = false; await owner.installContribution(request);
  assert.equal(stores.balance[0].available, "7763.00"); assert.equal(stores.ledger.length, 1);
});
test("unacknowledged balance write cannot commit an orphan ledger posting", async () => {
  SERVICE.DefaultLoyaltyWalletRewardBalanceService.update = async () => ({ code: "SUC_DBS_00000", result: { matchedCount: 0 } });
  await assert.rejects(owner.installContribution(request), { code: "ERR_LOYALTY_SAMPLE_CREDIT_CONFLICT" });
  assert.equal(stores.balance[0].available, "118"); assert.equal(stores.ledger.length, 0);
});
test("explicit failed write acknowledgements abort even when in-transaction data was written", async () => {
  const save = SERVICE.DefaultRewardLedgerEntryService.save;
  for (const refusal of [{ code: "ERR_DBS_WRITE" }, { code: "SUC_DBS_00000", acknowledged: false },
    { code: "SUC_DBS_00000", result: { acknowledged: false } }]) {
    SERVICE.DefaultRewardLedgerEntryService.save = async r => { await save(r); return refusal; };
    await assert.rejects(owner.installContribution(request), { code: "ERR_LOYALTY_SAMPLE_CREDIT_CONFLICT" });
    assert.equal(stores.balance[0].available, "118"); assert.equal(stores.ledger.length, 0);
  }
  SERVICE.DefaultRewardLedgerEntryService.save = save;
  const update = SERVICE.DefaultLoyaltyWalletRewardBalanceService.update;
  SERVICE.DefaultLoyaltyWalletRewardBalanceService.update = async r => { await update(r);
    return { code: "SUC_DBS_00000", result: { acknowledged: false } }; };
  await assert.rejects(owner.installContribution(request), { code: "ERR_LOYALTY_SAMPLE_CREDIT_CONFLICT" });
  assert.equal(stores.balance[0].available, "118"); assert.equal(stores.ledger.length, 0);
});
test("missing, foreign, closed, non-sample or ambiguous wallets never open or receive credit", async () => {
  for (const alteration of [() => { stores.wallet = []; }, () => { stores.wallet[0].ownerCode = "other"; },
    () => { stores.wallet[0].status = "CLOSED"; }, () => { stores.wallet[0].metadata.sample = false; },
    () => { stores.wallet.push(clone(stores.wallet[0])); }]) {
    const original = clone(stores); alteration();
    assert.equal((await owner.preflightContribution(request)).ready, false);
    assert.equal(writes, 0); stores = original;
  }
});
test("independent human permission, selected environment, exact source and atomic provider are mandatory", async () => {
  for (const alter of [() => { request.authData.permissions = []; }, () => { request.authData.permissions = ["loyalty.rewards.earn"]; },
    () => { delete request.authData.loginId; }, () => { request.authData.principalType = "service"; },
    () => { policy.loyalty.sampleCredits.enabled = false; },
    () => { policy.loyalty.sampleCredits.allowedEnvironments = []; }, () => { request.enterpriseCode = "foreign"; },
    () => { stores.approval[0].checksum = "b".repeat(64); },
    () => { policy.loyalty.transactions.enabled = false; }]) {
    const originalPolicy = clone(policy), originalRequest = clone(request), originalStores = clone(stores); alter();
    assert.equal((await owner.preflightContribution(request)).ready, false); assert.equal(writes, 0);
    policy = originalPolicy; request = originalRequest; stores = originalStores;
  }
});
test("explicit non-Local demo selection preserves atomic credit, original caller and replay identity", async () => {
  policy.environment.class = "QA";
  NODICS.getSelectedEnvironmentName = () => "sharedDemo";
  policy.loyalty.sampleCredits.allowedEnvironments = ["sharedDemo"];
  stores.approval = [approvalRecord({ ...approvedBinding, environmentCode: "sharedDemo" })];
  const before = clone(request);
  assert.equal((await owner.preflightContribution(request)).ready, true); assert.equal(writes, 0);
  assert.equal((await owner.installContribution(request)).data.receipts[0].action, "CREDITED");
  const retained = clone(stores.ledger[0]);
  assert.equal(retained.metadata.sampleCredit.localDemoOnly, true);
  assert.equal((await owner.installContribution(request)).data.receipts[0].action, "CURRENT");
  assert.equal(writes, 2); assert.equal(approvalWrites, 1);
  assert.deepEqual(stores.ledger[0], retained); assert.deepEqual(request, before);
});
test("non-Local class alone, request-selected environment and partial approvals grant no credit", async () => {
  policy.environment.class = "PRODUCTION";
  NODICS.getSelectedEnvironmentName = () => "unselectedDemo";
  request.environment = "exampleLocal";
  assert.equal((await owner.preflightContribution(request)).ready, false);
  policy.loyalty.sampleCredits.allowedEnvironments = ["unselectedDemo"];
  assert.equal((await owner.preflightContribution(request)).blocker.gate, "PINNED_APPROVAL");
  stores.approval = [approvalRecord({ ...approvedBinding, environmentCode: "unselectedDemo" })];
  for (const key of ["environmentCode", "tenantCode", "enterpriseCode", "releaseCode", "installer", "version", "checksum", "instructionCode", "approvalReference"]) {
    const original = clone(stores.approval[0]);
    stores.approval[0][key] = "different";
    assert.equal((await owner.preflightContribution(request)).ready, false);
    await assert.rejects(owner.installContribution(request), { code: "ERR_LOYALTY_SAMPLE_CREDIT_UNAVAILABLE" });
    assert.equal(writes, 0); stores.approval[0] = original;
  }
  stores.approval.push(clone(stores.approval[0]));
  assert.equal((await owner.preflightContribution(request)).ready, false); assert.equal(writes, 0);
});
test("non-Local demo selection retains owner, balance, unit and transaction safeguards", async () => {
  policy.environment.class = "QA";
  NODICS.getSelectedEnvironmentName = () => "sharedDemo";
  policy.loyalty.sampleCredits.allowedEnvironments = ["sharedDemo"];
  stores.approval = [approvalRecord({ ...approvedBinding, environmentCode: "sharedDemo" })];
  for (const mutate of [() => { stores.wallet[0].ownerCode = "other"; },
    () => { stores.wallet[0].metadata.sample = false; }, () => { stores.balance[0].revision++; },
    () => { stores.reward[0].unitType = "CARBON"; }, () => { policy.loyalty.transactions.enabled = false; }]) {
    const originalStores = clone(stores), originalPolicy = clone(policy); mutate();
    assert.equal((await owner.preflightContribution(request)).ready, false);
    await assert.rejects(owner.installContribution(request)); assert.equal(writes, 0);
    stores = originalStores; policy = originalPolicy;
  }
  failLedger = true;
  await assert.rejects(owner.installContribution(request), /ledger unavailable/);
  assert.equal(stores.ledger.length, 0); assert.equal(stores.balance[0].available, "118");
  failLedger = false; assert.equal((await owner.installContribution(request)).data.receipts[0].action, "CREDITED");
});
test("sample-credit defaults remain disabled without environment or source approval", async () => {
  const defaults = require("../config/properties").loyalty.sampleCredits;
  assert.equal(defaults.enabled, undefined);
  assert.equal(defaults.allowedEnvironments, undefined);
  assert.equal(Object.hasOwn(defaults, "approvedSources"), false);
  policy.loyalty.sampleCredits = clone(defaults); policy.environment.class = "QA";
  assert.equal((await owner.preflightContribution(request)).ready, false); assert.equal(writes, 0);
});

test("an exact reviewed Sample adopts once, a separate administrator revokes, and retries preserve both records and funding", async () => {
  const approvalInstaller = "LOYALTY_SAMPLE_CREDIT_APPROVALS";
  delete policy.loyalty.sampleCredits.enabled;
  delete policy.loyalty.sampleCredits.allowedEnvironments;
  request.contribution.environmentScope = ["ALL"];
  const administrator = { tenant: "tenant", authData: { ...request.authData, entCode: "default",
    loginId: "administrator", permissions: ["import.sample.run", "loyalty.wallet.testCredit"] },
    contribution: { dataType: "sample", selectionPolicy: "EXPLICIT", destinationRole: "LOYALTY", installer: approvalInstaller,
      lifecycle: "OPERATIONAL_VERSIONED", owningDomain: "loyaltyWallet",
      environmentScope: ["LOCAL"] } };
  const security = SERVICE.DefaultSecuredRequestPipelineService;
  security.hasPlatformFullAccess = scope => scope.authData?.loginId === "administrator";
  const introduction = { ...approvedBinding, status: "APPROVED" };
  let selected = introduction;
  const importer = SERVICE.DefaultDataReleaseService;
  const readCredit = importer.readContributionPayload;
  importer.discoverReleases = type => {
    assert.equal(type, "sample"); return [request.contribution];
  };
  importer.readContributionPayload = async (contribution, code, basename) => {
    if (code !== approvalInstaller) return readCredit(contribution, code, basename);
    assert.equal(basename, "sampleCreditApprovals.json");
    assert.deepEqual(contribution, administrator.contribution);
    return { contractVersion: 1, approvals: [clone(selected)] };
  };
  stores.approval = [];
  for (const environmentScope of [["ALL"], ["QA"]])
    await assert.rejects(approvals.installContribution({ ...administrator,
      contribution: { ...administrator.contribution, environmentScope } }), { code: "ERR_LOYALTY_SAMPLE_CREDIT_UNAVAILABLE" });
  for (const scope of [{ owningDomain: "order" }, { destinationRole: "COMMERCE" }, { selectionPolicy: "AUTO" }])
    await assert.rejects(approvals.installContribution({ ...administrator,
      contribution: { ...administrator.contribution, ...scope } }), { code: "ERR_LOYALTY_SAMPLE_CREDIT_UNAVAILABLE" });
  policy.loyalty.sampleCredits.approvedSources = [clone(approvedBinding)];
  assert.equal((await owner.preflightContribution(request)).blocker.gate, "PINNED_APPROVAL");
  await assert.rejects(approvals.installContribution({ ...administrator, authData: request.authData }),
    { code: "ERR_LOYALTY_SAMPLE_CREDIT_UNAVAILABLE" });
  for (const override of [{ tenantCode: "other" }, { environmentCode: "other" }, { checksum: "b".repeat(64) }]) {
    selected = { ...introduction, ...override };
    await assert.rejects(approvals.installContribution(administrator), { code: "ERR_LOYALTY_SAMPLE_CREDIT_UNAVAILABLE" });
  }
  selected = introduction;
  assert.equal(approvalWrites, 0);
  assert.deepEqual(await approvals.preflightContribution(administrator), { ready: true });
  assert.equal(approvalWrites, 0);
  assert.deepEqual((await approvals.installContribution(administrator)).data, { added: 1, revoked: 0, retained: 0 });
  assert.deepEqual((await approvals.installContribution(administrator)).data, { added: 0, revoked: 0, retained: 1 });
  assert.equal(approvalWrites, 1);
  await assert.rejects(owner.installContribution({ ...request, authData: administrator.authData }),
    { code: "ERR_LOYALTY_SAMPLE_CREDIT_UNAVAILABLE" });
  assert.equal((await owner.installContribution(request)).data.receipts[0].action, "CREDITED");
  assert.equal(stores.approval[0].revision, 1);
  assert.equal((await owner.installContribution(request)).data.receipts[0].action, "CURRENT");
  const retainedCredit = clone(stores.ledger);
  const retainedBalance = clone(stores.balance);
  selected = { ...introduction, status: "REVOKED" };
  assert.deepEqual((await approvals.installContribution(administrator)).data, { added: 0, revoked: 1, retained: 0 });
  assert.deepEqual((await approvals.installContribution(administrator)).data, { added: 0, revoked: 0, retained: 1 });
  assert.equal(stores.approval[0].revision, 2);
  assert.equal(stores.approval[0].status, "REVOKED");
  selected = introduction;
  assert.deepEqual((await approvals.installContribution(administrator)).data, { added: 0, revoked: 0, retained: 1 });
  assert.equal((await owner.preflightContribution(request)).blocker.gate, "PINNED_APPROVAL");
  await assert.rejects(owner.installContribution(request), { code: "ERR_LOYALTY_SAMPLE_CREDIT_UNAVAILABLE" });
  assert.deepEqual(stores.ledger, retainedCredit);
  assert.deepEqual(stores.balance, retainedBalance);
  assert.equal(writes, 2);
  assert.equal(approvalWrites, 3);
});

test("generic reads or writes cannot access private approvals, and a defeated revision fence posts nothing", async () => {
  const unavailable = { code: "ERR_LOYALTY_SAMPLE_CREDIT_UNAVAILABLE" };
  const service = SERVICE.DefaultLoyaltySampleCreditApprovalRecordService;
  await assert.rejects(service.get(request), unavailable);
  await assert.rejects(service.save(request), unavailable);
  await assert.rejects(service.update(request), unavailable);
  assert.throws(() => approvals.guardRemove(request), unavailable);
  service.update = async input => {
    approvals.guardWrite(input);
    assert.equal(input.transactionContext, token);
    assert.equal(input.options.upsert, false);
    assert.deepEqual(input.query, { code: stores.approval[0].code, status: "APPROVED", revision: 0, active: true });
    return { code: "SUC_UPD_00000", result: { acknowledged: true, matchedCount: 0, modifiedCount: 0 } };
  };
  await assert.rejects(owner.installContribution(request), unavailable);
  assert.equal(stores.ledger.length, 0);
  assert.equal(stores.balance[0].revision, 0);
  assert.equal(writes, 0);
});

test("balance revision drift, carbon units, ambiguous ledger and sparse identity indexes refuse", async () => {
  for (const alter of [() => { stores.balance[0].revision = 1; }, () => { stores.reward[0].unitType = "CREDIT"; },
    () => { SERVICE.DefaultDatabaseModelHandlerService.inspectIndexes = async () => ({ versioned: false, indexes: [{ key: { code: 1 }, unique: true, sparse: true }] }); }]) {
    const original = clone(stores), inspect = SERVICE.DefaultDatabaseModelHandlerService.inspectIndexes; alter();
    assert.equal((await owner.preflightContribution(request)).ready, false); assert.equal(writes, 0);
    stores = original; SERVICE.DefaultDatabaseModelHandlerService.inspectIndexes = inspect;
  }
});
test("nImport installer does not accept generic snapshots, paths, duplicate tuples or body approvals", async () => {
  for (const alter of [() => { payload.path = "/tmp/credit"; }, () => { payload.credits[0].balance = "999999"; },
    () => { payload.credits.push(clone(payload.credits[0])); }, () => { request.contribution.selectionPolicy = "DEFAULT"; },
    () => { request.contribution.destinationRole = "COMMERCE"; },
    () => { request.contribution.installer = "OTHER_INSTALLER"; }]) {
    const original = clone(payload), originalRequest = clone(request); alter();
    assert.equal((await owner.preflightContribution(request)).ready, false); assert.equal(writes, 0);
    payload = original; request = originalRequest;
  }
});
test("preflight refuses foreign or missing schema database wrappers before transaction work", async () => {
  const getModels = NODICS.getModels;
  for (const moduleName of ["loyaltyWallet", "loyaltyLedger"]) {
    NODICS.getModels = (name, tenant) => {
      const models = getModels(name, tenant);
      if (name === moduleName) for (const model of Object.values(models)) model.dataBase = {};
      return models;
    };
    assert.equal((await owner.preflightContribution(request)).ready, false);
    await assert.rejects(owner.installContribution(request), { code: "ERR_LOYALTY_SAMPLE_CREDIT_UNAVAILABLE" });
    assert.equal(writes, 0);
  }
  NODICS.getModels = getModels;
  SERVICE.DefaultLoyaltyTransactionService.qualify = () => ({ scope: {}, owner: { resolve() { throw Error("unavailable"); } } });
  assert.equal((await owner.preflightContribution(request)).ready, false);
  assert.equal(writes, 0);
});
test("database mismatch identifies only the fixed schema before any generated record reads", async () => {
  const getModels = NODICS.getModels;
  NODICS.getModels = (name, tenant) => {
    const models = getModels(name, tenant);
    if (name === "loyaltyLedger") models.rewardLedgerEntry.dataBase = { credentials: "never-output", client: "never-output" };
    return models;
  };
  for (const serviceName of ["DefaultLoyaltyWalletService", "DefaultLoyaltyWalletRewardBalanceService",
    "DefaultRewardLedgerEntryService", "DefaultLoyaltyProgramService", "DefaultLoyaltyRewardTypeService",
    "DefaultLoyaltySampleCreditApprovalRecordService"])
    SERVICE[serviceName].get = async () => { throw Error("record read forbidden during schema qualification"); };
  assert.deepEqual(await owner.preflightContribution(request), { ready: false, blocker: {
    owner: "loyaltyWallet", code: "ERR_LOYALTY_SAMPLE_CREDIT_UNAVAILABLE", gate: "SCHEMA_DATABASE",
    schema: "loyaltyLedger.rewardLedgerEntry" } });
  assert.equal(writes, 0);
});
test("later failure metadata cannot expose an unlisted schema or provider details", async () => {
  const customized = { ...owner, persistence() {
    const error = Object.assign(Error("provider secrets never-output"), { code: "ERR_LOYALTY_SAMPLE_CREDIT_UNAVAILABLE",
      sampleCreditGate: "SCHEMA_DATABASE", sampleCreditSchema: "private.record-never-output" });
    throw error;
  } };
  assert.deepEqual(await customized.preflightContribution(request), { ready: false, blocker: {
    owner: "loyaltyWallet", code: "ERR_LOYALTY_SAMPLE_CREDIT_UNAVAILABLE", gate: "SCHEMA_DATABASE" } });
  assert.equal(writes, 0);
});
test("later owner customization can narrow admission without replacing posting or bypassing checks", async () => {
  const customized = { ...owner, instruction(input) { const result = owner.instruction.call(this, input);
    if (Number(result.amount) > 1000) this.fail("ERR_LOYALTY_SAMPLE_CREDIT_INVALID"); return result; } };
  assert.equal((await customized.preflightContribution(request)).ready, false);
  assert.equal((await owner.preflightContribution(request)).ready, true); assert.equal(writes, 0);
});


test("loaded remote-only Wallet and nonoperational publication cannot install sample credits", async () => {
  SERVICE.DefaultRouterService = { getModuleServerConfig: () => ({ getOptions: () => ({ remoteOnly: true }) }) };
  await assert.rejects(owner.installContribution(request));
  assert.equal(writes, 0);
  SERVICE.DefaultRouterService = { getModuleServerConfig: () => ({ getOptions: () => ({ remoteOnly: false }) }) };
  for (const publication of [undefined, "STAGED", "ONLINE"]) {
    policy.runtimeRole.publication = publication;
    await assert.rejects(owner.installContribution(request));
  }
  assert.equal(writes, 0);
});

test("the signed tenant can narrow Sample credit admission without expanding the deployment grant", async () => {
  const original = CONFIG.get;
  const selected = clone(policy.loyalty.sampleCredits);
  CONFIG.get = (key, tenant) => key === "loyalty" && tenant === request.authData.tenant
    ? { ...policy.loyalty, sampleCredits: selected } : original(key);
  selected.enabled = false;
  assert.equal((await owner.preflightContribution(request)).ready, false);
  selected.enabled = true;
  selected.allowedEnvironments = [];
  assert.equal((await owner.preflightContribution(request)).ready, false);
  selected.allowedEnvironments = policy.loyalty.sampleCredits.allowedEnvironments;
  selected.maximumInstructions = 0;
  assert.equal((await owner.preflightContribution(request)).ready, false);
  selected.maximumInstructions = policy.loyalty.sampleCredits.maximumInstructions;
  policy.loyalty.sampleCredits.enabled = false;
  assert.equal((await owner.preflightContribution(request)).ready, false);
  assert.equal(writes, 0);
});

test("reviewing one Sample instruction binds the actor and never posts or restores a revoked credit", async () => {
  SERVICE.DefaultRuntimeReceiverApprovalService = require(
    "../../../../nodics.foundation/modules/nAuth/src/service/identity/defaultRuntimeReceiverApprovalService");
  SERVICE.DefaultDataReleaseService.discoverReleases = () => [request.contribution];
  SERVICE.DefaultSecuredRequestPipelineService.hasPlatformFullAccess = () => true;
  stores.approval = [];
  delete policy.loyalty.sampleCredits.allowedEnvironments;
  request.contribution.environmentScope = ["ALL"];
  let employee;
  SERVICE.DefaultEnterpriseProviderService = { resolveEnterpriseTenant: async (code, request) => {
    employee = request;
    return code === "merchant" ? "tenant" : "other";
  } };
  const actor = { ...request.authData, entCode: "default", permissions: ["loyalty.wallet.testCredit"], loginId: "administrator" };
  const command = (action, preview, authData = actor) => approvals.reviewCredit({
    tenant: request.tenant, authData,
    httpRequest: { body: { action, enterpriseCode: "merchant", instructionCode: payload.credits[0].code, ...(preview && { preview }) } },
  });
  await assert.rejects(command("enable", undefined, request.authData));
  await assert.rejects(approvals.reviewCredit({ tenant: "tenant", authData: actor,
    httpRequest: { body: { action: "enable", enterpriseCode: "foreign", instructionCode: payload.credits[0].code } } }));
  request.contribution.environmentScope = ["QA"];
  await assert.rejects(command("enable"));
  request.contribution.environmentScope = ["ALL"];
  await assert.rejects(command("enable", undefined, { ...actor, permissions: ["import.sample.run"] }));
  const own = { ...actor, entCode: "merchant" };
  assert.ok((await command("enable", undefined, own)).preview);
  assert.equal(employee.authData, own);
  const first = await command("enable");
  assert.equal(employee, undefined);
  assert.match(first.preview, /^[0-9a-f]{64}$/);
  await assert.rejects(command("enable", first.preview, { ...actor, loginId: "different" }));
  assert.equal(approvalWrites, 0);
  assert.deepEqual(await command("enable", first.preview), { saved: true });
  await assert.rejects(command("enable", first.preview));
  assert.equal(stores.approval[0].enterpriseCode, "merchant");
  assert.equal(actor.entCode, "default");
  request.contribution.version = "0.0.2";
  await assert.rejects(approvals.read(request, { ...approvedBinding, version: "0.0.2" }));
  assert.equal((await command("enable")).preview, undefined);
  const withdrawal = await command("disable");
  assert.equal(withdrawal.details.Release, source.releaseCode + " 0.0.1");
  assert.match(withdrawal.preview, /^[0-9a-f]{64}$/);
  assert.deepEqual(await command("disable", withdrawal.preview), { saved: true });
  assert.equal((await command("enable")).preview, undefined);
  assert.equal(stores.approval[0].status, "REVOKED");
  assert.equal(approvalWrites, 2);
  assert.equal(writes, 0);
  assert.deepEqual(stores.ledger, []);
});

test("uncertain credit authority cannot post even with a matching in-transaction readback", async () => {
  const service = SERVICE.DefaultLoyaltySampleCreditApprovalRecordService;
  const { update, get } = service;
  const unavailable = { code: "ERR_LOYALTY_SAMPLE_CREDIT_UNAVAILABLE" };
  service.get = async input => ({ ...await get(input), total: 2 });
  await assert.rejects(owner.installContribution(request), unavailable);
  service.get = get;
  service.update = async input => {
    const response = await update(input);
    response.result.writeConcernError = { code: 64 };
    return response;
  };
  await assert.rejects(owner.installContribution(request), unavailable);
  assert.equal(stores.approval[0].revision, 0);
  assert.equal(stores.ledger.length, 0);
  service.update = update;
  assert.equal((await owner.installContribution(request)).data.receipts[0].action, "CREDITED");
  assert.equal(stores.ledger.length, 1);
});
