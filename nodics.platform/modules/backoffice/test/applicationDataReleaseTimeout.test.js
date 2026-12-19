/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
"use strict";
/**
 * @module backoffice/test/applicationDataReleaseTimeout
 * @description Verifies trusted bounded import timeouts before transport without changing signed authority
 *   or profile identity.
 * @layer test
 * @owner backoffice
 * @override Extend the backoffice test fixtures and expectations when this owner contract changes.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const service = require("../src/service/defaultBackofficeApplicationInitializationService");
const moduleService = require("../../../../nodics.foundation/modules/nService/src/service/module/defaultModuleService");
const defaults = require("../config/properties").backofficeApplicationInitialization;
const observer = require("../../../../nodics.foundation/modules/nPublish/src/service/defaultPublicationSetupObservationService");

function fixture(t) {
  const original = Object.fromEntries(
    ["CONFIG", "CLASSES", "NODICS", "SERVICE", "CONTROLLER", "FACADE", "UTILS", "_"]
      .map(key => [key, global[key]]),
  );
  t.after(() => {
    for (const [key, value] of Object.entries(original)) {
      if (value === undefined) delete global[key];
      else global[key] = value;
    }
  });
  const state = { configuration: { ...defaults }, invocations: [], bindings: 0 };
  global.CONFIG = { get: key => key === "backofficeApplicationInitialization" ? state.configuration : undefined };
  global.CLASSES = { NodicsError: class extends Error {
    constructor(code, message) { super(message); this.code = code; }
  } };
  global.SERVICE = { DefaultModuleService: { invokeModule: async input => {
    state.invocations.push(input);
    return { accepted: true };
  } } };
  const owner = { ...service, applicationTargetBinding(server) {
    state.bindings++;
    return { connectionName: server, targetAuthority: { server, publication: "OPERATIONAL" } };
  } };
  const request = { tenant: "default", authData: { principalId: "operator" },
    httpRequest: { headers: { authorization: "Bearer original-operator" } } };
  const group = owner.preparationGroups({ code: "partner" }, request, [{
    code: "partner:issuance", type: "DATA_RELEASE", dataType: "sample", required: true,
    targetServer: "commerce", targetRuntimeRole: "COMMERCE",
  }])[0];
  return { state, owner, request, group };
}

test("data-release dispatch selects current bounded owner policy with unchanged transport authority", async t => {
  const { state, owner, request, group } = fixture(t);
  assert.equal(defaults.dataReleaseTimeoutMs, 360000);
  assert.equal(group.timeoutMs, undefined);
  for (const selected of [undefined, 1000, 120000, 360000, 600000]) {
    state.configuration = selected === undefined ? {} : { dataReleaseTimeoutMs: selected };
    for (const mode of ["preflight", "execute"]) {
      await owner.invokeDataReleaseOperation(mode, group, request);
      const invocation = state.invocations.at(-1);
      assert.equal(invocation.timeoutMs, selected ?? defaults.dataReleaseTimeoutMs);
      assert.equal(invocation.apiName, "/sample/" + (mode === "preflight" ? "validate" : "install"));
      assert.notEqual(invocation.local, false);
      assert.equal(invocation.serviceName, "DefaultDataReleaseService");
      assert.equal(invocation.operationName, "dispatchGovernedRelease");
      assert.equal(invocation.request.originalRequest, request);
      assert.equal(invocation.request.releaseRequest, invocation.requestBody);
      assert.equal(invocation.request.authorization, "Bearer original-operator");
      assert.equal(invocation.request.dataType, "sample");
      assert.equal(invocation.tenant, request.tenant);
      assert.equal(invocation.request.mode, mode);
      assert.equal(invocation.maxAttempts, 1);
      assert.deepEqual(invocation.secureTransport, { required: true });
      assert.equal(invocation.followRedirects, false);
      assert.deepEqual(invocation.header, { Authorization: "Bearer original-operator" });
      assert.deepEqual(invocation.targetAuthority, { server: "commerce", publication: "OPERATIONAL" });
      assert.deepEqual(invocation.requestBody, {
        releaseCodes: ["partner:issuance"], expectedReleases: undefined,
      });
      assert.equal(invocation.idempotencyKey, mode === "execute" ? group.idempotencyKey : undefined);
    }
  }
});

test("co-located import uses the exact verified binding and never falls back after failure", async t => {
  const { owner, request, group, state } = fixture(t);
  const local = [];
  const remote = [];
  let currentServer = "commerce";
  let currentPublication = "OPERATIONAL";
  let importActive = true;
  let ownerFailure;
  const getConfiguration = CONFIG.get;
  CONFIG.get = key => key === "runtimeRole" ? { publication: currentPublication } : getConfiguration(key);
  global.NODICS = {
    getServerName: () => currentServer,
    isModuleActive: name => name === "import" && importActive,
  };
  SERVICE.DefaultModuleService = {
    ...moduleService,
    recordInvocationResolution() {},
    invokeRemoteModule: async input => {
      remote.push(input);
      return { code: "SUC_IMP_00000", data: { releases: [{ releaseCode: "partner:issuance" }] } };
    },
  };
  SERVICE.DefaultDataReleaseService = {
    dispatchGovernedRelease: async input => {
      local.push(input);
      if (ownerFailure) throw ownerFailure;
      return { code: "SUC_IMP_00000", data: { releases: [{ releaseCode: "partner:issuance" }] } };
    },
  };

  const receipt = { releases: [{ releaseCode: "partner:issuance" }] };
  assert.deepEqual(await owner.invokeDataReleaseOperation("preflight", group, request), receipt);
  assert.equal(local[0].originalRequest, request);
  assert.equal(local[0].idempotencyKey, undefined);
  const executionCode = "releaseExecution_" + "a".repeat(64);
  const install = { ...group, executionCode, expectedReleases: { "partner:issuance": "1.0.0" } };
  request.applicationInitialization = { continuation: true };
  assert.deepEqual(await owner.invokeDataReleaseOperation("execute", install, request), receipt);
  assert.equal(local[1].idempotencyKey, group.idempotencyKey);
  assert.deepEqual(local[1].releaseRequest, {
    releaseCodes: ["partner:issuance"],
    expectedReleases: { "partner:issuance": "1.0.0" },
    continuation: true,
    executionCode,
  });
  assert.equal(remote.length, 0);

  ownerFailure = new Error("Selected owner rejected the release");
  await assert.rejects(owner.invokeDataReleaseOperation("execute", install, request), ownerFailure);
  assert.equal(remote.length, 0);

  currentServer = "anotherOperationalServer";
  assert.deepEqual(await owner.invokeDataReleaseOperation("execute", install, request), receipt);
  assert.equal(remote.length, 1);
  assert.deepEqual(remote[0].requestBody, local[1].releaseRequest);
  assert.equal(remote[0].idempotencyKey, local[1].idempotencyKey);
  assert.deepEqual(remote[0].targetAuthority, { server: "commerce", publication: "OPERATIONAL" });
  assert.deepEqual(remote[0].secureTransport, { required: true });
  assert.equal(remote[0].followRedirects, false);
  assert.equal(remote[0].maxAttempts, 1);
  assert.deepEqual(remote[0].header, { Authorization: local[1].authorization });
  currentServer = "commerce";
  currentPublication = "ONLINE";
  await owner.invokeDataReleaseOperation("preflight", group, request);
  assert.equal(remote.length, 2);
  currentPublication = "OPERATIONAL";
  importActive = false;
  await owner.invokeDataReleaseOperation("preflight", group, request);
  assert.equal(remote.length, 3);
  assert.equal(local.length, 3);
  assert.equal(state.bindings, 6);
});

test("co-located preflight reaches the registered typed nImport controller through nService", async t => {
  const { owner, request, group } = fixture(t);
  const foundation = "../../../../nodics.foundation/modules/";
  const importRoot = foundation + "nData/nImport/import/src/";
  const routerRoot = foundation + "nRouter/src/service/";
  const importOwner = require(importRoot + "service/release/defaultDataReleaseService");
  const route = require(importRoot + "router/routers").import.dataReleases.preflightSample;
  const registered = new Map();
  const getConfiguration = CONFIG.get;
  const runtimeConfiguration = {
    runtimeRole: { publication: "OPERATIONAL" },
    servers: { options: { contextRoot: "nodics" } },
    apiExposure: { categories: { dataImport: { enabled: true } } },
    routeActionAuthorization: { enabled: true, strict: true },
  };
  CONFIG.get = key => runtimeConfiguration[key] ?? getConfiguration(key);
  global._ = require("lodash");
  global.UTILS = { isBlank: value => !value?.trim() };
  global.NODICS = {
    getServerName: () => group.targetServer,
    isModuleActive: name => name === "import",
    addRouter: (name, definition, moduleName) => registered.set(moduleName + ":" + name, definition),
    getRouter: (name, moduleName) => registered.get(moduleName + ":" + name),
  };
  global.CONTROLLER = { DefaultDataReleaseController: require(importRoot + "controller/release/defaultDataReleaseController") };
  global.FACADE = { DefaultDataReleaseFacade: require(importRoot + "facade/release/defaultDataReleaseFacade") };
  const signedClaims = {
    tenant: request.tenant, entCode: "partnerEnterprise", principalId: "operator",
    principalType: "human", tokenType: "access", userGroups: ["userGroup"],
    permissions: ["import.release.validate"],
  };
  request.authData = structuredClone(signedClaims);
  request.httpRequest.headers["x-enterprise-code"] = signedClaims.entCode;
  const received = [];
  const resolutions = [];
  let verified = 0;
  Object.assign(SERVICE, {
    DefaultModuleService: {
      ...moduleService,
      recordInvocationResolution: (_options, resolution) => resolutions.push(resolution.source),
      invokeRemoteModule: () => assert.fail("Co-located preflight must never start a peer request"),
    },
    DefaultRequestHandlerPipelineService: require(routerRoot + "request/defaultRequestHandlerPipelineService"),
    DefaultSecuredRequestPipelineService: require(routerRoot + "request/defaultSecuredRequestPipelineService"),
    DefaultRouterOperationService: {
      ...require(routerRoot + "router/defaultRouterOperationService"),
      post() {},
    },
    DefaultLoggerService: { inheritRequestPrivacy() {} },
    DefaultAuthorizationProviderService: { authorizeToken: async verification => {
      assert.equal(verification.authToken, "original-operator");
      assert.equal(verification.moduleName, "import");
      verified++;
      return { code: "SUC_AUTH_00000", result: structuredClone(signedClaims) };
    } },
    DefaultDataReleaseService: {
      ...importOwner,
      preflight: async admitted => {
        received.push(admitted);
        return { code: "SUC_IMP_00000", data: { validation: { importExecuted: false } } };
      },
      execute: () => assert.fail("Preflight must never reach persistence"),
    },
  });
  require(routerRoot + "router/defaultRouterService").prepareRouter({
    routerDef: route,
    urlPrefix: "import",
    moduleName: "import",
    groupName: "dataReleases",
    routerName: "preflightSample",
  });

  group.expectedReleases = { "partner:issuance": "1.0.0" };
  group.expectedChecksums = { "partner:issuance": "a".repeat(64) };
  assert.deepEqual(await owner.invokeDataReleaseOperation("preflight", group, request), {
    validation: { importExecuted: false },
  });
  assert.equal(verified, 1);
  assert.deepEqual(resolutions, ["local"]);
  assert.equal(received.length, 1);
  assert.deepEqual(received[0].authData, request.authData);
  assert.equal(received[0].tenant, request.tenant);
  assert.deepEqual(received[0].releaseRequest, {
    dataType: "sample", releaseCodes: ["partner:issuance"], expectedReleases: group.expectedReleases,
    expectedChecksums: group.expectedChecksums,
  });
  assert.equal(received[0].router, NODICS.getRouter("import_datareleases_preflightsample", "import"));
  assert.equal(request.releaseRequest, undefined);

  signedClaims.permissions = [];
  request.authData = structuredClone(signedClaims);
  await assert.rejects(owner.invokeDataReleaseOperation("preflight", group, request), { code: "ERR_AUTH_00003" });
  assert.equal(verified, 2);
  assert.deepEqual(resolutions, ["local", "local"]);
  assert.equal(received.length, 1);
});

test("unknown release operation refuses before target binding and transport", t => {
  const { state, owner, request, group } = fixture(t);
  assert.throws(() => owner.invokeDataReleaseOperation("install", group, request), { code: "ERR_BOF_00081" });
  assert.equal(state.bindings, 0);
  assert.deepEqual(state.invocations, []);
});

test("invalid configured timeouts refuse before target binding and transport", t => {
  const { state, owner, request, group } = fixture(t);
  for (const invalid of [null, false, true, "360000", "", 0, 999, 600001, -1, 1000.5, NaN, Infinity, {}, [], Number.MAX_SAFE_INTEGER + 1]) {
    state.configuration = { dataReleaseTimeoutMs: invalid };
    for (const mode of ["preflight", "execute"]) {
      assert.throws(() => owner.invokeDataReleaseOperation(mode, group, request), error => error.code === "ERR_BOF_00081");
    }
  }
  assert.equal(state.bindings, 0);
  assert.deepEqual(state.invocations, []);
});

test("body and group timeout fields cannot override owner policy or enable retries", async t => {
  const { state, owner, request, group } = fixture(t);
  state.configuration = { dataReleaseTimeoutMs: 120000 };
  request.applicationInitialization = { dataReleaseTimeoutMs: 600000, timeoutMs: 600000 };
  request.httpRequest.body = { dataReleaseTimeoutMs: 600000, timeoutMs: 600000, maxAttempts: 5 };
  await owner.invokeDataReleaseOperation("execute", { ...group, timeoutMs: 600000 }, request);
  assert.equal(state.invocations[0].timeoutMs, 120000);
  assert.equal(state.invocations[0].maxAttempts, 1);
  assert.equal(state.invocations[0].requestBody.timeoutMs, undefined);
  assert.equal(state.invocations[0].requestBody.dataReleaseTimeoutMs, undefined);
});

test("global timeout selection preserves the complete resolved profile digest", t => {
  const { state, owner } = fixture(t);
  const profile = { code: "partner", owner: "partner.app", applicationCode: "partner",
    siteCode: "partnerSite", baselineCode: "partnerBaseline", target: { connectionName: "stagedContent" } };
  const before = owner.resolveProfile(profile);
  state.configuration.dataReleaseTimeoutMs = 120000;
  const after = owner.resolveProfile(profile);
  assert.deepEqual(after, before);
  assert.equal(observer.digest(after), observer.digest(before));
  assert.equal(after.dataReleaseTimeoutMs, undefined);
});
