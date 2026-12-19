/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics - Copyright (c) 2026. Governed by the root LICENSE. */
"use strict";
/**
 * @module cronjob/test/cronJobScheduleLifecycle
 * @description Tests actor-bound CAS activation, runtime evidence and no-replay recovery.
 * @layer test
 * @owner cronjob
 * @override Extend the cronjob test fixtures and expectations when this owner contract changes.
 */
const { test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const { isDeepStrictEqual } = require("node:util");
const drafts = require("../src/service/cronjob/defaultCronJobScheduleDraftService");
const lifecycle = require("../src/service/cronjob/defaultCronJobScheduleLifecycleService");
let config, row, targets, calls, lose, runtime;
const request = (body) => ({
  tenant: "tenant",
  authData: {
    tenant: "tenant",
    entCode: "enterprise",
    loginId: "operator",
    tokenType: "access",
    principalType: "human",
    permissions: ["cronjob.lifecycle.manage"],
  },
  body,
});
beforeEach(async () => {
  calls = [];
  lose = false;
  global.CLASSES = { CronJobError: class extends Error {} };
  global.NODICS = { getInternalAuthToken: () => "runtime-fixture-token" };
  config = {
    scheduleDrafts: {
      enabled: true,
      activationEnabled: true,
    },
  };
  targets = [
    {
      code: "docs",
      label: "Documents",
      runOnNode: "automation",
      triggerCode: "refreshDocs",
      expressions: ["0 0 * * * *"],
      context: {},
    },
  ];
  global.CONFIG = { get: (key) => (key === "nodeId" ? "automation" : config) };
  runtime = {
    jobPool: {},
    async createJob(token, definition) {
      calls.push("create");
      let active = false;
      const timer = {
        running: false,
        cronTime: { zone: "UTC" },
        nextDate: () => new Date("2027-01-01T00:00:00.000Z"),
      };
      this.jobPool.tenant ||= {};
      this.jobPool.tenant[definition.code] = {
        getDefinition: () => definition,
        getCronJob: () => timer,
        isActive: () => active,
        isRunning: () => false,
        start: () => {
          active = true;
          timer.running = true;
        },
        stop: () => {
          active = false;
          timer.running = false;
        },
      };
      row.state = "CREATED";
    },
    async startJob(tenant, code) {
      calls.push("start");
      this.jobPool[tenant][code].start();
      if (lose) throw new Error("lost start response");
    },
    async stopJob(tenant, code) {
      calls.push("stop");
      this.jobPool[tenant]?.[code]?.stop();
    },
    async removeJob(tenant, code) {
      calls.push("remove");
      delete this.jobPool[tenant][code];
    },
  };
  global.SERVICE = {
    DefaultCronJobScheduleDraftService: drafts,
    DefaultCronJobScheduleTargetService: {
      list: async () => targets.map((target) => drafts.normalizeTarget(target)),
    },
    DefaultCronJobRuntimeService: runtime,
    DefaultSecuredRequestPipelineService: {
      getGrantedPermissions: (r) => r.authData.permissions,
      getRouteActionAuthorizationConfig: () => ({}),
      isPermissionGranted: (grant, permissions) => permissions.includes(grant),
    },
    DefaultProcessRuntimeLifecycleService: {
      inspectScheduleTrigger: async () => ({
        triggerCode: "refreshDocs",
        definitionCode: "knowledgeRefresh",
        version: 1,
        graph: { nodes: [] },
        cronJobCode: null,
      }),
    },
    DefaultCronJobService: {
      assertOperational: async () => ({}),
      get: async () => ({
        code: "SUC_FIND_00000",
        result: row ? [structuredClone(row)] : [],
      }),
      update: async (r) => {
        const matched = Object.entries(r.query).every(([key, value]) =>
          isDeepStrictEqual(row[key] ?? null, value),
        );
        if (matched) Object.assign(row, structuredClone(r.model));
        return {
          code: "SUC_UPD_00000",
          result: { acknowledged: true, matchedCount: matched ? 1 : 0, modifiedCount: matched ? 1 : 0 },
        };
      },
    },
  };
  row = (await drafts.review(
    request({
      code: "docsJob",
      name: "Documentation refresh",
      targetCode: "docs",
      expression: "0 0 * * * *",
    }),
  )).model;
});
/** Builds a reviewed command without changing business state. */
async function command(intent = "ACTIVATE", revision = 0) {
  const body = { code: row.code, intent, expectedRevision: revision };
  const preview = await lifecycle.preview(request(body));
  return request({
    ...body,
    confirmed: true,
    reviewDigest: preview.data.reviewDigest,
  });
}
test("a reviewed Init row remains dormant until the original actor confirms activation", async () => {
  const source = { ...row, priority: 900, start: "2026-01-01T00:00:00.000Z", logResult: true,
    jobDetail: { processTrigger: { triggerCode: "refreshDocs" } } };
  const owner = { ...drafts, assertManagementRoute() {} };
  const processOwner = SERVICE.DefaultProcessRuntimeLifecycleService;
  processOwner.requireTrigger = async () => ({ code: "refreshDocs", triggerType: "CRON",
    ownerModule: "docs", cronJobCode: source.code, active: false, status: "DRAFT" });
  row = source;
  await assert.rejects(command());
  [row] = await owner.assertInactiveDraftImport(request({}), "docs", [source]);
  assert.equal(row.priority, 900);
  assert.equal(row.active, false);
  const other = await command();
  other.authData.loginId = "another";
  await assert.rejects(lifecycle.execute(other));
  row.priority++;
  await assert.rejects(command());
  row.priority--;
  const approval = await command();
  assert.deepEqual(calls, []);
  assert.equal((await lifecycle.execute(approval)).data.state, "ACTIVE");
  assert.deepEqual(calls, ["create", "start"]);
});
test("review is inert; activation, inspection, stop and reactivation use the original Cron pool", async () => {
  const start = await command();
  assert.deepEqual(calls, []);
  const draft = (await lifecycle.inspect(request({ code: row.code }))).data;
  assert.equal(draft.state, "SAVED_INACTIVE");
  assert.equal(draft.timing.nextRunAt, null);
  assert.ok(draft.timing.timeZone);
  const active = (await lifecycle.execute(start)).data;
  assert.equal(active.state, "ACTIVE");
  assert.deepEqual(active.timing, {
    expression: "0 0 * * * *",
    timeZone: "UTC",
    nextRunAt: "2027-01-01T00:00:00.000Z",
  });
  assert.deepEqual(calls, ["create", "start"]);
  config.scheduleDrafts.activationEnabled = false;
  assert.equal(
    (await lifecycle.inspect(request({ code: row.code }))).data.state,
    "ACTIVE",
  );
  assert.equal(
    (await lifecycle.execute(await command("DEACTIVATE", 1))).data.state,
    "INACTIVE",
  );
  config.scheduleDrafts.activationEnabled = true;
  assert.equal(
    (await lifecycle.execute(await command("ACTIVATE", 2))).data.state,
    "ACTIVE",
  );
  assert.deepEqual(calls, [
    "create",
    "start",
    "stop",
    "remove",
    "create",
    "start",
  ]);
});
test("lost start response stays uncertain; evidence reconciliation never invokes the runtime again", async () => {
  lose = true;
  const start = await command();
  await assert.rejects(lifecycle.execute(start));
  assert.equal(
    (await lifecycle.inspect(request({ code: row.code }))).data.state,
    "OUTCOME_UNKNOWN",
  );
  await assert.rejects(lifecycle.execute(start));
  config.scheduleDrafts.activationEnabled = false;
  assert.equal(
    (
      await lifecycle.reconcile(
        request({ code: row.code, expectedRevision: 1 }),
      )
    ).data.state,
    "ACTIVE",
  );
  assert.deepEqual(calls, ["create", "start"]);
});
test("missing pool, misleading wrapper flag or a foreign original command cannot establish activation", async () => {
  lose = true;
  await assert.rejects(lifecycle.execute(await command()));
  const job = runtime.jobPool.tenant.docsJob;
  job.getCronJob().running = false;
  assert.equal(
    (
      await lifecycle.reconcile(
        request({ code: row.code, expectedRevision: 1 }),
      )
    ).data.state,
    "OUTCOME_UNKNOWN",
  );
  job.getCronJob().running = true;
  job.getDefinition().jobDetail.scheduleLifecycle.reviewDigest = "b".repeat(64);
  assert.equal(
    (
      await lifecycle.reconcile(
        request({ code: row.code, expectedRevision: 1 }),
      )
    ).data.state,
    "OUTCOME_UNKNOWN",
  );
  delete runtime.jobPool.tenant.docsJob;
  assert.equal(
    (
      await lifecycle.reconcile(
        request({ code: row.code, expectedRevision: 1 }),
      )
    ).data.state,
    "OUTCOME_UNKNOWN",
  );
});
test("denies gate, actor, scope, changed target/version and extra body before activation", async () => {
  const start = await command();
  for (const patch of [
    { entCode: "foreign" },
    { loginId: "foreign" },
    { permissions: [] },
    { tokenType: "refresh" },
    { principalType: "service" },
  ]) {
    await assert.rejects(
      lifecycle.execute({
        ...start,
        authData: { ...start.authData, ...patch },
      }),
    );
  }
  await assert.rejects(
    lifecycle.execute({ ...start, body: { ...start.body, handler: "other" } }),
  );
  targets[0].context.changed = true;
  await assert.rejects(lifecycle.execute(start));
  delete targets[0].context.changed;
  SERVICE.DefaultProcessRuntimeLifecycleService.inspectScheduleTrigger =
    async () => ({ version: 2 });
  await assert.rejects(lifecycle.execute(start));
  config.scheduleDrafts.activationEnabled = false;
  await assert.rejects(command());
  assert.deepEqual(calls, []);
});
test("concurrent confirmed commands cannot both claim a draft", async () => {
  const start = await command();
  const results = await Promise.allSettled([
    lifecycle.execute(start),
    lifecycle.execute(start),
  ]);
  assert.equal(
    results.filter((value) => value.status === "fulfilled").length,
    1,
  );
  assert.deepEqual(calls, ["create", "start"]);
});
test("a stop cannot race the original activation while its timer is starting", async () => {
  let entered, release;
  const starting = new Promise((resolve) => {
    entered = resolve;
  });
  const waiting = new Promise((resolve) => {
    release = resolve;
  });
  const originalStart = runtime.startJob.bind(runtime);
  runtime.startJob = async (...args) => {
    entered();
    await waiting;
    return originalStart(...args);
  };
  const activation = lifecycle.execute(await command());
  await starting;
  try {
    await assert.rejects(lifecycle.execute(await command("DEACTIVATE", 1)));
    assert.deepEqual(calls, ["create"]);
  } finally {
    release();
  }
  assert.equal((await activation).data.state, "ACTIVE");
  assert.equal(
    (await lifecycle.execute(await command("DEACTIVATE", 1))).data.state,
    "INACTIVE",
  );
  assert.deepEqual(calls, ["create", "start", "stop"]);
});

test('a reviewed owner action remains scoped to its original target, Enterprise, version, receiver and live activation', async () => {
  const process = SERVICE.DefaultProcessRuntimeLifecycleService;
  const value = { triggerCode: 'refreshDocs', definitionCode: 'knowledgeRefresh', version: 1, graph: { nodes: [] },
    cronJobCode: 'docsJob', scheduledAction: { key: 'knowledge.refresh', receiver: { server: 'knowledge' }, checksum: 'a'.repeat(64) } };
  process.inspectScheduleTrigger = async () => structuredClone(value);
  Object.assign(global.NODICS, { getEnvironmentName: () => 'project', getSelectedEnvironmentName: () => 'env', getServerName: () => 'process' });
  SERVICE.DefaultCronJobScheduleTargetService.find = async (_r, b, code) =>
    b.enterpriseCode === 'enterprise' && code === 'docs' && targets.length ? { row: { active: true }, target: targets[0] } : undefined;
  const req = request({});
  await lifecycle.execute(await command());
  const first = await lifecycle.currentScheduledAction(req, value, row.code, 'enterprise');
  assert.equal(first.revision, 1);
  assert.equal(first.actor, 'operator');
  await assert.rejects(lifecycle.currentScheduledAction(req, value, row.code, 'foreign'));
  await assert.rejects(lifecycle.currentScheduledAction(req, { ...value, scheduledAction: { ...value.scheduledAction, checksum: 'c'.repeat(64) } }, row.code, 'enterprise'));
  const original = targets.shift();
  await assert.rejects(lifecycle.currentScheduledAction(req, value, row.code, 'enterprise'));
  targets.push(original);
  await lifecycle.execute(await command('DEACTIVATE', 1));
  await assert.rejects(lifecycle.currentScheduledAction(req, value, row.code, 'enterprise'));
  await lifecycle.execute(await command('ACTIVATE', 2));
  const resumed = await lifecycle.currentScheduledAction(req, value, row.code, 'enterprise');
  assert.notEqual(resumed.digest, first.digest);
  assert.equal(resumed.revision, 3);
  assert.throws(() => lifecycle.protectScheduledAction({ model: { $set: { 'jobDetail.scheduleLifecycle.scheduledActionAuthority': value.scheduledAction } } }));
});
