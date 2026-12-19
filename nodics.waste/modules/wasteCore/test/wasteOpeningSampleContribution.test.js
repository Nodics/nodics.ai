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
 * @module wasteCore/test/wasteOpeningSampleContribution
 * @description Exercises approved opening releases through effective owner services using isolated
 *   repositories.
 * @layer test
 * @owner wasteCore
 * @override Extend the wasteCore test fixtures and expectations when this owner contract changes.
 */
const assert = require("node:assert/strict");
const { test } = require("node:test");
const shared = require("../src/service/defaultWasteOpeningSampleContributionService");
const asset = require("../src/service/defaultWasteOpeningAssetContributionService");
const impact = require("../../wasteImpact/src/service/defaultWasteOpeningImpactContributionService");
const NodicsError = require("../../../../nodics.foundation/modules/nCommon/src/lib/nodicsError");
const status = require("../../../../nodics.foundation/modules/nService/src/service/status/defaultStatusService");
const statuses = require("../src/utils/statusDefinitions");

const assetFiles = [
  "sample-v001/private/exampleWasteAssetData.json",
  "sample-v001/private/exampleWasteAssetOwnershipEventData.json",
];
const impactFile = "sample-v001/private/exampleWasteImpactResultData.json";
const owner = { type: "customer", code: "sample-owner" };
const illustrative = { revision: 0, active: true, metadata: { sample: true } };
const rows = {
  wasteAsset: { ...illustrative, code: "asset", sourceSubmissionCode: "submission",
    impactRef: { code: "impact" }, verificationRef: { code: "verification" }, originalOwnerRef: owner },
  wasteAssetOwnershipEvent: { ...illustrative, code: "event", assetCode: "asset",
    transferType: "CREATE", triggerRef: { code: "submission" }, toOwnerRef: owner },
  wasteImpactResult: { ...illustrative, code: "impact", calculationStatus: "ESTIMATED",
    metadata: { sample: true, publicClaimAllowed: false }, sourceRef: { code: "submission" } },
};
const dependencies = {
  DefaultWasteSubmissionService: { code: "submission", submissionStatus: "APPROVED",
    metadata: { sample: true }, impactRef: { code: "impact" }, submitterRef: owner },
  DefaultWasteVerificationService: { code: "verification", submissionCode: "submission", verificationStatus: "APPROVED" },
  DefaultWasteImpactResultService: rows.wasteImpactResult,
};

function fixture(t, { files, forImpact = false } = {}) {
  const previous = Object.fromEntries(["CONFIG", "SERVICE", "NODICS", "UTILS", "CLASSES"].map(name => [name, global[name]]));
  t.after(() => Object.assign(global, previous));
  const provider = forImpact ? impact : asset;
  const installer = forImpact ? "WASTE_OPENING_IMPACT" : "WASTE_OPENING_ASSETS";
  const owningDomain = forImpact ? "wasteImpact" : "wasteCore";
  const contribution = {
    releaseCode: "test.application:opening", checksum: "immutable-release-checksum",
    installer, owningDomain, dataType: "sample", selectionPolicy: "EXPLICIT",
    lifecycle: "REFERENCE", environmentScope: ["LOCAL"],
  };
  const review = { checksum: contribution.checksum, tenant: "tenant", enterprise: "business", files };
  const reads = [];
  const saves = [];
  const installed = new Map();
  const options = { retiredOwner: undefined, missingDependency: undefined, failAfterCreate: undefined };
  const approval = { entries: [], revoked: false };
  const release = { ...contribution, declaredFiles: forImpact ? [impactFile] : assetFiles.slice() };
  const payloads = {
    "exampleWasteAssetData.json": rows.wasteAsset,
    "exampleWasteAssetOwnershipEventData.json": rows.wasteAssetOwnershipEvent,
    "exampleWasteImpactResultData.json": rows.wasteImpactResult,
    "assets.json": rows.wasteAsset,
    "events.json": rows.wasteAssetOwnershipEvent,
  };
  global.CONFIG = { get: (name) => ({
    wasteOpeningSamples: { reviewed: { [contribution.releaseCode]: review } },
    environment: { class: "LOCAL" },
    runtimeRole: { publication: "OPERATIONAL" },
    defaultErrorCodes: { NodicsError: "ERR_SYS_00000" },
  })[name] };
  global.SERVICE = {
    DefaultWasteOpeningSampleContributionService: { ...shared },
    DefaultRuntimeReceiverApprovalService: {
      operationControl: () => ({ revision: options.revision || 0, enabled: options.enabled }),
      open: () => {
        if (approval.revoked) throw new Error("revoked");
        return { entries: structuredClone(approval.entries) };
      },
      assertCurrent(proof) {
        if (approval.revoked) throw new Error("revoked");
        assert.deepEqual(proof.entries, approval.entries);
      },
    },
    DefaultStatusService: { ...status, statusMap: {},
      LOG: { debug() {}, info() {} } },
    DefaultFilesLoaderService: { loadFiles: () => statuses },
    DefaultDataReleaseService: {
      confirmedContribution: request => request.releaseRequest?.expectedChecksums?.[contribution.releaseCode] === contribution.checksum,
      discoverManifestRelease(reference, type) {
        assert.equal(reference, contribution);
        assert.equal(type, "sample");
        return release;
      },
      readContributionPayload(reference, selectedInstaller, filename) {
        assert.equal(reference, contribution);
        assert.equal(selectedInstaller, installer);
        reads.push(filename);
        return [structuredClone(payloads[filename])];
      },
    },
    DefaultSecuredRequestPipelineService: {
      getGrantedPermissions: () => ["import.sample.run", "waste.review.approve"],
      isPermissionGranted: (code, grants) => grants.includes(code),
    },
    DefaultModuleService: {
      isLocalModuleActive: name => name !== options.retiredOwner,
      invokeModule(invocation) {
        assert.equal(invocation.targetAuthority.publication, "OPERATIONAL");
        assert.equal(invocation.targetAuthority.server, "fixture");
        assert.equal(invocation.request.tenant, "tenant");
        const row = dependencies[invocation.serviceName];
        return { code: "SUC_FIND_00000", result: row && invocation.serviceName !== options.missingDependency ? [row] : [] };
      },
    },
    DefaultDatabaseModelHandlerService: { inspectIndexes: () => ({ indexes: [{ unique: true, key: { code: 1 } }] }) },
    DefaultModelConcurrencyService: { getField: (schema) => schema === "wasteAsset" ? "revision" : undefined },
    DefaultWastePersistenceService: {
      context: () => ({}),
      records: (response) => response.result,
      repository: schema => ({
        get: () => ({ code: "SUC_FIND_00000", result: installed.has(schema) ? [installed.get(schema)] : [] }),
        save: request => {
          saves.push({ schema, request });
          if (schema === "wasteAsset") installed.set(schema, { ...request.model, revision: 1 });
          else installed.set(schema, request.model);
          if (schema === options.failAfterCreate) throw new Error("isolated uncertain write");
          return { code: "SUC_SAVE_00000", result: installed.get(schema) };
        },
      }),
    },
  };
  global.NODICS = {
    getServerName: () => "fixture",
    getTenantForEnterprise: code => code === "business" ? "tenant" : undefined,
    getActiveModules: () => ["wasteCore", "wasteImpact"],
    getModels: () => Object.fromEntries(Object.keys(rows).map(schema => [
      schema, { primaryKey: "code", rawSchema: schema, compareAndSetItem() {} },
    ])),
  };
  global.UTILS = {
    createModelName: schema => schema,
    isObject: value => value !== null && typeof value === "object",
    isBlank: value => value == null,
  };
  global.CLASSES = { NodicsError };
  SERVICE.DefaultStatusService.loadStatusDefinitions();
  const request = {
    contribution, tenant: "tenant",
    releaseRequest: { expectedChecksums: { [contribution.releaseCode]: contribution.checksum } },
    authData: { tenant: "tenant", principalType: "human", loginId: "reviewer", tokenType: "access", entCode: "business" },
  };
  return { provider, request, release, reads, saves, installed, options, approval };
}

test("adopted opening review preserves exact scope after property retirement and refuses revocation", async t => {
  const { provider, request, approval } = fixture(t);
  const get = CONFIG.get;
  CONFIG.get = name => name === "wasteOpeningSamples" ? undefined : get(name);
  const { releaseCode, checksum } = request.contribution;
  approval.entries = [{ releaseCode, checksum, tenant: request.tenant, enterprise: request.authData.entCode }];
  assert.equal((await provider.preflightContribution(request)).ready, true);
  approval.entries[0].enterprise = "foreign";
  await assert.rejects(provider.preflightContribution(request), /authorized tenant and enterprise/);
  approval.entries[0].enterprise = request.authData.entCode;
  approval.revoked = true;
  await assert.rejects(provider.installContribution(request), /approval is unavailable/);
});

test("preflight derives approved payload basenames and resolves plan through the effective shared owner", async t => {
  const { provider, request, reads, saves } = fixture(t);
  const effective = SERVICE.DefaultWasteOpeningSampleContributionService;
  let used = 0;
  effective.plan = async function (selected, policy) {
    assert.equal(this, effective);
    ++used;
    return shared.plan.call(this, selected, policy);
  };
  assert.deepEqual(await provider.preflightContribution(request), {
    ready: true,
    plan: { requiredLocalOwners: ["wasteCore", "wasteSubmission", "wasteVerification", "wasteImpact"], count: 2, current: 0 },
  });
  assert.deepEqual(reads, ["exampleWasteAssetOwnershipEventData.json", "exampleWasteAssetData.json"]);
  assert.equal(used, 1);
  assert.deepEqual(saves, []);
});

test("preflight refuses ambiguous files, changed releases, unauthorized scope and inactive prerequisite owners", async t => {
  const { provider, request, release, reads, options } = fixture(t);
  release.declaredFiles.push("alternateWasteAssetData.json");
  await assert.rejects(provider.preflightContribution(request), {
    code: "ERR_WASTE_OPENING_SAMPLE", responseCode: "409", message: /one approved payload/
  });
  release.declaredFiles.pop();
  release.checksum = "changed";
  await assert.rejects(provider.preflightContribution(request), /manifest is unavailable/);
  release.checksum = request.contribution.checksum;
  await assert.rejects(provider.preflightContribution({ ...request, tenant: "other" }), /authorized tenant and enterprise/);
  options.retiredOwner = "wasteVerification";
  await assert.rejects(provider.preflightContribution(request), /co-located operational owner wasteVerification/);
  assert.deepEqual(reads, []);
});

test("preflight preserves reviewed nonconventional filename selection", async t => {
  const { provider, request, reads } = fixture(t, { files: { wasteAsset: "assets.json", wasteAssetOwnershipEvent: "events.json" } });
  assert.equal((await provider.preflightContribution(request)).plan.count, 2);
  assert.deepEqual(reads, ["events.json", "assets.json"]);
});

test("asset installer preserves generated write order, exact recovery, retained no-op and conflict refusal", async t => {
  const { provider, request, saves, options, installed } = fixture(t);
  options.failAfterCreate = "wasteAssetOwnershipEvent";
  assert.deepEqual(await provider.installContribution(request), { installed: 2 });
  assert.deepEqual(saves.map(entry => entry.schema), ["wasteAssetOwnershipEvent", "wasteAsset"]);
  assert.equal(saves[0].request.options.insertOnly, true);
  assert.equal(saves[1].request.model.revision, undefined);
  assert.equal(installed.get("wasteAsset").revision, 1);
  assert.equal((await provider.preflightContribution(request)).plan.current, 2);
  assert.deepEqual(await provider.installContribution(request), { installed: 2 });
  assert.equal(saves.length, 2);
  installed.set("wasteAsset", { ...installed.get("wasteAsset"), revision: 2 });
  await assert.rejects(provider.installContribution(request), /conflicts with existing wasteAsset/);
  assert.equal(saves.length, 2);
});

test("impact installer keeps its own exact scope and blocks missing source before any generated write", async t => {
  const { provider, request, saves, reads, options } = fixture(t, { forImpact: true });
  assert.deepEqual(await provider.preflightContribution(request), {
    ready: true, plan: { requiredLocalOwners: ["wasteImpact", "wasteCore", "wasteSubmission"], count: 1, current: 0 },
  });
  options.missingDependency = "DefaultWasteSubmissionService";
  await assert.rejects(provider.installContribution(request), /matching approved opening submission/);
  assert.deepEqual(saves, []);
  options.missingDependency = undefined;
  assert.deepEqual(await provider.installContribution(request), { installed: 1 });
  assert.deepEqual(saves.map(entry => entry.schema), ["wasteImpactResult"]);
  assert.equal(saves[0].request.model.metadata.publicClaimAllowed, false);
  assert.deepEqual(reads, Array(3).fill("exampleWasteImpactResultData.json"));
});

test("opening schema discovery follows the declared path and refuses ambiguous matches", () => {
  const source = "assets-v003/items/records/referenceWasteAssetData.json";
  const events = "assets-v003/events/records/referenceWasteAssetOwnershipEventData.json";
  assert.equal(shared.declaredSchemaFile([events, source], "wasteAsset"), source);
  assert.equal(shared.declaredSchemaFile([events], "wasteAsset"), undefined);
  assert.equal(shared.declaredSchemaFile([source, "other/records/wasteAssetData.json"], "wasteAsset"), undefined);
});

test("opening Sample refuses false absence and a rejected creation, and reconciles the exact retained row on the next run", async t => {
  const { provider, request, saves } = fixture(t, { forImpact: true });
  const owner = SERVICE.DefaultWastePersistenceService;
  const original = owner.repository;
  owner.repository = schema => ({
    ...original(schema),
    get: async () => ({ code: "SUC_SAVE_00000", result: [] }),
  });
  await assert.rejects(provider.installContribution(request), /read is unconfirmed/);
  assert.equal(saves.length, 0);
  owner.repository = schema => ({
    ...original(schema),
    save: async command => ({ ...await original(schema).save(command), acknowledged: false }),
  });
  await assert.rejects(provider.installContribution(request), /creation unconfirmed/);
  assert.equal(saves.length, 1);
  owner.repository = original;
  await provider.installContribution(request);
  assert.equal(saves.length, 1);
});

test("fresh opening confirms exact content, Profile placement, suspension and recovery without a Sample grant", async t => {
  const { request, provider, saves, options } = fixture(t);
  const get = CONFIG.get;
  CONFIG.get = name => name === "wasteOpeningSamples" ? undefined :
    ({ defaultEnterprise: "business", defaultTenant: "tenant", defaultAuthDetail: { entCode: "business" } })[name] ?? get(name);
  await assert.rejects(provider.installContribution({ ...request, releaseRequest: {} }), /Confirm the exact/);
  await assert.rejects(provider.installContribution({ ...request, authData: { ...request.authData, entCode: "foreign" } }), /enterprise/);
  NODICS.getTenantForEnterprise = () => "elsewhere";
  await assert.rejects(provider.installContribution(request), /enterprise/);
  NODICS.getTenantForEnterprise = () => "tenant";
  options.enabled = false;
  await assert.rejects(provider.installContribution(request), /suspended/);
  assert.equal(saves.length, 0);
  options.enabled = true;
  const store = SERVICE.DefaultWastePersistenceService;
  const repo = store.repository;
  store.repository = schema => {
    const service = repo(schema);
    const save = service.save;
    service.save = input => {
      const result = save(input);
      if (schema === "wasteAssetOwnershipEvent") options.enabled = false;
      return result;
    };
    return service;
  };
  await assert.rejects(provider.installContribution(request), /approval changed/);
  assert.equal(saves.length, 1);
  options.enabled = true;
  await provider.installContribution(request);
  assert.deepEqual(saves.map(entry => entry.schema), ["wasteAssetOwnershipEvent", "wasteAsset"]);
});

test("both opening owners reject an unconfirmed selection before nImport can allocate a run", async t => {
  for (const forImpact of [true, false]) {
    const { provider, request, saves } = fixture(t, { forImpact });
    await assert.rejects(provider.confirmSelection(request, false), /Confirm the exact/);
    await provider.confirmSelection(request, true);
    assert.deepEqual(saves, []);
  }
});
