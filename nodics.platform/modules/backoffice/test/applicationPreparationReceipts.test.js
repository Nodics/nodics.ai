/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module backoffice/test/applicationPreparationReceipts
 * @description Preserves bounded owner receipts and stops setup after a failed import group.
 * @layer test
 * @owner backoffice
 * @override Extend the backoffice test fixtures and expectations when this owner contract changes.
 */
const assert = require("node:assert/strict");
const { test } = require("node:test");
const service = require("../src/service/defaultBackofficeApplicationInitializationService");
const step = (code, targetServer) => ({
  code,
  targetServer,
  targetRuntimeRole: "STAGED",
  type: "DATA_RELEASE",
  dataType: "core",
  status: "NOT_INSTALLED",
  version: "1.0.0",
});
test("preserves completed, failed and unattempted groups without replaying or reaching CMS", async () => {
  const owner = Object.create(service);
  const steps = [step("first", "a"), step("second", "b"), step("third", "c")];
  const calls = [];
  owner.prepareMediaAssets = async () => {};
  owner.preparationGroups = () =>
    steps.map((item) => ({ ...item, steps: [item] }));
  owner.invokeDataReleaseOperation = async (mode, group) => {
    calls.push([mode, group.targetServer]);
    if (group.targetServer === "b")
      throw Object.assign(new Error("private record payload Bearer secret"), {
        code: "ERR_IMP_00010",
        record: { password: "secret" },
      });
    return {
      releases: [
        {
          releaseCode: "first",
          status: "CURRENT",
          importRun: "run-1",
          path: "/private/file",
        },
      ],
    };
  };
  owner.preparationStatus = async () => ({
    status: "ACTION_REQUIRED",
    steps: steps.map((item) => ({
      ...item,
      status: item.code === "second" ? "FAILED" : item.status,
      releaseReceipt: {
        releaseCode: item.code,
        status: item.code === "second" ? "FAILED" : item.status,
      },
    })),
  });
  const result = await owner.prepareApplication(
    { code: "site" },
    {},
    { status: "ACTION_REQUIRED", steps },
  );
  assert.deepEqual(calls, [
    ["execute", "a"],
    ["execute", "b"],
  ]);
  assert.deepEqual(
    result.groupReceipts.map((item) => item.status),
    ["COMPLETE", "FAILED", "NOT_ATTEMPTED"],
  );
  assert.equal(result.status, "BLOCKED");
  assert.equal(result.operationFailure.failureCode, "ERR_IMP_00010");
  assert.equal(result.operationFailure.automaticRetry, false);
  assert.equal(result.groupReceipts[0].releases[0].importRun, "run-1");
  assert.equal(result.groupReceipts[1].releases[0].status, "FAILED");
  assert.doesNotMatch(JSON.stringify(result), /secret|Bearer|private|password/);
});
test("projects only existing owner receipt fields and rejects unbounded values", () => {
  assert.deepEqual(
    service.preparationReleaseReceipt({
      releaseCode: "release",
      lastRunId: "import_123",
      status: "FAILED",
      path: "/private",
      version: "Bearer secret",
      importedRows: [{ password: "secret" }],
    }),
    { releaseCode: "release", status: "FAILED", lastRunId: "import_123" },
  );
});
test("failed preparation returns the blocked operation projection, not publication or another attempt", async () => {
  const owner = Object.create(service);
  const failed = {
    status: "BLOCKED",
    steps: [],
    groupReceipts: [{ status: "FAILED" }],
    operationFailure: { failureCode: "ERR_IMP_00010" },
  };
  owner.profile = () => ({ code: "site" });
  owner.human = () => "operator";
  owner.preparationStatus = async () => ({
    status: "ACTION_REQUIRED",
    steps: [],
  });
  owner.prepareApplication = async () => failed;
  owner.blockedProjection = (_profile, preparation) => ({
    readiness: "BLOCKED",
    allowedActions: [],
    preparation,
  });
  owner.status = async () => {
    throw new Error("Must not query publication after failed preparation");
  };
  const result = await owner.prepareCapability("site", {});
  assert.equal(result.readiness, "BLOCKED");
  assert.deepEqual(result.allowedActions, []);
  assert.equal(result.preparation, failed);
  assert.equal(result.preparationOperation.attempted, true);
});
test("failed import history review precedes unstarted imports and never offers a retry executor", () => {
  const owner = Object.create(service);
  const result = owner.capabilityBlockers({
    preparation: {
      steps: [
        step("first", "a"),
        {
          ...step("failed", "b"),
          status: "FAILED",
          releaseReceipt: {
            releaseCode: "failed",
            status: "FAILED",
            lastRunId: "prior-run",
          },
        },
      ],
    },
  });
  assert.equal(result[0].code, "IMPORT_FAILED");
  assert.equal(result[0].action, "Review import history");
  assert.equal(result[0].repair.action, "REVIEW_IMPORT_HISTORY");
  assert.equal(result[0].repair.operation, undefined);
  assert.equal(result[0].repair.available, false);
  assert.equal(result[0].releaseReceipt.lastRunId, "prior-run");
});

/** Model a sealed original-actor execution, including the order nImport chose for its expanded plan. */
function executionFor(steps, status) {
  const releaseCodes = steps.map(item => item.code);
  const complete = status === "COMPLETED";
  return { code: "releaseExecution_" + "a".repeat(64), status, revision: complete ? 5 : 4,
    targetServer: steps[0].targetServer, targetRuntimeRole: steps[0].targetRuntimeRole, dataType: steps[0].dataType,
    selectedReleaseCodes: releaseCodes, releaseCodes, planHash: "b".repeat(64), total: steps.length,
    completed: steps.length - (complete ? 0 : 1), automaticRetry: false, nextAction: "Check preparation",
    expectedReleases: Object.fromEntries(steps.map(item => [item.code, item.version])),
    steps: steps.map((item, i) => ({ releaseCode: item.code, version: item.version, checksum: "c".repeat(64),
      status: complete || i < steps.length - 1 ? "COMPLETED" : status === "READY" ? "PENDING" : "RUNNING" })) };
}

test("recorded preparation retains completed plan members and returns after one owner group", async () => {
  const owner = Object.create(service),
    calls = [];
  const steps = [
    step("example:first", "a"),
    step("example:second", "a"),
    step("example:third", "b"),
  ].map((item, index) => ({
    ...item,
    continuationSupported: true,
    status: index === 0 ? "CURRENT" : "NOT_INSTALLED",
  }));
  owner.prepareMediaAssets = async () => {};
  owner.preparationGroups = () => [
    { ...steps[0], steps: steps.slice(0, 2) },
    { ...steps[2], steps: steps.slice(2) },
  ];
  owner.invokeDataReleaseOperation = async (_, group) => {
    calls.push(group.steps.map((item) => item.code));
    assert.equal(group.executionCode, executionFor(group.steps, "READY").code);
    return {
      execution: executionFor(group.steps, "COMPLETED"),
      releases: group.steps.map((item) => ({
        releaseCode: item.code, checksum: "c".repeat(64), version: item.version,
        status: "CURRENT",
      })),
    };
  };
  owner.preparationStatus = async () => ({ status: "ACTION_REQUIRED", steps });
  const result = await owner.prepareApplication(
    { code: "site" },
    { applicationInitialization: { continuation: true } },
    {
      status: "ACTION_REQUIRED",
      steps,
      executions: [executionFor(steps.slice(0, 2), "READY")],
    },
  );
  assert.deepEqual(calls, [["example:first", "example:second"]]);
  assert.equal(result.executions[0].code, executionFor(steps, "READY").code);
  assert.equal(result.groupReceipts[1].status, "NOT_ATTEMPTED");
  assert.equal(result.executions[0].completed, 2);
});
test("prior failure holds initial preparation; only the exact original owner continuation may inspect the failed group", async () => {
  const owner = Object.create(service), calls = [], id = "releaseExecution_" + "a".repeat(64);
  const ready = { ...step("new", "newServer"), continuationSupported: true };
  const failed = { ...step("old", "oldServer"), status: "FAILED", continuationSupported: true };
  const steps = [ready, failed], receipt = executionFor([failed], "UNCERTAIN");
  owner.prepareMediaAssets = async () => assert.fail("a failed initial preparation cannot upload Media");
  owner.preparationGroups = () => steps.map(s => ({ ...s, steps: [s] }));
  owner.preparationStatus = async () => ({ status: "BLOCKED", steps });
  owner.invokeDataReleaseOperation = async (_, group) => {
    assert.equal(group.executionCode, id);
    calls.push(group.steps.map(s => s.code));
    return { execution: receipt, releases: [{ ...receipt.steps[0], status: "FAILED" }] };
  };
  const prepare = (continuation, receipts) => owner.prepareApplication({}, { applicationInitialization: { continuation } },
    { status: "ACTION_REQUIRED", steps, executions: receipts });
  for (const [continuation, receipts] of [
    [false, [receipt]], [true, []], [true, [{ ...receipt, code: "older-uuid" }]],
    [true, [{ ...receipt, selectedReleaseCodes: ["old", "unrelated"] }]], [true, [{ ...receipt, status: "FAILED" }]],
    [true, [{ ...receipt, targetServer: "anotherServer" }]], [true, [receipt, receipt]],
  ]) assert.equal((await prepare(continuation, receipts)).status, "BLOCKED");
  assert.deepEqual(calls, []);
  await prepare(true, [receipt]);
  assert.deepEqual(calls, [["old"]]);
});
test("unsupported continuation refuses before Media or import writes", async () => {
  const previous = global.CLASSES;
  global.CLASSES = {
    NodicsError: class extends Error {
      constructor(code, message) {
        super(message);
        this.code = code;
      }
    },
  };
  try {
    const owner = Object.create(service),
      steps = [step("example:first", "a")];
    owner.prepareMediaAssets = async () => {
      throw Error("Unexpected Media write");
    };
    owner.preparationGroups = () => [{ ...steps[0], steps }];
    owner.invokeDataReleaseOperation = async () => {
      throw Error("Unexpected import");
    };
    await assert.rejects(
      owner.prepareApplication(
        { code: "site" },
        { applicationInitialization: { continuation: true } },
        { status: "ACTION_REQUIRED", steps },
      ),
      /must support recorded preparation/,
    );
  } finally {
    global.CLASSES = previous;
  }
});

test("an already installed middle group still requires its exact checkpoint before any later setup", async () => {
  const owner = Object.create(service), calls = [];
  const steps = ["one", "two", "three"].map((name, index) => ({ ...step("example:" + name, name),
    status: index === 2 ? "NOT_INSTALLED" : "CURRENT", continuationSupported: true }));
  const held = executionFor([steps[1]], "RUNNING");
  const preparation = { status: "ACTION_REQUIRED", steps, executions: [held] };
  owner.prepareMediaAssets = async () => assert.fail("inspection must not upload assets");
  owner.preparationStatus = async () => preparation;
  owner.invokeDataReleaseOperation = async (mode, group) => {
    calls.push([mode, group.executionCode, group.targetServer]);
    return { execution: executionFor([steps[1]], "COMPLETED"), releases: [{ ...held.steps[0], status: "CURRENT" }] };
  };
  const run = (continuation, receipt = held) => owner.prepareApplication({ code: "site" },
    { applicationInitialization: { continuation } }, { ...preparation, executions: [receipt] });
  assert.equal((await run(false)).status, "BLOCKED");
  assert.equal((await run(true, { ...held, targetRuntimeRole: "ONLINE" })).status, "BLOCKED");
  assert.deepEqual(calls, []);
  const result = await run(true);
  assert.deepEqual(calls, [["execute", held.code, "two"]]);
  assert.equal(result.groupReceipts[0].status, "COMPLETE");
  assert.equal(result.groupReceipts[1].status, "NOT_ATTEMPTED");
  assert.equal(result.executions[0].revision, 5);
});

test("read-only preflight retains expanded progress and refuses altered step pins", async () => {
  const owner = Object.create(service);
  const selected = step("example:second", "a"), dependency = step("example:first", "a");
  const execution = executionFor([dependency, selected], "UNCERTAIN");
  const releases = execution.steps.map(item => ({...item,moduleName:"example",dataType:"core",status:"CURRENT"}));
  const selection = { contractVersion: 1, requestedReleaseCodes: [selected.code], prerequisites: [{ ...releases[0] }] };
  owner.preparationSteps = () => [selected];
  owner.hasSetupObservation = () => false;
  owner.runtimeInvocationDiagnostic = () => undefined;
  owner.functionalModulePreparationStatus = async () => [];
  owner.invokeDataReleaseOperation = async mode => {
    assert.equal(mode, "preflight");
    return { releases, selection, execution, continuationSupported: true };
  };
  const inspect = () => owner.preparationStatus({code:"site"}, {});
  const result = await inspect();
  assert.equal(result.status, "ACTION_REQUIRED");
  assert.deepEqual(result.executions[0].selectedReleaseCodes, [selected.code]);
  assert.equal(result.executions[0].total, 2);
  assert.equal(owner.capabilityBlockers({preparation:result})[0].code, "IMPORT_CHECKPOINT");
  releases[0].checksum = "e".repeat(64);
  assert.equal((await inspect()).status, "BLOCKED");
});

test("an in-flight dependency holds ordinary setup before Media and other groups", async () => {
  const owner = Object.create(service);
  owner.prepareMediaAssets = async () => assert.fail("Media must wait");
  owner.invokeDataReleaseOperation = async () => assert.fail("No sibling dispatch");
  const result = await owner.prepareApplication({ code:"site" }, {}, { status:"RUNNING",
    steps: [{...step("example:first","a"),status:"RUNNING"},step("example:second","b")] });
  assert.equal(result.status,"BLOCKED");
});

test("unconfirmed synchronous group stops following groups, including duplicate receipts", async () => {
  const owner = Object.create(service);
  const steps = [step("example:first","a"),step("example:second","a"),step("example:third","b")];
  const preparation = {status:"ACTION_REQUIRED",steps};
  owner.prepareMediaAssets = async () => {};
  owner.preparationStatus = async () => preparation;
  const calls = [];
  owner.invokeDataReleaseOperation = async (_, group) => {
    calls.push(group.targetServer);
    return {releases: [1,2].map(() => ({releaseCode:steps[0].code,status:"CURRENT"}))};
  };
  const result = await owner.prepareApplication({code:"site"},{},preparation);
  assert.deepEqual(calls,["a"]);
  assert.equal(result.status,"BLOCKED");
  assert.equal(result.groupReceipts[0].status,"UNCONFIRMED");
  assert.equal(result.groupReceipts[1].status,"NOT_ATTEMPTED");
});

test("lost continuation reply retains original progress even if owner refresh is unavailable", async () => {
  const owner = Object.create(service);
  const member = { ...step("example:pending","a"), status:"CURRENT", continuationSupported:true };
  const original = executionFor([member], "RUNNING");
  owner.prepareMediaAssets = async () => assert.fail("reconciliation only");
  owner.preparationStatus = async () => { throw new Error("unavailable"); };
  owner.invokeDataReleaseOperation = async () => { throw new Error("lost reply"); };
  const result = await owner.prepareApplication({code:"site"}, {applicationInitialization:{continuation:true}},
    { status:"ACTION_REQUIRED", steps:[member], executions:[original] });
  assert.equal(result.status,"BLOCKED");
  assert.equal(result.groupReceipts[0].status,"UNCONFIRMED");
  assert.deepEqual(result.executions,[original]);
  assert.equal(result.operationFailure.automaticRetry,false);
});

test("a synchronous response omitting a current prerequisite requires exact readback before the next owner", async () => {
  const first = step("example:first","a"), next = step("example:next","b");
  const pin = { releaseCode:"other:base", moduleName:"other", dataType:"core", version:"1.0.0", checksum:"b".repeat(64) };
  const selection = {contractVersion:1, requestedReleaseCodes:[first.code], prerequisites:[pin]};
  const current = {releaseCode:first.code,version:first.version,status:"CURRENT",checksum:"a".repeat(64)};
  for (const status of ["CURRENT","FAILED","DRIFT"]) {
    const owner = Object.create(service), calls = [];
    const preparation = { status:"ACTION_REQUIRED", steps:[first,next] };
    owner.prepareMediaAssets = async () => {};
    owner.preparationStatus = async () => preparation;
    owner.invokeDataReleaseOperation = async (mode, group) => {
      calls.push([mode,group.targetServer]);
      if (group.targetServer === "b") return {releases:[{...current,releaseCode:next.code}]};
      if (mode === "execute") return {releases:[current],selection};
      return {selection,validation:{ready:true},releases:[{...pin,status:status === "FAILED" ? status : "CURRENT",
        checksum:status === "DRIFT" ? "d".repeat(64) : pin.checksum},current]};
    };
    const result = await owner.prepareApplication({code:"example"},{},preparation);
    const ok = status === "CURRENT";
    assert.deepEqual(calls,[["execute","a"],["preflight","a"],...(ok ? [["execute","b"]] : [])]);
    assert.deepEqual(result.groupReceipts.map(item => item.status),ok ? ["COMPLETE","COMPLETE"] : ["UNCONFIRMED","NOT_ATTEMPTED"]);
  }
});
