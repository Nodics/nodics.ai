/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module copilotKnowledge/test/copilotKnowledgeDefinition.test
 * @description Checks the Knowledge definition’s source identity and deployment coordinates.
 * @layer test
 * @owner copilotKnowledge
 * @override Extend the copilotKnowledge test fixtures and expectations when this owner contract changes.
 */

"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const migrationController = require("../src/controller/defaultCopilotKnowledgeLegacyMigrationController");
const migrationRoutes = require("../src/router/routers").copilotKnowledge.legacyMigration;
const definition = require("../src/service/defaultCopilotKnowledgeDefinitionService");
const models = require("../src/service/defaultCopilotKnowledgeModelService");
const runtime = require("../src/service/defaultCopilotKnowledgeRuntimeService");
const schema = require("../src/schemas/schemas").copilotKnowledge.copilotKnowledgeBase;
const policy = require("../../copilotPolicy/src/service/defaultCopilotPolicyService");
const registry = require("../src/service/defaultCopilotKnowledgeSourceRegistryService");
const databaseGet = require("../../../../nodics.foundation/modules/nDatabase/database/src/service/procs/get/defaultModelsGetInitializerService");
const getPipeline = { ...databaseGet, LOG: { debug() {} } };

function fixture(t) {
  const records = new Map();
  const builds = [];
  const configuration = {
    api: { enabled: true },
    knowledge: {
      sourceRegistry: { enabled: true, definitions: [], minimumClassificationByType: { README: "INTERNAL" } },
      ingestion: { enabled: false }, retrieval: { enabled: false },
    },
  };
  const change = count => ({
    code: "SUC_UPD_00000", result: { acknowledged: true, matchedCount: count, modifiedCount: count },
  });
  const service = {
    async save({ model }) {
      assert(!records.has(model.code));
      records.set(model.code, structuredClone(model));
      return { code: "SUC_SAVE_00000", result: model };
    },
    async get(input) {
      const { query, searchOptions, options, internalPersistence } = input;
      assert.deepEqual(options, { recursive: false, skipItemCache: true });
      if (Object.hasOwn(query, "code")) {
        assert.equal(internalPersistence, "DURABLE_JOURNAL");
        getPipeline.buildOptions({
          ...input,
          schemaModel: {
            rawSchema: schema,
            persistenceCapabilities: () => ({ contractVersion: 1, durableJournal: true, primaryMajorityReadback: true }),
          },
        }, {}, {
          nextSuccess: request => assert.deepEqual(request.searchOptions, { limit: searchOptions.pageSize }),
          error: (_request, _response, error) => { throw error; },
        });
      } else {
        assert.equal(internalPersistence, undefined);
        assert.deepEqual(searchOptions.sort, { code: 1 });
      }
      const all = [...records.values()].filter(row =>
        Object.entries(query).every(([key, value]) => row[key] === value));
      if (searchOptions.sort) all.sort((left, right) => left.code.localeCompare(right.code));
      const { pageNumber, pageSize } = searchOptions;
      return { code: "SUC_FIND_00000", result: structuredClone(all.slice((pageNumber - 1) * pageSize, pageNumber * pageSize)) };
    },
    async update({ query, model }) {
      const row = records.get(query.code);
      if (!row || Object.entries(query).some(([key, value]) =>
        key.split(".").reduce((item, part) => item?.[part], row) !== value))
        return change(0);
      records.set(query.code, { ...row, ...structuredClone(model) });
      return change(1);
    },
  };
  const globals = {
    CONFIG: { get: () => configuration },
    NODICS: {
      getEnvironmentName: () => "test.project",
      getSelectedEnvironmentName: () => "testLocal",
      getServerName: () => "platformServer",
    },
    CLASSES: { NodicsError: class extends Error { constructor(code) { super(code); this.code = code; } } },
    SERVICE: {
      DefaultEnterpriseProviderService: { resolveEnterpriseTenant: async (enterpriseCode, employee) => {
        assert.equal(enterpriseCode, employee.authData.entCode);
        return "default";
      } },
      DefaultCopilotKnowledgeRuntimeService: runtime,
      DefaultCopilotPolicyService: policy,
      DefaultCopilotKnowledgeSourceRegistryService: registry,
      DefaultCopilotKnowledgeBaseService: service,
      DefaultCopilotKnowledgeDefinitionService: definition,
      DefaultCopilotKnowledgeModelService: {
        modules: () => [{ moduleName: "catalogue", publication: "ONLINE" }],
        readDescriptor: async (_request, _scope, item) => {
          if (item.fields.includes("secret")) throw new Error("Unqualified field");
        },
        read: async () => [{ relativePath: "category/one", content: "Title" }],
      },
      DefaultCopilotKnowledgeIngestionService: {
        runtimeDependencies: () => ({}),
        async ingestSource(request, dependencies) {
          await request.assertCurrent();
          builds.push({
            source: request.source,
            documents: await dependencies.sourceProviders.MODEL.read(),
          });
          return {
            state: "PROJECTED", sourceCode: request.source.code,
            sourcePolicyDigest: request.source.sourcePolicyDigest,
            sourceVersion: request.source.version, indexTenant: request.indexTenant,
            publication: { evidence: "DURABLE_GENERATION", generation: require("node:crypto").randomUUID() },
          };
        },
      },
    },
  };
  for (const [key, value] of Object.entries(globals)) {
    const prior = global[key];
    t.after(() => { global[key] = prior; });
    global[key] = value;
  }
  const request = {
    tenant: "default",
    indexTenant: "default",
    authData: { loginId: "owner", entCode: "first" },
    securityContext: {
      channel: "EMPLOYEE", principalType: "USER", actor: "owner", tenant: "default",
      enterprise: "first", environment: "testLocal",
      permissions: ["copilot.knowledge.internal.read", "copilot.knowledge.source.manage", "copilot.configuration.admin"],
    },
  };
  return { records, builds, configuration, request };
}

const source = {
  moduleName: "catalogue", schemaName: "category", publication: "ONLINE",
  fields: ["name", "description"],
};

test("Knowledge uses canonical deployment coordinates with the existing early runtime fallback", t => {
  fixture(t);
  const legacy = definition.partition("default");
  const expected = { projectCode: "test.project", environmentCode: "testLocal", tenantCode: "default" };
  assert.deepEqual(legacy, expected);
  const original = CONFIG.get;
  CONFIG.get = key => key === "runtimeIdentity" ? expected : original(key);
  NODICS.getEnvironmentName = () => "legacy-alias";
  NODICS.getSelectedEnvironmentName = () => "legacy-environment";
  assert.deepEqual(definition.partition("default"), expected);
});

test("Knowledge rejects failed inventory and a different draft receipt", async t => {
  const { request } = fixture(t);
  const store = definition.store();
  const get = store.get;
  store.get = async () => ({ code: "SUC_FIND_00000", failed: true, result: [] });
  await assert.rejects(definition.list(request), { code: "ERR_CPK_00026" });
  store.get = get;
  const save = store.save;
  store.save = async input => {
    const actual = await save(input);
    return { ...actual, result: { ...actual.result, code: "another-base" } };
  };
  await assert.rejects(definition.saveDraft({
    ...request, body: { draft: { name: "Product guidance", sources: [source] } },
  }), { code: "ERR_CPK_00026" });
});

test("a lost employee placement after reading a Knowledge revision prevents the update", async t => {
  const { request, records } = fixture(t);
  const draft = { name: "Product guidance", sources: [source] };
  const saved = await definition.saveDraft({ ...request, body: { draft } });
  const before = structuredClone(records.get(saved.code));
  let reads = 0;
  SERVICE.DefaultEnterpriseProviderService.resolveEnterpriseTenant = async (code, original) => {
    assert.equal(original.authData.entCode, code);
    return ++reads === 1 ? request.tenant : "moved";
  };
  await assert.rejects(definition.saveDraft({
    ...request, body: { code: saved.code, revision: saved.revision, draft: { ...draft, name: "New" } },
  }), { code: "ERR_CPK_00002" });
  assert.equal(reads, 2);
  assert.deepEqual(records.get(saved.code), before);
});

test("a matched but unconfirmed approval cannot dispatch a Knowledge build", async t => {
  const { builds, request } = fixture(t);
  const saved = await definition.saveDraft({
    ...request, body: { draft: { name: "Product guidance", sources: [source] } },
  });
  const store = definition.store();
  const update = store.update;
  store.update = async input => {
    const actual = await update(input);
    return { ...actual, result: { ...actual.result, modifiedCount: 0 } };
  };
  await assert.rejects(definition.approve({
    ...request, body: { code: saved.code, revision: saved.revision, confirmed: true },
  }), { code: "ERR_CPK_00028" });
  assert.equal(builds.length, 0);
});

test("a different approved selection at the same revision cannot start ingestion", async t => {
  const { builds, request, records } = fixture(t);
  const saved = await definition.saveDraft({
    ...request, body: { draft: { name: "Product guidance", sources: [source] } },
  });
  const store = definition.store();
  const update = store.update;
  store.update = async input => {
    const response = await update(input);
    records.get(saved.code).approved.definition.sources[0].fields = ["unreviewed"];
    return response;
  };
  await assert.rejects(definition.approve({
    ...request, body: { code: saved.code, revision: saved.revision, confirmed: true },
  }), { code: "ERR_CPK_00028" });
  assert.equal(builds.length, 0);
});

test("approval CAS dispatches one guarded build and scopes evidence by enterprise", async t => {
  const { builds, request } = fixture(t);
  assert.equal(schema.router.enabled, false);
  const initial = await definition.list(request);
  assert.deepEqual(initial.items, []);
  assert.deepEqual(initial.presentation, require("../data/backoffice/knowledgeStudioPresentationData").basesPresentation);
  assert.equal(initial.presentation.create, "New knowledge base");
  assert.equal(initial.canManage, true);
  const saved = await definition.saveDraft({
    ...request, body: { draft: { name: "Product guidance", sources: [source] } },
  });
  assert.equal(saved.state, "DRAFT");
  assert.equal(builds.length, 0);
  const approval = { ...request, body: { code: saved.code, revision: saved.revision, confirmed: true } };
  const results = await Promise.allSettled([definition.approve(approval), definition.approve(approval)]);
  const [confirmation] = results.filter(result => result.status === "fulfilled");
  assert.equal(results.filter(result => result.status === "fulfilled").length, 1);
  assert.equal(confirmation.value.state, "READY");
  assert.equal(builds.length, 1);
  assert.deepEqual(builds[0].source.fields, ["description", "name"]);
  assert.equal((await definition.evidenceSources(request, request.securityContext)).length, 1);
  assert.deepEqual(await definition.evidenceSources(request, { ...request.securityContext, enterprise: "second" }), []);
  assert.deepEqual(await definition.evidenceSources({ ...request, knowledgeGroupCodes: [] }, request.securityContext), []);

  const cleared = await definition.saveDraft({
    ...request, body: { code: saved.code, revision: confirmation.value.revision,
      draft: { name: "Product guidance", sources: [] } },
  });
  assert.equal((await definition.evidenceSources(request, request.securityContext)).length, 1);
  const empty = await definition.approve({
    ...request, body: { code: cleared.code, revision: cleared.revision, confirmed: true },
  });
  assert.equal(empty.state, "READY");
  assert.equal(builds.length, 2);
  assert.deepEqual(builds[1].documents, []);
  assert.equal(builds[1].source.code, builds[0].source.code);
  assert.deepEqual(await definition.evidenceSources(request, request.securityContext), []);
});

test("rebuilding an earlier field selection uses a fresh approval and preserves the other base", async t => {
  const { request, builds, records: bases } = fixture(t);
  const save = (draft, base) => definition.saveDraft({
    ...request, body: { code: base?.code, revision: base?.revision, draft },
  });
  const approve = base => definition.approve({
    ...request, body: { code: base.code, revision: base.revision, confirmed: true },
  });
  const original = await approve(await save({ name: "Catalogue", sources: [{ ...source, fields: ["name"] }] }));
  const other = await approve(await save({ name: "Independent", sources: [source] }));
  const successor = await approve(await save({ name: original.draft.name, sources: [source] }, original));
  assert.equal(successor.previousApprovedRevision, original.approvedRevision);
  const restoreDraft = changes => definition.saveDraft({ ...request, body: {
    code: successor.code, revision: successor.revision, restoreApprovedRevision: original.approvedRevision, ...changes,
  } });
  await assert.rejects(restoreDraft({ draft: original.draft }), /ERR_CPK_00027/);
  await assert.rejects(restoreDraft({ restoreApprovedRevision: successor.approvedRevision }), /ERR_CPK_00028/);
  await assert.rejects(restoreDraft({ code: other.code, revision: other.revision }), /ERR_CPK_00028/);
  const models = SERVICE.DefaultCopilotKnowledgeModelService;
  const descriptor = models.readDescriptor;
  models.readDescriptor = async () => { throw new Error("access lost"); };
  await assert.rejects(restoreDraft(), /access lost/);
  models.readDescriptor = descriptor;
  const prior = bases.get(successor.code).previousApproval;
  const originalName = prior.definition.name;
  prior.definition.name = "Changed";
  await assert.rejects(restoreDraft(), /ERR_CPK_00028/);
  prior.definition.name = originalName;
  await assert.rejects(definition.saveDraft({
    ...request, authData: { ...request.authData, entCode: "another" },
    securityContext: { ...request.securityContext, enterprise: "another" },
    body: { code: successor.code, revision: successor.revision, restoreApprovedRevision: original.approvedRevision },
  }), /ERR_CPK_00028/);
  const restore = await restoreDraft();
  assert.deepEqual(restore.draft, original.draft);
  assert.equal(restore.approvedRevision, successor.approvedRevision);
  assert.equal(restore.hasDraftChanges, true);
  await assert.rejects(restoreDraft(), /ERR_CPK_00028/);
  await assert.rejects(restoreDraft({ revision: restore.revision }), /ERR_CPK_00028/);
  const resolve = () => definition.evidenceSources(request, request.securityContext);
  const [first, independent, changed] = builds;
  assert.equal(changed.source.code, first.source.code);
  assert.deepEqual((await resolve()).find(item => item.code === changed.source.code), changed.source);
  const owner = SERVICE.DefaultCopilotKnowledgeModelService;
  const read = owner.readDescriptor;
  owner.readDescriptor = async () => { throw new Error("no current access"); };
  await assert.rejects(approve(restore), /no current access/);
  assert.equal(builds.length, 3);
  owner.readDescriptor = read;
  const restored = await approve(restore);
  assert.equal(restored.state, "READY");
  assert(restored.approvedRevision > successor.approvedRevision);
  assert.equal(restored.previousApprovedRevision, successor.approvedRevision);
  const sources = await resolve();
  const active = sources.find(item => item.code === first.source.code);
  assert.deepEqual(active.fields, ["name"]);
  assert.notEqual(active.sourcePolicyDigest, changed.source.sourcePolicyDigest);
  assert.notEqual(active.sourcePolicyDigest, first.source.sourcePolicyDigest);
  assert.deepEqual(sources.find(item => item.code === independent.source.code), independent.source);
  assert.deepEqual((await definition.list({ ...request, query: { code: other.code } })).items, [other]);
  const chunks = require("../src/service/defaultCopilotKnowledgeChunkService");
  const retrieval = require("../src/service/defaultCopilotKnowledgeRetrievalService");
  const settings = require("../config/properties").copilot.knowledge;
  CONFIG.get("copilot").knowledge.maximumEvidenceItems = settings.maximumEvidenceItems;
  const records = [first.source, changed.source, active, independent.source].map(item => ({
    payload: chunks.chunk({ relativePath: "category/one", content: item.fields.join(" ") },
      item, settings.ingestion)[0],
  }));
  const query = securityContext => retrieval.search({
    indexTenant: request.indexTenant, securityContext, query: "name", registry: { sources },
    configuration: { ...settings.retrieval, enabled: true },
    policyConfiguration: require("../../copilotPolicy/config/properties").copilot.policy,
  }, {
    registryService: registry, policyService: policy,
    knowledgeService: require("../src/service/defaultCopilotKnowledgeService"),
    discoveryRuntimeService: { search: async () => records },
  });
  const result = await query(request.securityContext);
  assert.deepEqual(result.citations.map(item => item.provenance.version), [active.version, independent.source.version]);
  assert.deepEqual(result.evidence.map(item => item.excerpt), ["name", "description name"]);
  assert.deepEqual((await query({ ...request.securityContext, enterprise: "another" })).citations, []);
  await assert.rejects(approve(restore), /ERR_CPK_00028/);
});

for (const change of [
  { sourceVersion: "earlier" },
  { indexTenant: "outside" },
  { publication: { evidence: "DURABLE_GENERATION" } },
]) test("incomplete or mismatched build evidence cannot serve a base: " + Object.keys(change)[0], async t => {
  const { request } = fixture(t);
  const ingestion = SERVICE.DefaultCopilotKnowledgeIngestionService;
  const ingest = ingestion.ingestSource;
  ingestion.ingestSource = async (...args) => ({ ...await ingest(...args), ...change });
  const saved = await definition.saveDraft({ ...request, body: { draft: { name: "Catalogue", sources: [source] } } });
  const approve = () => definition.approve({
    ...request, body: { code: saved.code, revision: saved.revision, confirmed: true },
  });
  const result = await approve();
  assert.equal(result.state, "UNCONFIRMED");
  assert.deepEqual(await definition.evidenceSources(request, request.securityContext), []);
  await assert.rejects(approve(), /ERR_CPK_00028/);
});

test("each base can be deactivated and reactivated independently without another build", async t => {
  const { builds, records, request } = fixture(t);
  const save = (name, sources) => definition.saveDraft({
    ...request, body: { draft: { name, sources } },
  });
  const approve = (base) => definition.approve({
    ...request, body: { code: base.code, revision: base.revision, confirmed: true },
  });
  const change = (base, enabled) => definition.setEnabled({
    ...request, body: { code: base.code, revision: base.revision, enabled, confirmed: true },
  });
  const evidence = () => definition.evidenceSources(request, request.securityContext);
  const first = await save("Catalog", [source, { ...source, schemaName: "article", fields: ["title"] }]);
  const second = await save("Quick reference", [{ ...source, fields: ["name"] }]);
  assert.equal(first.enabled, false);
  await assert.rejects(change(first, true), { code: "ERR_CPK_00027" });
  const ready = await approve(first);
  await approve(second);
  assert.equal(ready.enabled, true);
  assert.equal(builds.length, 3);
  const before = await evidence();
  assert.equal(before.length, 3);
  assert.equal(new Set(before.map(item => item.code)).size, 3);
  const otherBaseSources = before.filter(item => item.code === builds[2].source.code);
  assert.equal(otherBaseSources.length, 1);

  const off = await change(ready, false);
  assert.equal(off.enabled, false);
  assert.equal(off.approvedRevision, ready.approvedRevision);
  assert.equal(records.get(off.code).activation.changedBy, "owner");
  assert.deepEqual(await evidence(), otherBaseSources);
  await assert.rejects(change(ready, false), { code: "ERR_CPK_00028" });
  const on = await change(off, true);
  assert.equal(on.enabled, true);
  assert.equal(on.approvedRevision, ready.approvedRevision);
  assert.deepEqual(await evidence(), before);
  assert.equal(builds.length, 3);

  const disabled = await change(on, false);
  const updated = await definition.saveDraft({
    ...request, body: { code: disabled.code, revision: disabled.revision,
      draft: { name: "Catalog revision", sources: [source] } },
  });
  const rebuilt = await approve(updated);
  assert.equal(rebuilt.enabled, false);
  assert.deepEqual(await evidence(), otherBaseSources);
});

test("deactivation during an approved build preserves its outcome and stays in effect", async t => {
  const { builds, request } = fixture(t);
  const entered = Promise.withResolvers();
  const resume = Promise.withResolvers();
  const ingestion = SERVICE.DefaultCopilotKnowledgeIngestionService;
  const ingest = ingestion.ingestSource;
  ingestion.ingestSource = async function (input, dependencies) {
    entered.resolve();
    await resume.promise;
    return ingest(input, dependencies);
  };
  const draft = await definition.saveDraft({
    ...request, body: { draft: { name: "Concurrent edit", sources: [source] } },
  });
  const approval = definition.approve({
    ...request, body: { code: draft.code, revision: draft.revision, confirmed: true },
  });
  await entered.promise;
  try {
    const [building] = (await definition.list(request)).items;
    assert.equal(building.state, "BUILDING");
    const disabled = await definition.setEnabled({
      ...request, body: { code: building.code, revision: building.revision, enabled: false, confirmed: true },
    });
    assert.equal(disabled.enabled, false);
  } finally {
    resume.resolve();
  }
  const completed = await approval;
  assert.equal(completed.state, "READY");
  assert.equal(completed.enabled, false);
  assert.equal(builds.length, 1);
  assert.deepEqual(await definition.evidenceSources(request, request.securityContext), []);
});

test("approval refuses an unqualified field without changing the saved revision", async t => {
  const { builds, request } = fixture(t);
  const saved = await definition.saveDraft({
    ...request, body: { draft: { name: "Invalid source", sources: [{ ...source, fields: ["secret"] }] } },
  });
  await assert.rejects(definition.approve({
    ...request, body: { code: saved.code, revision: saved.revision, confirmed: true },
  }), /Unqualified field/);
  assert.equal(builds.length, 0);
  assert.equal((await definition.list(request)).items[0].state, "DRAFT");
});

test("legacy migration requires a fresh digest and preserves original source policy", async t => {
  const { configuration, request } = fixture(t);
  const review = async () => definition.migration(request, false);
  assert.equal((await review()).state, "EMPTY");
  configuration.knowledge.sourceRegistry.definitions = [{
    code: "existing-docs", repository: "framework", project: "project", module: "docs",
    sourceType: "README", classification: "INTERNAL", owner: "docs", version: "v1",
    paths: ["README.md"], allowedChannels: ["EMPLOYEE"], secretScanPolicy: "REQUIRED", enabled: true,
  }];
  const first = await review();
  const apply = digest => definition.migration({ ...request, body: { confirmed: true, digest } }, true);
  configuration.knowledge.sourceRegistry.definitions[0].version = "v2";
  await assert.rejects(apply(first.digest), { code: "ERR_CPK_00028" });
  const before = runtime.registry(configuration);
  const approved = await review();
  assert.equal((await apply(approved.digest)).state, "MIGRATED");
  configuration.knowledge.sourceRegistry.definitions = [];
  const startupRequest = { indexTenant: request.tenant, authData: { isSystem: true, serviceId: "startup" } };
  const effective = await definition.migratedConfiguration(startupRequest, configuration);
  assert.deepEqual(runtime.registry(effective), before);
  assert.equal((await review()).digest, approved.digest);
  SERVICE.DefaultCopilotKnowledgeBaseService.get = async () => { throw new Error("Unconfirmed durable read"); };
  await assert.rejects(definition.migratedConfiguration(startupRequest, configuration), /Unconfirmed durable read/);
});

test("the Knowledge owner reviews and adopts only a privately admitted signed employee snapshot", async t => {
  const { configuration, request, records } = fixture(t);
  configuration.api.enabled = false;
  configuration.knowledge.sourceRegistry.definitions = [{
    code: "existing-docs", repository: "framework", project: "project", module: "docs",
    sourceType: "README", classification: "INTERNAL", owner: "docs", version: "v1",
    paths: ["README.md"], allowedChannels: ["EMPLOYEE"], secretScanPolicy: "REQUIRED", enabled: true,
  }];
  const admitted = new WeakSet();
  let durableProperties = true;
  let reads = 0;
  SERVICE.DefaultLoggerService = {
    assertSensitiveRequest: input => {
      if (!admitted.has(input)) throw new TypeError("Private admission required");
    },
    inheritRequestPrivacy: (target, original) => {
      assert(admitted.has(original));
      admitted.add(target);
    },
  };
  SERVICE.DefaultModuleService = { isLocalModuleActive: name => name === "copilotKnowledge" };
  SERVICE.DefaultCopilotOrchestrationService = require("../../copilotCore/src/service/defaultCopilotOrchestrationService");
  SERVICE.DefaultSecuredRequestPipelineService = require(
    "../../../../nodics.foundation/modules/nRouter/src/service/request/defaultSecuredRequestPipelineService",
  );
  SERVICE.DefaultRuntimePropertyPersistenceService = {
    policy: () => ({ enabled: durableProperties }),
    refresh: async ({ tenant, authData }) => {
      assert.equal(tenant, request.tenant);
      assert.equal(authData.loginId, request.authData.loginId);
      reads++;
      return { revision: 4 };
    },
  };
  SERVICE.DefaultCopilotKnowledgeDefinitionService = {
    migration: (input, apply) => {
      assert(admitted.has(input));
      return definition.migration(input, apply);
    },
  };
  const authData = {
    ...request.authData, type: "Employee", tenant: request.tenant,
    tokenType: "access", principalType: "human", permissions: request.securityContext.permissions,
  };
  const headings = new Map();
  const signed = {
    tenant: request.tenant, authData, httpResponse: { setHeader: (name, value) => headings.set(name, value) },
  };
  const dispatch = (operation, input) => {
    admitted.add(input);
    return migrationController[operation](input);
  };
  for (const [operation, method] of [["review", "GET"], ["adopt", "POST"]]) {
    const route = migrationRoutes[operation];
    assert.equal(route.method, method);
    assert.equal(route.operation, operation);
    assert.equal(route.secured, true);
    assert.deepEqual(route.authTokenTypes, ["access"]);
    assert.deepEqual(route.accessGroups, ["userGroup"]);
    assert.deepEqual(route.requestPrivacy, { sensitive: true });
    assert.deepEqual(route.cache, { enabled: false });
  }
  await assert.rejects(migrationController.review(signed), /Private admission required/);
  await assert.rejects(dispatch("review", { ...signed, tenant: "other" }), { code: "ERR_CPK_00002" });
  await assert.rejects(dispatch("review", {
    ...signed, authData: { ...authData, principalType: "service", tokenType: "service" },
  }), { code: "ERR_CPK_00002" });
  await assert.rejects(dispatch("review", {
    ...signed, authData: { ...authData, principalType: "customer", type: "Customer" },
  }), { code: "ERR_CPK_00002" });
  await assert.rejects(dispatch("review", {
    ...signed, authData: { ...authData, permissions: [] }, securityContext: request.securityContext,
  }), { code: "ERR_CPK_00002" });
  await assert.rejects(dispatch("review", {
    ...signed, authData: { ...authData, permissions: ["*", "copilot.knowledge.source.manage"] },
  }), { code: "ERR_CPK_00002" });
  durableProperties = false;
  await assert.rejects(dispatch("review", signed), { code: "ERR_CPK_00026" });
  durableProperties = true;
  assert.equal(reads, 0);
  const review = (await dispatch("review", signed)).data;
  assert.equal(review.state, "AVAILABLE");
  assert.equal(review.count, 1);
  assert.deepEqual(Object.keys(review).sort(), ["count", "digest", "state"]);
  assert.equal(headings.get("Cache-Control"), "no-store");
  const confirmation = { confirmed: true, digest: review.digest };
  await assert.rejects(dispatch("adopt", {
    ...signed, body: { ...confirmation, enterprise: "other" },
  }), { code: "ERR_CPK_00028" });
  assert.equal(records.size, 0);
  const adopted = (await dispatch("adopt", { ...signed, body: confirmation })).data;
  assert.deepEqual(adopted, { ...review, state: "MIGRATED" });
  assert.equal(records.size, 1);
  assert.deepEqual([...records.values()][0].legacy.definitions[0].allowedChannels, ["EMPLOYEE"]);
  assert.deepEqual((await dispatch("review", signed)).data, adopted);
  assert.equal(reads, 2);
});

test("ordinary Knowledge inventory keeps stable code ordering across pages", async t => {
  const { records, request } = fixture(t);
  const scope = await definition.scope(request);
  for (let index = 26; index > 0; index -= 1) {
    const code = "base-" + String(index).padStart(2, "0");
    records.set(code, { ...scope, code, revision: 1, draft: { name: "Test base" } });
  }
  const first = await definition.list(request);
  const second = await definition.list({ ...request, query: { page: 2 } });
  assert.equal(first.items.length, 25);
  assert.equal(first.items[0].code, "base-01");
  assert.deepEqual(second.items.map(item => item.code), ["base-26"]);
  assert.equal(second.mayHaveMore, false);
});

test("missing registered remote owner sends no credential or request", async t => {
  fixture(t);
  SERVICE.DefaultCopilotOrchestrationService = { employeeExecutionHeaders: () => ({ Authorization: "Bearer test" }) };
  SERVICE.DefaultModuleService = {
    isLocalModuleActive: () => false,
    resolveRuntimeOwner: async options => {
      assert.deepEqual(options.secureTransport, { required: true });
      assert.equal(options.followRedirects, false);
      return undefined;
    },
    fetch: () => assert.fail("Unregistered transport must never be used"),
  };
  await assert.rejects(models.invoke({ tenant: "default" }, {
    moduleName: "catalogue", connectionName: "catalogue", publication: "ONLINE",
    server: "catalogueOnline", environment: "testLocal",
  }, { path: "/schemas", method: "GET", apiVersion: "v0" }, () => assert.fail()), { code: "ERR_CPK_00027" });
});

test("ordinary schema discovery advertises only owner-qualified scalar fields", () => {
  const utility = require("../../../../nodics.foundation/modules/nDatabase/database/src/service/schema/defaultSchemaUtilityService");
  const location = require("../../../../nodics.location/modules/locationType/src/schemas/schemas").locationType.locationType;
  const fields = [
    { name: "code", type: "string" }, { name: "categoryCode", type: "string" },
    { name: "registrationSource", type: "object" }, { name: "private", type: "string", sensitive: true },
  ];
  assert.deepEqual(utility.knowledgeFields(location, location.backoffice, ["search"], fields),
    ["code", "categoryCode"]);
  assert.deepEqual(utility.knowledgeFields({ ...location, readProtection: {} },
    location.backoffice, ["search"], fields), []);
  assert.deepEqual(utility.knowledgeFields(location, {
    knowledgeFields: ["private", "registrationSource"],
  }, ["search"], fields), []);
  assert.deepEqual(utility.knowledgeFields(location, location.backoffice, ["read"], fields), []);
});

test("Copilot publishes its journeys as one authorised sidebar group when its API is enabled", t => {
  const { configuration } = fixture(t);
  const capabilities = require("../../copilotApi/src/service/defaultCopilotBackofficeCapabilityService");
  const active = capabilities.getCapability();
  assert.equal(active.enabled, true);
  assert.deepEqual([...new Set(active.navigation.map(item => item.group.id))], ["ai-copilot"]);
  const base = active.navigation.find(item => item.id === "copilot-knowledge");
  const sources = active.navigation.find(item => item.id === "copilot-knowledge-support");
  assert.equal(base.route, "/copilot/knowledge");
  assert.equal(sources.parentId, base.id);
  assert.equal(sources.backendWorkspace.viewCode, "support");
  assert.ok(active.navigation.every(item => item.requiredPermissions.length && item.help.summary));
  configuration.api.enabled = false;
  assert.equal(capabilities.getCapability().enabled, false);
});

test("business areas hide service-only remote owners and reuse the owning display names", t => {
  fixture(t);
  const tree = {
    collection: { metaData: { nodics: { displayName: "Waste Collection", owns: ["schema"], runtime: { router: true } } } },
    locationType: { metaData: { nodics: { displayName: "Location Type", owns: ["schema"], runtime: { router: false } } } },
    localCatalog: { metaData: { nodics: { displayName: "Catalogue", owns: ["schema"] } } },
  };
  NODICS.getRawModule = name => tree[name];
  NODICS.getModule = () => ({ rawSchema: { catalog: { model: true } } });
  SERVICE.DefaultDeploymentModuleOwnershipService = {
    runtimeTopology: () => [{
      projectCode: "test.project", environmentCode: "testLocal", modules: Object.keys(tree),
    }, {
      projectCode: "test.project", environmentCode: "differentEnvironment", modules: ["otherCollection"],
    }],
    functionalModulePlacements: name => [{
      projectCode: "test.project", environment: "testLocal",
      server: name === "localCatalog" ? "platformServer" : "remote",
      publication: "OPERATIONAL",
    }],
  };
  assert.deepEqual(models.modules({ projectCode: "test.project", environmentCode: "testLocal" }), [
    { moduleName: "collection", publication: "OPERATIONAL", label: "Waste Collection" },
  ]);
  const schema = require("../../../../nodics.waste/modules/wasteCollection/src/schemas/schemas")
    .wasteCollection.wasteCollectionPointType;
  assert.deepEqual(schema.backoffice.knowledgeFields, ["code", "baseLocationCategory", "locationTypeCode"]);
});
