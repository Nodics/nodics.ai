/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module backoffice/service/registry/DefaultFunctionalModuleCatalogueService
 * @description Persists project-scoped functional-module registration state and reconciles it with observed runtime batches without treating project modules as functional modules.
 * @layer service
 * @owner backoffice
 * @override Projects may replace catalogue policy while preserving canonical functional identity, durable registration, protected-module rules, revision semantics, and observed-versus-desired state separation.
 */
const { isAcknowledgedGeneratedFind, isCompleteGeneratedFind, readPartitionedGeneratedRows, confirmedGeneratedInsertRow, generatedRevisionUpdateCount } = require("../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils");
const activationReceiptProvenance = require("../../utils/activationReceiptProvenance");
const configurationInitializer = require("../../../../../../nodics.foundation/modules/nConfig/src/service/DefaultFrameworkInitializerService");

module.exports = {
  /** Initializes the functional-module catalogue service. */
  init: function () {
    return Promise.resolve(true);
  },
  /** Completes functional-module catalogue initialization. */
  postInit: function () {
    return Promise.resolve(true);
  },
  /** Resolves the tenant without accepting a client-supplied cross-tenant override. */
  getTenant: function (request) {
    return (
      (request && request.tenant) || CONFIG.get("defaultTenant") || "default"
    );
  },
  /** Returns governed system authentication for private catalogue persistence. */
  getPersistenceAuthData: function (authData) {
    let identity = SERVICE.DefaultIdentityGovernanceService;
    return identity && typeof identity.getSystemAuthData === "function"
      ? identity.getSystemAuthData()
      : authData;
  },
  /** Returns the effective catalogue model generated from the BackOffice schema. */
  getModel: function (tenant) {
    let models = NODICS.getModels("backoffice", tenant);
    let model = models && models.BackofficeFunctionalModuleRegistrationModel;
    if (!model)
      throw new Error("Functional-module catalogue model is unavailable");
    return model;
  },
  /** Returns the durable activation receipt model generated from the BackOffice schema. */
  getReceiptModel: function (tenant) {
    let models = NODICS.getModels("backoffice", tenant);
    let model =
      models && models.BackofficeFunctionalModuleActivationReceiptModel;
    if (!model)
      throw new Error(
        "Functional-module activation receipt model is unavailable",
      );
    return model;
  },
  /** Executes a private schema query through the standard model pipeline. */
  getRecords: function (request) {
    request = Object.assign({}, request, { moduleName: "backoffice" });
    request.schemaModel = this.getModel(request.tenant);
    return SERVICE.DefaultPipelineService.start(
      "modelsGetInitializerPipeline",
      request,
      {},
    );
  },
  /** Executes a private activation receipt query through the standard model pipeline. */
  getReceiptRecords: function (request) {
    request = Object.assign({}, request, { moduleName: "backoffice" });
    request.schemaModel = this.getReceiptModel(request.tenant);
    return SERVICE.DefaultPipelineService.start(
      "modelsGetInitializerPipeline",
      request,
      {},
    );
  },
  /** Reads all bounded pages before returning a catalogue or receipt projection; failures never return a partial result. */
  getAllRecords: async function (request, receipts) {
    let config = CONFIG.get("backofficeFunctionalModuleCatalogue") || {};
    const configuredSize = config.eligibilityPageSize === undefined ? CONFIG.get("defaultPageSize") : config.eligibilityPageSize;
    const pageSize = typeof configuredSize === "number" || typeof configuredSize === "string" ? Number(configuredSize) : NaN;
    if (!Number.isSafeInteger(pageSize) || pageSize < 1) {
      throw new CLASSES.NodicsError(
        "ERR_BOF_00000",
        "Invalid functional-module eligibility page size",
      );
    }
    const sort = receipts ? { packageCode: 1, code: 1 } : { functionalModule: 1, code: 1 };
    const get = async selection => {
      selection.searchOptions.sort = sort;
      const response = receipts ? await this.getReceiptRecords(selection) : await this.getRecords(selection);
      if (response?.code !== "SUC_FIND_00000" || !isAcknowledgedGeneratedFind(response) ||
          !Array.isArray(response.result) || !Number.isSafeInteger(response.count)) {
        throw new CLASSES.NodicsError("ERR_BOF_00000", "Functional-module eligibility query failed");
      }
      return response;
    };
    return readPartitionedGeneratedRows({ get }, request, pageSize);
  },
  /** Creates one private schema record through the standard model pipeline. */
  saveRecord: function (request) {
    request = Object.assign({}, request, { moduleName: "backoffice" });
    request.schemaModel = this.getModel(request.tenant);
    return SERVICE.DefaultPipelineService.start(
      "modelSaveInitializerPipeline",
      request,
      {},
    );
  },
  /** Updates one private schema record through the standard model pipeline. */
  updateRecord: function (request) {
    request = Object.assign({}, request, { moduleName: "backoffice" });
    request.schemaModel = this.getModel(request.tenant);
    return SERVICE.DefaultPipelineService.start(
      "modelsUpdateInitializerPipeline",
      request,
      {},
    );
  },
  /** Creates one durable activation receipt through the standard model pipeline. */
  saveReceiptRecord: function (request) {
    request = Object.assign({}, request, { moduleName: "backoffice" });
    request.schemaModel = this.getReceiptModel(request.tenant);
    return SERVICE.DefaultPipelineService.start(
      "modelSaveInitializerPipeline",
      request,
      {},
    );
  },
  /** Updates one durable activation receipt through the standard model pipeline. */
  updateReceiptRecord: function (request) {
    request = Object.assign({}, request, { moduleName: "backoffice" });
    request.schemaModel = this.getReceiptModel(request.tenant);
    return SERVICE.DefaultPipelineService.start(
      "modelsUpdateInitializerPipeline",
      request,
      {},
    );
  },
  /** Confirms a single original project record or a positively acknowledged absence. */
  originalRecord: function (response, code, project) {
    if (!isCompleteGeneratedFind(response, 1))
      throw new CLASSES.NodicsError("ERR_BOF_00000", "Functional-module record read was not confirmed");
    const [row] = response.result;
    if (row && (row.code !== code || row.projectCode !== project))
      throw new CLASSES.NodicsError("ERR_BOF_00000", "Functional-module record selection changed");
    return row;
  },
  /** Verifies a new immutable identity was inserted with its requested project and revision. */
  insertedRecord: function (response, model, revision) {
    const inserted = confirmedGeneratedInsertRow(response);
    if (!inserted || inserted.code !== model.code || inserted.projectCode !== model.projectCode ||
        inserted.functionalModule !== model.functionalModule || inserted[revision] !== model[revision] ||
        (model.packageCode !== undefined && (inserted.packageCode !== model.packageCode || inserted.status !== model.status ||
          inserted.targetServer !== model.targetServer || inserted.targetModule !== model.targetModule)))
      throw new CLASSES.NodicsError("ERR_BOF_00000", "Functional-module record creation was not confirmed");
    return model;
  },
  /** Counts original revision changes. A refused or unknown write cannot establish a change. */
  getAffectedCount: function (response) {
    return generatedRevisionUpdateCount(response);
  },
  /** A same-timestamp heartbeat can legitimately match once and change nothing. */
  getMatchedCount: function (response) {
    const changed = this.getAffectedCount(response);
    if (changed !== undefined) return changed;
    const value = response?.result;
    if (response?.code === "SUC_UPD_00000" && response.error === undefined &&
        response.failed !== true && response.success !== false && response.acknowledged !== false &&
        !Object.hasOwn(response, "data") && (response.errors === undefined || Array.isArray(response.errors) && !response.errors.length) &&
        value?.acknowledged === true && value.matchedCount === 1 && value.modifiedCount === 0 &&
        value.upsertedId == null && !value.upsertedCount && !value.error && !value.failed && value.success !== false &&
        [response, value].every(item => !item.writeConcernError && [item.errors, item.writeErrors, item.writeConcernErrors]
          .every(errors => errors === undefined || Array.isArray(errors) && !errors.length))) return 1;
    throw new CLASSES.NodicsError("ERR_BOF_00000", "Functional-module record change was not confirmed");
  },
  /** Creates the stable project-scoped functional registration key. */
  getCode: function (project, functionalModule) {
    return (
      String(project) + "::" + this.normalizeFunctionalModule(functionalModule)
    );
  },
  /** Resolves deprecated functional identities to their canonical framework identity. */
  normalizeFunctionalModule: function (functionalModule) {
    let identity = String(functionalModule || "");
    let aliases = CONFIG.get("moduleIdentityAliases") || {};
    return String(aliases[identity] || identity);
  },
  /** Returns deprecated identities that resolve to one canonical functional identity. */
  getLegacyFunctionalModules: function (functionalModule) {
    let canonical = this.normalizeFunctionalModule(functionalModule);
    let aliases = CONFIG.get("moduleIdentityAliases") || {};
    return Object.keys(aliases).filter(
      (identity) => String(aliases[identity]) === canonical,
    );
  },
  /** Returns stable sorted unique string values. */
  uniqueSorted: function (values) {
    return Array.from(new Set((values || []).map(String))).sort();
  },
  /** Identifies an activation release at its declared execution target. */
  getActivationPackageKey: function (pack) {
    return JSON.stringify([
      pack.code || pack.packageCode || "",
      pack.targetServer || "",
      pack.targetModule || "",
      pack.targetDatabase || "",
    ]);
  },
  /** Deduplicates releases per execution target, not across independent runtimes. */
  normalizeActivationDataPackages: function (packages, ownerFallback) {
    let byCode = {};
    [].concat(packages || []).forEach((item) => {
      if (!item || !item.code) return;
      let normalized = {
        code: String(item.code || ""),
        classification: String(item.classification || item.kind || "core"),
        owner: String(item.owner || ownerFallback || ""),
        required: item.required !== false,
        trigger: String(
          item.trigger || (item.required === false ? "USER" : "ACTIVATION"),
        ),
        operation: String(item.operation || "IMPORT"),
        dataType: String(item.dataType || this.inferActivationDataType(item)),
      };
      if (item.targetModule)
        normalized.targetModule = String(item.targetModule);
      if (item.targetServer)
        normalized.targetServer = String(item.targetServer);
      if (item.targetDatabase)
        normalized.targetDatabase = String(item.targetDatabase);
      if (normalized.code)
        byCode[this.getActivationPackageKey(normalized)] = normalized;
    });
    return Object.keys(byCode)
      .sort()
      .map((code) => byCode[code]);
  },
  /** Returns module activation-data configuration contributed through normal configuration layering. */
  getActivationDataConfiguration: function () {
    return CONFIG.get("backofficeFunctionalModuleActivationData") || {};
  },
  /** Returns configured package descriptors for one functional module. */
  getActivationDataPackages: function (functionalModule, record) {
    let modules = this.getActivationDataConfiguration().modules || {};
    let configured = [].concat(
      (modules[this.normalizeFunctionalModule(functionalModule)] || {})
        .dataPackages || [],
    );
    let observed = [].concat((record && record.activationDataPackages) || []);
    let configuredCodes = new Set(configured.map((pack) => pack.code));
    configured = configured.flatMap((pack) => {
      const sources = observed.filter((item) => item.code === pack.code);
      if (sources.length)
        return sources.map((source) => Object.assign({}, source, pack));
      // A routing-only override cannot invent package facts before its owner registers.
      return pack.classification || pack.dataType || pack.operation
        ? [pack]
        : [];
    });
    return this.normalizeActivationDataPackages(
      observed
        .filter((pack) => !configuredCodes.has(pack.code))
        .concat(configured).map(pack => {
          if (pack.targetServer || !pack.targetModule) return pack;
          const agent = typeof SERVICE === "undefined" ? undefined : SERVICE.DefaultModuleRegistrationAgentService;
          const target = typeof agent?.activationDataTargetServer === "function" && agent.activationDataTargetServer(pack);
          return target ? { ...pack, targetServer: target } : pack;
        }),
      functionalModule,
    );
  },
  /** Returns existing functional-module activation prerequisites. */
  getActivationDependencies: function (functionalModule) {
    let modules = this.getActivationDataConfiguration().modules || {};
    return this.uniqueSorted(
      []
        .concat(
          (modules[this.normalizeFunctionalModule(functionalModule)] || {})
            .dependencies || [],
        )
        .map((item) => this.normalizeFunctionalModule(item))
        .filter(Boolean),
    );
  },
  /** Infers the existing nImport release type from activation package metadata. */
  inferActivationDataType: function (item) {
    let operation = String(item.operation || "").toUpperCase();
    let classification = String(
      item.classification || item.kind || "",
    ).toLowerCase();
    if (operation.includes("SAMPLE") || classification.includes("sample"))
      return "sample";
    if (operation.includes("INIT") || classification.includes("init"))
      return "init";
    return "core";
  },
  /** Creates the stable project-scoped activation receipt key. */
  getReceiptKey: function (project, functionalModule, packageCode, pack) {
    let key = [
      String(project),
      this.normalizeFunctionalModule(functionalModule),
      String(packageCode),
    ].join("::");
    if (
      !pack ||
      ![pack.targetServer, pack.targetModule, pack.targetDatabase].some(Boolean)
    )
      return key;
    return (
      key +
      "::target::" +
      [pack.targetServer, pack.targetModule, pack.targetDatabase]
        .map((value) => encodeURIComponent(value || ""))
        .join("::")
    );
  },
  /** Loads durable receipt records for one project/module identity. */
  getActivationReceipts: async function (project, functionalModule, request) {
    let tenant = this.getTenant(request);
    return this.getAllRecords(
      {
        tenant: tenant,
        authData: this.getPersistenceAuthData(request && request.authData),
        query: {
          projectCode: String(project),
          functionalModule: this.normalizeFunctionalModule(functionalModule),
        },
      },
      true,
    );
  },
  /** Reads target-scoped receipts, including compatible historical unscoped record keys. */
  getActivationReceiptMap: async function (project, functionalModule, request) {
    let records = await this.getActivationReceipts(
      project,
      functionalModule,
      request,
    );
    return records.reduce((map, record) => {
      let key = this.getActivationPackageKey(
        Object.assign({}, record, { code: record.packageCode }),
      );
      if (
        !map[key] ||
        new Date(record.lastAttemptAt || 0) >=
          new Date(map[key].lastAttemptAt || 0)
      )
        map[key] = record;
      return map;
    }, {});
  },
  /** Upserts one durable activation receipt without exposing nImport internals to Axis. */
  upsertActivationReceipt: async function (
    record,
    pack,
    status,
    context,
    details,
  ) {
    details = details || {};
    let tenant = this.getTenant(context && context.request);
    let authData = this.getPersistenceAuthData(
      context && context.request && context.request.authData,
    );
    let now = new Date();
    let receiptKey = this.getReceiptKey(
      record.projectCode,
      record.functionalModule,
      pack.code,
      pack,
    );
    let existing = await this.getReceiptRecords({
      tenant: tenant,
      authData: authData,
      query: { code: receiptKey },
      options: { skipItemCache: true },
      searchOptions: { pageSize: 2, pageNumber: 1 },
    })
      .then(response => this.originalRecord(response, receiptKey, record.projectCode));
    if (existing && (existing.packageCode !== pack.code || existing.functionalModule !== this.normalizeFunctionalModule(record.functionalModule) ||
        existing.targetServer !== pack.targetServer || existing.targetModule !== pack.targetModule ||
        (existing.revision !== undefined && (!Number.isSafeInteger(existing.revision) || existing.revision < 1))))
      throw new CLASSES.NodicsError("ERR_BOF_00000", "Functional-module activation receipt scope changed");
    let model = {
      code: receiptKey,
      active: true,
      projectCode: record.projectCode,
      functionalModule: this.normalizeFunctionalModule(record.functionalModule),
      packageCode: pack.code,
      classification: pack.classification,
      owner: pack.owner,
      required: pack.required === true,
      trigger: pack.trigger,
      targetModule: pack.targetModule,
      targetServer: pack.targetServer,
      targetDatabase: pack.targetDatabase,
      operation: pack.operation,
      dataType: pack.dataType,
      status: status,
      executionMode: details.executionMode || "NIMPORT_RELEASE",
      message: String(details.message || ""),
      importRunId: details.importRunId,
      releaseStatus: details.releaseStatus,
      revision: Number((existing && existing.revision) || 0) + 1,
      lastAttemptAt: now,
      updatedAt: now,
      updatedBy: (context && context.actor) || "activation-data-service",
      correlationId: context && context.correlationId,
    };
    if (existing)
      return this.updateReceiptRecord({
        tenant: tenant,
        authData: authData,
        query: { code: receiptKey, revision: existing.revision ?? { $exists: false } },
        model: model,
      }).then(response => {
        if (this.getAffectedCount(response) !== 1)
          throw new CLASSES.NodicsError("ERR_BOF_00000", "Functional-module activation receipt revision conflict");
        return Object.assign({}, existing, model);
      });
    return this.saveReceiptRecord({
      tenant: tenant,
      authData: authData,
      model: model,
      options: { insertOnly: true },
    }).then(response => this.insertedRecord(response, model, "revision"));
  },
  /** Resolves current state for functional-module activation prerequisites. */
  getFunctionalDependencyStates: async function (record, request) {
    let dependencies = this.getActivationDependencies(record.functionalModule);
    let states = [];
    for (let dependency of dependencies) {
      let lookupFailed = false;
      let dependencyRecord = await this.getRecord(
        record.projectCode,
        dependency,
        request,
      ).catch(() => {
        lookupFailed = true;
        return undefined;
      });
      let state = {
        functionalModule: dependency,
        displayName:
          (dependencyRecord && dependencyRecord.displayName) || dependency,
        registrationState:
          (dependencyRecord && dependencyRecord.registrationState) ||
          (lookupFailed ? "UNKNOWN" : "UNAVAILABLE"),
        enabled: dependencyRecord && dependencyRecord.enabled === true,
        runtimeState:
          (dependencyRecord && dependencyRecord.runtimeState) || "OFFLINE",
        satisfied: Boolean(
          dependencyRecord &&
          dependencyRecord.registrationState === "REGISTERED" &&
          dependencyRecord.enabled === true &&
          dependencyRecord.runtimeState === "ACTIVE",
        ),
      };
      states.push(
        Object.assign(state, this.describeFunctionalDependency(state)),
      );
    }
    return states;
  },
  /** Provides client-safe dependency reasons and recovery guidance; later layers may customize copy without changing eligibility. */
  describeFunctionalDependency: function (state) {
    let name = state.displayName;
    if (state.satisfied)
      return { reason: "Registered, activated, and running.", resolution: "" };
    if (state.registrationState === "UNKNOWN")
      return {
        reason: "The current status of " + name + " could not be checked.",
        resolution:
          "Retry the registry status check. If it still fails, ask an administrator to check the module registry.",
      };
    if (state.registrationState === "UNAVAILABLE")
      return {
        reason: name + " has not been discovered in this project.",
        resolution:
          "Start the runtime that provides " +
          name +
          ", then register and activate the module.",
      };
    let reasons = [];
    let actions = [];
    if (state.registrationState !== "REGISTERED") {
      reasons.push(name + " is not registered.");
      actions.push("Register and activate " + name + ".");
    } else if (!state.enabled) {
      reasons.push(name + " is registered but not activated.");
      actions.push("Activate " + name + ".");
    }
    if (state.runtimeState !== "ACTIVE") {
      let runtime =
        {
          OFFLINE: "offline",
          DEGRADED: "degraded",
          INCOMPATIBLE: "incompatible",
        }[state.runtimeState] || "not ready";
      reasons.push("Its runtime is " + runtime + ".");
      actions.unshift(
        state.runtimeState === "INCOMPATIBLE"
          ? "Ask an administrator to resolve the runtime compatibility issue."
          : "Restore a healthy runtime for " + name + ".",
      );
    }
    return { reason: reasons.join(" "), resolution: actions.join(" ") };
  },
  /** Blocks activation when declared functional-module prerequisites are not active. */
  assertFunctionalDependenciesSatisfied: async function (record, request) {
    let states = await this.getFunctionalDependencyStates(record, request);
    let missing = states.filter((item) => item.satisfied !== true);
    if (missing.length) {
      throw new CLASSES.NodicsError(
        "ERR_BOF_00000",
        "Functional module activation is blocked until required modules are active: " +
          missing
            .map((item) => item.displayName || item.functionalModule)
            .join(", "),
      );
    }
    return true;
  },
  /** Builds the client-safe activation-data plan and receipt projection for the current lifecycle action. */
  buildActivationDataPlan: function (record, action, context) {
    context = context || {};
    let packages = this.getActivationDataPackages(
      record.functionalModule,
      record,
    );
    let receiptMap = context.receiptMap || {};
    let dependencyStates = [].concat(context.dependencyStates || []);
    let dependencies = this.getActivationDependencies(record.functionalModule);
    let missingDependencies = dependencyStates
      .filter((item) => item.satisfied !== true)
      .map((item) => item.functionalModule);
    let dryRun = context && context.dryRun === true;
    let blockedReasons = [];
    if (
      ["activate", "dryRun"].includes(action) &&
      record.registrationState !== "REGISTERED"
    )
      blockedReasons.push("MODULE_NOT_REGISTERED");
    if (
      ["activate", "dryRun"].includes(action) &&
      record.runtimeState !== "ACTIVE"
    )
      blockedReasons.push("RUNTIME_NOT_ACTIVE");
    if (["activate", "dryRun"].includes(action))
      missingDependencies.forEach((item) =>
        blockedReasons.push("MISSING_DEPENDENCY:" + item),
      );
    let receipts = packages.map((item) => {
      let persisted = receiptMap[this.getActivationPackageKey(item)];
      let status = (persisted && persisted.status) || "NOT_APPLICABLE";
      let message = persisted && persisted.message;
      if (!persisted) {
        if (action === "activate" || action === "dryRun") {
          if (item.required && item.trigger === "ACTIVATION") {
            status = dryRun ? "PLANNED" : "PENDING_IMPORT";
          } else if (!item.required || item.trigger === "USER") {
            status = "SKIPPED_USER_TRIGGERED";
          }
        } else if (
          action === "deactivate" ||
          action === "deregister" ||
          action === "rollback"
        ) {
          status = "DATA_LEFT_INTACT";
        }
      }
      return Object.assign({}, item, {
        receiptKey: this.getReceiptKey(
          record.projectCode,
          record.functionalModule,
          item.code,
          item,
        ),
        status: status,
        idempotent: true,
        executionMode:
          (persisted && persisted.executionMode) ||
          (item.required && item.trigger === "ACTIVATION"
            ? "NIMPORT_RELEASE"
            : "USER_TRIGGERED"),
        releaseStatus: persisted && persisted.releaseStatus,
        importRunId: persisted && persisted.importRunId,
        lastAttemptAt: persisted && persisted.lastAttemptAt,
        revision: persisted && persisted.revision,
        message:
          message ||
          (status === "PENDING_IMPORT"
            ? "Required package will be imported through the existing nImport data-release executor during activation."
            : status === "PLANNED"
              ? "Dry-run preview only; no data will be changed."
              : status === "SKIPPED_USER_TRIGGERED"
                ? "Optional/sample package must be triggered explicitly by the user."
                : status === "DATA_LEFT_INTACT"
                  ? "Capability rollback or deactivation hides capabilities; imported data is left intact."
                  : "No data mutation is required for this lifecycle action."),
      });
    });
    let failed = receipts.some(
      (item) => item.required && item.status === "FAILED",
    );
    let running = receipts.some(
      (item) =>
        item.required &&
        ["QUEUED", "RUNNING", "PENDING_IMPORT"].includes(item.status),
    );
    let requiredPending = receipts.some(
      (item) => item.required && item.status === "PENDING_IMPORT",
    );
    return {
      action: action,
      dryRun: dryRun,
      executionMode: receipts.some(
        (item) => item.executionMode === "NIMPORT_RELEASE",
      )
        ? "NIMPORT_RELEASE"
        : "USER_TRIGGERED",
      readiness:
        blockedReasons.length || missingDependencies.length
          ? "BLOCKED"
          : failed
            ? "DATA_FAILED"
            : running || requiredPending
              ? "DATA_RUNNING"
              : "READY",
      preflight: {
        runtimeActive: record.runtimeState === "ACTIVE",
        registered: record.registrationState === "REGISTERED",
        protectedModule: record.required === true,
        dependencies: dependencies,
        dependencyStates: dependencyStates,
        missingDependencies: missingDependencies,
        blockedReasons: blockedReasons,
      },
      packages: packages,
      receipts: receipts,
      nextActions: [].concat(
        failed ? ["RETRY_REQUIRED_DATA_IMPORT"] : [],
        receipts.some((item) => item.status === "SKIPPED_USER_TRIGGERED")
          ? ["OPTIONAL_SAMPLE_DATA_USER_ACTION"]
          : [],
        ["BROWSER_JOURNEY_VALIDATION"],
      ),
    };
  },
  /** Returns whether two string lists represent the same governed value. */
  sameList: function (left, right) {
    return (
      JSON.stringify(this.uniqueSorted(left)) ===
      JSON.stringify(this.uniqueSorted(right))
    );
  },
  /** Returns whether two activation package lists represent the same governed value. */
  sameActivationDataPackages: function (left, right) {
    return (
      JSON.stringify(this.normalizeActivationDataPackages(left)) ===
      JSON.stringify(this.normalizeActivationDataPackages(right))
    );
  },
  /** Uses loader metadata to distinguish composition groups from business activation owners. */
  isStructuralModuleGroup: function (moduleName) {
    let raw = typeof NODICS !== "undefined" && NODICS.getRawModule
      ? NODICS.getRawModule(this.normalizeFunctionalModule(moduleName))
      : undefined;
    let metadata = raw && raw.metaData && raw.metaData.nodics;
    return Boolean(metadata && metadata.kind === "group" && !metadata.functionalModule);
  },
  /** Resolves the nearest functional root for one observed runtime module. */
  resolveFunctionalRoot: function (registration, registrationsByName) {
    let current = registration;
    let visited = new Set();
    while (current && !visited.has(current.moduleName)) {
      visited.add(current.moduleName);
      if (current.functionalModule) {
        if (this.isStructuralModuleGroup(current.moduleName)) return undefined;
        return current;
      }
      current =
        current.parentModule && registrationsByName.get(current.parentModule);
    }
    return undefined;
  },
  /** Builds one functional-module observation from an authoritative runtime registration batch. */
  buildObservations: function (batch) {
    let registrations = batch.registrations || [];
    let registrationsByName = new Map(
      registrations.map((item) => [item.moduleName, item]),
    );
    let roots = registrations.filter((item) => item.functionalModule &&
      !this.isStructuralModuleGroup(item.moduleName));
    return roots.map((root) => {
      let identity = this.normalizeFunctionalModule(
        root.functionalModule.identity,
      );
      let technicalModules = registrations
        .filter(
          (item) =>
            item.moduleName !== root.moduleName &&
            this.resolveFunctionalRoot(item, registrationsByName) === root,
        )
        .map((item) => item.moduleName);
      let activationDataPackages = registrations
        .filter(
          (item) =>
            item === root ||
            this.resolveFunctionalRoot(item, registrationsByName) === root,
        )
        .flatMap((item) => item.activationDataPackages || []);
      return {
        projectCode: batch.project,
        functionalModule: identity,
        displayName: root.functionalModule.displayName,
        registeredVersion: root.version || "unknown",
        moduleIndex: root.moduleIndex,
        required: root.functionalModule.protected === true,
        technicalModules: this.uniqueSorted(technicalModules),
        activationDataPackages: this.normalizeActivationDataPackages(
          activationDataPackages,
          root.moduleName,
        ),
        observedServer: [
          batch.environment,
          batch.server,
          batch.node || "default",
        ].join(":"),
      };
    });
  },
  /** Maps every runtime module in a batch to its declared functional root identity. */
  buildLeaseFunctionalModuleIndex: function (batch) {
    let registrations = batch.registrations || [];
    let registrationsByName = new Map(
      registrations.map((item) => [item.moduleName, item]),
    );
    let index = {};
    registrations.forEach((registration) => {
      let root = this.resolveFunctionalRoot(registration, registrationsByName);
      if (root && root.functionalModule && root.functionalModule.identity) {
        index[registration.moduleName] = this.normalizeFunctionalModule(
          root.functionalModule.identity,
        );
      }
    });
    return index;
  },
  /** Loads one durable functional-module record. */
  getRecordForExactIdentity: async function (
    project,
    functionalModule,
    request,
  ) {
    let tenant = this.getTenant(request);
    const code = String(project) + "::" + String(functionalModule);
    const response = await this.getRecords({
      tenant, authData: this.getPersistenceAuthData(request && request.authData),
      query: { code }, options: { skipItemCache: true }, searchOptions: { pageSize: 2, pageNumber: 1 },
    });
    const row = this.originalRecord(response, code, project);
    if (row && this.normalizeFunctionalModule(row.functionalModule) !== this.normalizeFunctionalModule(functionalModule))
      throw new CLASSES.NodicsError("ERR_BOF_00000", "Functional-module record identity changed");
    return row;
  },
  /** Loads one durable functional-module record, including a deprecated identity during upgrade. */
  getRecord: async function (project, functionalModule, request) {
    let canonical = this.normalizeFunctionalModule(functionalModule);
    let identities = [canonical].concat(
      this.getLegacyFunctionalModules(canonical),
    );
    for (let identity of identities) {
      let record = await this.getRecordForExactIdentity(
        project,
        identity,
        request,
      );
      if (record) return record;
    }
    return undefined;
  },
  /** Retires duplicate deprecated catalogue rows when the canonical record already exists. */
  retireDuplicateLegacyRecords: async function (
    project,
    functionalModule,
    request,
    canonicalRecord,
  ) {
    if (
      !canonicalRecord ||
      canonicalRecord.code !== this.getCode(project, functionalModule)
    )
      return 0;
    let tenant = this.getTenant(request);
    let authData = this.getPersistenceAuthData(request && request.authData);
    let retired = 0;
    for (let identity of this.getLegacyFunctionalModules(functionalModule)) {
      let legacy = await this.getRecordForExactIdentity(project, identity, {
        tenant: tenant,
        authData: authData,
      });
      if (
        !legacy ||
        legacy.code === canonicalRecord.code ||
        (legacy.registrationState === "DEREGISTERED" &&
          legacy.functionalModule === functionalModule)
      )
        continue;
      const changed = await this.updateRecord({
        tenant: tenant,
        authData: authData,
        query: { code: legacy.code, catalogueRevision: legacy.catalogueRevision ?? { $exists: false } },
        model: {
          functionalModule: this.normalizeFunctionalModule(functionalModule),
          registrationState: "DEREGISTERED",
          enabled: false,
          runtimeState: "OFFLINE",
          observedServers: [],
          catalogueRevision: Number(legacy.catalogueRevision || 1) + 1,
          updatedAt: new Date(),
          updatedBy: "functional-identity-migrator",
        },
      });
      if (this.getAffectedCount(changed) !== 1)
        throw new CLASSES.NodicsError("ERR_BOF_00000", "Functional-module historical registration revision conflict");
      retired++;
    }
    return retired;
  },
  /** Reconciles one observed functional module without recreating durable registration on restart. */
  reconcileObservation: async function (observation, request, attempt) {
    let incoming = observation;
    let tenant = this.getTenant(request);
    let authData = this.getPersistenceAuthData(request && request.authData);
    let existing = await this.getRecord(
      observation.projectCode,
      observation.functionalModule,
      { tenant: tenant, authData: authData },
    );
    observation = Object.assign({}, observation, {
      functionalModule: this.normalizeFunctionalModule(
        observation.functionalModule,
      ),
    });
    let now = new Date();
    if (!existing) {
      let registrationState = observation.required ? "REGISTERED" : "AVAILABLE";
      let model = Object.assign(
        {
          code: this.getCode(
            observation.projectCode,
            observation.functionalModule,
          ),
          active: true,
          registrationState: registrationState,
          enabled: observation.required,
          runtimeState: "ACTIVE",
          observedServers: [observation.observedServer],
          catalogueRevision: 1,
          registeredAt: now,
          registeredBy: "runtime-reconciler",
          updatedAt: now,
          updatedBy: "runtime-reconciler",
          lastObservedAt: now,
        },
        observation,
      );
      const response = await this.saveRecord({
        tenant, authData, model, options: { insertOnly: true },
      });
      return this.insertedRecord(response, model, "catalogueRevision");
    }
    await this.retireDuplicateLegacyRecords(
      observation.projectCode,
      observation.functionalModule,
      { tenant: tenant, authData: authData },
      existing,
    );
    // One renewing runtime must not erase contributions from other live instances.
    observation.technicalModules = this.uniqueSorted(
      [].concat(
        existing.technicalModules || [],
        observation.technicalModules || [],
      ),
    );
    observation.activationDataPackages = this.normalizeActivationDataPackages(
      [].concat(
        existing.activationDataPackages || [],
        observation.activationDataPackages || [],
      ),
      observation.functionalModule,
    );
    let observedServers = this.uniqueSorted(
      (existing.observedServers || []).concat([observation.observedServer]),
    );
    let desiredRegistrationState = observation.required
      ? "REGISTERED"
      : existing.registrationState === "DEREGISTERED"
        ? "AVAILABLE"
        : existing.registrationState;
    let desiredEnabled = observation.required
      ? true
      : existing.enabled === true;
    let canonicalCode = this.getCode(
      observation.projectCode,
      observation.functionalModule,
    );
    const packagesChanged = !this.sameActivationDataPackages(
      existing.activationDataPackages, observation.activationDataPackages);
    let changed =
      existing.code !== canonicalCode ||
      existing.functionalModule !== observation.functionalModule ||
      existing.registrationState !== desiredRegistrationState ||
      existing.enabled !== desiredEnabled ||
      existing.runtimeState !== "ACTIVE" ||
      existing.registeredVersion !== observation.registeredVersion ||
      existing.displayName !== observation.displayName ||
      existing.moduleIndex !== observation.moduleIndex ||
      existing.required !== observation.required ||
      !this.sameList(existing.technicalModules, observation.technicalModules) ||
      packagesChanged ||
      !this.sameList(existing.observedServers, observedServers);
    // Runtime membership and display observations are not administrator decisions.
    let decisionChanged =
      existing.code !== canonicalCode ||
      existing.functionalModule !== observation.functionalModule ||
      existing.registrationState !== desiredRegistrationState ||
      existing.enabled !== desiredEnabled ||
      existing.required !== observation.required ||
      existing.registeredVersion !== observation.registeredVersion ||
      packagesChanged;
    // A renewing runtime has no new metadata to publish. Rewriting the full
    // snapshot is expensive and can erase another runtime's newer observation
    // without a change to the independent administrator decision revision.
    let model = changed ? {
      code: canonicalCode,
      functionalModule: observation.functionalModule,
      runtimeState: "ACTIVE",
      displayName: observation.displayName,
      registeredVersion: observation.registeredVersion,
      moduleIndex: observation.moduleIndex,
      required: observation.required,
      technicalModules: observation.technicalModules,
      activationDataPackages: observation.activationDataPackages,
      observedServers: observedServers,
      updatedAt: changed ? now : existing.updatedAt,
      updatedBy: changed ? "runtime-reconciler" : existing.updatedBy,
      lastObservedAt: now,
    } : { lastObservedAt: now };
    if (decisionChanged)
      Object.assign(model, {
        registrationState: desiredRegistrationState,
        enabled: desiredEnabled,
        catalogueRevision: Number(existing.catalogueRevision || 1) + 1,
      });
    let response = await this.updateRecord({
      tenant: tenant,
      authData: authData,
      query: {
        code: existing.code,
        catalogueRevision: existing.catalogueRevision,
      },
      model: model,
    });
    if (this.getMatchedCount(response) !== 1) {
      if ((attempt || 0) < 2)
        return this.reconcileObservation(incoming, request, (attempt || 0) + 1);
      throw new CLASSES.NodicsError(
        "ERR_BOF_00000",
        "Functional-module observation changed concurrently; retry registration",
      );
    }
    return Object.assign({}, existing, model);
  },
  /** Reconciles every explicitly declared functional root in one runtime batch. */
  reconcileRuntimeBatch: async function (batch, authData) {
    if (!batch.project)
      throw new Error("Runtime registration batch is missing project identity");
    let observations = this.buildObservations(batch);
    let records = [];
    const structuralGroups = (batch.registrations || []).filter(registration =>
      registration.moduleKind === "group" && !registration.functionalModule);
    // One fresh complete scoped read for structural declarations, not a durable
    // proof cache. Observation reconciliation below retains its fresh reads.
    const groupRecords = structuralGroups.length ? await this.getAllRecords({
      tenant: this.getTenant({ authData }),
      authData: this.getPersistenceAuthData(authData),
      query: { projectCode: batch.project },
    }) : [];
    const groupsByCode = new Map(groupRecords.map(record => [record.code, record]));
    for (let registration of structuralGroups) {
      const canonical = this.normalizeFunctionalModule(registration.moduleName);
      const identities = [canonical].concat(this.getLegacyFunctionalModules(canonical));
      const existing = identities.map(identity => groupsByCode.get(
        String(batch.project) + "::" + String(identity))).find(Boolean);
      if (!existing || existing.compositionOnly === true) continue;
      let result = await this.updateRecord({
        tenant: this.getTenant({ authData }),
        authData: this.getPersistenceAuthData(authData),
        query: { code: existing.code, catalogueRevision: existing.catalogueRevision },
        model: { compositionOnly: true, catalogueRevision: Number(existing.catalogueRevision || 1) + 1 },
      });
      if (this.getMatchedCount(result) !== 1)
        throw new CLASSES.NodicsError("ERR_BOF_00000",
          "Functional-module declaration changed concurrently; retry registration");
      groupsByCode.set(existing.code, { ...existing, compositionOnly: true,
        catalogueRevision: Number(existing.catalogueRevision || 1) + 1 });
    }
    for (let observation of observations) {
      records.push(
        await this.reconcileObservation(observation, { authData: authData }),
      );
    }
    return records;
  },
  /** Reconciles durable runtime state and current servers from active capability leases. */
  reconcileActiveRuntimeLeases: async function (
    activeLeases,
    affectedProjects,
    request,
    observation = {},
  ) {
    activeLeases = activeLeases || [];
    let projects = new Set(
      (affectedProjects || []).filter(Boolean).map(String),
    );
    activeLeases.forEach((lease) => {
      if (lease.projectCode) projects.add(String(lease.projectCode));
    });
    let tenant = this.getTenant(request);
    let authData = this.getPersistenceAuthData(request && request.authData);
    let changed = 0;
    for (let project of projects) {
      const completeEnvironment = observation.completeScope?.projectCode === project ?
        observation.completeScope.environmentCode : undefined;
      let records = await this.getAllRecords({
        tenant: tenant,
        authData: authData,
        query: { projectCode: project },
      });
      for (let record of records) {
        // A snapshot cannot retire observations registered after its capture began.
        if (Number.isFinite(observation.snapshotAt) &&
            new Date(record.lastObservedAt).getTime() >= observation.snapshotAt) continue;
        let matching = activeLeases.filter(
          (lease) =>
            lease.projectCode === project &&
            lease.functionalModuleIdentity === record.functionalModule &&
            (!completeEnvironment || lease.environment !== completeEnvironment || lease.expiresAt > observation.snapshotAt),
        );
        let observedServers = this.uniqueSorted(
          matching.map((lease) =>
            [lease.environment, lease.server, lease.node || "default"].join(
              ":",
            ),
          ),
        );
        const partial = observation.completeSnapshot === false;
        const priorOutsideScope = partial ? this.uniqueSorted(record.observedServers).filter(
          server => !completeEnvironment || !server.startsWith(completeEnvironment + ":")) : [];
        if (partial) {
          const retiredServers = new Set((observation.removedLeases || [])
            .filter(lease => lease.projectCode === project && lease.functionalModuleIdentity === record.functionalModule)
            .map(lease => [lease.environment, lease.server, lease.node || 'default'].join(':')));
          observedServers = this.uniqueSorted(priorOutsideScope
            .filter(server => !retiredServers.has(server)).concat(observedServers));
        }
        let runtimeState = observedServers.length > 0 ? "ACTIVE" : "OFFLINE";
        let technicalModules = this.uniqueSorted(
          matching
            .map((lease) => lease.moduleName)
            .filter((name) => name && name !== record.functionalModule),
        );
        // Technical members have no separate scopes, so retain them when peer observations exist.
        if (partial && (!completeEnvironment || priorOutsideScope.length))
          technicalModules = this.uniqueSorted((record.technicalModules || []).concat(technicalModules));
        // Preserve last-known membership offline and for legacy leases without module names.
        if (!matching.some((lease) => lease.moduleName))
          technicalModules = record.technicalModules || [];
        if (
          record.runtimeState === runtimeState &&
          this.sameList(record.observedServers, observedServers) &&
          this.sameList(record.technicalModules, technicalModules)
        )
          continue;
        let model = {
          runtimeState: runtimeState,
          observedServers: observedServers,
          technicalModules: technicalModules,
          updatedAt: new Date(),
          updatedBy: "runtime-lease-reconciler",
        };
        let response = await this.updateRecord({
          tenant: tenant,
          authData: authData,
          query: {
            code: record.code,
            catalogueRevision: record.catalogueRevision,
            ...(record.lastObservedAt === undefined ? {} : { lastObservedAt: record.lastObservedAt }),
          },
          model: model,
        });
        if (this.getMatchedCount(response) === 1) changed++;
      }
    }
    return changed;
  },
  /** Projects the durable observed server keys into client-readable runtime evidence. */
  projectRuntimeObservations: function (record) {
    let lastObservedAt = record.lastObservedAt;
    return this.uniqueSorted(record.observedServers).map((observedServer) => {
      let parts = String(observedServer).split(":");
      return {
        observedServer: observedServer,
        environment: parts[0] || undefined,
        server: parts[1] || undefined,
        node: parts[2] || undefined,
        lastObservedAt: lastObservedAt,
        reasonCode: record.runtimeState === "ACTIVE" ? "RUNTIME_OBSERVED" : "RUNTIME_NOT_ACTIVE",
        recoveryAction: record.runtimeState === "ACTIVE" ?
          "Runtime heartbeat is currently linked to this module." :
          "Start the owning runtime server and refresh Module Registry.",
      };
    });
  },
  /** Returns a client-safe functional-module registration projection. */
  projectClientSafe: function (record, options) {
    options = options || {};
    return {
      project: record.projectCode,
      functionalModule: this.normalizeFunctionalModule(record.functionalModule),
      displayName: record.displayName,
      registeredVersion: record.registeredVersion,
      moduleIndex: record.moduleIndex,
      registrationState: record.registrationState,
      enabled: record.enabled === true,
      required: record.required === true,
      runtimeState: record.runtimeState,
      technicalModules: this.uniqueSorted(record.technicalModules),
      activationDataPackages: this.normalizeActivationDataPackages(
        record.activationDataPackages,
        record.functionalModule,
      ),
      observedServers: this.uniqueSorted(record.observedServers),
      runtimeObservations: this.projectRuntimeObservations(record),
      catalogueRevision: Number(record.catalogueRevision || 1),
      registeredAt: record.registeredAt,
      lastObservedAt: record.lastObservedAt,
      activationData: this.buildActivationDataPlan(
        record,
        options.action || "status",
        options,
      ),
    };
  },
  /** Projects action eligibility from the original authenticated request and canonical route permissions; execution retains every existing owner guard. */
  clientActions: function (request, activationData) {
    const security = SERVICE.DefaultSecuredRequestPipelineService;
    const routes = require("../../router/routers").backoffice.registryDiscovery;
    const actions = ["register", "activate", "rollback", "deactivate", "deregister"].filter(action => {
      const operation = action + "FunctionalModule";
      const name = ("backoffice_registryDiscovery_" + operation).toLowerCase();
      const route = global.NODICS?.getRouter?.(name, "backoffice");
      return route?.moduleName === "backoffice" && route.active === true &&
        security?.allowsHumanCommand?.(request, routes[operation], route) === true;
    });
    const samples = (activationData?.receipts || []).filter(row => row.dataType === "sample" && row.trigger === "USER");
    const server = samples[0]?.targetServer;
    if (server && samples.every(row => row.targetServer === server) &&
        SERVICE.DefaultDeploymentModuleOwnershipService?.runtimeTopology?.().some(row =>
          row.serverCode === server && ["STAGED", "OPERATIONAL"].includes(row.runtimeRole?.publication)) &&
        security?.allowsReceiverCommand?.(request, "import", "dataReleases", "executeSample", server))
      actions.push("installSampleData");
    return actions;
  },
  /** Returns a client-safe projection enriched with durable activation receipt history. */
  projectClientSafeWithReceipts: async function (record, options, request) {
    let receiptMap = await this.getActivationReceiptMap(
      record.projectCode,
      record.functionalModule,
      request,
    );
    const verifiedReceipts = await activationReceiptProvenance.project(
      receiptMap, this.getTenant(request), options?.evidenceCache || new Map(),
      (pack, runId) => this.readActivationReceiptEvidence(pack, runId, request),
    );
    let dependencyStates = await this.getFunctionalDependencyStates(
      record,
      request,
    );
    const projection = this.projectClientSafe(
      record,
      Object.assign({}, options, {
        receiptMap: verifiedReceipts,
        dependencyStates: dependencyStates,
      }),
    );
    return { ...projection, allowedActions: this.clientActions(request, projection.activationData) };
  },
  /** Returns normalized HTTP or internal query parameters. */
  getQuery: function (request) {
    return (
      (request &&
        (request.query ||
          (request.httpRequest && request.httpRequest.query))) ||
      {}
    );
  },
  /** Returns the normalized HTTP or internal request body. */
  getBody: function (request) {
    return (
      (request &&
        (request.body || (request.httpRequest && request.httpRequest.body))) ||
      {}
    );
  },
  /** Lists durable functional-module records in one governed state for the authenticated project. */
  listByState: async function (request, registrationState, code) {
    let project =
      (request && request.project) || this.getQuery(request).project;
    if (!project)
      throw new CLASSES.NodicsError(
        "ERR_BOF_00000",
        "Functional-module project is required",
      );
    let tenant = this.getTenant(request);
    let records = await this.getAllRecords({
      tenant: tenant,
      authData: this.getPersistenceAuthData(request.authData),
      query: { projectCode: project, registrationState: registrationState },
    });
    let items = [];
    const evidenceCache = new Map();
    for (let item of records) {
      if (item.compositionOnly === true || this.isStructuralModuleGroup(item.functionalModule)) continue;
      items.push(await this.projectClientSafeWithReceipts(item, { evidenceCache }, request));
    }
    return { code: code, data: { project: project, items: items } };
  },
  /** Lists optional observed functional modules awaiting project registration. */
  listAvailable: function (request) {
    return this.listByState(request, "AVAILABLE", "SUC_BOF_00017");
  },
  /** Lists durable project functional-module registrations. */
  listRegistrations: function (request) {
    return this.listByState(request, "REGISTERED", "SUC_BOF_00018");
  },
  /** Reads project eligibility from the configured default-tenant authority without changing the employee context; failed pages never return a partial projection. */
  getPresentationEligibility: async function (request) {
    let query = this.getQuery(request);
    let project =
      (request && request.project) ||
      query.project ||
      (typeof NODICS !== "undefined" &&
        NODICS.getEnvironmentName &&
        NODICS.getEnvironmentName());
    if (!project)
      throw new CLASSES.NodicsError(
        "ERR_BOF_00000",
        "Functional-module project is required",
      );
    let tenant = this.getTenant();
    let authData = this.getPersistenceAuthData(request && request.authData);
    let governed = new Set();
    let eligible = new Set();
    let records = await this.getAllRecords({
      tenant: tenant,
      authData: authData,
      query: { projectCode: project },
    });
    records.forEach((record) => {
      if (record.compositionOnly === true || this.isStructuralModuleGroup(record.functionalModule)) return;
      let modules = [record.functionalModule]
        .concat(record.technicalModules || [])
        .filter(Boolean);
      modules.forEach((moduleName) => governed.add(moduleName));
      if (
        record.runtimeState === "ACTIVE" &&
        record.registrationState === "REGISTERED" &&
        record.enabled === true
      ) {
        modules.forEach((moduleName) => eligible.add(moduleName));
      }
    });
    return {
      project: project,
      governedModules: Array.from(governed).sort(),
      eligibleModules: Array.from(eligible).sort(),
    };
  },
  /** Returns one durable functional-module registration for the authenticated project. */
  detail: async function (request) {
    let params =
      request.params ||
      (request.httpRequest && request.httpRequest.params) ||
      {};
    let project = request.project || this.getQuery(request).project;
    let record = await this.getRecord(
      project,
      params.functionalModule,
      request,
    );
    if (!record || record.compositionOnly === true || this.isStructuralModuleGroup(record.functionalModule) ||
        record.registrationState === "DEREGISTERED")
      throw new CLASSES.NodicsError(
        "ERR_BOF_00000",
        "Functional-module registration not found",
      );
    return {
      code: "SUC_BOF_00019",
      data: await this.projectClientSafeWithReceipts(record, {}, request),
    };
  },
  /** Resolves and validates a human administrative lifecycle request. */
  getLifecycleContext: function (request) {
    let body = this.getBody(request);
    let params =
      (request &&
        (request.params ||
          (request.httpRequest && request.httpRequest.params))) ||
      {};
    let authData = (request && request.authData) || {};
    let actor = String(
      authData.principalId || authData.loginId || authData.code || "",
    );
    if (!actor || authData.tokenType === "service")
      throw new CLASSES.NodicsError(
        "ERR_AUTH_00003",
        "A human employee principal is required",
      );
    if (
      !body.project ||
      !params.functionalModule ||
      !Number.isInteger(Number(body.expectedRevision)) ||
      Number(body.expectedRevision) < 1 ||
      !body.reason ||
      String(body.reason).length > 512
    ) {
      throw new CLASSES.NodicsError(
        "ERR_BOF_00000",
        "Invalid functional-module lifecycle request",
      );
    }
    return {
      project: String(body.project),
      functionalModule: String(params.functionalModule),
      expectedRevision: Number(body.expectedRevision),
      reason: String(body.reason),
      actor: actor,
      dryRun: body.dryRun === true,
      includeActivationData: body.includeActivationData !== false,
      correlationId: String(
        body.correlationId ||
          Date.now() + "-" + Math.random().toString(36).slice(2),
      ),
    };
  },
  /** Applies one optimistic durable lifecycle transition without changing runtime composition. */
  transition: async function (request, action) {
    let context = this.getLifecycleContext(request);
    if (this.isStructuralModuleGroup(context.functionalModule))
      throw new CLASSES.NodicsError("ERR_BOF_00000",
        "Composition-only groups are not business capabilities. Use the application's setup and required capabilities.");
    let existing = await this.getRecord(
      context.project,
      context.functionalModule,
      request,
    );
    if (!existing || existing.compositionOnly === true)
      throw new CLASSES.NodicsError(
        "ERR_BOF_00000",
        "Functional module is not available",
      );
    if (Number(existing.catalogueRevision) !== context.expectedRevision) {
      throw new CLASSES.NodicsError(
        "ERR_BOF_00000",
        "Functional-module catalogue revision conflict",
      );
    }
    if (context.dryRun === true) {
      return {
        code: "SUC_BOF_00020",
        data: await this.projectClientSafeWithReceipts(
          existing,
          {
            action: "dryRun",
            dryRun: true,
          },
          request,
        ),
      };
    }
    if (
      existing.required === true &&
      ["deactivate", "deregister", "rollback"].includes(action)
    ) {
      throw new CLASSES.NodicsError(
        "ERR_BOF_00000",
        "Required functional module cannot be " + action + "d",
      );
    }
    let next = {};
    if (action === "register") {
      if (!["AVAILABLE", "DEREGISTERED"].includes(existing.registrationState)) {
        throw new CLASSES.NodicsError(
          "ERR_BOF_00000",
          "Functional module is already registered",
        );
      }
      next = { registrationState: "REGISTERED", enabled: false };
    } else if (action === "activate") {
      if (existing.registrationState !== "REGISTERED")
        throw new CLASSES.NodicsError(
          "ERR_BOF_00000",
          "Functional module must be registered before activation",
        );
      if (existing.runtimeState !== "ACTIVE")
        throw new CLASSES.NodicsError(
          "ERR_BOF_00000",
          "Functional module has no active compatible runtime",
        );
      await this.assertFunctionalDependenciesSatisfied(existing, request);
      next = { enabled: true };
    } else if (action === "deactivate") {
      if (existing.registrationState !== "REGISTERED")
        throw new CLASSES.NodicsError(
          "ERR_BOF_00000",
          "Functional module is not registered",
        );
      next = { enabled: false };
    } else if (action === "deregister") {
      next = {
        registrationState:
          existing.runtimeState === "ACTIVE" ? "AVAILABLE" : "DEREGISTERED",
        enabled: false,
      };
    } else if (action === "rollback") {
      if (existing.registrationState !== "REGISTERED")
        throw new CLASSES.NodicsError(
          "ERR_BOF_00000",
          "Functional module must be registered before rollback",
        );
      if (existing.enabled !== true)
        throw new CLASSES.NodicsError(
          "ERR_BOF_00000",
          "Functional module activation is not active",
        );
      next = { enabled: false };
    } else {
      throw new Error("Unsupported functional-module lifecycle action");
    }
    if (action === "activate")
      await this.executeRequiredActivationData(existing, context, request);
    if (["deactivate", "deregister", "rollback"].includes(action))
      await this.recordDataLeftIntact(existing, context, request);
    let model = Object.assign({}, next, {
      catalogueRevision: context.expectedRevision + 1,
      updatedAt: new Date(),
      updatedBy: context.actor,
    });
    let query = {
      code: existing.code,
      catalogueRevision: context.expectedRevision,
    };
    // A runtime loss during an import must still prevent activation from committing.
    if (action === "activate") query.runtimeState = "ACTIVE";
    let response = await this.updateRecord({
      tenant: this.getTenant(request),
      authData: this.getPersistenceAuthData(request.authData),
      query: query,
      model: model,
    });
    if (this.getAffectedCount(response) !== 1)
      throw new CLASSES.NodicsError(
        "ERR_BOF_00000",
        "Functional-module catalogue revision conflict",
      );
    let result = Object.assign({}, existing, model);
    if (SERVICE.DefaultBackofficeAuditService)
      await SERVICE.DefaultBackofficeAuditService.record({
        eventType: "backoffice.functional-module." + action,
        outcome: "completed",
        project: context.project,
        moduleName: context.functionalModule,
        principalId: context.actor,
        revision: model.catalogueRevision,
        reason: context.reason,
      });
    return {
      code: "SUC_BOF_00020",
      data: await this.projectClientSafeWithReceipts(
        result,
        { action: action },
        request,
      ),
    };
  },
  /** Resolves and validates one governed business selection update. */
  getSelectionContext: function (request) {
    let body = this.getBody(request);
    let authData = (request && request.authData) || {};
    let actor = String(
      authData.principalId || authData.loginId || authData.code || "",
    );
    if (!actor || authData.tokenType === "service")
      throw new CLASSES.NodicsError(
        "ERR_AUTH_00003",
        "A human employee principal is required",
      );
    if (
      !body.project ||
      !body.reason ||
      String(body.reason).length > 512 ||
      !Array.isArray(body.modules) ||
      body.modules.length < 1 ||
      body.modules.length > 128
    ) {
      throw new CLASSES.NodicsError(
        "ERR_BOF_00000",
        "Invalid functional-module selection request",
      );
    }
    let seen = new Set();
    let modules = body.modules.map((item) => {
      if (
        !item ||
        !item.functionalModule ||
        !Number.isInteger(Number(item.expectedRevision)) ||
        Number(item.expectedRevision) < 1 ||
        typeof item.selected !== "boolean"
      ) {
        throw new CLASSES.NodicsError(
          "ERR_BOF_00000",
          "Invalid functional-module selection item",
        );
      }
      let functionalModule = String(item.functionalModule);
      if (seen.has(functionalModule))
        throw new CLASSES.NodicsError(
          "ERR_BOF_00000",
          "Duplicate functional-module selection item",
        );
      seen.add(functionalModule);
      return {
        functionalModule: functionalModule,
        expectedRevision: Number(item.expectedRevision),
        selected: item.selected === true,
      };
    });
    return {
      project: String(body.project),
      reason: String(body.reason),
      actor: actor,
      modules: modules,
    };
  },
  /** Builds a single-module lifecycle request from a bulk selection item. */
  selectionLifecycleRequest: function (request, context, item, revision) {
    return Object.assign({}, request, {
      body: {
        project: context.project,
        expectedRevision: revision,
        reason: context.reason,
        includeActivationData: true,
      },
      params: { functionalModule: item.functionalModule },
    });
  },
  /** Applies business-facing module selection while preserving governed lifecycle authority. */
  applySelection: async function (request) {
    let context = this.getSelectionContext(request);
    let items = [];
    for (let item of context.modules) {
      if (this.isStructuralModuleGroup(item.functionalModule))
        throw new CLASSES.NodicsError("ERR_BOF_00000",
          "Composition-only groups are not business capabilities. Use the application's setup and required capabilities.");
      let record = await this.getRecord(context.project, item.functionalModule, request);
      if (!record || record.compositionOnly === true)
        throw new CLASSES.NodicsError(
          "ERR_BOF_00000",
          "Functional module is not available: " + item.functionalModule,
        );
      if (Number(record.catalogueRevision) !== item.expectedRevision)
        throw new CLASSES.NodicsError(
          "ERR_BOF_00000",
          "Functional-module catalogue revision conflict",
        );
      if (record.required === true && item.selected === false)
        throw new CLASSES.NodicsError(
          "ERR_BOF_00000",
          "Required functional module cannot be deselected",
        );
      let action = "unchanged";
      let status = "UNCHANGED";
      let module = record;
      if (item.selected === true) {
        if (record.registrationState !== "REGISTERED") {
          action = "registerActivate";
          let registered = await this.transition(
            this.selectionLifecycleRequest(request, context, item, item.expectedRevision),
            "register",
          );
          module = registered.data;
          let activated = await this.transition(
            this.selectionLifecycleRequest(request, context, item, module.catalogueRevision),
            "activate",
          );
          module = activated.data;
          status = "APPLIED";
        } else if (record.enabled !== true) {
          action = "activate";
          let activated = await this.transition(
            this.selectionLifecycleRequest(request, context, item, item.expectedRevision),
            "activate",
          );
          module = activated.data;
          status = "APPLIED";
        } else {
          module = await this.projectClientSafeWithReceipts(record, { action: "unchanged" }, request);
        }
      } else if (record.registrationState === "REGISTERED" && record.enabled === true) {
        action = "deactivate";
        let deactivated = await this.transition(
          this.selectionLifecycleRequest(request, context, item, item.expectedRevision),
          "deactivate",
        );
        module = deactivated.data;
        status = "APPLIED";
      } else {
        module = await this.projectClientSafeWithReceipts(record, { action: "unchanged" }, request);
      }
      items.push({
        functionalModule: item.functionalModule,
        selected: item.selected,
        action: action,
        status: status,
        module: module,
      });
    }
    if (SERVICE.DefaultBackofficeAuditService)
      await SERVICE.DefaultBackofficeAuditService.record({
        eventType: "backoffice.functional-module.selection.apply",
        outcome: "completed",
        project: context.project,
        principalId: context.actor,
        moduleCount: items.length,
        applied: items.filter((item) => item.status === "APPLIED").length,
        reason: context.reason,
      });
    return {
      code: "SUC_BOF_00020",
      data: {
        project: context.project,
        applied: items.filter((item) => item.status === "APPLIED").length,
        items: items,
      },
    };
  },
  /** Executes required activation data packages through the existing nImport data-release executor. */
  executeRequiredActivationData: async function (record, context, request) {
    let packages = this.getActivationDataPackages(
      record.functionalModule,
      record,
    ).filter((pack) => pack.required === true && pack.trigger === "ACTIVATION");
    if (!packages.length) return true;
    let grouped = packages.reduce((result, pack) => {
      let key = [
        pack.dataType,
        pack.targetServer || "",
        pack.targetModule || "",
      ].join("::");
      result[key] = result[key] || { dataType: pack.dataType, packs: [] };
      result[key].packs.push(pack);
      return result;
    }, {});
    for (let groupKey of Object.keys(grouped)) {
      let dataType = grouped[groupKey].dataType;
      let packs = grouped[groupKey].packs;
      await Promise.all(
        packs.map((pack) =>
          this.upsertActivationReceipt(
            record,
            pack,
            "RUNNING",
            Object.assign({}, context, { request: request }),
            {
              message:
                "Required activation data import is running through nImport.",
              releaseStatus: "RUNNING",
            },
          ),
        ),
      );
      try {
        let releaseRequest = {
          dataType: dataType,
          releaseCodes: packs.map((pack) => pack.code),
        };
        let preflight = await this.runActivationDataReleaseOperation(
          "preflight",
          releaseRequest,
          packs[0],
          request,
        );
        let releases =
          (preflight && preflight.data && preflight.data.releases) || [];
        const preflightByCode = Object.fromEntries(
          releases.map((release) => [release.releaseCode, release]),
        );
        const pending = packs.filter(
          (pack) =>
            ![
              "CURRENT",
              "NOT_INSTALLED",
              "UPDATE_AVAILABLE",
              "FAILED",
            ].includes((preflightByCode[pack.code] || {}).status),
        );
        if (pending.length) {
          await this.recordActivationDataCompletion(
            record,
            packs,
            preflightByCode,
            context,
            request,
          );
        }
        const executable = packs.filter((pack) =>
          ["NOT_INSTALLED", "UPDATE_AVAILABLE", "FAILED"].includes(
            (preflightByCode[pack.code] || {}).status,
          ),
        );
        const result =
          executable.length === 0
            ? preflight
            : await this.runActivationDataReleaseOperation(
                "execute",
                Object.assign({}, releaseRequest, {
                  releaseCodes: executable.map((pack) => pack.code),
                }),
                packs[0],
                request,
              );
        const releaseByCode = Object.assign(
          {},
          preflightByCode,
          Object.fromEntries(
            ((result && result.data && result.data.releases) || []).map(
              (release) => [release.releaseCode, release],
            ),
          ),
        );
        // nImport executes a group as individual releases. Each result owns its run.
        const executedRuns = new Map((result?.data?.result?.releases || []).map(item =>
          [item.releaseCode, item.importRun?.runId],
        ));
        await this.recordActivationDataCompletion(
          record,
          packs,
          releaseByCode,
          context,
          request,
          executedRuns,
        );
      } catch (error) {
        if (error.activationDataReceiptsRecorded === true) throw error;
        await Promise.all(
          packs.map((pack) =>
            this.upsertActivationReceipt(
              record,
              pack,
              "FAILED",
              Object.assign({}, context, { request: request }),
              {
                message:
                  (error && error.message) ||
                  "Required activation data import failed.",
                releaseStatus: "FAILED",
              },
            ),
          ),
        ).catch(() => false);
        throw error;
      }
    }
    return true;
  },
  /**
   * Records only confirmed CURRENT releases as imported and rejects incomplete activation.
   * @param {Object} record Catalogue record.
   * @param {Object[]} packs Required activation releases.
   * @param {Object} releases Releases keyed by release code.
   * @param {Object} context Lifecycle context.
   * @param {Object} request Secured request.
   * @param {Map<string,string>} executedRuns Run identifiers returned for individual executed releases.
   * @returns {Promise<boolean>} True only when every required release is CURRENT.
   */
  recordActivationDataCompletion: async function (
    record,
    packs,
    releases,
    context,
    request,
    executedRuns = new Map(),
  ) {
    const incomplete = [];
    await Promise.all(
      packs.map((pack) => {
        const release = releases[pack.code] || {};
        const current = release.status === "CURRENT";
        const running = ["RUNNING", "QUEUED", "PENDING_IMPORT"].includes(
          release.status,
        );
        if (!current) incomplete.push(pack.code);
        return this.upsertActivationReceipt(
          record,
          pack,
          current ? "IMPORTED" : running ? "RUNNING" : "FAILED",
          Object.assign({}, context, { request }),
          {
            message: current
              ? "Required activation data release is confirmed current."
              : "Required activation data release is not complete; activation remains disabled.",
            importRunId: current ? executedRuns.get(pack.code) || release.lastRunId : undefined,
            releaseStatus: release.status || "MISSING",
          },
        );
      }),
    );
    if (incomplete.length) {
      const error = new CLASSES.NodicsError(
        "ERR_BOF_00000",
        "Required activation data is incomplete: " + incomplete.join(", "),
      );
      error.activationDataReceiptsRecorded = true;
      throw error;
    }
    return true;
  },

  /** Runs one activation-data nImport operation on the package target runtime. */
  runActivationDataReleaseOperation: async function (
    mode,
    releaseRequest,
    pack,
    request,
  ) {
    if (this.isLocalActivationDataTarget(pack)) {
      let releaseService = SERVICE.DefaultDataReleaseService;
      if (
        !releaseService ||
        typeof releaseService.preflight !== "function" ||
        typeof releaseService.execute !== "function"
      ) {
        throw new CLASSES.NodicsError(
          "ERR_BOF_00000",
          "nImport data-release executor is unavailable for required activation data",
        );
      }
      let operationRequest = Object.assign({}, request, {
        releaseRequest: releaseRequest,
      });
      return mode === "preflight"
        ? releaseService.preflight(operationRequest)
        : releaseService.execute(operationRequest);
    }
    return this.runRemoteActivationDataReleaseOperation(
      mode,
      releaseRequest,
      pack,
      request,
    );
  },
  /** Returns true when the activation-data package targets the current runtime. */
  isLocalActivationDataTarget: function (pack) {
    let targetServer = pack && pack.targetServer;
    // An unresolved named receiver is not the BackOffice host. Legacy unqualified local packs retain their contract.
    if (!targetServer) return !(pack && pack.targetModule);
    let currentServer =
      typeof NODICS !== "undefined" &&
      NODICS.getServerName &&
      NODICS.getServerName();
    return Boolean(
      currentServer && String(targetServer) === String(currentServer),
    );
  },
  /** Resolves the runtime registry owner that should execute the remote data release. */
  resolveActivationDataRuntimeOwner: async function (pack) {
    let targetServer = pack && pack.targetServer;
    if (!targetServer)
      throw new CLASSES.NodicsError(
        "ERR_BOF_00000",
        "Activation data target runtime is required",
      );
    let resolver = SERVICE.DefaultBackofficeRegistryService;
    if (!resolver || typeof resolver.resolveRuntimeOwner !== "function") {
      throw new CLASSES.NodicsError(
        "ERR_BOF_00000",
        "Runtime registry resolver is unavailable for activation data",
      );
    }
    const deployment = configurationInitializer.getPropertyBindingContext(__filename);
    const publication = deployment.readRuntimeProperty(targetServer, ["runtimeRole", "publication"]);
    if (!["OPERATIONAL", "STAGED"].includes(publication))
      throw new CLASSES.NodicsError(
        "ERR_BOF_00000",
        "Activation data requires an Operational or Staged import runtime",
      );
    const targetAuthority = { server: targetServer, publication };
    let owner = await resolver.resolveRuntimeOwner({
      moduleName: "system",
      connectionName: targetServer,
      targetAuthority: targetAuthority,
    });
    if (!owner && pack.targetModule) {
      owner = await resolver.resolveRuntimeOwner({
        moduleName: pack.targetModule,
        connectionName: targetServer,
        targetAuthority: targetAuthority,
      });
    }
    if (!owner || !owner.endpoint)
      throw new CLASSES.NodicsError(
        "ERR_BOF_00000",
        "Activation data target runtime is unavailable: " + targetServer,
      );
    return owner;
  },
  /** Reads nImport provenance at the recorded receiver under the original human's read permission. */
  readActivationReceiptEvidence: async function (pack, runId, request) {
    const dataType = pack.dataType;
    if (!["init", "core", "sample"].includes(dataType) || !pack.targetServer || pack.targetDatabase ||
        request?.authData?.principalType !== "human" || request.authData.tokenType !== "access") return undefined;
    const path = runId ? "/run/history/" + encodeURIComponent(runId) : "/" + dataType;
    if (this.isLocalActivationDataTarget(pack)) {
      const routeName = runId ? "import_importrunhistory_getimportrun" : "import_datareleases_catalogue" + dataType;
      const router = NODICS.getRouter?.(routeName, "import");
      const admission = SERVICE.DefaultRequestHandlerPipelineService;
      const security = SERVICE.DefaultBackofficeAdministrativeSecurityService;
      if (!router || router.moduleName !== "import" || !router.active || router.secured !== true || router.method !== "get" ||
          router.key !== (runId ? "/run/history/:runId" : path) || !security?.allowsRouteAction(request, router)) return undefined;
      const category = admission?.getApiExposureCategory(router);
      if (!category || !admission.isApiExposureEnabled(category, { requireAdmission: router.apiExposure?.requireAdmission === true })) return undefined;
      const actor = { tenant: this.getTenant(request), authData: request.authData };
      const response = runId
        ? await SERVICE.DefaultImportRunHistoryService.getImportRun({ ...actor, runId })
        : await SERVICE.DefaultDataReleaseService.getCatalogue({ ...actor, dataType });
      return response?.code === "SUC_IMP_00000" ? response.data : undefined;
    }
    const headers = request.httpRequest?.headers || {};
    const auth = Object.entries(headers).filter(([name]) => name.toLowerCase() === "authorization");
    const enterprise = request.authData.entCode;
    if (auth.length !== 1 || typeof auth[0][1] !== "string" || !/^Bearer [^\s]+$/i.test(auth[0][1]) ||
        typeof enterprise !== "string" || !enterprise || (request.tenant && request.authData.tenant !== request.tenant) ||
        (runId === "." || runId === "..")) return undefined;
    const owner = await this.resolveActivationDataRuntimeOwner(pack);
    const transport = SERVICE.DefaultModuleService;
    const response = await transport.fetch(transport.buildExternalRequest({
      uri: this.activationDataOwnerUrl(owner, path), methodName: "GET", secureTransport: { required: true },
      header: { Authorization: auth[0][1], "x-enterprise-code": enterprise }, followRedirects: false, maxAttempts: 1,
    }));
    return response?.code === "SUC_IMP_00000" ? response.data : undefined;
  },
  /** Builds an exact nImport URL from the selected runtime’s verified HTTPS endpoint. */
  activationDataOwnerUrl: function (owner, path) {
    const endpoint = new URL(owner.httpsEndpoint || owner.endpoint);
    if (endpoint.protocol !== "https:" || endpoint.username || endpoint.password || endpoint.search || endpoint.hash)
      throw new CLASSES.NodicsError("ERR_BOF_00000", "Activation requires a verified HTTPS owner");
    let pathParts = endpoint.pathname.split("/").filter(Boolean);
    let configured = CONFIG.get("servers") || {};
    let contextRoot =
      pathParts[0] ||
      (configured.options && configured.options.contextRoot) ||
      "nodics";
    return endpoint.origin + "/" + contextRoot + "/import/v0" + path;
  },
  /** Resolves the governed operation on the selected nImport receiver. */
  buildActivationDataReleaseUrl: function (owner, dataType, mode) {
    let suffix = mode === "preflight" ? "/validate" : "/install";
    return this.activationDataOwnerUrl(owner, "/" + dataType + suffix);
  },
  /** Calls the target runtime nImport route with an internal service token. */
  runRemoteActivationDataReleaseOperation: async function (
    mode,
    releaseRequest,
    pack,
    request,
  ) {
    let owner = await this.resolveActivationDataRuntimeOwner(pack);
    const { dataType, ...body } = releaseRequest;
    const uri = this.buildActivationDataReleaseUrl(owner, dataType, mode);
    const timeoutMs = CONFIG.get("backofficeFunctionalModuleActivationData")?.timeoutMs;
    if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 2147483647)
      throw new CLASSES.NodicsError("ERR_BOF_00000", "Activation timeout is invalid");
    let tenant = this.getTenant(request);
    if (
      SERVICE.DefaultInternalAuthenticationProviderService &&
      typeof SERVICE.DefaultInternalAuthenticationProviderService
        .refreshInternalAuthTokens === "function"
    ) {
      await SERVICE.DefaultInternalAuthenticationProviderService
        .refreshInternalAuthTokens(tenant);
    }
    let operatorAuthorization =
      request &&
      request.httpRequest &&
      request.httpRequest.headers &&
      (request.httpRequest.headers.authorization ||
        request.httpRequest.headers.Authorization);
    let token =
      typeof NODICS !== "undefined" &&
      NODICS.getInternalAuthToken &&
      NODICS.getInternalAuthToken(tenant);
    if (!operatorAuthorization && !token)
      throw new CLASSES.NodicsError(
        "ERR_AUTH_00003",
        "Internal activation data token is unavailable",
      );
    let authorization = operatorAuthorization || "Bearer " + token;
    let moduleService = SERVICE.DefaultModuleService;
    if (
      !moduleService ||
      typeof moduleService.buildExternalRequest !== "function" ||
      typeof moduleService.fetch !== "function"
    ) {
      throw new CLASSES.NodicsError(
        "ERR_BOF_00000",
        "Module transport is unavailable for activation data",
      );
    }
    let operationRequest = moduleService.buildExternalRequest({
      uri,
      secureTransport: { required: true },
      followRedirects: false,
      methodName: "POST",
      header: { Authorization: authorization },
      requestBody: body,
      timeoutMs,
      maxAttempts: 1,
      idempotencyKey:
        request &&
        (request.correlationId || (request.body && request.body.correlationId)),
    });
    return moduleService.fetch(operationRequest);
  },
  /** Records deactivation/deregistration data semantics without deleting imported data. */
  recordDataLeftIntact: async function (record, context, request) {
    let packages = this.getActivationDataPackages(
      record.functionalModule,
      record,
    );
    await Promise.all(
      packages.map((pack) =>
        this.upsertActivationReceipt(
          record,
          pack,
          "DATA_LEFT_INTACT",
          Object.assign({}, context, { request: request }),
          {
            executionMode:
              pack.required && pack.trigger === "ACTIVATION"
                ? "NIMPORT_RELEASE"
                : "USER_TRIGGERED",
            message:
              "Capability visibility changed; imported data was left intact for audit, rollback, or reactivation.",
          },
        ),
      ),
    );
    return true;
  },
  /** Registers one optional functional module for the project. */
  register: function (request) {
    return this.transition(request, "register");
  },
  /** Enables one registered functional module for Axis presentation. */
  activate: function (request) {
    return this.transition(request, "activate");
  },
  /** Applies business-facing module selection in one governed operation. */
  applyFunctionalModuleSelection: function (request) {
    return this.applySelection(request);
  },
  /** Disables one optional functional module without changing its runtime. */
  deactivate: function (request) {
    return this.transition(request, "deactivate");
  },
  /** Rolls back one optional functional module activation without deleting imported data. */
  rollback: function (request) {
    return this.transition(request, "rollback");
  },
  /** Removes one optional functional module from the governed project catalogue. */
  deregister: function (request) {
    return this.transition(request, "deregister");
  },
};
