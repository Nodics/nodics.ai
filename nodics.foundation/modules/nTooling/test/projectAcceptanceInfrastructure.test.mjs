/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module nTooling/test/projectAcceptanceInfrastructure.test
 * @description Covers the scenarios “maintenance port probes reject timeout and indeterminate errors” and “response parsing retains empty, falsey, envelope and error policies”.
 * @layer test
 * @owner nTooling
 * @override Add project-specific cases in the contributing module’s test suite.
 */
import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { EventEmitter } from "node:events";
import {
  parseAcceptanceResponse, authenticateAcceptanceEmployee,
  classifyAcceptanceOwnerOperation, classifyAcceptanceScenario, ACCEPTANCE_STATUSES,
  waitForAcceptanceReady, stopAcceptanceChildren, probeAcceptancePort,
} from "../src/service/project/defaultProjectAcceptanceService.mjs";
import {
  acceptanceMediaMimeType, uploadAcceptanceMedia,
} from "../src/service/project/defaultProjectAcceptanceMediaService.mjs";

test("maintenance port probes reject timeout and indeterminate errors", async () => {
  const probe = (event, code, strict = true) => probeAcceptancePort(12345, {
    strict,
    createConnection: () => {
      const socket = new EventEmitter();
      socket.setTimeout = () => {};
      socket.destroy = () => {};
      queueMicrotask(() => socket.emit(event, Object.assign(new Error(code || event), { code })));
      return socket;
    },
  });
  assert.equal(await probe("connect"), true);
  assert.equal(await probe("error", "ECONNREFUSED"), false);
  await assert.rejects(probe("timeout"), /timed out/);
  for (const code of ["EACCES", "EMFILE", "ENETUNREACH", "ETIMEDOUT"]) {
    await assert.rejects(probe("error", code), { code });
  }
  assert.equal(await probe("timeout", undefined, false), false);
});

test("response parsing retains empty, falsey, envelope and error policies", async () => {
  const parse = (text, policy = {}, status = 200) =>
    parseAcceptanceResponse(new Response(text, { status }), { route: "/probe", ...policy });
  assert.equal(await parse(""), undefined);
  assert.equal(await parse("false"), false);
  assert.equal(await parse('{"data":false,"result":7}', {
    unwrap: body => body?.data ?? body?.result ?? body,
  }), false);
  assert.equal(await parse('{"data":false,"result":7}', {
    unwrap: body => body?.result || body?.data || body,
  }), 7);
  await assert.rejects(parse("bad"), { message: 'Acceptance receiver returned invalid JSON' });
  await assert.rejects(parse("private diagnostic", {}, 503), { message: 'Acceptance request returned HTTP 503' });
  await assert.rejects(parse('{"error":"private diagnostic"}', {}, 403), { message: 'Acceptance request returned HTTP 403' });
  await assert.rejects(parse('{"code":"ERR_AUTH_00001","responseCode":"403","message":"private diagnostic"}', {}, 403),
    { message: 'Acceptance request returned HTTP 403 (ERR_AUTH_00001)', code: 'ERR_AUTH_00001' });
  await assert.rejects(parse("false", {}, 403), { message: 'Acceptance request returned HTTP 403' });
});

test("employee auth preserves supplied-token bypass, route order and request context", async () => {
  const calls = [];
  const options = {
    baseUrl: "https://example.invalid",
    routes: ["/browser", "/employee"],
    credentials: { loginId: "fixture", password: "fixture-only" },
    headers: { Origin: "https://ui.invalid", "x-enterprise-code": "fixture" },
    missingToken: route => `${route} missing token`,
    failureMessage: "no route",
    request: async (...args) => {
      calls.push(args);
      if (calls.length === 1) throw new Error("browser unavailable");
      return { data: { authToken: "fixture-token" } };
    },
  };
  assert.deepEqual(await authenticateAcceptanceEmployee({ ...options, suppliedToken: "external" }),
    { Authorization: "Bearer external" });
  assert.equal(calls.length, 0);
  assert.deepEqual(await authenticateAcceptanceEmployee(options), { Authorization: "Bearer fixture-token" });
  assert.deepEqual(calls.map(call => call[1]), options.routes);
  assert.deepEqual(calls[1][2], {
    method: "POST", headers: options.headers, body: JSON.stringify(options.credentials),
  });
  await assert.rejects(authenticateAcceptanceEmployee({ ...options, request: async () => ({}) }),
    { message: "/employee missing token" });
  const failure = new Error("last transport error");
  await assert.rejects(authenticateAcceptanceEmployee({ ...options, request: async () => { throw failure; } }),
    error => error === failure);
  await assert.rejects(authenticateAcceptanceEmployee({ ...options, routes: [] }), { message: "no route" });
});

test("readiness retries failures and respects the caller's predicate and deadline", async () => {
  let time = 0, probes = 0, ready = 0;
  const options = {
    now: () => time, sleep: async ms => { time += ms; },
    timeoutMs: 30, intervalMs: 10,
    probe: async () => {
      probes += 1;
      if (probes === 1) throw new Error("offline");
      return { status: probes === 3 ? "UP" : "DOWN", ready: true };
    },
    isReady: health => health.status === "UP",
    onReady: () => { ready += 1; },
    failureMessage: error => error?.message || "timeout",
  };
  await waitForAcceptanceReady(options);
  assert.equal(probes, 3);
  assert.equal(ready, 1);
  assert.equal(time, 20);
  await assert.rejects(waitForAcceptanceReady({
    ...options, probe: async () => { throw new Error("still offline"); },
  }), { message: "still offline" });
  await assert.rejects(waitForAcceptanceReady({ ...options, timeoutMs: 0 }), { message: "timeout" });
});

test("cleanup signals only owned live handles in reverse order and cancels timers", async () => {
  const signals = [], timers = [], cancelled = [];
  const children = [
    { pid: 101, exitCode: null, exitPromise: Promise.resolve() },
    { pid: 102, exitCode: null, signalCode: "SIGTERM" },
    { pid: 103, exitCode: 0 },
    { pid: undefined, exitCode: null },
    { pid: 104, exitCode: null, exitPromise: Promise.resolve() },
  ];
  await stopAcceptanceChildren(children, {
    timeoutMs: 50, kill: (...args) => signals.push(args),
    schedule: callback => { timers.push(callback); return timers.length; },
    cancel: id => cancelled.push(id),
  });
  assert.deepEqual(signals, [[-104, "SIGTERM"], [-101, "SIGTERM"]]);
  assert.deepEqual(cancelled, [1, 2]);
  assert.equal(children[0].pid, 101);
});

test("cleanup escalates a stalled child and falls back to the child handle", async () => {
  const signals = [];
  await stopAcceptanceChildren([{
    pid: 105, exitCode: null, exitPromise: new Promise(() => {}),
    kill: signal => signals.push(signal),
  }], {
    timeoutMs: 0, kill: () => { throw new Error("group unavailable"); },
  });
  assert.deepEqual(signals, ["SIGTERM", "SIGKILL"]);
  await assert.rejects(stopAcceptanceChildren([{
    pid: 106, exitCode: null, kill: () => { throw new Error("cannot signal"); },
  }], { timeoutMs: 0, kill: () => { throw new Error("missing group"); } }),
  { message: "cannot signal" });
});

test("media upload retains bytes, multipart fields, caller context and raw response", async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "acceptance-media-"));
  try {
    await fs.writeFile(path.join(root, "asset.PNG"), Buffer.from([0, 1, 255]));
    const asset = { fileName: "asset.PNG", mediaCode: "fixture", ownerCode: "owner" };
    const response = new Response("duplicate", { status: 409 });
    let called = 0;
    const result = await uploadAcceptanceMedia({
      url: "https://media.invalid/upload", assetFilesRoot: root, asset,
      headers: { Authorization: "Bearer fixture", Origin: "https://ui.invalid" },
      businessPurpose: "CALLER_PURPOSE",
      fetchImpl: async (url, options) => {
        called += 1;
        assert.equal(url, "https://media.invalid/upload");
        assert.equal(options.method, "POST");
        assert.equal(options.redirect, "error");
        assert.equal(options.headers["Content-Type"], undefined);
        assert.equal(options.headers.Authorization, "Bearer fixture");
        const file = options.body.get("file");
        assert.equal(file.name, "asset.PNG");
        assert.equal(file.type, "image/png");
        assert.deepEqual(Buffer.from(await file.arrayBuffer()), Buffer.from([0, 1, 255]));
        assert.deepEqual(Object.fromEntries([...options.body].filter(([key]) => key !== "file")), {
          folderCode: "cmsAssets", formatCode: "original", mediaCode: "fixture",
          name: "fixture", description: "fixture", moduleName: "media", schemaName: "media",
          businessPurpose: "CALLER_PURPOSE", ownerType: "CMS_COMPONENT", ownerReference: "owner",
        });
        return response;
      },
    });
    assert.equal(result, response);
    assert.equal(await result.text(), "duplicate");
    assert.equal(called, 1);
    await assert.rejects(uploadAcceptanceMedia({
      assetFilesRoot: root, asset: { fileName: "missing" },
      fetchImpl: () => assert.fail("missing asset must not upload"),
    }), /Asset file is missing:/);
    const isolated = path.join(root, "owned");
    await fs.mkdir(isolated);
    await fs.symlink(path.join(root, "asset.PNG"), path.join(isolated, "link"));
    for (const name of ["../asset.PNG", "link"]) {
      await assert.rejects(uploadAcceptanceMedia({
        assetFilesRoot: isolated, asset: { fileName: name },
        fetchImpl: () => assert.fail("unowned content must not reach transport"),
      }), /relative to its owner|inside its owning module/);
    }
    const reviewed = Buffer.from([9]);
    const reviewedResponse = await uploadAcceptanceMedia({
      url: "/reviewed", assetFilesRoot: isolated, asset: { ...asset, fileName: "selected.PNG" }, buffer: reviewed,
      fetchImpl: async (_url, options) => {
        assert.deepEqual(Buffer.from(await options.body.get("file").arrayBuffer()), reviewed);
        return response;
      },
    });
    assert.equal(reviewedResponse, response);
    assert.equal(acceptanceMediaMimeType("a.JPEG"), "image/jpeg");
    assert.equal(acceptanceMediaMimeType("a.webp"), "image/webp");
    assert.equal(acceptanceMediaMimeType("a.svg"), "image/svg+xml");
    assert.equal(acceptanceMediaMimeType("a.bin"), "application/octet-stream");
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});

test('neutral scenario orchestration preflights every selected operation and executes shared commands once without replay', async () => {
  const owner = await import('../src/service/project/defaultProjectAcceptanceService.mjs');
  const selection = { label: 'Partner', ownerLabel: 'Partner', reportLabel: 'Partner acceptance', environment: 'isolated', operationNamespace: 'partner',
    scenarios: { first: { operations: ['one'] }, second: { operations: ['one', 'two'] } },
    operations: { one: { owner: 'ownerA', command: 'acceptance:a' }, two: { owner: 'ownerB', command: 'acceptance:b', dependsOn: ['one'] } } };
  const parsed = owner.parseAcceptanceScenarioArguments(['--execute', '--run-id=example', '--approve=one', '--approve=two'], selection);
  const calls = [];
  const report = await owner.runAcceptanceScenarios(parsed, selection, { roots: { projectRoot: '/fixture', frameworkRoot: '/framework' },
    executeOperation: async operation => { calls.push(operation.command); return { exitCode: 0, stdout: 'token=private' }; } });
  assert.deepEqual(calls, ['acceptance:a', 'acceptance:b']); assert.equal(report.summary.PASS, 2); assert(!JSON.stringify(report).includes('private'));
  const denied = await owner.runAcceptanceScenarios({ ...parsed, approvals: ['one'] }, selection,
    { roots: { projectRoot: '/fixture', frameworkRoot: '/framework' }, executeOperation: () => assert.fail('preflight denial must prevent all related mutations') });
  assert.equal(denied.summary.BLOCKED, 2);
});

test('restart acceptance uses canonical bounded readiness and propagates start failure without retries', async () => {
  const { restartAcceptanceTopology } = await import('../src/service/project/defaultProjectAcceptanceService.mjs');
  const calls = []; const context = { projectRoot: '/fixture', environment: {}, limits: { restartTimeoutMs: 20, readinessIntervalMs: 1, maxEvidenceBytes: 1024 } };
  const dependencies = { topology: {}, assertReady: async () => { calls.push('ready'); return [{}]; },
    stop: async () => calls.push('stop'), start: async () => { calls.push('start'); return 123; } };
  assert.deepEqual(await restartAcceptanceTopology(['api'], context, dependencies), { supervisorPid: 123 });
  assert.deepEqual(calls, ['ready', 'stop', 'start', 'ready']);
  await assert.rejects(restartAcceptanceTopology(['api'], context, { ...dependencies, start: async () => { throw new Error('start rejected'); } }), /start rejected/);
});

test('qualified write-recovery can restart an unhealthy owner while ordinary restart still requires initial readiness', async () => {
  const { restartAcceptanceTopology } = await import('../src/service/project/defaultProjectAcceptanceService.mjs');
  let started = false; const calls = [];
  const context = { projectRoot: '/fixture', environment: {}, limits: { restartTimeoutMs: 20, readinessIntervalMs: 1, maxEvidenceBytes: 1024 } };
  const dependencies = { topology: {}, assertReady: async () => { if (!started) throw new Error('injected unavailable owner'); return [{}]; },
    stop: async () => calls.push('stop'), start: async () => { calls.push('start'); started = true; return 123; } };
  await assert.rejects(restartAcceptanceTopology(['api'], context, dependencies), /injected unavailable owner/);
  assert.deepEqual(calls, []);
  await restartAcceptanceTopology(['api'], { ...context, requireReadyBeforeStop: false }, dependencies);
  assert.deepEqual(calls, ['stop', 'start']);
});

test('command acceptance unwraps only confirmed owner evidence and binds refusal codes to the command', async () => {
  const { unwrapAcceptanceOwnerData, parseAcceptanceResponse } = await import('../src/service/project/defaultProjectAcceptanceService.mjs');
  const options = { prefix: 'COUPON_OWNER_RESPONSE' }, payload = { code:'ORIGINAL', verified:true };
  for (const failure of [{acknowledged:false}, {failed:true}, {success:false}, {error:true}, {errors:['private']}, {errors:{}}]) {
    for (const body of [{ data:{...payload,...failure} }, {...failure,result:payload}]) {
      await assert.rejects(parseAcceptanceResponse(new Response(JSON.stringify(body)), {
        unwrap: value => unwrapAcceptanceOwnerData(value, options),
      }), { code:'COUPON_OWNER_RESPONSE_REFUSED', message:'COUPON_OWNER_RESPONSE_REFUSED' });
    }
  }
  assert.throws(() => unwrapAcceptanceOwnerData({ data:payload, result:payload }, options), {code:'COUPON_OWNER_RESPONSE_AMBIGUOUS'});
  assert.throws(() => unwrapAcceptanceOwnerData(Array.from({length:8}).reduce(value=>({data:value}),payload)), {code:'OWNER_RESPONSE_DEPTH'});
  assert.throws(() => unwrapAcceptanceOwnerData({data:[payload]}), {code:'OWNER_RESPONSE_REFUSED'});
  assert.deepEqual(unwrapAcceptanceOwnerData({data:[payload]}, {allowArray:true}), [payload]);
  assert.deepEqual(unwrapAcceptanceOwnerData({data:{result:payload},errors:[]}),payload);
});

test("owner commands pass only on exit zero", () => {
  const operation = { command: "acceptance:example" };
  assert.deepEqual(
    classifyAcceptanceOwnerOperation(operation, {
      exitCode: 1,
      stdout:
        'project output\n{"status":"API_CHECKS_PASSED","fullAcceptance":false}',
    }),
    { status: ACCEPTANCE_STATUSES.FAIL },
  );
  assert.deepEqual(
    classifyAcceptanceOwnerOperation(operation, {
      exitCode: 1,
      stdout: '{"status":"FAIL","fullAcceptance":false}',
    }),
    { status: ACCEPTANCE_STATUSES.FAIL },
  );
  assert.deepEqual(
    classifyAcceptanceOwnerOperation(operation, {
      exitCode: 0,
      stdout: "owner pass",
    }),
    { status: ACCEPTANCE_STATUSES.PASS },
  );
});

test("only a complete composition without an external boundary can pass", () => {
  const classify = (operationResults, scenarioDefinition = {}) =>
    classifyAcceptanceScenario({ execute: true, operationResults, scenarioDefinition });
  const successful = [{ status: "PASS" }];
  assert.equal(classify(successful), "PASS");
  assert.equal(classify([]), "BLOCKED");
  assert.equal(classify(successful, { externalBoundary: "Independent provider" }), "BLOCKED");
  assert.equal(classify(successful, { gap: "Not covered" }), "BLOCKED");
  assert.equal(classify([...successful, { status: "FAIL" }]), "FAIL");
});

test("transitive shared prerequisites fail closed in either order without blocking unrelated owners", async () => {
  const { parseAcceptanceScenarioArguments, runAcceptanceScenarios } = await import("../src/service/project/defaultProjectAcceptanceService.mjs");
  const selection = { label: "Project", ownerLabel: "Project", environment: "isolated", operationNamespace: "example",
    scenarios: { x: { operations: ["a", "b"] }, y: { operations: ["b", "c"] }, z: { operations: ["d"] } },
    operations: Object.fromEntries(["a", "b", "c", "d"].map(command => [command, { command }])) };
  assert.throws(() => parseAcceptanceScenarioArguments(["--approve=constructor"], selection), /Unknown/);
  assert.throws(() => parseAcceptanceScenarioArguments(["--scenario=__proto__"], selection), /Unknown/);
  for (const scenarios of ["x,y,z", "z,y,x"]) {
    const parsed = parseAcceptanceScenarioArguments(["--execute", "--run-id=example", "--scenario=" + scenarios,
      "--approve=a", "--approve=b", "--approve=d"], selection);
    const calls = [];
    const report = await runAcceptanceScenarios(parsed, selection, {
      roots: { projectRoot: "/project", frameworkRoot: "/framework" },
      executeOperation: async ({ command }) => { calls.push(command); return { exitCode: 0 }; },
    });
    assert.deepEqual(calls, ["d"]);
    assert.equal(report.summary.BLOCKED, 2);
    assert.equal(report.summary.PASS, 1);
  }
});

test("shared owner selection and adapter paths reject escapes, directories and oversized files", async t => {
  const { readAcceptanceSelection, acceptanceProjectFile } = await import("../src/service/project/defaultProjectAcceptanceService.mjs");
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "owner-selection-"));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const project = path.join(root, "project");
  await fs.mkdir(project);
  await fs.writeFile(path.join(project, "selection.json"), '{"ok":true}');
  await fs.writeFile(path.join(root, "outside"), "{}");
  await fs.symlink(path.join(root, "outside"), path.join(project, "link"));
  assert.deepEqual(readAcceptanceSelection(project, "selection.json"), { ok: true });
  assert.throws(() => readAcceptanceSelection(project, "selection.json", 2), /bounded/);
  assert.throws(() => readAcceptanceSelection(project, "../outside"), /inside/);
  assert.throws(() => readAcceptanceSelection(project, "link"), /symlink/);
  assert.throws(() => acceptanceProjectFile(project, "link", "adapter"), /symlink/);
  assert.throws(() => acceptanceProjectFile(project, ".", "adapter"), /regular/);
});
