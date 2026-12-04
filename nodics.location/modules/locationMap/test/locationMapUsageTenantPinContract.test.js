/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module locationMap/test/locationMapUsageTenantPinContract.test
 * @description Checks that an explicitly claimed release pins only the matching existing Location owner.
 * @layer test
 * @owner locationMap
 * @override Extend the locationMap test fixtures and expectations when this owner contract changes.
 */

/* Nodics. Copyright (c) 2026. Governed by the root LICENSE. */
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");

const installer = require("../src/service/defaultLocationMapUsageTenantPinService");
const { record0: reference } = require("../data/core-v001/records/location/locationMapUsageData");
const installerCode = "LOCATION_MAP_USAGE_TENANT_PIN";
const tenant = "default";
const id = "0123456789abcdef01234567";
const denied = { code: "ERR_IMP_00004" };
const names = ["CONFIG", "SERVICE", "NODICS", "UTILS", "CLASSES"];

function fixture(t) {
  const previous = Object.fromEntries(names.map(name => [name, global[name]]));
  t.after(() => Object.assign(global, previous));
  const request = {
    tenant,
    entCode: "default",
    authData: { tenant, entCode: "default", principalType: "human", tokenType: "access", loginId: "operator" },
    contribution: { installer: installerCode, owningDomain: "locationMap", dataType: "sample", selectionPolicy: "EXPLICIT" },
  };
  const input = {
    contractVersion: 1, tenant, usageCode: reference.code, expectedRevision: reference.revision,
    referenceChecksum: createHash("sha256").update(JSON.stringify(reference)).digest("hex"),
  };
  const state = {
    payload: input, expectedDatabase: "registered-location", physicalDatabase: "registered-location",
    records: [{ ...structuredClone(reference), _id: id }], reads: 0, writes: [], claimed: request,
    permissions: ["import.release.validate", "import.sample.run"], matched: true, channel: "master",
  };
  global.CLASSES = { NodicsError: class extends Error {
    constructor(code, message) {
      super(message);
      this.code = code;
    }
  } };
  global.UTILS = { ...require("../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils"), createModelName: code => code + "Model" };
  const model = {
    tenant, channel: "master", moduleName: "locationMap", schemaName: "locationMapUsage",
    dataBase: { getConnection: () => ({ databaseName: state.physicalDatabase }) },
  };
  global.CONFIG = { get: key => ({ defaultTenant: tenant, runtimeRole: { publication: "OPERATIONAL" } })[key] };
  global.NODICS = {
    getActiveChannel: () => state.channel,
    getModels: (module, requestedTenant, channel) => {
      assert.deepEqual([module, requestedTenant, channel], ["locationMap", tenant, "master"]);
      return { locationMapUsageModel: model };
    },
  };
  global.SERVICE = {
    DefaultDataReleaseService: {
      isContributionExecution: (candidate, code) => candidate === state.claimed && code === installerCode,
      matchesContributionTenant: (selection, expected) => selection.contractVersion === 1 && selection.tenant === expected,
      readContributionPayload: async (contribution, code, filename) => {
        assert.equal(contribution, request.contribution);
        assert.equal(code, installerCode);
        assert.equal(filename, "locationMapUsageTenantPin.json");
        state.afterPayload?.();
        return state.payload;
      },
    },
    DefaultSecuredRequestPipelineService: {
      getGrantedPermissions: () => state.permissions,
      isPermissionGranted: (permission, grants) => grants.includes(permission),
    },
    DefaultModuleService: { isLocalModuleActive: name => name === "locationMap" },
    DefaultDatabaseConfigurationService: {
      getTenantDatabase: (module, requestedTenant) => {
        assert.deepEqual([module, requestedTenant], ["locationMap", tenant]);
        const master = state.physicalDatabase === state.expectedDatabase ? model.dataBase : {
          getConnection: () => ({ databaseName: state.physicalDatabase }),
        };
        return { master };
      },
      toObjectId: (bound, value) => {
        assert.equal(bound, model);
        assert.equal(value, id);
        return value;
      },
    },
    DefaultLocationMapUsageService: {
      get: async args => {
        state.reads += 1;
        assert.equal(args.authData, request.authData);
        assert.equal(args.tenant, tenant);
        assert.deepEqual(args.query, { code: reference.code });
        assert.equal(args.searchOptions.pageSize, 2);
        assert.equal(args.options.skipItemCache, true);
        state.afterRead?.();
        return { code: "SUC_FIND_00000", result: structuredClone(state.records), count: state.records.length, ...state.findReceipt };
      },
      update: async args => {
        state.writes.push(args);
        if (state.matched && state.commit !== false) Object.assign(state.records[0], args.model);
        const count = Number(state.matched);
        return { code: "SUC_UPD_00000", result: { acknowledged: true, matchedCount: count, modifiedCount: count }, ...state.updateReceipt };
      },
    },
  };
  return { request, state };
}

test("an explicitly claimed Location release pins only the unique existing tenantless record and replays read-only", async t => {
  const { request, state } = fixture(t);
  assert.deepEqual(await installer.preflightContribution(request), { ready: true, retained: false });
  assert.equal(state.writes.length, 0);
  await assert.rejects(installer.installContribution({ ...request }), denied);
  assert.deepEqual(await installer.installContribution(request), { data: { updated: 1, retained: 0 } });
  assert.deepEqual(state.writes, [{
    tenant, authData: request.authData,
    query: { _id: id, ...reference, active: { $exists: false }, tenant: { $exists: false },
      publicApplicationSurfaceCodes: { $exists: false } },
    model: { tenant }, options: { recursive: false, upsert: false },
  }]);
  assert.deepEqual(state.records[0], { ...reference, _id: id, tenant });
  assert.deepEqual(await installer.installContribution(request), { data: { updated: 0, retained: 1 } });
  assert.equal(state.writes.length, 1);
});

test("the owner refuses unsigned tenant changes, missing grants, foreign DB bindings and source drift", async t => {
  const { request, state } = fixture(t);
  await assert.rejects(installer.preflightContribution({ ...request, tenant: "foreign" }), denied);
  state.permissions = ["import.release.validate"];
  await assert.rejects(installer.installContribution(request), denied);
  state.channel = "test";
  await assert.rejects(installer.preflightContribution(request), denied);
  state.channel = "master";
  state.physicalDatabase = "another-tenant-database";
  await assert.rejects(installer.preflightContribution(request), denied);
  state.physicalDatabase = state.expectedDatabase;
  state.payload.referenceChecksum = "0".repeat(64);
  await assert.rejects(installer.preflightContribution(request), denied);
  assert.equal(state.reads, 0);
  assert.equal(state.writes.length, 0);
});

test("the owner rejects duplicate and changed predecessors and never pins an existing anonymous approval", async t => {
  const { request, state } = fixture(t);
  const [row] = state.records;
  state.records.push({ ...row, _id: "1123456789abcdef01234567" });
  await assert.rejects(installer.installContribution(request), denied);
  state.records.pop();
  row.revision += 1;
  await assert.rejects(installer.installContribution(request), denied);
  row.revision = reference.revision;
  row.publicApplicationSurfaceCodes = ["CIRCA"];
  await assert.rejects(installer.installContribution(request), denied);
  assert.equal(state.writes.length, 0);
});

test("only complete generated reads can establish the tenant pin predecessor", async t => {
  const { request, state } = fixture(t);
  for (const receipt of [{ code: "SUC_UPD_00000" }, { failed: true }, { errors: {} }, { total: 2 }]) {
    state.findReceipt = receipt;
    await assert.rejects(installer.installContribution(request), denied);
  }
  assert.equal(state.writes.length, 0);
});

test("a contradictory update receipt cannot confirm the tenant pin", async t => {
  const { request, state } = fixture(t);
  for (const receipt of [{ code: "SUC_FIND_00000" }, { failed: true }, { acknowledged: false }, { errors: {} }]) {
    delete state.records[0].tenant;
    state.updateReceipt = receipt;
    await assert.rejects(installer.installContribution(request), denied);
  }
  assert.equal(state.writes.length, 4);
  assert.equal(state.reads, 4);
});

test("a lost compare-and-set or unproven readback fails the release", async t => {
  const { request, state } = fixture(t);
  state.matched = false;
  await assert.rejects(installer.installContribution(request), denied);
  assert.equal(state.writes.length, 1);
  state.matched = true;
  state.commit = false;
  await assert.rejects(installer.installContribution(request), denied);
  assert.equal(state.writes.length, 2);
  assert.equal(Object.hasOwn(state.records[0], "tenant"), false);
});

test("signed actor, Enterprise, permission and claimed release remain current across owner awaits", async t => {
  const { request, state } = fixture(t);
  await assert.rejects(installer.preflightContribution({ ...request, entCode: "foreign" }), denied);
  state.afterPayload = () => { request.authData.entCode = "foreign"; };
  await assert.rejects(installer.installContribution(request), denied);
  assert.equal(state.reads, 0);
  delete state.afterPayload;
  request.authData.entCode = request.entCode;
  state.afterRead = () => { state.permissions = []; };
  await assert.rejects(installer.installContribution(request), denied);
  state.permissions = ["import.sample.run"];
  state.afterRead = () => { state.claimed = null; };
  await assert.rejects(installer.installContribution(request), denied);
  assert.equal(state.writes.length, 0);
});
