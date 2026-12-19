/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";
const { test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const service = require("../src/service/cronjob/defaultCronJobScheduleDraftService");
const controller = require("../src/controller/defaultCronJobScheduleDraftController");
const facade = require("../src/facade/defaultCronJobFacade");
const activator = require("../src/service/interceptor/defaultJobActivatorInterceptorService");
const defaults = require("../config/properties");
const targetOwner = require("../src/service/cronjob/defaultCronJobScheduleTargetService");

/**
 * @module cronjob/test/cronJobScheduleDraft
 * @description Exercises draft admission, reviewed configuration, generated acknowledgements and no-scheduler behavior with isolated persistence doubles.
 * @layer test
 * @owner cronjob
 * @override Add deployment tests without substituting fixtures for live unique-index qualification.
 */
let config, calls, targets, rows, request;
test("source association is optional, exact, context-bound and included in review identity", async () => {
  const target = targets[0];
  const unbound = (await service.review(request)).data;
  target.sourceBinding = {
    moduleName: "copilotApi",
    sourceCode: "docs",
    policyDigest: "a".repeat(64),
  };
  const capability = await service.capabilities(request);
  assert.deepEqual(
    capability.data.targets[0].sourceBinding,
    target.sourceBinding,
  );
  assert.equal(capability.data.targets[0].context, undefined);
  const bound = (await service.review(request)).data;
  assert.notEqual(bound.reviewDigest, unbound.reviewDigest);
  assert.deepEqual(bound.sourceBinding, target.sourceBinding);
  const original = structuredClone(target.sourceBinding);
  for (const patch of [
    { policyDigest: "b".repeat(64) },
    { sourceCode: "other" },
    { moduleName: "../bad" },
    { permissions: ["*"] },
  ]) {
    target.sourceBinding = { ...original, ...patch };
    await assert.rejects(service.review(request));
  }
  assert.equal(calls.length, 0);
});
beforeEach(() => {
  config = structuredClone(defaults.cronjob);
  config.scheduleDrafts.enabled = true;
  targets = [
    {
      code: "refresh",
      label: "Knowledge refresh",
      tenantCode: "tenantA",
      enterpriseCode: "enterpriseA",
      runOnNode: "nodeA",
      triggerCode: "knowledgeRefresh",
      expressions: ["0 0 * * * *"],
      context: { sourceCode: "docs", expectedPolicyDigest: "a".repeat(64) },
    },
  ];
  calls = [];
  rows = [];
  request = {
    tenant: "tenantA",
    authData: {
      tokenType: "access",
      principalType: "human",
      tenant: "tenantA",
      entCode: "enterpriseA",
      loginId: "operator",
      permissions: ["cronjob.lifecycle.manage"],
    },
    body: {
      code: "refreshDocs",
      name: "Refresh documentation",
      targetCode: "refresh",
      expression: "0 0 * * * *",
    },
  };
  global.CONFIG = { get: (key) => (key === "nodeId" ? "nodeA" : config) };
  global.NODICS = { getEnvironmentName: () => "project", getSelectedEnvironmentName: () => "demo", getServerName: () => "process" };
  global.CLASSES = {
    CronJobError: class extends Error {
      constructor(code) {
        super(code);
        this.code = code;
      }
    },
  };
  global.SERVICE = {
    DefaultSecuredRequestPipelineService: {
      getGrantedPermissions: (input) => input.authData.permissions,
      getRouteActionAuthorizationConfig: () => ({}),
      isPermissionGranted: (permission, grants) => grants.includes(permission),
    },
    DefaultCronJobScheduleDraftService: service,
    DefaultCronJobScheduleTargetService: targetOwner,
    DefaultCronJobScheduleTargetRecordService: {
      get: async (input) => {
        targetOwner.guardRead(input);
        const selected = targets
          .filter((target) => target.tenantCode === input.tenant && target.enterpriseCode === input.query.enterpriseCode)
          .map((target) => {
            const binding = {
              projectCode: "project", environmentCode: "demo", serverCode: "process", enterpriseCode: target.enterpriseCode, runOnNode: target.runOnNode,
            };
            return {
              ...binding,
              code: targetOwner.identity(binding, target.code),
              active: true,
              targetCode: target.code,
              approvedBy: "approver",
              target: structuredClone(target),
            };
          });
        return { code: "SUC_FIND_00000", result: selected };
      },
    },
    DefaultCronJobService: {
      save: async (input) => {
        calls.push(input);
        rows.push(structuredClone(input.model));
        return { code: "SUC_SAVE_00000", result: structuredClone(input.model) };
      },
      get: async (input) => {
        calls.push(input);
        return { code: "SUC_FIND_00000", result: structuredClone(rows) };
      },
      getCronJobRuntimeService: () => {
        throw new Error("Scheduler must not be accessed");
      },
    },
  };
  global.FACADE = { DefaultCronJobFacade: facade };
});

/** Reviews once and prepares explicit confirmation. @returns {Promise<Object>} Review. */
async function review() {
  const { data } = await service.preview(request);
  request.body.reviewDigest = data.reviewDigest;
  request.body.confirmed = true;
  return data;
}

test("default disabled; scoped choices expose no business context or credentials", async () => {
  const bindings = require("../../../../nodics.foundation/modules/nConfig/src/service/defaultConfigurationBindingService");
  const { enabled, activationEnabled } = defaults.cronjob.scheduleDrafts;
  const baseline = bindings.resolve({ enabled, activationEnabled }, {}, { environmentVariables: {} });
  assert.deepEqual(baseline, { enabled: false, activationEnabled: false });
  const result = await service.capabilities(request);
  assert.equal(result.data.targets.length, 1);
  assert.equal(result.data.targets[0].context, undefined);
  request.authData.entCode = "other";
  assert.deepEqual((await service.capabilities(request)).data.targets, []);
  config.scheduleDrafts.enabled = false;
  assert.deepEqual((await service.capabilities(request)).data.targets, []);
});

test("only authorized scoped operators can approve and revoke a stored target", async (t) => {
  const schemaHandler = require("../../../../nodics.foundation/modules/nDatabase/database/src/service/schema/defaultDatabaseSchemaHandlerService");
  const previousEnums = global.ENUMS;
  t.after(() => { global.ENUMS = previousEnums; });
  global.ENUMS = Object.fromEntries(Object.entries(require("../src/utils/enums")).map(([name, { definition }]) =>
    [name, Object.fromEntries(definition.map(key => [key, { key }]))]));
  const schemas = structuredClone(require("../src/schemas/schemas").cronjob);
  const { cronJobScheduleTargetRecord: record } = schemaHandler.applyNamedSchemaPolicies("cronjob", schemas);
  assert.equal(record.service.enabled, true);
  assert.equal(record.router.enabled, false);
  assert.equal(record.backoffice.enabled, false);
  assert.throws(() => targetOwner.guardRead({}), { code: "ERR_JOB_00011" });
  assert.throws(() => targetOwner.guardWrite({}), { code: "ERR_JOB_00011" });

  const rows = new Map();
  SERVICE.DefaultSecuredRequestPipelineService.getEffectiveUserGroupCodes = (groups) => groups;
  SERVICE.DefaultSecuredRequestPipelineService.hasPlatformFullAccess = () => false;
  SERVICE.DefaultModelsUpdateInitializerService = { getAffectedCount: (result) => result.modifiedCount };
  SERVICE.DefaultCronJobScheduleTargetRecordService = {
    async get(input) {
      targetOwner.guardRead(input);
      assert.equal(input.options.skipItemCache, true);
      const records = [...rows.values()].filter((row) =>
        Object.entries(input.query).every(([key, value]) => row[key] === value),
      );
      return { code: "SUC_FIND_00000", count: records.length, result: structuredClone(records) };
    },
    async save(input) {
      targetOwner.guardWrite(input);
      assert.equal(input.options.insertOnly, true);
      if (rows.has(input.model.code)) return { code: "ERR_SAVE" };
      rows.set(input.model.code, structuredClone(input.model));
      return { code: "SUC_SAVE_00000", result: input.model };
    },
    async update(input) {
      targetOwner.guardWrite(input);
      assert.equal(input.options.upsert, false);
      const row = rows.get(input.query.code);
      const matches = row && Object.entries(input.query).every(([key, value]) => row[key] === value);
      if (matches) Object.assign(row, input.model.$set);
      return { code: "SUC_UPD_00000", result: { acknowledged: true, matchedCount: matches ? 1 : 0, modifiedCount: matches ? 1 : 0 } };
    },
  };

  const approval = {
    ...request,
    body: {
      code: "refresh",
      label: "Knowledge refresh",
      triggerCode: "knowledgeRefresh",
      expressions: ["0 0 * * * *"],
      confirmed: true,
    },
  };
  await assert.rejects(targetOwner.approve(approval), { code: "ERR_JOB_00010" });
  request.authData.userGroups = ["runtimeConfigAdminUserGroup"];
  await assert.rejects(targetOwner.approve({ ...approval, body: { ...approval.body, runOnNode: "other" } }));
  Object.assign(SERVICE.DefaultSecuredRequestPipelineService, {
    hasAcceptedTokenType: () => true, hasAccessGroup: () => true, hasRoutePermission: () => true
  });
  exposeTargetRoutes();
  approval.body.expectedScopeDigest = targetOwner.approvalScope(approval).digest;
  assert.equal((await targetOwner.approve(approval)).data.outcome, "APPROVED");
  await assert.rejects(targetOwner.approve(approval));
  assert.equal((await service.capabilities(request)).data.targets[0].runOnNode, "nodeA");

  const otherEnterprise = { ...request, authData: { ...request.authData, entCode: "other" }, body: { code: "refresh" } };
  assert.equal((await targetOwner.inspect(otherEnterprise)).data.outcome, "OUTCOME_UNKNOWN");
  assert.equal((await service.capabilities(otherEnterprise)).data.targets.length, 0);
  const beforeRevoke = await service.preview(request);
  const original = { ...request, body: { code: "refresh" } };
  assert.equal((await targetOwner.revoke({ ...original, body: { ...original.body, confirmed: true } })).data.outcome, "REVOKED");
  assert.equal((await targetOwner.inspect(original)).data.outcome, "REVOKED");
  assert.equal((await service.capabilities(request)).data.targets.length, 0);
  await assert.rejects(service.create({ ...request, body: { ...request.body, confirmed: true, reviewDigest: beforeRevoke.data.reviewDigest } }));
  assert.equal(calls.length, 0);
});

test("preview is non-mutating; confirmed save inserts an inactive exact definition and real activator stays idle", async () => {
  const preview = await review();
  assert.equal(calls.length, 0);
  const result = await service.create(request);
  assert.equal(result.data.outcome, "SAVED_INACTIVE");
  assert.equal(result.data.reviewDigest, preview.reviewDigest);
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].options, { insertOnly: true });
  assert.equal(calls[0].authData, request.authData);
  assert.equal(rows[0].active, false);
  assert.equal(rows[0].runOnInit, false);
  await activator.activateJob({ tenant: request.tenant, model: rows[0] }, {});
  assert.equal(rows[0].jobDetail.processTrigger.instanceCode, undefined);
});

for (const change of [
  (input) => {
    input.authData.tenant = "other";
  },
  (input) => {
    input.authData.entCode = "";
  },
  (input) => {
    input.authData.principalType = "service";
  },
  (input) => {
    input.authData.tokenType = "refresh";
  },
  (input) => {
    input.authData.isSystem = true;
  },
  (input) => {
    input.authData.permissions = [];
  },
])
  test(`denies invalid authority ${String(change)}`, async () => {
    change(request);
    await assert.rejects(service.preview(request), { code: "ERR_JOB_00010" });
    assert.equal(calls.length, 0);
  });

test("rejects arbitrary nodes, handlers, timing, selectors and unconfirmed saves", async () => {
  for (const field of [
    "authData",
    "tenant",
    "query",
    "options",
    "runOnNode",
    "active",
    "jobDetail",
  ]) {
    const input = structuredClone(request);
    input.body[field] = "forged";
    await assert.rejects(service.preview(input), { code: "ERR_JOB_00009" });
  }
  await assert.rejects(service.create(request));
  request.body.expression = "* * * * * *";
  await assert.rejects(service.preview(request));
  assert.equal(calls.length, 0);
});

test("configuration, timing, actor and enterprise drift invalidate a previous review", async () => {
  await review();
  for (const field of ["triggerCode", "runOnNode", "label"]) {
    const previous = targets[0][field];
    targets[0][field] = "changed";
    await assert.rejects(service.create(request));
    targets[0][field] = previous;
  }
  request.authData.loginId = "other";
  await assert.rejects(service.create(request));
  request.authData.loginId = "operator";
  request.authData.entCode = "other";
  await assert.rejects(service.create(request));
  assert.equal(calls.length, 0);
});

test("malformed, duplicate, over-limit and forged-provenance targets fail closed", async () => {
  const target = structuredClone(targets[0]);
  for (const invalid of [
    { expressions: ["invalid"] },
    { expressions: [] },
    { expressions: ["* * * * * *", "* * * * * *"] },
    { runOnNode: "http://host" },
    { context: { source: "forged" } },
    { context: { token: "secret" } },
    { context: { data: {} } },
    { context: { value: "a".repeat(257) } },
  ]) {
    targets = [{ ...target, ...invalid }];
    await assert.rejects(service.preview(request));
  }
  targets = [target, target];
  await assert.rejects(service.preview(request));
  assert.equal(calls.length, 0);
});

test("lost, negative, count-only, multiple and mutated acknowledgements remain uncertain without retry", async () => {
  await review();
  const replies = [
    undefined,
    { code: "ERR_SAVE", result: {} },
    { code: "SUC_SAVE_00000", result: { matchedCount: 1 } },
    { code: "SUC_SAVE_00000", acknowledged: false, result: {} },
    { code: "SUC_SAVE_00000", result: [] },
  ];
  for (const reply of replies) {
    let writes = 0;
    SERVICE.DefaultCronJobService.save = async () => {
      writes++;
      return reply;
    };
    await assert.rejects(service.create(request), { code: "ERR_JOB_00011" });
    assert.equal(writes, 1);
  }
  for (const transform of [
    (row) => [row, row],
    (row) => ({ ...row, acknowledged: false }),
    (row) => ({ ...row, active: true }),
    (row) => {
      row.jobDetail.processTrigger.context.sourceCode = "changed";
      return row;
    },
  ]) {
    SERVICE.DefaultCronJobService.save = async (input) => ({
      code: "SUC_SAVE_00000",
      result: transform(input.model),
    });
    await assert.rejects(service.create(request), { code: "ERR_JOB_00011" });
  }
});

test("original inspection works after disablement; absence, foreign actor or changed definition never permits replay", async () => {
  const preview = await review();
  await service.create(request);
  config.scheduleDrafts.enabled = false;
  request.body = { code: preview.code, reviewDigest: preview.reviewDigest };
  assert.equal((await service.inspect(request)).data.outcome, "SAVED_INACTIVE");
  assert.equal(
    calls.at(-1).query["jobDetail.scheduleDraft.enterpriseCode"],
    "enterpriseA",
  );
  assert.equal(calls.at(-1).searchOptions.pageSize, 2);
  request.authData.loginId = "other";
  assert.equal(
    (await service.inspect(request)).data.outcome,
    "OUTCOME_UNKNOWN",
  );
  request.authData.loginId = "operator";
  rows[0].trigger.expression = "* * * * * *";
  assert.equal(
    (await service.inspect(request)).data.outcome,
    "OUTCOME_UNKNOWN",
  );
  rows = [];
  assert.equal(
    (await service.inspect(request)).data.outcome,
    "OUTCOME_UNKNOWN",
  );
  assert.equal(calls.filter((call) => call.model).length, 1);
});

test("inspection failure exposes only the owner uncertainty status", async () => {
  const preview = await review();
  request.body = { code: preview.code, reviewDigest: preview.reviewDigest };
  SERVICE.DefaultCronJobService.get = async () => {
    throw new Error("private adapter details");
  };
  await assert.rejects(service.inspect(request), {
    code: "ERR_JOB_00011",
    message: "ERR_JOB_00011",
  });
});

test("lost insert acknowledgement is inspected without another write", async () => {
  const preview = await review();
  SERVICE.DefaultCronJobService.save = async (input) => {
    calls.push(input);
    rows.push(structuredClone(input.model));
    throw new Error("Response lost after insertion");
  };
  await assert.rejects(service.create(request), { code: "ERR_JOB_00011" });
  request.body = { code: preview.code, reviewDigest: preview.reviewDigest };
  assert.equal((await service.inspect(request)).data.outcome, "SAVED_INACTIVE");
  assert.equal(calls.filter((call) => call.model).length, 1);
});

test("concurrent same-code inserts retain the winner and never convert a conflict into an update", async () => {
  await review();
  SERVICE.DefaultCronJobService.save = async (input) => {
    calls.push(input);
    assert.equal(input.options.insertOnly, true);
    if (rows.some((row) => row.code === input.model.code))
      throw new Error("Unique identity conflict");
    rows.push(structuredClone(input.model));
    return { code: "SUC_SAVE_00000", result: structuredClone(input.model) };
  };
  const results = await Promise.allSettled([
    service.create(request),
    service.create(request),
  ]);
  assert.equal(
    results.filter((result) => result.status === "fulfilled").length,
    1,
  );
  assert.equal(rows.length, 1);
  assert.equal(calls.length, 2);
  assert.equal(rows[0].active, false);
});

test("controller preserves verified identity, rejects body authority and sets no-store; routes are secured", async () => {
  let received, cache;
  FACADE.DefaultCronJobFacade = {
    previewScheduleDraft: async (input) => {
      received = input;
      return { ok: true };
    },
  };
  const body = {
    tenant: "forged",
    authData: { loginId: "forged" },
    options: { insertOnly: false },
  };
  await controller.preview({
    ...request,
    httpRequest: { body },
    httpResponse: {
      setHeader: (key, value) => {
        cache = [key, value];
      },
    },
  });
  assert.equal(received.authData, request.authData);
  assert.equal(received.tenant, request.tenant);
  assert.equal(received.options, undefined);
  assert.deepEqual(cache, ["Cache-Control", "no-store"]);
  await new Promise((resolve, reject) =>
    controller.preview(
      { ...request, httpRequest: { body } },
      (error, result) => (error ? reject(error) : resolve(result)),
    ),
  );
  for (const route of Object.values(
    require("../src/router/routers").cronjob.scheduleDrafts,
  )) {
    assert.equal(route.secured, true);
    assert.equal(route.permission, "cronjob.lifecycle.manage");
    assert.equal(route.controller, "DefaultCronJobScheduleDraftController");
  }
});

test("draft and activation launch inputs are independent and typed", () => {
  const bindings = require("../../../../nodics.foundation/modules/nConfig/src/service/defaultConfigurationBindingService");
  const { enabled, activationEnabled } = defaults.cronjob.scheduleDrafts;
  for (const [name, field] of [
    ["NODICS_CRON_SCHEDULE_DRAFTS_ENABLED", "enabled"],
    ["NODICS_CRON_SCHEDULE_ACTIVATION_ENABLED", "activationEnabled"],
  ]) {
    const resolve = value => bindings.resolve({ enabled, activationEnabled }, {},
      { environmentVariables: { [name]: value } });
    assert.deepEqual(resolve("true"), { enabled: field === "enabled", activationEnabled: field === "activationEnabled" });
    assert.deepEqual(resolve("false"), { enabled: false, activationEnabled: false });
    assert.throws(() => resolve("invalid"), /boolean/i);
  }
});

test("post-save activation keeps the original tenant and code until the selected runtime completes", async (t) => {
  const enums = global.ENUMS;
  t.after(() => { global.ENUMS = enums; });
  global.ENUMS = { CronJobState: { NEW: { key: "NEW" } } };
  const created = [], starts = [], messages = [];
  let finishCreation;
  const runtime = {
    createJob(token, definition) {
      created.push({ token, definition });
      return new Promise(resolve => { finishCreation = resolve; });
    },
    async startJobs(tenant, codes) {
      starts.push({ tenant, codes });
      return { result: [], failed: ["schedule unavailable"] };
    },
  };
  global.SERVICE.DefaultCronJobService = { getCronJobRuntimeService: () => runtime };
  global.NODICS.getInternalAuthToken = tenant => tenant === "tenantA" ? "fixtureToken" : undefined;
  const hook = Object.assign({}, activator, { LOG: {
    info: value => messages.push(["info", value]), error: value => messages.push(["error", value]),
  } });
  for (const active of [false, "false", "true"]) {
    assert.equal(await hook.activateJob({ tenant: "tenantA", model: { active, state: "NEW" } }), true);
  }
  assert.equal(created.length, 0);
  const saved = { tenant: "tenantA", model: { code: "original", active: true, state: "NEW" } };
  assert.equal(await hook.activateJob(saved), true);
  assert.equal(created.length, 1);
  assert.equal(created[0].token, "fixtureToken");
  assert.equal(created[0].definition.tenant, "tenantA");
  assert.deepEqual(starts, []);
  saved.model.code = "changed";
  saved.tenant = "tenantB";
  finishCreation();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(created[0].definition.code, "original");
  assert.deepEqual(starts, [{ tenant: "tenantA", codes: ["original"] }]);
  assert.deepEqual(messages, [["error", { result: [], failed: ["schedule unavailable"] }]]);
});

test("a different generated operation cannot establish an inactive schedule", async () => {
  await review();
  const save = SERVICE.DefaultCronJobService.save;
  SERVICE.DefaultCronJobService.save = async input => ({ ...await save(input), code: "SUC_FIND_00000" });
  await assert.rejects(service.create(request), { code: "ERR_JOB_00011" });
  const read = SERVICE.DefaultCronJobService.get;
  request.body = { code: request.body.code, reviewDigest: request.body.reviewDigest };
  SERVICE.DefaultCronJobService.get = async input => ({ ...await read(input), code: "SUC_SAVE_00000" });
  await assert.rejects(service.inspect(request), { code: "ERR_JOB_00011" });
});

/** Install the exact route metadata used by the signed approval and inspection client. */
function exposeTargetRoutes() {
  NODICS.getRouter = key => {
    const row = require("../src/router/routers").cronjob.scheduleTargetAdmin[key.split("_").at(-1)];
    return { ...row, moduleName:"cronjob", active:true, method:row.method.toLowerCase() };
  };
  SERVICE.DefaultRequestHandlerPipelineService = {
    getApiExposureCategory:route=>route.apiExposure, isApiExposureEnabled:category=>category==="processManagement"
  };
}

test("target first use binds approval to the verified manager and node without starting a schedule", async () => {
  assert.equal((await service.capabilities(request)).data.approvalScope, undefined);
  Object.assign(SERVICE.DefaultSecuredRequestPipelineService, {
    getEffectiveUserGroupCodes: groups => groups, hasPlatformFullAccess: () => false,
    hasAcceptedTokenType: () => true, hasAccessGroup: () => true,
    hasRoutePermission: input => input.router.permission === "cronjob.lifecycle.manage"
  });
  assert.equal((await service.capabilities(request)).data.approvalScope, undefined);
  request.authData.userGroups = ["runtimeConfigAdminUserGroup"];
  exposeTargetRoutes();
  const { approvalScope } = (await service.capabilities(request)).data;
  SERVICE.DefaultRequestHandlerPipelineService.isApiExposureEnabled = () => false;
  assert.equal((await service.capabilities(request)).data.approvalScope,undefined);
  exposeTargetRoutes();
  assert.equal(approvalScope.node, "nodeA");
  request.body = { code: "example", label: "Example", triggerCode: "sampleTrigger",
    expressions: ["0 0 * * * *"], confirmed: true, expectedScopeDigest: approvalScope.digest };
  const original = CONFIG.get;
  CONFIG.get = key => key === "nodeId" ? "nodeB" : original(key);
  await assert.rejects(targetOwner.approve(request));
  CONFIG.get = original;
  assert.equal((await service.capabilities(request)).data.approvalScope.digest,approvalScope.digest);
  assert.equal(rows.length, 0);
});

test("inactive Init rechecks the exact target and trigger after Process yields", async () => {
  const owner = { ...service, assertManagementRoute() {} };
  targets[0].context = {};
  const row = { code: "job", name: "Reminder", status: "NEW", state: "NEW", active: false, runOnInit: false,
    runOnNode: "nodeA", start: "2026-01-01T00:00:00Z", priority: 1, logResult: false,
    jobDetail: { processTrigger: { triggerCode: targets[0].triggerCode } }, trigger: { expression: targets[0].expressions[0] } };
  const trigger = { code: targets[0].triggerCode, triggerType: "CRON", ownerModule: "source", cronJobCode: "job",
    active: false, status: "DRAFT" };
  const check = () => owner.assertInactiveDraftImport(request, "source", [row]);
  const original = structuredClone(targets);
  for (const change of [
    () => { targets = []; },
    () => { targets[0].expressions = ["0 0 1 * * *"]; },
    () => { row.trigger.expression = "* * * * * *"; },
    result => { result.triggerType = "MANUAL"; },
    result => { result.code = "different"; },
  ]) {
    targets = structuredClone(original);
    row.trigger.expression = original[0].expressions[0];
    SERVICE.DefaultProcessRuntimeLifecycleService = { requireTrigger: async () => {
      const value = { ...trigger };
      change(value);
      return value;
    } };
    await assert.rejects(check());
  }
  SERVICE.DefaultProcessRuntimeLifecycleService.requireTrigger = async () => trigger;
  await check();
  assert.equal(rows.length, 0);
});
