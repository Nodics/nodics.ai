/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */


/**
 * @module import/test/dataReleaseRecordPreview
 * @description Verifies owner-declared aggregate previews and release-only fallback without a database.
 * @layer test
 * @owner import
 * @override Extend with additional owner operations while retaining exact receiver and source checks.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const template = require("../src/service/release/defaultDataReleaseService");

/** Exercise the preflight projection with controlled manifest and storage boundaries. */
function fixture(t) {
  const original = { NODICS: global.NODICS, SERVICE: global.SERVICE };
  t.after(() => { for (const [key, value] of Object.entries(original)) {
    if (value === undefined) delete global[key]; else global[key] = value;
  } });
  const target = { enabled: true, moduleName: "owner", schemaName: "item", tenants: ["authority"],
    operation: "ensure", dataFilePrefix: "rows", userGroups: ["operator"] };
  const release = { releaseCode: "example:items", dataType: "init", moduleName: "example", sectionCode: "items",
    version: "0.0.0", checksum: "a".repeat(64), lifecycle: "REFERENCE", selectionPolicy: "EXPLICIT",
    declaredFiles: ["headers/example.js", "records/rows.js"] };
  const request = { tenant: "authority", authData: { principalType: "human", loginId: "actor",
    tenant: "authority", entCode: "enterprise", tokenType: "access", userGroups: ["operator"] } };
  const plan = { tenant: request.tenant, dataType: "init", releases: [release] };
  const state = { calls: 0, version: release.version, checksum: release.checksum, status: "NOT_INSTALLED" };
  const source = { preview: "DefaultItemService.preview" };
  global.NODICS = { getActiveTenants: () => ["authority"], getActiveModules: () => ["owner"], getModule: () => ({ rawSchema: { item: {
    dataReleaseOperations: { ensure: source } } } }) };
  global.SERVICE = {
    DefaultFileDataImportProcessService: require("../src/service/process/file/defaultFileDataImportProcessService"),
    DefaultItemService: { preview: async (input, name) => {
    state.calls++;
    state.input = input;
    state.name = name;
    return { create: 1, skip: 1, update: 0, error: 0, privateRecords: input.models };
  } } };
  const service = Object.assign(Object.create(template), {
    operationReleases: async () => plan.releases.map(item => ({ ...item, status: state.status })),
    resolveCompositionSources: async () => {}, preflightContributions: async () => [],
    publicReferenceReleases: () => [], releaseReadinessProjection: () => ({ blockers: [] }),
    discoverManifestRelease: item => ({ ...item, version: state.version, checksum: state.checksum }),
    isDestinationCompatible: () => true, releaseDestinationTargets: () => [target],
    declaredReleaseRows: () => [{ code: "one" }, { code: "two" }],
  });
  const check = async () => (await service.preflight(request, plan)).data.dryRun.outcomes;
  return { state, request, target, source, plan, service, check };
}

test("preview uses the executable plan and returns only pinned, reconciled counts", async t => {
  const f = fixture(t);
  const [outcome] = await f.check();
  assert.deepEqual(outcome.recordPreview, { version: f.state.version, checksum: f.state.checksum,
    total: 2, create: 1, skip: 1, update: 0, error: 0 });
  assert.equal(f.state.name, "item");
  assert.equal(f.state.input.authData, f.request.authData);
  assert.equal(f.state.input.tenant, f.plan.tenant);
  f.state.status = "CURRENT";
  assert.equal((await f.check())[0].recordPreview, undefined);
  assert.equal(f.state.calls, 1);
});

test("wrong actor, source drift, ambiguous target and missing owner give no row estimates", async t => {
  const f = fixture(t);
  for (const [object, key, value] of [[f.state, "version", "1.0.0"], [f.state, "checksum", "b".repeat(64)],
    [f.request.authData, "tenant", "other"], [f.request.authData, "userGroups", []],
    [f.target, "tenants", ["other"]], [f.request.authData, "principalType", "service"],
    [f.source, "preview", undefined], [f.service, "isDestinationCompatible", () => false]]) {
    const old = object[key]; object[key] = value;
    assert.equal((await f.check())[0].recordPreview, undefined);
    object[key] = old;
  }
  assert.equal(f.state.calls, 0);
  for (const preview of [async () => { throw Error("private"); }, async () => ({create: 1, skip: 0, error: 0, update: 0})]) {
    SERVICE.DefaultItemService.preview = preview;
    assert.equal((await f.check())[0].recordPreview, undefined);
  }
});

test("overlapping destination keys never count the same record twice", async t => {
  const f = fixture(t);
  f.plan.releases.push({ ...f.plan.releases[0], releaseCode: "example:more", sectionCode: "more" });
  assert.deepEqual((await f.check()).map(item => item.recordPreview), [undefined, undefined]);
});

test("paired definitions follow normal tenant selection and require all owner results", async t => {
  const f = fixture(t);
  f.plan.releases[0].declaredFiles.push("headers/extra.js", "records/extra.js");
  const extra = { ...f.target, schemaName: "related", tenants: undefined, dataFilePrefix: "extra" };
  NODICS.getModule = () => ({ rawSchema: Object.fromEntries(["item", "related"].map(name =>
    [name, { dataReleaseOperations: { ensure: f.source } }])) });
  f.service.releaseDestinationTargets = () => [f.target, extra];
  assert.equal((await f.check())[0].recordPreview.total, 4);
  extra.operation = "unavailable";
  assert.equal((await f.check())[0].recordPreview, undefined);
  extra.operation = "ensure";
  NODICS.getActiveTenants = () => [];
  assert.equal((await f.check())[0].recordPreview, undefined);
});

test("a partially supported release invalidates shared reference counts in either order", async t => {
  const f = fixture(t);
  const extra = { ...f.target, schemaName: "unsupported", dataFilePrefix: "extra" };
  const pair = { ...f.plan.releases[0], releaseCode: "example:pair", sectionCode: "pair",
    declaredFiles: [...f.plan.releases[0].declaredFiles, "headers/extra.js", "records/extra.js"] };
  f.service.releaseDestinationTargets = current => current.sectionCode === "pair" ? [f.target, extra] : [f.target];
  f.plan.releases.push(pair);
  for (let n = 0; n < 2; n++) {
    assert.deepEqual((await f.check()).map(row => row.recordPreview), [undefined, undefined]);
    f.plan.releases.reverse();
  }
});

test("inherited preview methods and changes to the original actor leave only release totals", async t => {
  const f = fixture(t);
  NODICS.getModule = () => ({ rawSchema: { item: { dataReleaseOperations: Object.create({ ensure: f.source }) } } });
  assert.equal((await f.check())[0].recordPreview, undefined);
  assert.equal(f.state.calls, 0);
  NODICS.getModule = () => ({ rawSchema: { item: { dataReleaseOperations: { ensure: f.source } } } });
  SERVICE.DefaultItemService.preview = async () => {
    f.request.authData.entCode = "other";
    return { create: 2, update: 0, skip: 0, error: 0 };
  };
  assert.equal((await f.check())[0].recordPreview, undefined);
});

test("non-transferable actor context keeps release planning and omits optional counts", async t => {
  const f = fixture(t);
  f.request.authData.context = () => {};
  const [outcome] = await f.check();
  assert.equal(outcome.operation, "INSTALL");
  assert.equal(outcome.recordPreview, undefined);
  assert.equal(f.state.calls, 0);
});

test("an opaque operation suppresses estimates only on its own destination in either order", async t => {
  const f = fixture(t);
  const base = f.plan.releases[0];
  for (const sectionCode of ["opaque", "other"]) {
    f.plan.releases.push({ ...base, sectionCode, releaseCode: "example:" + sectionCode });
  }
  NODICS.getModule = () => ({ rawSchema: Object.fromEntries(["item", "related"].map(schema =>
    [schema, { dataReleaseOperations: { ensure: f.source, opaque: Object.create(f.source) } }])) });
  f.service.releaseDestinationTargets = current => [{
    ...f.target,
    schemaName: current.sectionCode === "other" ? "related" : "item",
    operation: current.sectionCode === "opaque" ? "opaque" : "ensure",
  }];
  for (let n = 0; n < 2; n++) {
    const rows = await f.check();
    assert.deepEqual(rows.filter(row => row.recordPreview).map(row => row.releaseCode), ["example:other"]);
    f.plan.releases.reverse();
  }
});

test("owner withdrawal during an estimate stops the next preview without stopping release planning", async t => {
  const f = fixture(t);
  f.plan.releases[0].declaredFiles.push("headers/extra.js", "records/extra.js");
  const extra = { ...f.target, schemaName: "related", dataFilePrefix: "extra" };
  NODICS.getModule = () => ({ rawSchema: Object.fromEntries(["item", "related"].map(name =>
    [name, { dataReleaseOperations: { ensure: f.source } }])) });
  f.service.releaseDestinationTargets = () => [f.target, extra];
  const preview = SERVICE.DefaultItemService.preview;
  SERVICE.DefaultItemService.preview = async (...args) => {
    const counts = await preview(...args);
    NODICS.getActiveModules = () => [];
    return counts;
  };
  assert.equal((await f.check())[0].recordPreview, undefined);
  assert.equal(f.state.calls, 1);
});

test("a later section cannot leave withdrawn preview counts on a previous section", async t => {
  const f = fixture(t);
  f.plan.releases.push({ ...f.plan.releases[0], releaseCode: "example:next", sectionCode: "next" });
  f.service.declaredReleaseRows = current => [{ code: current.sectionCode }];
  SERVICE.DefaultItemService.preview = async ({ models }) => {
    f.state.calls++;
    if (models[0].code === "next") NODICS.getActiveModules = () => [];
    return { create: 1, update: 0, skip: 0, error: 0 };
  };
  assert.deepEqual((await f.check()).map(row => row.recordPreview), [undefined, undefined]);
  assert.equal(f.state.calls, 2);
});

test("a second active owner can contribute without Profile and cannot substitute inputs for counts", async t => {
  const f = fixture(t);
  f.target.moduleName = "alternative";
  NODICS.getActiveModules = () => ["alternative"];
  f.source.preview = "DefaultAlternativeService.preview";
  SERVICE.DefaultAlternativeService = { preview: async ({ models }) => ({
    create: 0, skip: 0, update: models.length, error: 0,
  }) };
  assert.equal((await f.check())[0].recordPreview.update, 2);
  SERVICE.DefaultAlternativeService.preview = async ({ models }) => {
    models[0].code = "replacement";
    return { create: 0, skip: 0, update: models.length, error: 0 };
  };
  assert.equal((await f.check())[0].recordPreview, undefined);
});

test("keyed save previews require the exact declared query, tenant and one unambiguous owner", async t => {
  const f = fixture(t), prior = global.UTILS;
  t.after(() => { global.UTILS = prior; });
  global.UTILS = require("../../../../nDatabase/database/src/utils/utils");
  const input = { ...f.request, models: [{ code: "one" }, { code: "two" }] };
  SERVICE.DefaultItemService.get = async ({query}) => ({
    code: "SUC_FIND_00000", count: query.code === "one" ? 1 : 0, result: query.code === "one" ? [query] : []
  });
  const preview = query => template.previewKeyedSaves(input, "item", query);
  assert.deepEqual(await preview({ code: "$code" }), { create: 1, update: 1, skip: 0, error: 0 });
  assert.equal(await preview({ code: "$code", active: true }), undefined);
  assert.equal(await preview({ code: "$code", tenant: "$tenant" }), undefined);
  input.models.forEach(model => { model.tenant = input.tenant; });
  assert.equal((await preview({ code: "$code", tenant: "$tenant" })).create, 1);
  SERVICE.DefaultItemService.get = async () => ({ code: "SUC_FIND_00000", count: 2, result: [] });
  assert.equal(await preview({ code: "$code" }), undefined);
});
