/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module backoffice/test/ActivationDataCompletionContract
 * @description Requires confirmed release completion before functional activation and preserves pending
 *   receipts.
 * @layer test
 * @owner backoffice
 * @override Extend the backoffice test fixtures and expectations when this owner contract changes.
 */
const assert = require("node:assert/strict");
const { test } = require("node:test");
const definition = require("../src/service/registry/defaultFunctionalModuleCatalogueService");
global.CLASSES = {
  NodicsError: class extends Error {
    constructor(code, message) {
      super(message);
      this.code = code;
    }
  },
};

function fixture(states, executed = [], executionDetails = {}) {
  const receipts = [];
  const calls = [];
  const packs = states.map((state, index) => ({
    code: "release" + index,
    required: true,
    trigger: "ACTIVATION",
    dataType: "core",
  }));
  const service = Object.assign({}, definition, {
    getActivationDataPackages: () => packs,
    upsertActivationReceipt: async (record, pack, status, context, detail) => {
      receipts.push({ code: pack.code, status, detail });
    },
    runActivationDataReleaseOperation: async (mode, request) => {
      calls.push({ mode, request });
      return {
        data: {
          ...(mode === "execute" ? executionDetails : {}),
          releases:
            mode === "preflight"
              ? states.flatMap((status, index) =>
                  status === null
                    ? []
                    : [{ releaseCode: "release" + index, status }],
                )
              : executed,
        },
      };
    },
  });
  return {
    service,
    receipts,
    calls,
    run: () =>
      service.executeRequiredActivationData(
        { functionalModule: "capability" },
        {},
        { tenant: "tenant-one" },
      ),
  };
}

for (const status of [
  "RUNNING",
  "QUEUED",
  "PENDING_IMPORT",
  "INVALID_RELEASE",
  null,
]) {
  test(
    "required " + status + " release cannot be called imported or activate",
    async () => {
      const { run, calls, receipts } = fixture([status]);
      await assert.rejects(run(), /Required activation data is incomplete/);
      assert.deepEqual(
        calls.map((call) => call.mode),
        ["preflight"],
      );
      assert.equal(
        receipts.some((receipt) => receipt.status === "IMPORTED"),
        false,
      );
      assert.equal(
        receipts.at(-1).status,
        ["RUNNING", "QUEUED", "PENDING_IMPORT"].includes(status)
          ? "RUNNING"
          : "FAILED",
      );
    },
  );
}

test("mixed current and new releases execute only the new release and require its completion", async () => {
  const { run, calls, receipts } = fixture(
    ["CURRENT", "NOT_INSTALLED"],
    [{ releaseCode: "release1", status: "CURRENT" }],
  );
  assert.equal(await run(), true);
  assert.deepEqual(calls[1].request.releaseCodes, ["release1"]);
  assert.deepEqual(
    receipts.slice(-2).map((receipt) => receipt.status),
    ["IMPORTED", "IMPORTED"],
  );
});

for (const results of [
  [],
  [{ releaseCode: "release0", status: "RUNNING" }],
  [{ releaseCode: "release0", status: "FAILED" }],
]) {
  test(
    "execution without confirmed CURRENT completion rejects activation: " +
      JSON.stringify(results),
    async () => {
      const { run, receipts } = fixture(["NOT_INSTALLED"], results);
      await assert.rejects(run(), /Required activation data is incomplete/);
      assert.equal(
        receipts.some((receipt) => receipt.status === "IMPORTED"),
        false,
      );
    },
  );
}

test("already current required data does not execute again", async () => {
  const { run, calls, receipts } = fixture(["CURRENT"]);
  assert.equal(await run(), true);
  assert.equal(calls.length, 1);
  assert.equal(receipts.at(-1).status, "IMPORTED");
});

test("routing deltas reuse observed owner facts and cannot invent packages before registration", () => {
  let settings = {
    modules: {
      "nodics.example": {
        dataPackages: [
          {
            code: "example:sample",
            targetModule: "profile",
            targetServer: "identityServer",
          },
        ],
      },
    },
  };
  global.CONFIG = { get: () => settings };
  const source = {
    code: "example:sample",
    owner: "example",
    classification: "sample",
    dataType: "sample",
    required: false,
    trigger: "USER",
    operation: "IMPORT",
    targetServer: "exampleServer",
    targetModule: "example",
  };
  const result = definition.getActivationDataPackages("nodics.example", {
    activationDataPackages: [source],
  });
  assert.equal(result.length, 1);
  assert.equal(result[0].required, false);
  assert.equal(result[0].trigger, "USER");
  assert.equal(result[0].owner, "example");
  assert.equal(result[0].targetModule, "profile");
  assert.equal(result[0].targetServer, "identityServer");
  assert.equal(source.targetServer, "exampleServer");
  assert.deepEqual(
    definition.getActivationDataPackages("nodics.example", {}),
    [],
  );
  settings.modules["nodics.example"].dataPackages = [
    { ...source, code: "custom:selection" },
  ];
  assert.equal(
    definition.getActivationDataPackages("nodics.example", {}).length,
    1,
    "Explicit custom descriptors retain their existing contract",
  );
});

test("remote activation resolves the declared import publication and refuses Online", async context => {
  const initializer = require("../../../../nodics.foundation/modules/nConfig/src/service/DefaultFrameworkInitializerService");
  let publication = "OPERATIONAL";
  context.mock.method(initializer, "getPropertyBindingContext", () => ({
    readRuntimeProperty: (server, property) => {
      assert.equal(server, "wasteServer");
      assert.deepEqual(property, ["runtimeRole", "publication"]);
      return publication;
    },
  }));
  const original = global.SERVICE;
  const calls = [];
  const owner = { endpoint: "http://localhost:4370/nodics/system/v0" };
  global.SERVICE = { DefaultBackofficeRegistryService: {
    resolveRuntimeOwner: async options => {
      calls.push(options);
      return owner;
    },
  } };
  try {
    assert.equal(await definition.resolveActivationDataRuntimeOwner({ targetServer: "wasteServer" }), owner);
    assert.deepEqual(calls, [{
      moduleName: "system",
      connectionName: "wasteServer",
      targetAuthority: { server: "wasteServer", publication: "OPERATIONAL" },
    }]);
    publication = "ONLINE";
    await assert.rejects(() => definition.resolveActivationDataRuntimeOwner({ targetServer: "wasteServer" }),
      /requires an Operational or Staged import runtime/);
    assert.equal(calls.length, 1);
  } finally {
    global.SERVICE = original;
  }
});


test("grouped activation records only the nImport run belonging to each newly executed package", async () => {
  const { run, receipts } = fixture(["CURRENT", "NOT_INSTALLED", "NOT_INSTALLED"], [
    { releaseCode: "release1", status: "CURRENT" }, { releaseCode: "release2", status: "CURRENT" },
  ], { importRun: { runId: "last-in-batch" }, result: { releases: [
    { releaseCode: "release2", importRun: { runId: "two" } }, { releaseCode: "release1", importRun: { runId: "one" } },
  ] } });
  assert.equal(await run(), true);
  assert.deepEqual(receipts.filter(row => row.status === "IMPORTED").map(row => [row.code, row.detail.importRunId]),
    [["release0", undefined], ["release1", "one"], ["release2", "two"]]);
});

const provenance = require("../src/utils/activationReceiptProvenance");
const activation = { status: "IMPORTED", releaseStatus: "CURRENT", packageCode: "catalog:roles", dataType: "init",
  targetServer: "platformServer", targetModule: "profile", importRunId: "another-release", lastAttemptAt: "2026-12-03T18:25:24Z" };
const historicalRelease = { releaseCode: activation.packageCode, dataType: "init", version: "0.0.0", checksum: "aa" };
const installed = { ...historicalRelease, status: "CURRENT", installedVersion: "0.0.0", installedChecksum: "aa",
  installedAt: "2026-12-03T18:25:23Z", lastRunId: "exact-run" };
const historicalRun = { runId: "exact-run", tenant: "tenant-one", status: "COMPLETED", dataType: "init", failureCount: 0,
  validationOnly: false, finishedAt: "2026-12-03T18:25:22Z", dataReleases: [historicalRelease] };

test("historical projection follows the original authorized release evidence without changing its retained pointer", async () => {
  const input = { first: Object.freeze({ ...activation }), second: Object.freeze({ ...activation }) };
  const calls = [];
  const result = await provenance.project(input, "tenant-one", new Map(), async (pack, id) => {
    calls.push(id);
    if (id === activation.importRunId) return { ...historicalRun, runId: id, dataReleases: [{ releaseCode: "other" }] };
    return id ? historicalRun : [installed];
  });
  assert.deepEqual(calls, ["another-release", undefined, "exact-run"]);
  assert.equal(result.first.importRunId, "exact-run");
  assert.equal(result.second.importRunId, "exact-run");
  assert.equal(input.first.importRunId, "another-release");
});

test("an original exact run remains inspectable after its source catalogue changes", async () => {
  const result = await provenance.project({ first: { ...activation, importRunId: historicalRun.runId } }, "tenant-one", new Map(),
    async (pack, id) => { assert.equal(id, historicalRun.runId); return historicalRun; });
  assert.equal(result.first.importRunId, historicalRun.runId);
});

for (const [name, catalogue, run] of [
  ["owner unavailable", undefined, undefined],
  ["future installation", [{ ...installed, installedAt: "2026-12-04T00:00:00Z" }], historicalRun],
  ["future execution", [installed], { ...historicalRun, finishedAt: "2026-12-04T00:00:00Z" }],
  ["another tenant", [installed], { ...historicalRun, tenant: "different" }],
  ["validation-only", [installed], { ...historicalRun, validationOnly: true }],
  ["unconfirmed history", [installed], { ...historicalRun, status: "RUNNING" }],
  ["different checksum", [{ ...installed, installedChecksum: "bb" }], historicalRun],
  ["ambiguous catalogue", [installed, installed], historicalRun],
]) {
  test("unverified historical provenance is withheld for " + name, async () => {
    const result = await provenance.project({ item: activation }, "tenant-one", new Map(), async (pack, id) =>
      id === activation.importRunId ? undefined : id ? run : catalogue);
    assert.equal(result.item.importRunId, undefined);
    assert.equal(result.item.status, "IMPORTED");
    assert.equal(activation.importRunId, "another-release");
  });
}


test("remote receipt evidence uses the original signed Enterprise and exact HTTPS receiver", async context => {
  const prior = global.SERVICE;
  const priorConfig = global.CONFIG;
  const received = [];
  global.CONFIG = { get: () => ({}) };
  global.SERVICE = { DefaultModuleService: { buildExternalRequest: options => options, fetch: async options => {
    received.push(options);
    return { code: "SUC_IMP_00000", data: historicalRun };
  } } };
  context.after(() => { global.SERVICE = prior; global.CONFIG = priorConfig; });
  const service = { ...definition, isLocalActivationDataTarget: () => false,
    resolveActivationDataRuntimeOwner: async pack => {
      assert.equal(pack.targetServer, activation.targetServer);
      return { endpoint: "https://isolated.invalid/nodics/system/v0" };
    } };
  const actor = { tenant: "tenant-one", authData: { tokenType: "access", principalType: "human", entCode: "RETAIL", tenant: "tenant-one" },
    httpRequest: { headers: { authorization: "Bearer original", "x-enterprise-code": "IGNORED" } } };
  assert.equal(await service.readActivationReceiptEvidence(activation, historicalRun.runId, actor), historicalRun);
  assert.deepEqual(received[0].header, { Authorization: "Bearer original", "x-enterprise-code": "RETAIL" });
  assert.equal(received[0].uri, "https://isolated.invalid/nodics/import/v0/run/history/exact-run");
  assert.equal(received[0].methodName, "GET");
  assert.equal(received[0].followRedirects, false);
  assert.equal(received[0].maxAttempts, 1);
  assert.equal(await service.readActivationReceiptEvidence(activation, historicalRun.runId, { ...actor, tenant: "other" }), undefined);
  assert.equal(await service.readActivationReceiptEvidence(activation, historicalRun.runId, { ...actor, httpRequest: { headers: {} } }), undefined);
  assert.equal(received.length, 1);
});
