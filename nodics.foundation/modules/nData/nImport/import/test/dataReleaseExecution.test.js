/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics - Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
/**
 * @module import/test/dataReleaseExecution.test
 * @description Covers the scenarios “reload and new service instance continue the recorded exact plan without repeating a completed release” and “lost owner acknowledgement is reconciled from its exact installation receipt without replay”.
 * @layer test
 * @owner import
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const implementation = require("../src/service/release/defaultDataReleaseExecutionService");
const clone = (value) => JSON.parse(JSON.stringify(value));
function fixture(t) {
  const previous = { SERVICE: global.SERVICE, NODICS: global.NODICS };
  t.after(() => Object.assign(global, previous));
  const records = new Map(),
    installations = new Map(),
    writes = [];
  let permitted = true,
    loseAck = false,
    skipReceipt = false,
    failCheckpoint = false;
  const instance = () => ({ ...implementation });
  const service = instance();
  global.NODICS = {
    getEnvironmentName: () => "project",
    getSelectedEnvironmentName: () => "local",
    getServerName: () => "runtime",
  };
  const request = {
    tenant: "tenant-a",
    authData: {
      tenant: "tenant-a",
      principalId: "operator",
      principalType: "human",
      tokenType: "access",
      enterpriseCode: "enterprise-a",
    },
    releaseRequest: { dataType: "sample", continuation: true },
  };
  const plan = {
    tenant: "tenant-a",
    dataType: "sample",
    releases: ["first", "second"].map((name) => ({
      releaseCode: "example:" + name,
      version: "0.0.1",
      checksum: name,
    })),
  };
  const owner = {
    error: (code, message) => Object.assign(new Error(message), { code }),
    clientActions: () => (permitted ? ["install"] : []),
    publicReferenceReleases: () => [],
    preflight: async () => ({
      data: {
        validation: { ready: true },
        releases: plan.releases.map((item) => ({
          ...item,
          status: installations.has(item.releaseCode)
            ? "CURRENT"
            : "NOT_INSTALLED",
        })),
      },
    }),
    installationCode: (_, release) => release.releaseCode,
    getInstallations: async () => clone([...installations.values()]),
    operationReleases: async (active) =>
      active.releases.map((item) => ({
        ...item,
        status: installations.has(item.releaseCode)
          ? "CURRENT"
          : "NOT_INSTALLED",
      })),
    executePreparedPlan: async (_, active) => {
      const executionId = service.executionIdentity(active);
      assert.ok(
        executionId,
        "only privately bound execution may reuse the durable identity",
      );
      assert.equal(active.releases.length, 1);
      const release = active.releases[0];
      writes.push(release.releaseCode);
      if (!skipReceipt)
        installations.set(release.releaseCode, {
          ...release,
          code: release.releaseCode,
          status: "CURRENT",
          executionId,
          runId: "run-" + writes.length,
        });
      if (loseAck) throw new Error("response lost after owner commit");
    },
  };
  global.SERVICE = {
    DefaultDataReleaseService: owner,
    DefaultDataReleaseExecutionService: service,
    DefaultIdentityGovernanceService: {
      getSystemAuthData: () => ({ isSystem: true }),
    },
    DefaultDataReleaseExecutionRecordService: {
      get: async (input) => ({
        code: "SUC_FIND_00000",
        result: [...records.values()]
          .filter((row) =>
            Object.entries(input.query).every(
              ([key, value]) => row[key] === value,
            ),
          )
          .map(clone),
      }),
      save: async (input) => {
        assert.equal(input.options.insertOnly, undefined);
        assert.deepEqual(input.query, {
          code: input.model.code,
          scopeKey: input.model.scopeKey,
          revision: 0,
        });
        if (records.has(input.model.code)) throw new Error("duplicate");
        const row = { ...clone(input.model), revision: 1 };
        records.set(row.code, row);
        return { code: "SUC_SAVE_00000", result: clone(row) };
      },
      update: async (input) => {
        if (failCheckpoint) throw new Error("persistence unavailable");
        const row = records.get(input.query.code);
        if (
          !row ||
          row.revision !== input.query.revision ||
          row.scopeKey !== input.query.scopeKey
        )
          return { code: "SUC_UPD_00000", result: { acknowledged: true, matchedCount: 0, modifiedCount: 0 } };
        records.set(row.code, {
          ...row,
          ...clone(input.model),
          revision: row.revision + 1,
        });
        return { code: "SUC_UPD_00000", result: { acknowledged: true, matchedCount: 1, modifiedCount: 1 } };
      },
    },
  };
  return {
    service,
    instance,
    request,
    plan,
    records,
    installations,
    writes,
    owner,
    permission: (value) => {
      permitted = value;
    },
    loseAck: (value) => {
      loseAck = value;
    },
    skipReceipt: (value) => {
      skipReceipt = value;
    },
    failCheckpoint: (value) => {
      failCheckpoint = value;
    },
  };
}
test("reload and new service instance continue the recorded exact plan without repeating a completed release", async (t) => {
  const f = fixture(t),
    first = (await f.service.continue(f.request, f.plan)).data.execution;
  assert.equal(first.status, "READY");
  assert.equal(first.completed, 1);
  const reloaded = f.instance();
  const inspected = (
    await reloaded.inspect({ ...f.request, executionCode: first.code })
  ).data;
  assert.deepEqual(inspected, first);
  const second = (
    await reloaded.continue(
      {
        ...f.request,
        releaseRequest: {
          ...f.request.releaseRequest,
          executionCode: first.code,
        },
      },
      f.plan,
    )
  ).data.execution;
  assert.equal(second.code, first.code);
  assert.equal(second.status, "COMPLETED");
  await reloaded.continue(f.request, f.plan);
  assert.deepEqual(f.writes, ["example:first", "example:second"]);
});
test("lost owner acknowledgement is reconciled from its exact installation receipt without replay", async (t) => {
  const f = fixture(t);
  f.loseAck(true);
  const result = (await f.service.continue(f.request, f.plan)).data.execution;
  assert.equal(result.status, "READY");
  assert.equal(result.completed, 1);
  assert.deepEqual(f.writes, ["example:first"]);
});
test("uncertain writes remain blocked across a new service instance, with no timeout takeover", async (t) => {
  const f = fixture(t);
  f.skipReceipt(true);
  f.loseAck(true);
  const first = (await f.service.continue(f.request, f.plan)).data.execution;
  assert.equal(first.status, "UNCERTAIN");
  const second = (await f.instance().continue(f.request, f.plan)).data
    .execution;
  assert.equal(second.code, first.code);
  assert.equal(second.status, "UNCERTAIN");
  assert.deepEqual(f.writes, ["example:first"]);
});
test("wrong receipt execution identity or checksum cannot acknowledge a completed release", async (t) => {
  const f = fixture(t);
  f.skipReceipt(true);
  f.loseAck(true);
  const first = (await f.service.continue(f.request, f.plan)).data.execution;
  f.installations.set("example:first", {
    code: "example:first",
    status: "CURRENT",
    version: "0.0.1",
    checksum: "first",
    executionId: "other",
    runId: "other-run",
  });
  assert.equal(
    (await f.service.continue(f.request, f.plan)).data.execution.status,
    "UNCERTAIN",
  );
  f.installations.get("example:first").executionId = first.code;
  f.installations.get("example:first").checksum = "changed";
  assert.equal(
    (await f.service.continue(f.request, f.plan)).data.execution.status,
    "UNCERTAIN",
  );
  assert.equal(f.writes.length, 1);
});
test("competing continuation commands cannot both dispatch the same release", async (t) => {
  const f = fixture(t);
  const results = await Promise.allSettled([
    f.service.continue(f.request, f.plan),
    f.service.continue(f.request, f.plan),
  ]);
  assert.ok(results.some((result) => result.status === "fulfilled"));
  assert.deepEqual(f.writes, ["example:first"]);
});
test("intent persistence failure dispatches nothing", async (t) => {
  const f = fixture(t);
  f.failCheckpoint(true);
  await assert.rejects(
    f.service.continue(f.request, f.plan),
    /persistence unavailable/,
  );
  assert.equal(f.writes.length, 0);
});
test("revoked permission, service identity, another tenant and another operator cannot continue the recorded plan", async (t) => {
  const f = fixture(t),
    first = (await f.service.continue(f.request, f.plan)).data.execution;
  const request = {
    ...f.request,
    releaseRequest: { ...f.request.releaseRequest, executionCode: first.code },
  };
  f.permission(false);
  await assert.rejects(f.service.continue(request, f.plan), /cannot continue/);
  f.permission(true);
  await assert.rejects(
    f.service.continue({ ...request, tenant: "tenant-b" }, f.plan),
    /scope differs/,
  );
  await assert.rejects(
    f.service.continue(
      { ...request, authData: { ...request.authData, principalId: "other" } },
      f.plan,
    ),
    /does not match/,
  );
  await assert.rejects(
    f.service.continue(
      {
        ...request,
        authData: { ...request.authData, principalType: "service" },
      },
      f.plan,
    ),
    /Native employee/,
  );
  await assert.rejects(
    f.service.inspect({
      ...request,
      tenant: "tenant-b",
      executionCode: first.code,
    }),
    /unavailable/,
  );
  assert.equal(f.writes.length, 1);
});
test("source changes cannot continue a pinned execution and caller execution flags cannot mint private admission", async (t) => {
  const f = fixture(t),
    first = (await f.service.continue(f.request, f.plan)).data.execution;
  const changed = clone(f.plan);
  changed.releases[1].checksum = "changed";
  await assert.rejects(
    f.service.continue(
      {
        ...f.request,
        releaseRequest: {
          ...f.request.releaseRequest,
          executionCode: first.code,
        },
      },
      changed,
    ),
    /does not match/,
  );
  assert.equal(
    f.service.executionIdentity({ ...f.plan, executionId: first.code }),
    undefined,
  );
  assert.equal(f.writes.length, 1);
});

test("a declined journal read or claim cannot dispatch a release, and recorded steps must match the original plan", async t => {
  const f = fixture(t), store = SERVICE.DefaultDataReleaseExecutionRecordService, get = store.get, update = store.update;
  for (const response of [{ result: [] }, { code: "SUC_FIND_00000", failed: true, result: [] },
    { code: "SUC_FIND_00000", result: [], totalCount: 1 }]) {
    store.get = async () => response;
    await assert.rejects(f.service.continue(f.request, f.plan), /unconfirmed/);
  }
  store.get = get;
  store.update = async input => ({ ...(await update(input)), success: false });
  await assert.rejects(f.service.continue(f.request, f.plan), /claimed elsewhere/);
  assert.deepEqual(f.writes, []);
  const original = [...f.records.values()][0];
  for (const changes of [{ code: "other" }, { requestedBy: "other" }, { steps: [...original.steps].reverse() }]) {
    store.get = async () => ({ code: "SUC_FIND_00000", result: [{ ...original, ...changes }] });
    await assert.rejects(f.service.inspect({ ...f.request, executionCode: original.code }), /unavailable/);
  }
});

test("creation and subsequent claims use the real generated managed-revision contract", async (t) => {
  const f = fixture(t);
  const concurrency = require("../../../../nDatabase/database/src/service/schema/defaultModelConcurrencyService");
  const previousClasses = global.CLASSES;
  global.CLASSES = {
    NodicsError: class extends Error {
      constructor(code) {
        super(code);
        this.code = code;
      }
    },
  };
  t.after(() => {
    global.CLASSES = previousClasses;
  });
  const schemaModel = {
    primaryKey: "code",
    rawSchema: require("../src/schemas/schemas").import
      .dataReleaseExecutionRecord,
    getItems: async ({ query }) =>
      [...f.records.values()]
        .filter((row) =>
          Object.entries(query).every(([key, value]) => row[key] === value),
        )
        .map(clone),
    compareAndSetItem: async ({ operation, model, query }) => {
      if (operation === "create") {
        if (f.records.has(model.code)) throw new Error("duplicate");
        f.records.set(model.code, clone(model));
        return clone(model);
      }
      const row = f.records.get(query.code);
      if (
        !row ||
        Object.entries(query).some(([key, value]) => row[key] !== value)
      )
        return null;
      const next = { ...row, ...clone(model) };
      f.records.set(row.code, next);
      return clone(next);
    },
  };
  SERVICE.DefaultDataReleaseExecutionRecordService.save = async (input) => {
    assert.notEqual(input.options?.insertOnly, true);
    const command = { ...input, model: clone(input.model), schemaModel };
    concurrency.initializeSave(command);
    return { code: "SUC_SAVE_00000", result: await concurrency.execute(command, "save") };
  };
  SERVICE.DefaultDataReleaseExecutionRecordService.update = async (input) => ({
    code: "SUC_UPD_00000", result: await concurrency.execute({ ...input, schemaModel }, "update"),
  });
  const attempts = await Promise.allSettled([
    f.service.continue(f.request, f.plan),
    f.service.continue(f.request, f.plan),
  ]);
  assert.ok(attempts.some((result) => result.status === "fulfilled"));
  assert.deepEqual(f.writes, ["example:first"]);
  const original = clone([...f.records.values()][0]);
  assert.equal(original.revision, 3);
  await assert.rejects(
    SERVICE.DefaultDataReleaseExecutionRecordService.save({
      tenant: f.request.tenant,
      query: { code: original.code, scopeKey: original.scopeKey, revision: 0 },
      model: { ...original, status: "READY", steps: [] },
    }),
    /ERR_CONCURRENCY_00001/,
  );
  assert.deepEqual([...f.records.values()][0], original);
});

/** Creates a held original first install. No run or value is accepted from an HTTP proof payload. */
async function failedCoreFixture(t) {
  const f = fixture(t), releaseOwner = require("../src/service/release/defaultDataReleaseService");
  const source = Buffer.from("verified owner member"), crypto = require("node:crypto");
  const member = "core-v001/records/example.js";
  const checksum = releaseOwner.releaseFileChecksum({ [member]: crypto.createHash("sha256").update(source).digest("hex") }, []);
  const release = { releaseCode:"example:core-v001", moduleName:"example", sectionCode:"core-v001",
    version:"0.0.2", checksum, versioningPolicy:"IMMUTABLE", sourceRoot:"core-v001", dataType:"core",
    declaredFiles:[member], prerequisites:[] };
  Object.assign(f.plan, { dataType:"core", releases:[release] }); f.request.releaseRequest.dataType = "core";
  f.skipReceipt(true); f.loseAck(true);
  const held = (await f.service.continue(f.request,f.plan)).data.execution;
  assert.equal(held.status,"UNCERTAIN"); assert.equal(held.revision,3);
  const row = f.records.get(held.code), at = Date.now();
  row.createdAt = new Date(at-500).toISOString(); row.updatedAt = new Date(at).toISOString();
  const run = { runId:"import_7e3432a8-b373-42ee-a250-e8b0c67ab876", tenant:"tenant-a", dataType:"core",
    requestedBy:"operator", startedAt:new Date(at-300).toISOString(), finishedAt:new Date(at-200).toISOString(),
    targetTenants:["tenant-a"], modules:["example"], dataReleases:[release], status:"FAILED", active:true,
    correlationId:"original-command", fingerprint:"f".repeat(64), validationOnly:false, validationErrorCount:0,
    summary:{recordsRead:10,recordsFinalized:10,recordsDispatched:2,recordsSucceeded:0,recordsFailed:2,recordsSkipped:0},
    failureCount:2, failures:["key1","key2"].map(recordKey=>({tenant:"tenant-a",owningModule:"example",targetModule:"example",
      schemaName:"exampleTarget",operation:"ensureBootstrapAll",recordKey,error:{code:"OWNER_REJECTED"}})) };
  run.code=run.runId;
  const installation = {code:release.releaseCode,tenant:run.tenant,environment:"local",dataType:"core",
    moduleName:"example",sectionCode:"core-v001",releaseCode:release.releaseCode,availableVersion:release.version,
    availableChecksum:release.checksum,status:"FAILED",revision:2,executionId:held.code,lastAttemptAt:new Date(at-100).toISOString()};
  f.installations.set(installation.code, installation);
  let runResponse = {code:"SUC_FIND_00000",result:[run]};
  SERVICE.DefaultImportRunService = {get:async (q)=>{
    assert.deepEqual(q.query,{tenant:run.tenant,dataType:"core",requestedBy:"operator",validationOnly:false,
      startedAt:{$gte:row.createdAt,$lte:installation.lastAttemptAt}});
    return runResponse;
  }};
  Object.assign(f.owner,{releaseDestinationTargets:()=>[{moduleName:"example",schemaName:"exampleTarget",operation:"ensureBootstrapAll"}],
    releaseSourceOwner:()=>({name:"example"}),contributionSourceSnapshot:()=>({files:new Map([[member,source]])}),
    releaseFileChecksum:releaseOwner.releaseFileChecksum});
  const provider = { proveFailedBootstrapNoWrite:async ({run:owned,installation:current,executionCode,sourceSnapshot})=>{
    assert.equal(owned.runId,run.runId);assert.equal(current.executionId,held.code);assert.equal(executionCode,held.code);
    assert.deepEqual(sourceSnapshot.files.get(member),source);
    return {runId:run.runId,executionCode:held.code,releaseCode:release.releaseCode,checksum:release.checksum,
      noWrite:true,recordKeys:["key2","key1"]};
  }};
  SERVICE.DefaultExampleTargetService=provider;
  const command={...f.request,releaseRequest:{dataType:"core",releaseCodes:[release.releaseCode],expectedReleases:{[release.releaseCode]:release.version},
    continuation:true,executionCode:held.code,recoverFailedRun:{runId:run.runId,expectedExecutionRevision:held.revision}}};
  f.skipReceipt(false);f.loseAck(false);
  return {...f,command,held,release,run,installation,provider,setHistory:(value)=>{runResponse=value;}};
}

test("requires complete original independent owner evidence, verified bytes and original scoped permission", async t=>{
  const f=await failedCoreFixture(t), service=f.service, request=f.command;
  const reject=()=>assert.rejects(service.continue(request,f.plan),{code:"ERR_IMP_00003"});
  const ownerProof=f.provider.proveFailedBootstrapNoWrite;
  f.provider.proveFailedBootstrapNoWrite=undefined;await reject();
  f.provider.proveFailedBootstrapNoWrite=async x=>({...await ownerProof(x),recordKeys:["key1","key1"]});await reject();
  f.provider.proveFailedBootstrapNoWrite=ownerProof;
  f.permission(false);await reject();f.permission(true);
  await assert.rejects(service.continue({...request,authData:{...request.authData,principalId:"other-user"}},f.plan),{code:"ERR_IMP_00003"});
  const previousHistory={code:"SUC_FIND_00000",result:[f.run]};
  f.setHistory({...previousHistory,count:2});await reject();
  f.setHistory({...previousHistory,result:[f.run,{...f.run,code:"another-run"}]});await reject();
  f.setHistory(previousHistory);
  f.run.summary.recordsSucceeded=1;await reject();f.run.summary.recordsSucceeded=0;
  f.run.failures[1].tenant="foreign";await reject();f.run.failures[1].tenant=f.run.tenant;
  f.command.releaseRequest.recoverFailedRun.expectedExecutionRevision=2;await reject();f.command.releaseRequest.recoverFailedRun.expectedExecutionRevision=3;
  f.installation.revision=4;await reject();f.installation.revision=2;
  f.command.releaseRequest.recoverFailedRun.bad=true;await reject();delete f.command.releaseRequest.recoverFailedRun.bad;
  const snapshot=f.owner.contributionSourceSnapshot;f.owner.contributionSourceSnapshot=()=>({files:new Map()});await reject();f.owner.contributionSourceSnapshot=snapshot;
  assert.equal(f.records.get(f.held.code).revision,3);assert.equal(f.writes.length,1);
});

test("one original actor recovery retains the failed evidence and handles competing or repeated commands without redispatch",async t=>{
  const f=await failedCoreFixture(t), original=JSON.stringify(f.run);
  const attempts=await Promise.allSettled([f.service.continue(f.command,f.plan),f.instance().continue(f.command,f.plan)]);
  assert(attempts.some(x=>x.status==="fulfilled" && x.value.data.execution.status==="COMPLETED"));
  const repeated=(await f.instance().continue(f.command,f.plan)).data.execution;
  assert.equal(repeated.code,f.held.code);assert.equal(repeated.planHash,f.held.planHash);assert.equal(repeated.revision,5);
  assert.deepEqual(repeated.steps[0].recovery.originalFailureRecordKeys,["key1","key2"]);
  assert.equal(repeated.steps[0].recovery.originalRunId,f.run.runId);assert.equal(repeated.steps[0].runId,"run-2");
  assert.equal(f.writes.length,2);assert.equal(JSON.stringify(f.run),original);
});

test("an interrupted recovery remains one inspection-only attempt across reload",async t=>{
  const f=await failedCoreFixture(t);f.loseAck(true);f.skipReceipt(true);
  const failed=(await f.service.continue(f.command,f.plan)).data.execution;
  assert.equal(failed.status,"UNCERTAIN");assert.equal(failed.steps[0].recovery.originalRunId,f.run.runId);
  const repeated=(await f.instance().continue(f.command,f.plan)).data.execution;
  assert.equal(repeated.revision,failed.revision);assert.equal(f.writes.length,2);
});

test("ordinary installs cannot take over a failed original recorded first installation", async t => {
  const f = await failedCoreFixture(t);
  const owner = require("../src/service/release/defaultDataReleaseService");
  SERVICE.DefaultDataInstallationService = {
    get: async () => ({ code: "SUC_FIND_00000", result: [f.installation] }),
    save: () => assert.fail("Unexpected receipt insert"),
    update: () => assert.fail("Unexpected receipt update"),
  };
  await assert.rejects(owner.recordInstallation.call({ ...owner, installationCode: () => f.installation.code },
    { tenant: f.run.tenant, executionId: "different" }, f.release, undefined, "RUNNING"), { code: "ERR_IMP_00003" });
});

test("middle interruption retains later work across restart and reconciles only the original installation", async t => {
  const f = fixture(t);
  f.plan.releases.push({ ...f.plan.releases[0], releaseCode: "example:third", checksum: "third" });
  const first = (await f.service.continue(f.request, f.plan)).data.execution;
  f.request.releaseRequest.executionCode = first.code;
  f.loseAck(true);
  f.skipReceipt(true);
  const held = (await f.instance().continue(f.request, f.plan)).data.execution;
  assert.deepEqual(held.steps.map(item => item.status), ["COMPLETED", "RUNNING", "PENDING"]);
  const read = () => f.instance().inspect({ ...f.request, executionCode: first.code });
  assert.deepEqual((await read()).data, held);
  assert.equal((await f.instance().continue(f.request, f.plan)).data.execution.status, "UNCERTAIN");
  const original = { ...f.plan.releases[1], code: "example:second", executionId: first.code, status: "CURRENT", runId: "run-2" };
  f.installations.set(original.code, original);
  assert.deepEqual((await read()).data, held);
  const restored = (await f.instance().continue(f.request, f.plan)).data.execution;
  assert.equal(restored.status, "READY");
  assert.equal(restored.steps[1].runId, "run-2");
  assert.deepEqual(f.writes, ["example:first", "example:second"]);
  f.loseAck(false);
  f.skipReceipt(false);
  const done = (await f.instance().continue(f.request, f.plan)).data.execution;
  assert.equal(done.status, "COMPLETED");
  assert.deepEqual(f.writes, f.plan.releases.map(item => item.releaseCode));
});

test("a missing pinned run, changed predecessor or inconsistent progress never starts work", async t => {
  const f = fixture(t);
  const first = (await f.service.continue(f.request, f.plan)).data.execution;
  f.request.releaseRequest.executionCode = first.code;
  const row = f.records.get(first.code);
  const receipt = f.installations.get("example:first");
  for (const patch of [{runId: "other"}, {executionId:"foreign"}, {tenant:"other"}, {active:false}, {checksum:"changed"}]) {
    f.installations.set(receipt.code, { ...receipt, ...patch });
    await assert.rejects(f.instance().continue(f.request, f.plan), /dependency changed/);
  }
  f.installations.set(receipt.code, receipt);
  f.installations.set("example:second", { ...receipt, code:"example:second" });
  await assert.rejects(f.instance().continue(f.request, f.plan), /Pending release changed/);
  for (const state of ["RUNNING", "UNCERTAIN", "COMPLETED"]) {
    f.records.set(first.code, { ...row, status:state });
    await assert.rejects(f.instance().continue(f.request, f.plan), /unavailable/);
  }
  f.records.clear();
  await assert.rejects(f.instance().continue(f.request, f.plan), /missing/);
  assert.equal(f.records.size, 0);
  assert.deepEqual(f.writes, ["example:first"]);
});

test("only the first unsettled step may run even when already current dependencies follow it", () => {
  const valid = (steps, state) => implementation.consistentProgress(
    steps.map((status, index) => ({releaseCode: String(index), status})), state);
  assert.ok(valid(["COMPLETED","RUNNING","SKIPPED","PENDING"], "UNCERTAIN"));
  assert.ok(!valid(["PENDING","COMPLETED"], "READY"));
  assert.ok(!valid(["RUNNING","RUNNING"], "RUNNING"));
  assert.ok(!valid(["PENDING","RUNNING"], "RUNNING"));
});
