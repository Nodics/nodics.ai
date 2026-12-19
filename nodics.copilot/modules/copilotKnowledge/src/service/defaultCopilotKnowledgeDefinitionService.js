/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
"use strict";

const {
  confirmedGeneratedInsertRow, isAcknowledgedGeneratedFind, isConfirmedGeneratedRevisionUpdate,
} = require("../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils");
const { isDeepStrictEqual } = require("node:util");
const settings = require("./defaultCopilotKnowledgeSettingsService");
const { createHash, randomUUID } = require("node:crypto");

/** @module copilotKnowledge/service/DefaultCopilotKnowledgeDefinitionService
 * @description Owns reviewed Knowledge Base revisions and lossless adoption of existing source policy.
 * @layer service @owner copilotKnowledge
 * @override Preserve one durable definition authority, exact enterprise scope, and guarded build evidence.
 */
module.exports = {
  /** Computes a digest over a server-produced review or identity. */
  digest: function (value) {
    return createHash("sha256").update(JSON.stringify(value)).digest("hex");
  },

  /** Locates the private generated persistence owner. */
  store: function () {
    return SERVICE.DefaultCopilotKnowledgeBaseService;
  },

  /** Resolves deployment and tenant coordinates from the loader and authenticated request. */
  partition: function (tenantCode) {
    const runtime = CONFIG.get("runtimeIdentity");
    const projectCode = runtime?.projectCode ?? NODICS.getEnvironmentName();
    const environmentCode = runtime?.environmentCode ?? NODICS.getSelectedEnvironmentName();
    if (![tenantCode, projectCode, environmentCode].every(code =>
      typeof code === "string" && /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(code)))
      throw new CLASSES.NodicsError("ERR_CPK_00026");
    return { projectCode, environmentCode, tenantCode };
  },

  /** Requires the Knowledge grants before accessing definitions, with service checks outside generic CRUD. */
  scope: async function (request, permission) {
    const policy = SERVICE.DefaultCopilotPolicyService;
    const configuration = CONFIG.get("copilot", request.tenant) || {};
    const context = SERVICE.DefaultCopilotKnowledgeRuntimeService.securityContext(request, configuration);
    if (context.channel !== "EMPLOYEE" || context.tenant !== request.tenant ||
        context.enterprise !== (request.authData?.enterpriseCode || request.authData?.entCode) ||
        !context.enterprise || context.actor !== request.authData?.loginId || !context.actor ||
        !policy.hasPermission(context, "copilot.knowledge.internal.read") ||
        (permission && !policy.hasPermission(context, permission)))
      throw new CLASSES.NodicsError("ERR_CPK_00002");
    const enterprise = await SERVICE.DefaultEnterpriseProviderService.loadEnterprise({
      entCode: context.enterprise,
    });
    if (enterprise?.active !== true || enterprise.code !== context.enterprise ||
        enterprise.tenant?.active !== true || enterprise.tenant.code !== context.tenant)
      throw new CLASSES.NodicsError("ERR_CPK_00002");
    return { ...this.partition(context.tenant), enterpriseCode: context.enterprise, kind: "BASE" };
  },

  /** Admits legacy adoption only through the existing tenant-level settings authority. */
  migrationScope: function (tenantCode) {
    const scope = this.partition(tenantCode);
    const server = NODICS.getServerName();
    return {
      ...scope, enterpriseCode: "__tenant__",
      kind: "MIGRATION", code: "legacy-" + this.digest([scope, server]),
    };
  },

  /** Uses durable first-page reads for exact codes and uncached sorted pages for inventory. */
  rows: async function (request, query, limit = 1, page = 1) {
    const exact = Object.hasOwn(query, "code");
    const searchOptions = { pageSize: limit, pageNumber: page };
    if (!exact) searchOptions.sort = { code: 1 };
    const response = await this.store().get({
      tenant: query.tenantCode, authData: request.authData, query,
      ...(exact ? { internalPersistence: "DURABLE_JOURNAL" } : {}),
      options: { recursive: false, skipItemCache: true },
      searchOptions,
    });
    if (response?.code !== "SUC_FIND_00000" || !isAcknowledgedGeneratedFind(response) ||
        !Array.isArray(response.result) ||
        response.result.length > limit || response.result.some(record =>
          !record || !Number.isSafeInteger(record.revision) || record.revision < 1 ||
          Object.keys(query).some(key => record[key] !== query[key])))
      throw new CLASSES.NodicsError("ERR_CPK_00026");
    return response.result;
  },

  /** Inserts a new logical identity once, then reads the stored revision. */
  insert: async function (request, scope, model) {
    const response = await this.store().save({
      tenant: scope.tenantCode, authData: request.authData,
      model: { ...scope, ...model, revision: 1, active: true },
      internalPersistence: "DURABLE_JOURNAL",
      options: { insertOnly: true },
    });
    const saved = confirmedGeneratedInsertRow(response);
    const query = { ...scope, code: model.code || scope.code };
    if (saved?.revision !== 1 || Object.keys(query).some(key => saved[key] !== query[key]))
      throw new CLASSES.NodicsError("ERR_CPK_00026");
    const [record] = await this.rows(request, query);
    if (record?.revision !== 1 || (model.draft && !isDeepStrictEqual(record.draft, model.draft)))
      throw new CLASSES.NodicsError("ERR_CPK_00026");
    return record;
  },

  /** Applies an owner-selected durable predicate and returns the current persisted base. */
  commitPatch: async function (request, scope, code, expected, patch) {
    const query = { ...scope, code };
    const intended = structuredClone(patch);
    const response = await this.store().update({
      tenant: scope.tenantCode, authData: request.authData, internalPersistence: "DURABLE_JOURNAL",
      query: { ...query, ...expected },
      model: patch,
    });
    if (!isConfirmedGeneratedRevisionUpdate(response))
      throw new CLASSES.NodicsError("ERR_CPK_00028");
    const [record] = await this.rows(request, query);
    // A concurrent serving decision can advance the base revision without
    // changing the approved definition or the build result being confirmed.
    if (!record || Object.entries(intended).some(([key, value]) =>
      key === "revision" && intended.approved
        ? record.revision < value
        : !isDeepStrictEqual(record[key], value)))
      throw new CLASSES.NodicsError("ERR_CPK_00028");
    return record;
  },

  /** Advances the reviewed revision. An approval may be read alongside a concurrent serving decision. */
  transition: async function (request, scope, original, patch) {
    const revision = original.revision + 1;
    return this.commitPatch(
      request, scope, original.code, { revision: original.revision }, { ...patch, revision },
    );
  },

  /** Previously approved records inherit their existing enabled state until an administrator changes it. */
  isEnabled: function (record) {
    return Boolean(record.approved && record.approved.state !== "RETIRED" &&
      (record.activation == null || record.activation?.enabled === true));
  },

  /** Returns the draft and minimal lifecycle evidence for the operator. */
  project: function (record) {
    return {
      code: record.code,
      revision: record.revision,
      draft: record.draft,
      state: record.approved?.state || "DRAFT",
      enabled: this.isEnabled(record),
      approvedRevision: record.approved?.revision || null,
      ...(record.approved?.state === "READY" && record.previousApproval &&
        this.digest(record.draft) === this.digest(record.approved.definition)
        ? { previousApprovedRevision: record.previousApproval.revision } : {}),
      approvedSourceCount: record.approved?.definition?.sources?.length || 0,
      hasDraftChanges: Boolean(record.approved?.definition &&
        this.digest(record.draft) !== this.digest(record.approved.definition)),
      approvedBy: record.approved?.actor || null,
    };
  },

  /** Lists base definitions and topological candidate modules without reading model data. */
  list: async function (request) {
    const scope = await this.scope(request);
    const { page: selectedPage, code } = request.query || {};
    const page = Number(selectedPage ?? 1);
    if (!Number.isSafeInteger(page) || page < 1 || page > 1000 ||
        (code !== undefined && (selectedPage !== undefined ||
          typeof code !== "string" || !/^ckb-[a-f0-9-]{36}$/.test(code))))
      throw new CLASSES.NodicsError("ERR_CPK_00027");
    const records = code === undefined
      ? await this.rows(request, scope, 25, page)
      : await this.rows(request, { ...scope, code });
    const policy = SERVICE.DefaultCopilotPolicyService;
    const context = request.securityContext;
    const canManage = policy.hasPermission(context, "copilot.knowledge.source.manage");
    return {
      page, mayHaveMore: records.length === 25,
      items: records.map(record => this.project(record)),
      modules: canManage ? SERVICE.DefaultCopilotKnowledgeModelService.modules(scope) : [],
      presentation: settings.current().presentation("basesPresentation"),
      canManage,
      canMigrate: canManage && policy.hasPermission(context, "copilot.configuration.admin"),
    };
  },

  /** Returns preparation counts for the dashboard within the employee's own scope. */
  overview: async function (request, maximum = 25) {
    const scope = await this.scope(request);
    const limit = Math.min(25, maximum);
    const items = await this.rows(request, scope, limit + 1);
    const bases = items.slice(0, limit).filter(record => record.approved?.state !== "RETIRED");
    return {
      total: bases.length,
      available: bases.filter(record => record.approved?.state === "READY" &&
        this.isEnabled(record) && record.approved.definition?.sources?.length).length,
      hasMore: items.length > limit,
      needsAttention: bases.some(record => record.approved?.state === "UNCONFIRMED"),
    };
  },

  /** Lists the selected owner's currently eligible models and fields from existing metadata. */
  candidates: async function (request) {
    const scope = await this.scope(request, "copilot.knowledge.source.manage");
    const { moduleName, publication } = request.query || {};
    if (typeof moduleName !== "string" || !/^[A-Za-z][A-Za-z0-9._-]{0,127}$/.test(moduleName) ||
        !["STAGED", "ONLINE", "OPERATIONAL"].includes(publication))
      throw new CLASSES.NodicsError("ERR_CPK_00027");
    return SERVICE.DefaultCopilotKnowledgeModelService.candidates(request, scope, { moduleName, publication });
  },

  /** Validates and canonicalizes selections, accepting no native query, endpoint or authority fields. */
  draft: function (input) {
    if (!input || Object.keys(input).some(key => !["name", "sources"].includes(key)) ||
        typeof input.name !== "string" || !input.name.trim() || input.name.length > 120 ||
        !Array.isArray(input.sources) || input.sources.length > 20)
      throw new CLASSES.NodicsError("ERR_CPK_00027");
    const sources = input.sources.map(selection => {
      if (!selection || Object.keys(selection).some(key =>
        !["moduleName", "schemaName", "publication", "fields"].includes(key)) ||
          ![selection.moduleName, selection.schemaName].every(value =>
            typeof value === "string" && /^[A-Za-z][A-Za-z0-9._-]{0,127}$/.test(value)) ||
          !["STAGED", "ONLINE", "OPERATIONAL"].includes(selection.publication) ||
          !Array.isArray(selection.fields) || !selection.fields.length || selection.fields.length > 32 ||
          selection.fields.some(field =>
            typeof field !== "string" || !/^[A-Za-z][A-Za-z0-9_]{0,127}$/.test(field)) ||
          new Set(selection.fields).size !== selection.fields.length)
        throw new CLASSES.NodicsError("ERR_CPK_00027");
      return {
        moduleName: selection.moduleName, schemaName: selection.schemaName,
        publication: selection.publication, fields: [...selection.fields].sort(),
      };
    });
    if (new Set(sources.map(source => this.sourceKey(source))).size !== sources.length)
      throw new CLASSES.NodicsError("ERR_CPK_00027");
    return { name: input.name.trim(), sources };
  },

  /** Stable identity ignores the mutable field list and does not use host names. */
  sourceKey: function (source) {
    return this.digest([source.moduleName, source.schemaName, source.publication]);
  },

  /** Loads the exact record owned by this enterprise and verifies the caller's observed revision. */
  revision: async function (request, scope, code, revision) {
    if (typeof code !== "string" || !/^ckb-[a-f0-9-]{36}$/.test(code) ||
        !Number.isSafeInteger(revision) || revision < 1)
      throw new CLASSES.NodicsError("ERR_CPK_00027");
    const [record] = await this.rows(request, { ...scope, code });
    if (!record || record.revision !== revision || record.approved?.state === "RETIRED")
      throw new CLASSES.NodicsError("ERR_CPK_00028");
    return record;
  },

  /** Saves a draft without activating it, including explicit removal of selected sources or fields. */
  saveDraft: async function (request) {
    const scope = await this.scope(request, "copilot.knowledge.source.manage");
    const body = request.body || {};
    if (Object.hasOwn(body, "restoreApprovedRevision")) {
      if (Object.keys(body).some(key => !["code", "revision", "restoreApprovedRevision"].includes(key)) ||
          !Number.isSafeInteger(body.restoreApprovedRevision) || body.restoreApprovedRevision < 1)
        throw new CLASSES.NodicsError("ERR_CPK_00027");
      const record = await this.revision(request, scope, body.code, body.revision);
      const prior = record.previousApproval;
      if (record.approved?.state !== "READY" || prior?.revision !== body.restoreApprovedRevision ||
          prior.revision >= record.approved.revision ||
          this.digest(record.draft) !== this.digest(record.approved.definition) ||
          prior.digest !== this.digest([scope, record.code, prior.revision, prior.definition]))
        throw new CLASSES.NodicsError("ERR_CPK_00028");
      const draft = this.draft(prior.definition);
      for (const source of draft.sources)
        await SERVICE.DefaultCopilotKnowledgeModelService.readDescriptor(request, scope, source);
      if (this.digest(await this.scope(request, "copilot.knowledge.source.manage")) !== this.digest(scope))
        throw new CLASSES.NodicsError("ERR_CPK_00002");
      return this.project(await this.transition(request, scope, record, { draft }));
    }
    const draft = this.draft(body.draft);
    if (body.code === undefined)
      return this.project(await this.insert(request, scope, { code: "ckb-" + randomUUID(), draft }));
    const record = await this.revision(request, scope, body.code, body.revision);
    if (record.approved?.state === "BUILDING")
      throw new CLASSES.NodicsError("ERR_CPK_00028");
    return this.project(await this.transition(request, scope, record, { draft }));
  },

  /** Approves the saved draft after revalidating exact owner fields, then dispatches a guarded build once. */
  approve: async function (request) {
    const scope = await this.scope(request, "copilot.knowledge.source.manage");
    const body = request.body || {};
    if (body.confirmed !== true)
      throw new CLASSES.NodicsError("ERR_CPK_00027");
    const record = await this.revision(request, scope, body.code, body.revision);
    if (["BUILDING", "UNCONFIRMED"].includes(record.approved?.state))
      throw new CLASSES.NodicsError("ERR_CPK_00028");
    const definition = this.draft(record.draft);
    const models = SERVICE.DefaultCopilotKnowledgeModelService;
    for (const source of definition.sources)
      await models.readDescriptor(request, scope, source);
    if (this.digest(await this.scope(request, "copilot.knowledge.source.manage")) !== this.digest(scope))
      throw new CLASSES.NodicsError("ERR_CPK_00002");
    const selected = new Set(definition.sources.map(source => this.sourceKey(source)));
    const removedSources = (record.approved?.definition?.sources || [])
      .filter(source => !selected.has(this.sourceKey(source)));
    const approved = {
      revision: record.revision + 1,
      definition,
      actor: request.authData.loginId,
      approvedAt: new Date().toISOString(),
      removedSources,
      state: definition.sources.length || removedSources.length ? "BUILDING" : "READY",
    };
    const patch = { approved };
    if (record.approved?.state === "READY" && this.digest(record.approved.definition) !== this.digest(definition)) {
      const prior = record.approved;
      patch.previousApproval = {
        revision: prior.revision, definition: prior.definition,
        digest: this.digest([scope, record.code, prior.revision, prior.definition]),
      };
    }
    const current = await this.transition(request, scope, record, patch);
    if (approved.state === "READY") return this.project(current);
    return this.build(request, scope, current);
  },

  /** Changes serving eligibility for one approved base without replacing its definition or evidence. */
  setEnabled: async function (request) {
    const scope = await this.scope(request, "copilot.knowledge.source.manage");
    const body = request.body || {};
    if (Object.keys(body).some(key => !["code", "revision", "enabled", "confirmed"].includes(key)) ||
        body.confirmed !== true || typeof body.enabled !== "boolean")
      throw new CLASSES.NodicsError("ERR_CPK_00027");
    const record = await this.revision(request, scope, body.code, body.revision);
    if (!record.approved) throw new CLASSES.NodicsError("ERR_CPK_00027");
    if (this.isEnabled(record) === body.enabled) return this.project(record);
    return this.project(await this.transition(request, scope, record, {
      activation: {
        enabled: body.enabled,
        changedBy: request.authData.loginId,
        changedAt: new Date().toISOString(),
      },
    }));
  },

  /** Records retirement as a reviewed state transition that immediately stops retrieval. */
  retire: async function (request) {
    const scope = await this.scope(request, "copilot.knowledge.source.manage");
    const body = request.body || {};
    if (body.confirmed !== true) throw new CLASSES.NodicsError("ERR_CPK_00027");
    const record = await this.revision(request, scope, body.code, body.revision);
    if (record.approved?.state === "BUILDING")
      throw new CLASSES.NodicsError("ERR_CPK_00028");
    return this.project(await this.transition(request, scope, record, {
      approved: {
        ...record.approved,
        revision: record.revision + 1, state: "RETIRED",
        actor: request.authData.loginId, approvedAt: new Date().toISOString(),
      },
    }));
  },

  /** Compiles an approved scope to the existing classified Knowledge evidence contract. */
  source: function (scope, record, selection) {
    const source = {
      code: "model-" + this.digest([scope, record.code, this.sourceKey(selection)]),
      sourceType: "MODEL",
      classification: "INTERNAL",
      owner: selection.moduleName,
      module: selection.moduleName,
      repository: selection.publication,
      project: scope.projectCode,
      version: String(record.approved.revision),
      tenantScopes: [scope.tenantCode],
      enterpriseScopes: [scope.enterpriseCode],
      environmentScopes: [scope.environmentCode],
      allowedChannels: ["EMPLOYEE"],
      requiredPermissions: ["copilot.knowledge.internal.read"],
      customerScopes: [],
      customerProjectScopes: [],
      requiredRoles: [],
      requiredGroups: [],
      enabled: true,
      fields: selection.fields,
    };
    source.sourcePolicyDigest = SERVICE.DefaultCopilotKnowledgeSourceRegistryService.policyDigest(source);
    return source;
  },

  /** Uses the existing Knowledge pipeline and guarded generation writer, fencing the approved revision. */
  build: async function (request, scope, record) {
    const runtime = SERVICE.DefaultCopilotKnowledgeRuntimeService;
    const configuration = runtime.configuration();
    const options = { ...configuration.knowledge.ingestion, enabled: true };
    const context = runtime.securityContext(request, configuration);
    const model = SERVICE.DefaultCopilotKnowledgeModelService;
    const ingestion = SERVICE.DefaultCopilotKnowledgeIngestionService;
    let state = "READY";
    try {
      const assertCurrent = async () => {
        const [current] = await this.rows(request, { ...scope, code: record.code });
        if (!isDeepStrictEqual(current?.approved, record.approved) || current.approved.state !== "BUILDING")
          throw new CLASSES.NodicsError("ERR_CPK_00028");
      };
      const work = [
        ...record.approved.definition.sources.map(selection => ({ selection, removed: false })),
        ...(record.approved.removedSources || []).map(selection => ({ selection, removed: true })),
      ];
      for (const { selection, removed } of work) {
        const source = this.source(scope, record, selection);
        const report = await ingestion.ingestSource({
          source, securityContext: context, policyConfiguration: configuration.policy,
          configuration: options, indexTenant: scope.tenantCode, indexVersion: source.version,
          authData: request.authData, publicationEnabled: true, assertCurrent,
        }, {
          ...ingestion.runtimeDependencies(),
          sourceProviders: {
            MODEL: {
              read: () => removed ? [] : model.read(request, scope, selection, options),
            },
          },
        });
        if (report?.state !== "PROJECTED" || report.sourceCode !== source.code ||
            report.sourceVersion !== source.version || report.indexTenant !== scope.tenantCode ||
            report.sourcePolicyDigest !== source.sourcePolicyDigest ||
            report.publication?.evidence !== "DURABLE_GENERATION" ||
            typeof report.publication.generation !== "string" || !report.publication.generation.trim())
          throw new CLASSES.NodicsError("ERR_CPK_00026");
      }
    } catch {
      // A lost ingestion acknowledgement can leave an active writer. Keep the approved
      // attempt visible for inspection, and leave recovery to the original writer contract.
      state = "UNCONFIRMED";
    }
    const saved = await this.commitPatch(request, scope, record.code, {
      "approved.revision": record.approved.revision,
      "approved.state": "BUILDING",
    }, {
      approved: { ...record.approved, state, completedAt: new Date().toISOString() },
    });
    return this.project(saved);
  },

  /** Resolves current model evidence for this employee, intersecting present owner admission. */
  evidenceSources: async function (request, context) {
    const policy = SERVICE.DefaultCopilotPolicyService;
    if (context.channel !== "EMPLOYEE" || !context.enterprise ||
        context.tenant !== request.indexTenant ||
        !policy.hasPermission(context, "copilot.knowledge.internal.read") ||
        request.knowledgeGroupCodes !== undefined) return [];
    const scope = { ...this.partition(context.tenant), enterpriseCode: context.enterprise, kind: "BASE" };
    const sources = [];
    for (let page = 1; page <= 40; page += 1) {
      const items = await this.rows(request, scope, 25, page);
      for (const record of items) {
        if (record.approved?.state !== "READY" || !this.isEnabled(record)) continue;
        for (const selection of record.approved.definition.sources) {
          try {
            await SERVICE.DefaultCopilotKnowledgeModelService.readDescriptor(
              { ...request, tenant: context.tenant }, scope, selection,
            );
            sources.push(this.source(scope, record, selection));
          } catch {
            // Unavailable schema owners contribute no evidence.
          }
        }
      }
      if (items.length < 25) return sources;
    }
    throw new CLASSES.NodicsError("ERR_CPK_00026");
  },

  /** Projects persisted legacy policy through the same registry and group validators as before. */
  migratedConfiguration: async function (request, configuration) {
    const tenant = request?.tenant || request?.indexTenant || request?.securityContext?.tenant;
    if (!tenant || request?.securityContext?.tenant && request.securityContext.tenant !== tenant)
      return configuration;
    const [record] = await this.rows(request, this.migrationScope(tenant));
    if (!record) return configuration;
    const knowledge = configuration.knowledge || {};
    const legacy = record.legacy;
    if (!legacy || !Array.isArray(legacy.definitions))
      throw new CLASSES.NodicsError("ERR_CPK_00026");
    return {
      ...configuration,
      knowledge: {
        ...knowledge,
        sourceRegistry: { ...knowledge.sourceRegistry, definitions: legacy.definitions },
        ...(legacy.groups ? { groups: legacy.groups } : {}),
        ...(legacy.ingestionEnabled === undefined ? {} : {
          ingestion: { ...knowledge.ingestion, enabled: legacy.ingestionEnabled },
          retrieval: { ...knowledge.retrieval, enabled: legacy.retrievalEnabled },
        }),
      },
    };
  },

  /** Reviews an exact legacy property snapshot without exposing any source definition to Axis. */
  migration: async function (request, apply) {
    const scope = await this.scope(request, "copilot.configuration.admin");
    SERVICE.DefaultCopilotPolicyService.assertAllowed(
      SERVICE.DefaultCopilotPolicyService.decideCapabilityAccess({
        code: "knowledge.source.migrate", riskClass: "ADMINISTRATIVE",
        permission: "copilot.knowledge.source.manage", mutates: true,
      }, request.securityContext),
      "ERR_CPK_00002",
    );
    const partition = this.migrationScope(scope.tenantCode);
    const [installed] = await this.rows(request, partition);
    if (installed)
      return { state: "MIGRATED", count: installed.legacy.definitions.length, digest: installed.legacy.digest };
    const properties = SERVICE.DefaultRuntimePropertyPersistenceService;
    const propertyRecord = properties?.policy().enabled === true
      ? await properties.refresh({ tenant: scope.tenantCode, authData: request.authData })
      : null;
    const configuration = CONFIG.get("copilot", request.tenant) || {};
    const knowledge = configuration.knowledge || {};
    const definitions = knowledge.sourceRegistry?.definitions || [];
    const groups = knowledge.groups || null;
    const registry = SERVICE.DefaultCopilotKnowledgeRuntimeService.registry(configuration);
    if (groups) SERVICE.DefaultCopilotKnowledgeGroupService.validate(groups, registry);
    const ingestionEnabled = knowledge.ingestion?.enabled === true;
    const retrievalEnabled = SERVICE.DefaultCopilotKnowledgeRuntimeService.retrievalEnabled(configuration);
    const snapshot = { definitions, groups, ingestionEnabled, retrievalEnabled };
    // The original source identity, classifications and policy digest must survive adoption.
    if (Buffer.byteLength(JSON.stringify(snapshot)) > 4 * 1024 * 1024)
      throw new CLASSES.NodicsError("ERR_CPK_00026");
    const digest = this.digest([partition, propertyRecord?.revision, snapshot]);
    const result = { state: definitions.length ? "AVAILABLE" : "EMPTY", count: definitions.length, digest };
    if (!apply || !definitions.length) return result;
    if (request.body?.confirmed !== true || request.body?.digest !== digest)
      throw new CLASSES.NodicsError("ERR_CPK_00028");
    const saved = await this.insert(request, partition, {
      legacy: { ...snapshot, digest, adoptedBy: request.authData.loginId },
    });
    const persisted = saved.legacy;
    if (persisted?.digest !== digest || this.digest([
      partition, propertyRecord?.revision, {
        definitions: persisted.definitions, groups: persisted.groups,
        ingestionEnabled: persisted.ingestionEnabled, retrievalEnabled: persisted.retrievalEnabled,
      },
    ]) !== digest)
      throw new CLASSES.NodicsError("ERR_CPK_00028");
    return { ...result, state: "MIGRATED" };
  },
};
