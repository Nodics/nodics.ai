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
 * @module loyaltyWallet/test/loyaltyEnterpriseTestCredit
 * @description Isolated contracts for real test-credit, Profile transport, sample safeguards, reward
 *   operations and transaction composition.
 * @layer test
 * @owner loyaltyWallet
 * @override Extend the loyaltyWallet test fixtures and expectations when this owner contract changes.
 */
const test = require("node:test"), assert = require("node:assert/strict");
const credit = require("../src/service/defaultLoyaltyEnterpriseTestCreditService");
const operations = require("../src/service/defaultLoyaltyRewardOperationService");
const transaction = require("../src/service/defaultLoyaltyTransactionService");
const sample = require("../src/service/defaultLoyaltySampleCreditContributionService");
const participant = require("../src/service/defaultLoyaltyParticipantService");
const clone = value => structuredClone(value);

test("unused environment list derives only an explicitly classified Local deployment", t => {
  const { configuration, state } = fixture(t);
  const settings = configuration.loyalty.enterpriseTestCredits;
  settings.allowedEnvironments = null;
  for (const deploymentClass of [undefined, "QA", "PRODUCTION"]) {
    configuration.environment = { class: deploymentClass };
    assert.throws(() => credit.policy(), { code: "ERR_LOYALTY_TEST_CREDIT_UNAVAILABLE" });
  }
  configuration.environment = { class: "LOCAL" };
  assert.deepEqual(credit.policy().policy.allowedEnvironments, [state.environment]);
  settings.allowedEnvironments = [];
  assert.throws(() => credit.policy(), { code: "ERR_LOYALTY_TEST_CREDIT_UNAVAILABLE" });
  settings.allowedEnvironments = ["other-environment"];
  assert.throws(() => credit.policy(), { code: "ERR_LOYALTY_TEST_CREDIT_UNAVAILABLE" });
});

const loadLoyaltyPolicy = require("../../../test/helpers/effectiveLoyaltyPolicy.cjs");
function fixture(t) {
  const globals = ["SERVICE", "CONFIG", "NODICS", "UTILS", "CLASSES"];
  const previous = globals.map(key => [key, Object.getOwnPropertyDescriptor(global, key)]);
  t.after(() => previous.forEach(([key, descriptor]) => descriptor
    ? Object.defineProperty(global, key, descriptor) : delete global[key]));
  delete global.CLASSES;
  const walletDefaults = loadLoyaltyPolicy("loyaltyWallet");
  const configuration = {
    loyalty: { ...clone(require("../../loyaltyCore/config/properties").loyalty), ...walletDefaults,
      transactions: { ...walletDefaults.transactions, enabled: true },
      enterpriseTestCredits: { ...walletDefaults.enterpriseTestCredits, enabled: true, allowedEnvironments: ["isolated-test"] } },
    runtimeRole: { code: "COHOST", publication: "OPERATIONAL" },
    database: { transactions: { enabled: true, failClosed: true, maximumCommitTimeMs: 5000 } },
  };
  const approvals = require("../../../../nodics.foundation/modules/nAuth/src/service/identity/defaultRuntimeReceiverApprovalService");
  const scopes = require("../src/schemas/schemas").loyaltyWallet.loyaltyWalletRuntimeReceiverApproval.runtimeReceiverApprovalScopes;
  const records = new Map();
  const rows = {}, database = {}, models = {}, state = {
    environment: "isolated-test", permission: true, profileCalls: [], proofCount: 0, reads: 0, writes: 0, commits: 0,
  };
  const request = { tenant: "tenant", authorization: "Bearer original-human", authData: {
    tenant: "tenant", entCode: "platform", loginId: "administrator", principalType: "human",
    tokenType: "access", authenticationMethod: "PASSWORD", authVersion: 3,
  }, payload: { walletCode: "wallet", programCode: "program", rewardTypeCode: "points", amount: "4.50",
    reason: "Reviewed Enterprise demonstration allocation", idempotencyKey: "command", confirmed: true } };
  global.CONFIG = { get: key => configuration[key] };
  global.UTILS = { ...require("../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils"), createModelName: name => name };
  global.NODICS = { isModuleActive: name => name === "loyaltyWallet", getSelectedEnvironmentName: () => state.environment,
    getModels: () => models, getEnvironmentName: () => "project", getServerName: () => "commerce",
    getModule: () => ({ rawSchema: { loyaltyWalletRuntimeReceiverApproval: { runtimeReceiverApprovalScopes: scopes } } }),
  };
  let queue = Promise.resolve();
  global.SERVICE = { DefaultLoyaltyAmountService: require("../../loyaltyCore/src/service/defaultLoyaltyAmountService"),
    DefaultLoyaltyRewardOperationService: operations,
    DefaultLoyaltyWalletOperationService: require("../src/service/defaultLoyaltyWalletOperationService"),
    DefaultLoyaltyTransactionService: transaction,
    DefaultLoyaltySampleCreditContributionService: sample,
    DefaultLoyaltyParticipantService: participant,
    DefaultIdentityGovernanceService: { getSystemAuthData: () => ({ principalType: "service" }) },
    DefaultRuntimeReceiverApprovalService: { ...approvals, fail: () => credit.fail() },
    DefaultLoyaltyWalletOperationControlService: { get: async input => {
      approvals.guardRead(input);
      return { code: "SUC_FIND_00000", count: 0, result: [] };
    } },
    DefaultLoyaltyWalletRuntimeReceiverApprovalService: { get: async input => {
      approvals.guardRead(input);
      assert.equal(input.tenant, "tenant");
      const row = records.get(input.query.code);
      return { code: "SUC_FIND_00000", count: row ? 1 : 0, result: row ? [clone(row)] : [] };
    } },
    DefaultLoggerService: { assertSensitiveRequest() {} },
    DefaultSecuredRequestPipelineService: { getGrantedPermissions: () => [], isPermissionGranted: () => state.permission },
    DefaultDatabaseModelHandlerService: { inspectIndexes: async () => ({ versioned: false,
      indexes: state.noIndex ? [] : [{ key: { code: 1 }, unique: true }] }) },
    DefaultDatabaseTransactionService: {
      capabilities: () => ({ multiRecordAtomic: true, contextPropagation: true }),
      resolve: () => ({ database }),
      execute: (scope, work) => {
        const pending = queue.then(async () => {
          assert.deepEqual(scope, { tenant: "tenant", moduleName: walletDefaults.transactions.moduleName });
          assert.equal(state.token, undefined, "canonical earn must join the existing transaction");
          const snapshot = clone(rows), token = {}; state.token = token;
          let result;
          try { result = await work(token); state.commits++; }
          catch (error) { for (const name of Object.keys(rows)) rows[name] = snapshot[name]; throw error; }
          finally { state.token = undefined; }
          if (state.loseCommitAck) { state.loseCommitAck = false; throw Error("lost commit acknowledgement"); }
          return result;
        });
        queue = pending.catch(() => {});
        return pending;
      },
    },
    DefaultModuleService: { ...require("../../../../nodics.foundation/modules/nService/src/service/module/defaultModuleService.js"), invokeModule: async call => {
      assert.equal(call.local, false);
      assert.deepEqual(call.targetAuthority, { publication: "OPERATIONAL" });
      assert.equal(call.tenant, "tenant");
      assert.equal(call.header.Authorization, request.authorization, "Profile receives the original signed credential");
      assert.equal(call.header["X-Enterprise-Code"], "platform");
      assert.equal(call.methodName, "POST");
      assert.equal(call.maxAttempts, 1);
      state.profileCalls.push(clone(call));
      if (state.profileUnavailable) throw Error("Profile unavailable");
      if (call.apiName === "/participants/resolve") {
        assert.deepEqual(call.requestBody, { ownerType: "ENTERPRISE", ownerCode: "recipient" });
        return { data: { contractVersion: 1, tenant: "tenant", recipient: clone(call.requestBody) } };
      }
      assert.equal(call.apiName, configuration.loyalty.enterpriseTestCredits.platformAdministratorEvidencePath);
      assert.deepEqual(Object.keys(call.requestBody).sort(), ["nonce", "permission"]);
      state.proofCount++;
      const proof = { contractVersion: 1, nonce: call.requestBody.nonce, tenant: "tenant", enterpriseCode: "platform",
        actorCode: request.authData.loginId, principalType: "human", platformAdministrator: true,
        permission: "loyalty.wallet.testCredit", authVersion: request.authData.authVersion };
      state.onProof?.(proof, state.proofCount);
      return { data: proof };
    } },
  };
  for (const name of ["LoyaltyWallet", "LoyaltyWalletRewardBalance", "RewardLedgerEntry", "RewardTestCreditOperation", "LoyaltyProgram", "LoyaltyRewardType"]) {
    rows[name] = [];
    models[name[0].toLowerCase() + name.slice(1)] = { dataBase: database, versioned: false,
      rawSchema: { transaction: { enabled: true, sideEffects: "none" }, cache: { enabled: false }, event: { enabled: false } },
      compareAndSetItem() {} };
    const match = (row, query) => Object.entries(query || {}).every(([key, value]) => row[key] === value);
    const check = r => {
      assert.equal(r.authData.principalType, "service", "generated storage is private after owner admission");
      assert.equal(r.tenant, "tenant");
      assert.ok(state.token, "record reads and writes stay inside the composition");
      assert.equal(r.transactionContext, state.token);
    };
    const write = async r => {
      check(r); state.writes++;
      if (state.failWrite === name) throw Error("synthetic " + name + " failure");
      if (state.dropWrite === name) return { code: "SUC_WRITE" };
      if (r.query) {
        const existing = rows[name].find(row => match(row, r.query));
        if (!existing) throw Error("conditional write conflict");
        Object.assign(existing, clone(r.model));
      } else {
        if (rows[name].some(row => row.code === r.model.code)) throw Error("duplicate identity");
        rows[name].push(clone(r.model));
      }
      if (state.onWrite) state.onWrite(name);
      if (r.query) return { code: "SUC_UPD_00000", result: { acknowledged: true, matchedCount: 1, modifiedCount: 1 } };
      return { code: "SUC_SAVE_00000", result: clone(r.model) };
    };
    SERVICE["Default" + name + "Service"] = { save: write, update: write, get: async r => {
      check(r); state.reads++;
      return { code: "SUC_FIND_00000", result: clone(rows[name].filter(row => match(row, r.query))) };
    } };
  }
  const marks = { sample: true, testOnly: true, testEnvironment: state.environment };
  rows.LoyaltyWallet.push({ code: "wallet", active: true, status: "OPEN", ownerType: "ENTERPRISE", ownerCode: "recipient", metadata: clone(marks) });
  rows.LoyaltyWalletRewardBalance.push({ code: "balance", active: true, walletCode: "wallet", programCode: "program", rewardTypeCode: "points",
    available: "10.00", earned: "10.00", reserved: "0.00", spent: "0.00", expired: "0.00", reversed: "0.00", revision: 0, metadata: clone(marks) });
  rows.LoyaltyProgram.push({ code: "program", active: true, status: "ACTIVE", earningEnabled: true, testCreditRewardTypeCodes: ["points"] });
  rows.LoyaltyRewardType.push({ code: "points", active: true, status: "ACTIVE", unitType: "POINT", precision: 2 });
  const approve = (scopeCode, entries, status = "APPROVED") => {
    const scope = approvals.scope(request.tenant, "loyaltyWallet", scopeCode);
    const source = { checksum: "0".repeat(64), moduleName: "sample", releaseCode: "sample:credit", version: "0.0.1" };
    records.set(scope.code, { code: scope.code, tenant: scope.tenant, receiver: scope.receiver,
      scopeCode, status, active: status === "APPROVED", entries, digest: approvals.digest(entries),
      adoptedBy: "fixture", adoptionSource: source,
      ...(status === "REVOKED" ? { revokedBy: "fixture", revocationSource: source } : {}),
    });
  };
  return { request, state, rows, models, configuration, approve, run: () => credit.credit(request) };
}

function provisioningFixture(t) {
  const f = fixture(t);
  f.configuration.loyalty.enterpriseTestCredits.provisioningEnabled = true;
  f.rows.LoyaltyWallet = []; f.rows.LoyaltyWalletRewardBalance = [];
  f.request.payload = { enterpriseCode: "recipient", programCode: "program", rewardTypeCode: "points",
    reason: "Reviewed isolated Enterprise wallet", confirmed: true };
  f.run = () => credit.provision(f.request);
  return f;
}

test("funding admission is scoped, can be revoked, and preserves exact replay", async t => {
  const f = fixture(t);
  f.configuration.loyalty.enterpriseTestCredits.enabled = null;
  const target = { enterpriseCode: "recipient", programCode: "program", rewardTypeCode: "points" };
  f.approve("enterpriseTestProvisioning", [target]);
  await assert.rejects(f.run(), { code: "ERR_LOYALTY_TEST_CREDIT_UNAVAILABLE" });
  f.approve("enterpriseTestFunding", [{ ...target, enterpriseCode: "other" }]);
  await assert.rejects(f.run(), { code: "ERR_LOYALTY_TEST_CREDIT_UNAVAILABLE" });
  assert.equal(f.state.writes, 0);
  f.approve("enterpriseTestFunding", [target]);
  const credited = await f.run();
  f.approve("enterpriseTestFunding", [target], "REVOKED");
  assert.equal((await f.run()).status, "CURRENT");
  assert.ok(credited.ledgerEntryCode);
  f.request.payload.idempotencyKey = "new-command";
  f.configuration.loyalty.enterpriseTestCredits.enabled = true;
  await assert.rejects(f.run(), { code: "ERR_LOYALTY_TEST_CREDIT_UNAVAILABLE" });
  assert.equal(f.rows.RewardLedgerEntry.length, 1);
});

test("revocation during first provisioning rolls back the wallet and balance", async t => {
  const f = provisioningFixture(t);
  const policy = f.configuration.loyalty.enterpriseTestCredits;
  policy.enabled = policy.provisioningEnabled = null;
  const target = { enterpriseCode: "recipient", programCode: "program", rewardTypeCode: "points" };
  f.approve("enterpriseTestFunding", [target]);
  await assert.rejects(f.run(), { code: "ERR_LOYALTY_TEST_CREDIT_UNAVAILABLE" });
  assert.equal(f.state.writes, 0);
  f.approve("enterpriseTestProvisioning", [target]);
  f.state.onWrite = () => f.approve("enterpriseTestProvisioning", [target], "REVOKED");
  await assert.rejects(f.run(), { code: "ERR_LOYALTY_TEST_CREDIT_UNAVAILABLE" });
  assert.deepEqual(f.rows.LoyaltyWallet, []);
  assert.deepEqual(f.rows.LoyaltyWalletRewardBalance, []);
  assert.equal(f.state.commits, 0);
});

test("issuer policy reads cross the real transaction and Mongo model boundary with owner schemas", async t => {
  const f = fixture(t);
  const databaseOwner = require("../../../../nodics.foundation/modules/nDatabase/database/src/service/transaction/defaultDatabaseTransactionService");
  const mongo = require("../../../../nodics.foundation/modules/nDatabase/mongodb/src/schemas/model").default;
  const database = f.models.loyaltyWallet.dataBase, session = {}, reads = [];
  database.getOptions = () => ({ connectionHandler: "TestTransactionAdapter" });
  SERVICE.DefaultDatabaseConfigurationService = { getTenantDatabase: () => ({ master: database }) };
  SERVICE.TestTransactionAdapter = {
    transactionCapabilities: () => ({ multiRecordAtomic: true, contextPropagation: true }),
    executeTransaction: async (_database, _options, work) => work({ session }),
    transactionOperationOptions: context => ({ session: context.session }),
  };
  SERVICE.DefaultDatabaseTransactionService = databaseOwner;
  global.CLASSES = { NodicsError: class extends Error {
    constructor(error, message, fallback) { super(message || String(error)); this.code = error instanceof Error ? error.code || fallback : error; this.cause = error; }
  } };
  const schemas = {
    LoyaltyProgram: require("../../loyaltyProgram/src/schemas/schemas").loyaltyProgram.loyaltyProgram,
    LoyaltyRewardType: require("../../loyaltyRewardType/src/schemas/schemas").loyaltyRewardType.loyaltyRewardType,
  };
  for (const [name, rawSchema] of Object.entries(schemas)) {
    const model = { ...mongo, rawSchema: clone(rawSchema), dataBase: database,
      find: (query, options) => {
        assert.equal(options.session, session);
        assert.equal(options.limit, 2);
        reads.push(name);
        return { toArray: async () => clone(f.rows[name].filter(row => row.code === query.code)) };
      },
    };
    f.models[name[0].toLowerCase() + name.slice(1)] = model;
    SERVICE["Default" + name + "Service"].get = async input => {
      assert.equal(input.tenant, "tenant");
      assert.equal(input.authData.principalType, "service");
      assert.ok(input.transactionContext);
      assert.deepEqual(input.options, { skipItemCache: true, recursive: false });
      const result = await model.getItems({ ...input, searchOptions: { limit: input.searchOptions.pageSize } });
      return { code: "SUC_FIND_00000", ...result };
    };
  }
  const context = credit.context(f.request);
  assert.equal(await transaction.compose(context, () => credit.scale(context, context.intent)), 2);
  assert.deepEqual(reads, ["LoyaltyProgram", "LoyaltyRewardType", "LoyaltyProgram"]);
  assert.equal(context.transactionContext, undefined);
  for (const name of ["loyaltyProgram", "loyaltyRewardType"]) {
    const model = f.models[name], original = clone(model.rawSchema);
    for (const patch of [{ transaction: undefined }, { cache: { enabled: true } }, { event: { enabled: true } }]) {
      model.rawSchema = { ...original, ...patch };
      await assert.rejects(transaction.compose(context, () => credit.scale(context, context.intent)), { code: "ERR_MDL_00000" });
      assert.equal(context.transactionContext, undefined);
    }
    model.rawSchema = original;
  }
  assert.equal(f.state.writes, 0);
});

test("test provisioning atomically creates canonical wallet and zero balance with original audit, without ledger", async t => {
  const f = provisioningFixture(t), before = clone(f.request), result = await f.run();
  assert.equal(result.status, "PROVISIONED");
  assert.equal(result.walletCode, SERVICE.DefaultLoyaltyWalletOperationService.walletCode("ENTERPRISE", "recipient"));
  assert.equal(f.rows.LoyaltyWallet.length, 1);
  assert.equal(f.rows.LoyaltyWalletRewardBalance.length, 1);
  for (const field of ["available", "reserved", "earned", "spent", "expired", "reversed"])
    assert.equal(f.rows.LoyaltyWalletRewardBalance[0][field], "0.00");
  assert.equal(f.rows.RewardLedgerEntry.length, 0);
  assert.equal(f.rows.RewardTestCreditOperation.length, 0);
  assert.equal(f.rows.LoyaltyWallet[0].metadata.testProvision.actor.actorCode, "administrator");
  assert.deepEqual(f.request, before);
  const writes = f.state.writes;
  f.rows.LoyaltyWalletRewardBalance[0].available = "7.00";
  f.rows.LoyaltyWalletRewardBalance[0].earned = "7.00";
  f.rows.LoyaltyWalletRewardBalance[0].revision++;
  f.request.authData.loginId = "another-admin";
  assert.deepEqual(await f.run(), { ...result, status: "CURRENT" });
  assert.equal(f.state.writes, writes);
  assert.equal(f.rows.LoyaltyWalletRewardBalance[0].available, "7.00");
});

test("provisioning lost commit acknowledgement replays without resetting or duplicate records", async t => {
  const f = provisioningFixture(t); f.state.loseCommitAck = true;
  await assert.rejects(f.run(), /lost commit/);
  const writes = f.state.writes;
  assert.equal((await f.run()).status, "CURRENT");
  assert.equal(f.state.writes, writes);
});

test("program revocation blocks new test wallet provisioning and preserves exact receipt recovery", async t => {
  const f = provisioningFixture(t);
  const original = await f.run();
  const writes = f.state.writes;
  f.rows.LoyaltyProgram[0].testCreditRewardTypeCodes = [];
  f.rows.LoyaltyRewardType[0].precision = 1;
  f.rows.LoyaltyWalletRewardBalance[0].available = "1.25";
  assert.deepEqual(await f.run(), { ...original, status: "CURRENT" });
  assert.equal(f.state.writes, writes);

  f.state.permission = false;
  await assert.rejects(f.run(), { code: "ERR_LOYALTY_TEST_CREDIT_FORBIDDEN" });
  f.state.permission = true;
  f.rows.LoyaltyWallet = [];
  f.rows.LoyaltyWalletRewardBalance = [];
  await assert.rejects(f.run(), { code: "ERR_LOYALTY_TEST_CREDIT_INELIGIBLE" });
  assert.equal(f.state.writes, writes);
});

test("concurrent provisioning serializes through canonical transaction and creates once", async t => {
  const f = provisioningFixture(t);
  assert.deepEqual((await Promise.all([f.run(), f.run()])).map(r => r.status), ["PROVISIONED", "CURRENT"]);
  assert.equal(f.rows.LoyaltyWallet.length, 1);
  assert.equal(f.rows.LoyaltyWalletRewardBalance.length, 1);
});

for (const [name, change] of Object.entries({
  "default-off provisioning": f => { f.configuration.loyalty.enterpriseTestCredits.provisioningEnabled = false; },
  "unselected environment": f => { f.state.environment = "production"; },
  "missing native permission": f => { f.state.permission = false; },
  "missing program selection": f => { delete f.rows.LoyaltyProgram[0].testCreditRewardTypeCodes; },
  "non-POINT unit": f => { f.rows.LoyaltyRewardType[0].unitType = "CARBON"; },
  "missing unique index": f => { f.state.noIndex = true; },
  "caller test markers": f => { f.request.payload.metadata = { testOnly: true }; },
  "caller amount": f => { f.request.payload.amount = "50"; },
  "service principal": f => { f.request.authData.principalType = "service"; },
  "missing confirmation": f => { f.request.payload.confirmed = false; },
})) test("provisioning refuses " + name + " without records", async t => {
  const f = provisioningFixture(t); change(f);
  await assert.rejects(f.run());
  assert.equal(f.rows.LoyaltyWallet.length, 0);
  assert.equal(f.rows.LoyaltyWalletRewardBalance.length, 0);
  assert.equal(f.rows.RewardLedgerEntry.length, 0);
});

test("provisioning never reclassifies an existing ordinary Enterprise wallet", async t => {
  const f = provisioningFixture(t);
  f.rows.LoyaltyWallet.push({ code: "ordinary", active: true, status: "OPEN", ownerType: "ENTERPRISE", ownerCode: "recipient" });
  const original = clone(f.rows);
  await assert.rejects(f.run());
  assert.deepEqual(f.rows, original);
});

test("provisioning changed intent refuses and incomplete write rolls back both records", async t => {
  const f = provisioningFixture(t);
  f.state.dropWrite = "LoyaltyWalletRewardBalance";
  await assert.rejects(f.run());
  assert.equal(f.rows.LoyaltyWallet.length, 0);
  f.state.dropWrite = undefined;
  await f.run(); const original = clone(f.rows);
  f.request.payload.reason = "Different intent";
  await assert.rejects(f.run());
  assert.deepEqual(f.rows, original);
});

test("real earn, sample safeguards and composition retain original authority and atomically persist test audit", async t => {
  const f = fixture(t), original = clone(f.request), result = await f.run();
  assert.equal(result.status, "CREDITED");
  assert.equal(result.ownerType, "ENTERPRISE");
  assert.equal(result.ownerCode, "recipient");
  assert.equal(result.testOnly, true);
  assert.equal(result.amount, "4.50");
  assert.equal(result.actorCode, "administrator");
  assert.equal(f.rows.LoyaltyWalletRewardBalance[0].available, "14.50");
  assert.equal(f.rows.LoyaltyWalletRewardBalance[0].earned, "14.50");
  assert.equal(f.rows.LoyaltyWalletRewardBalance[0].revision, 1);
  assert.equal(f.rows.RewardLedgerEntry.length, 1);
  assert.equal(f.rows.RewardLedgerEntry[0].entryType, "EARN");
  assert.equal(f.rows.RewardLedgerEntry[0].sourceType, "ENTERPRISE_TEST_CREDIT");
  assert.equal(f.rows.RewardLedgerEntry[0].metadata.testCredit.intent.reason, f.request.payload.reason);
  assert.equal(f.rows.RewardTestCreditOperation[0].ledgerEntryCode, result.ledgerEntryCode);
  assert.equal(f.state.commits, 1);
  assert.equal(f.state.proofCount, 3);
  assert.equal(new Set(f.state.profileCalls.filter(c => c.requestBody.nonce).map(c => c.requestBody.nonce)).size, 3);
  assert.deepEqual(f.request, original);
  assert.equal(f.request.transactionContext, undefined);
});

test("replay after spending preserves original posting and actor without replenishing balance", async t => {
  const f = fixture(t), original = await f.run();
  f.rows.LoyaltyWalletRewardBalance[0].available = "0.00";
  f.rows.LoyaltyWalletRewardBalance[0].spent = "14.50";
  f.rows.LoyaltyWalletRewardBalance[0].revision++;
  f.request.authData.loginId = "second-admin";
  const result = await f.run();
  assert.deepEqual(result, { ...original, status: "CURRENT" });
  assert.equal(f.rows.LoyaltyWalletRewardBalance[0].available, "0.00");
  assert.equal(f.rows.RewardLedgerEntry.length, 1);
});

test("same-key concurrent commands post once through real compose and join", async t => {
  const f = fixture(t), results = await Promise.all([f.run(), f.run()]);
  assert.deepEqual(results.map(r => r.status), ["CREDITED", "CURRENT"]);
  assert.equal(f.rows.RewardLedgerEntry.length, 1);
  assert.equal(f.rows.RewardTestCreditOperation.length, 1);
  assert.equal(f.rows.LoyaltyWalletRewardBalance[0].available, "14.50");
});

test("lost commit acknowledgement is recovered from durable receipt without another credit", async t => {
  const f = fixture(t); f.state.loseCommitAck = true;
  await assert.rejects(f.run(), /lost commit acknowledgement/);
  assert.equal((await f.run()).status, "CURRENT");
  assert.equal(f.rows.RewardLedgerEntry.length, 1);
  assert.equal(f.rows.LoyaltyWalletRewardBalance[0].available, "14.50");
});

test("altered idempotent command and tampered ledger audit are conflicts", async t => {
  const f = fixture(t); await f.run();
  f.request.payload.reason = "Different allocation";
  await assert.rejects(f.run(), { code: "ERR_LOYALTY_TEST_CREDIT_CONFLICT" });
  f.request.payload.reason = "Reviewed Enterprise demonstration allocation";
  f.rows.RewardLedgerEntry[0].metadata.testCredit.actor.actorCode = "forged";
  await assert.rejects(f.run(), { code: "ERR_LOYALTY_TEST_CREDIT_CONFLICT" });
  assert.equal(f.rows.RewardLedgerEntry.length, 1);
});

for (const name of ["LoyaltyWalletRewardBalance", "RewardLedgerEntry", "RewardTestCreditOperation"]) {
  test("rollback includes all participants when " + name + " fails", async t => {
    const f = fixture(t), before = clone(f.rows); f.state.failWrite = name;
    await assert.rejects(f.run(), /synthetic/);
    assert.deepEqual(f.rows, before);
    assert.equal(f.state.commits, 0);
  });
  test("durable readback detects unpersisted acknowledgement from " + name, async t => {
    const f = fixture(t), before = clone(f.rows); f.state.dropWrite = name;
    await assert.rejects(f.run(), { code: "ERR_LOYALTY_TEST_CREDIT_CONFLICT" });
    assert.deepEqual(f.rows, before);
  });
}

test("missing default-off configuration and actual environment mismatch refuse before Profile or storage", async t => {
  const f = fixture(t), selected = clone(f.configuration.loyalty.enterpriseTestCredits);
  for (const policy of [undefined, { ...selected, enabled: false }, { ...selected, allowedEnvironments: [] }]) {
    f.configuration.loyalty.enterpriseTestCredits = policy;
    await assert.rejects(f.run(), { code: "ERR_LOYALTY_TEST_CREDIT_UNAVAILABLE" });
  }
  f.configuration.loyalty.enterpriseTestCredits = selected;
  f.state.environment = "not-approved";
  await assert.rejects(f.run(), { code: "ERR_LOYALTY_TEST_CREDIT_UNAVAILABLE" });
  assert.equal(f.state.profileCalls.length, 0);
  assert.equal(f.state.reads, 0);
});

test("permission and native human access requirements cannot be replaced by a service or role flag", async t => {
  const f = fixture(t), original = clone(f.request.authData);
  for (const patch of [{ principalType: "service" }, { principalType: "customer" }, { isSystem: true },
    { authenticationMethod: "LINKED" }, { tokenType: "refresh" }, { sessionContext: {} }, { authVersion: 0 }, { tenant: "other" }]) {
    f.request.authData = { ...original, ...patch };
    await assert.rejects(f.run(), { code: "ERR_LOYALTY_TEST_CREDIT_FORBIDDEN" });
  }
  f.request.authData = original; f.state.permission = false;
  await assert.rejects(f.run(), { code: "ERR_LOYALTY_TEST_CREDIT_FORBIDDEN" });
  assert.equal(f.state.profileCalls.length, 0);
  assert.equal(f.state.reads, 0);
});

test("fresh nonce, native platform authority, actor, scope and auth version all bind Profile proof", async t => {
  const f = fixture(t);
  for (const patch of [{ nonce: "stale" }, { platformAdministrator: false }, { actorCode: "other" }, { tenant: "other" },
    { enterpriseCode: "recipient" }, { principalType: "service" }, { authVersion: 2 }, { permission: "loyalty.wallet.transfer" }]) {
    f.state.onProof = proof => Object.assign(proof, patch);
    await assert.rejects(f.run(), { code: "ERR_LOYALTY_TEST_CREDIT_FORBIDDEN" });
  }
  assert.equal(f.state.reads, 0);
});

test("Profile unavailability is not treated as platform authority", async t => {
  const f = fixture(t); f.state.profileUnavailable = true;
  await assert.rejects(f.run(), /Profile unavailable/);
  assert.equal(f.state.reads, 0);
});

test("revocation observed after posting rolls back receipt and accounting", async t => {
  const f = fixture(t), before = clone(f.rows);
  f.state.onProof = (proof, count) => { if (count === 3) proof.platformAdministrator = false; };
  await assert.rejects(f.run(), { code: "ERR_LOYALTY_TEST_CREDIT_FORBIDDEN" });
  assert.deepEqual(f.rows, before);
});

test("original credential and command mutation during evidence lookup is refused", async t => {
  const f = fixture(t);
  f.state.onProof = () => { f.request.authorization = "Bearer substituted"; };
  await assert.rejects(f.run(), { code: "ERR_LOYALTY_TEST_CREDIT_FORBIDDEN" });
  assert.equal(f.state.reads, 0);
});

test("environment change during accounting aborts the transaction", async t => {
  const f = fixture(t), before = clone(f.rows);
  f.state.onWrite = () => { f.state.environment = "changed"; };
  await assert.rejects(f.run(), { code: "ERR_LOYALTY_TEST_CREDIT_UNAVAILABLE" });
  assert.deepEqual(f.rows, before);
});

test("client environment, actor, owner, amount number or missing confirmation never grants funding", async t => {
  const f = fixture(t), input = clone(f.request.payload);
  for (const patch of [{ environmentCode: "isolated-test" }, { actorCode: "administrator" }, { ownerType: "ENTERPRISE" },
    { amount: 4.5 }, { confirmed: false }, { reason: " " }, { reason: "line\nbreak" }]) {
    f.request.payload = { ...input, ...patch };
    await assert.rejects(f.run(), { code: "ERR_LOYALTY_TEST_CREDIT_INVALID" });
  }
  assert.equal(f.state.reads, 0);
});

test("production or customer wallet and unmarked balance cannot be silently promoted to test targets", async t => {
  const f = fixture(t), wallet = clone(f.rows.LoyaltyWallet[0]), balance = clone(f.rows.LoyaltyWalletRewardBalance[0]);
  for (const patch of [{ metadata: {} }, { ownerType: "CUSTOMER" }, { status: "CLOSED" },
    { metadata: { sample: true, testOnly: true, testEnvironment: "different" } }]) {
    f.rows.LoyaltyWallet[0] = { ...clone(wallet), ...patch };
    await assert.rejects(f.run(), { code: "ERR_LOYALTY_TEST_CREDIT_INELIGIBLE" });
  }
  f.rows.LoyaltyWallet[0] = wallet;
  f.rows.LoyaltyWalletRewardBalance[0] = { ...balance, metadata: {} };
  await assert.rejects(f.run(), { code: "ERR_LOYALTY_TEST_CREDIT_INELIGIBLE" });
  f.rows.LoyaltyWalletRewardBalance.length = 0;
  await assert.rejects(f.run(), { code: "ERR_LOYALTY_TEST_CREDIT_INELIGIBLE" });
  assert.equal(f.state.writes, 0);
});

test("POINT earning and explicit governed reward selection are required", async t => {
  const f = fixture(t);
  f.rows.LoyaltyProgram[0].testCreditRewardTypeCodes = [];
  await assert.rejects(f.run(), { code: "ERR_LOYALTY_TEST_CREDIT_INELIGIBLE" });
  f.rows.LoyaltyProgram[0].testCreditRewardTypeCodes = ["points"];
  f.rows.LoyaltyRewardType[0].unitType = "CARBON";
  await assert.rejects(f.run(), { code: "ERR_LOYALTY_SAMPLE_CREDIT_UNAVAILABLE" });
  f.rows.LoyaltyRewardType[0].unitType = "POINT";
  f.rows.LoyaltyProgram[0].earningEnabled = false;
  await assert.rejects(f.run(), { code: "ERR_LOYALTY_SAMPLE_CREDIT_UNAVAILABLE" });
  assert.equal(f.state.writes, 0);
});

test("zero, negative and excess precision cannot be credited; exact decimal precision is governed", async t => {
  const f = fixture(t);
  for (const amount of ["0", "-1", "0.001", "NaN", "1e4"]) {
    f.request.payload.amount = amount;
    await assert.rejects(f.run());
  }
  assert.equal(f.state.writes, 0);
  f.request.payload.amount = "0.01";
  assert.equal((await f.run()).amount, "0.01");
  assert.equal(f.rows.LoyaltyWalletRewardBalance[0].available, "10.01");
});

test("unqualified transaction, database model and unique index refuse before record access", async t => {
  const f = fixture(t);
  f.configuration.loyalty.transactions.enabled = false;
  await assert.rejects(f.run());
  f.configuration.loyalty.transactions.enabled = true;
  f.state.noIndex = true;
  await assert.rejects(f.run());
  f.state.noIndex = false;
  f.models.rewardTestCreditOperation.dataBase = {};
  await assert.rejects(f.run(), { code: "ERR_LOYALTY_TEST_CREDIT_UNAVAILABLE" });
  assert.equal(f.state.reads, 0);
  assert.equal(f.state.writes, 0);
});


test("local ownership and explicit publication override physical role labels without bypassing admission", async t => {
  const f = fixture(t);
  SERVICE.DefaultRouterService = { getModuleServerConfig: () => ({ getOptions: () => ({ remoteOnly: true }) }) };
  await assert.rejects(f.run());

  SERVICE.DefaultRouterService = { getModuleServerConfig: () => ({ getOptions: () => ({ remoteOnly: false }) }) };
  for (const publication of [undefined, "STAGED", "ONLINE"]) {
    f.configuration.runtimeRole.publication = publication;
    await assert.rejects(f.run());
  }
  f.configuration.runtimeRole = { code: "UNRELATED_PHYSICAL_NAME", publication: "OPERATIONAL" };
  await f.run();
});

test("funding and provisioning preserve deployment admission and a stricter signed tenant at first use and replay", t => {
  const f = fixture(t), owner = f.configuration.loyalty.enterpriseTestCredits, scope = clone(owner);
  const get = CONFIG.get;
  CONFIG.get = (key, tenant) => key === "loyalty" && tenant === "tenant"
    ? { ...f.configuration.loyalty, enterpriseTestCredits: scope } : get(key);
  owner.enabled = null; scope.enabled = true;
  owner.provisioningEnabled = null; scope.provisioningEnabled = true;
  assert.equal(credit.policy("tenant").policy.enabled, null);
  assert.equal(credit.policy("tenant").policy.provisioningEnabled, null);
  scope.maximumReasonLength = 40;
  assert.equal(credit.policy("tenant").policy.maximumReasonLength, 40);
  f.request.payload.reason = "Reviewed tenant funding";
  const context = credit.context(f.request);
  scope.enabled = false;
  assert.throws(context.assertBound);
  scope.enabled = true; scope.allowedEnvironments = [];
  assert.throws(() => credit.policy("tenant"));
  scope.allowedEnvironments = owner.allowedEnvironments;
  scope.platformAdministratorEvidencePath = "/different";
  assert.throws(() => credit.policy("tenant"));
});

test("a generated denial or different credit operation cannot acknowledge a new movement", t => {
  fixture(t);
  const accepted = { code: "SUC_SAVE_00000", result: { code: "original" } };
  assert.equal(operations.confirmedInsert(accepted, "original"), true);
  for (const result of [{ ...accepted, code: "SUC_FIND_00000" }, { ...accepted, failed: true },
    { ...accepted, result: { code: "foreign" } }, { ...accepted, result: { code: "original", acknowledged: false } },
    { ...accepted, result: [accepted.result, accepted.result] }]) {
    assert.equal(operations.confirmedInsert(result, "original"), false);
  }
});
