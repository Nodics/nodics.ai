/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nSystem/service/operations/DefaultLocalResetProviderService
 * @description Executes a bounded, owner-configured Local reset exclusively through generated Nodics services.
 * @layer service
 * @owner system
 * @override Extend declared owner contributions and preflight model bindings without weakening exact runtime or tenant admission.
 */
const merge = require("lodash/merge");
const { createHash } = require("node:crypto");

const resetDefaults = require("../../../config/properties").dataResetProvider;

module.exports = {
  _authority: null,
  _executing: false,
  /** Executes the documented bounded module operation. */
  init: function () {
    this._authority = Object.freeze({ capability: "LOCAL_RESET_PROVIDER" });
    return Promise.resolve(true);
  },
  /** Executes the documented bounded module operation. */
  postInit: function () {
    return Promise.resolve(true);
  },
  /** Executes the documented bounded module operation. */
  policy: function () {
    return this.resolvePolicy(CONFIG.get("dataResetProvider") || {}, CONFIG.get("runtimeRole") || {});
  },

  /** Resolves selected owner inventories from explicit configuration, including for peer projections.
   * @param {Object} rawPolicy Layered nSystem configuration.
   * @param {Object} role Exact runtime role.
   * @returns {Object} Effective Local reset policy.
   * @throws {Error} For an invalid selected inventory.
   */
  resolvePolicy: function (rawPolicy, role) {
    const policy = this.applyRuntimeProfile(rawPolicy, role);
    if (policy.modules === undefined) return policy;
    const selected = this.booleanMap(policy.modules, "modules");
    const contributions = policy.contributions || {};
    const names = new Set([].concat(policy.serviceNames || []));
    for (const [moduleName, enabled] of Object.entries(selected)) {
      if (!enabled) continue;
      const contribution = contributions[moduleName];
      if (!contribution || typeof contribution !== "object" || Array.isArray(contribution)) {
        throw new CLASSES.NodicsError("ERR_SYS_00123", "Local reset module inventory is unavailable: " + moduleName);
      }
      for (const [name, included] of Object.entries(this.booleanMap(contribution.serviceNames, "contribution serviceNames"))) {
        if (included) names.add(name);
      }
    }
    for (const [name, enabled] of Object.entries(this.booleanMap(policy.serviceOverrides || {}, "serviceOverrides"))) {
      if (enabled) names.add(name); else names.delete(name);
    }
    return { ...policy, serviceNames: [...names].sort() };
  },
  /** Applies the selected runtime role's reset inventory without moving inventories into server properties. */
  applyRuntimeProfile: function (policy, role = CONFIG.get("runtimeRole") || {}) {
    const profiles = policy.profiles || {};
    const profile = role.code && profiles[role.code] ? profiles[role.code] : {};
    const resolved = merge({}, policy, profile);
    delete resolved.profiles;
    return resolved;
  },
  /** Validates keyed contribution selection without inferring additional reset targets. */
  booleanMap: function (value, label) {
    if (!value || typeof value !== "object" || Array.isArray(value) ||
        ![Object.prototype, null].includes(Object.getPrototypeOf(value)) ||
        Object.entries(value).some(([key, enabled]) => (!/^[A-Za-z][A-Za-z0-9._-]*$/.test(key) || ["__proto__", "constructor", "prototype"].includes(key)) || typeof enabled !== "boolean")) {
      throw new CLASSES.NodicsError("ERR_SYS_00123", "Local reset " + label + " must be a keyed boolean object");
    }
    return value;
  },
  /** Executes the documented bounded module operation. */
  environment: function () {
    return NODICS.getSelectedEnvironmentName
      ? NODICS.getSelectedEnvironmentName()
      : NODICS.getEnvironmentName();
  },
  /** Applies the same environment and exact role gates to discovery, registration and execution.
   * @param {Object} policy Effective nSystem reset policy.
   * @param {string} environment Canonical selected environment.
   * @param {Object} role Exact runtime role.
   * @param {string} environmentClass Selected nConfig deployment class.
   * @returns {boolean} Whether the policy deliberately participates.
   */
  admitted: function (policy, environment, role, environmentClass) {
    const admittedEnvironment = policy.environmentAllowlist == null
      ? environmentClass === "LOCAL"
      : [].concat(policy.environmentAllowlist).includes(environment);
    return typeof environment === "string" && !!environment && policy.enabled === true && admittedEnvironment &&
      (policy.enabledRuntimeRoles === undefined ||
        (Array.isArray(policy.enabledRuntimeRoles) && policy.enabledRuntimeRoles.includes(role?.code)));
  },

  /** Uses the owner's ceiling for omitted detached inputs and rejects malformed deployment limits. */
  inventoryLimit: function (policy, field) {
    const value = policy[field] === undefined ? resetDefaults[field] : policy[field];
    if (!Number.isSafeInteger(value) || value < 1)
      throw new CLASSES.NodicsError("ERR_SYS_00123", "Local reset inventory limit is invalid: " + field);
    return value;
  },

  /** Validates the fully resolved inventory before it can be advertised or used.
   * @param {Object} policy Effective nSystem reset policy.
   * @returns {Object} Service and required service names.
   * @throws {Error} If names, limits or required membership are invalid.
   */
  modelInventory: function (policy) {
    const names = [].concat(policy.serviceNames || []);
    const requiredServiceNames = [].concat(policy.requiredServiceNames || []);
    if (!names.length || names.length > this.inventoryLimit(policy, "maximumServices") ||
        new Set(names).size !== names.length || requiredServiceNames.some(name => !names.includes(name))) {
      throw new CLASSES.NodicsError("ERR_SYS_00123", "Local reset provider service boundary is invalid");
    }
    return { names, requiredServiceNames };
  },

  /** Describes the reset policy from one exact local system placement without inspecting live data.
   * @param {Object} properties Canonically resolved configuration for the placement.
   * @param {string} environment Canonical selected environment.
   * @returns {Object|undefined} Policy digest and exact effective inventory if admitted.
   * @throws {Error} If an admitted policy has unresolved inventories.
   */
  describePolicy: function (properties, environment) {
    if (properties.environment?.class !== "LOCAL" || properties.environment?.code !== environment) return undefined;
    const role = properties.runtimeRole || {};
    const policy = this.resolvePolicy(properties.dataResetProvider || {}, role);
    if (!this.admitted(policy, environment, role, properties.environment.class)) return undefined;
    if (!role.code || !["STAGED", "ONLINE", "OPERATIONAL"].includes(role.publication) ||
        typeof policy.confirmation !== "string" || !policy.confirmation) {
      throw new CLASSES.NodicsError("ERR_SYS_00123", "Local reset provider placement or confirmation is invalid");
    }
    const { names, requiredServiceNames } = this.modelInventory(policy);
    if (names.some(name => !/^Default[A-Z][A-Za-z0-9]{1,127}Service$/.test(name))) {
      throw new CLASSES.NodicsError("ERR_SYS_00123", "Local reset provider service boundary is invalid");
    }
    const indexes = this.searchInventory(policy);
    const material = [names, [...requiredServiceNames].sort(), indexes, policy.allowMissingModelServices === true, policy.confirmation];
    return { policyDigest: createHash("sha256").update(JSON.stringify(material)).digest("hex"),
      names, requiredServiceNames, indexes };
  },

  /** Projects the local callable system owner's bounded reset attestation for its authenticated lease.
   * @returns {Object|undefined} An exact policy digest for an admitted provider.
   * @throws {Error} If the selected reset inventory is invalid.
   */
  registrationEvidence: function () {
    const properties = {
      environment: CONFIG.get("environment"),
      runtimeRole: CONFIG.get("runtimeRole"),
      dataResetProvider: CONFIG.get("dataResetProvider"),
    };
    const description = this.describePolicy(properties, this.environment());
    return description ? { policyDigest: description.policyDigest } : undefined;
  },

  /** Validates trusted operation inputs and resolves each allowed model service.
   * @param {Object} request Authenticated service request.
   * @param {Object} [policy] Policy resolved at the start of the operation.
   * @returns {Object[]} Exact usable and allowed-absent model services.
   * @throws {Error} For denied authority, confirmation or inventory.
   */
  validate: function (request, policy = this.policy()) {
    if (!this.admitted(policy, this.environment(), CONFIG.get("runtimeRole"), CONFIG.get("environment")?.class)) {
      throw new CLASSES.NodicsError("ERR_SYS_00120", "Local reset provider is disabled");
    }
    if (!request.authData || request.authData.tokenType !== "service") {
      throw new CLASSES.NodicsError(
        "ERR_SYS_00121",
        "Local reset provider requires a service token",
      );
    }
    if (
      request.confirmation !== policy.confirmation ||
      request.resetScope !== "LOCAL_ACCEPTANCE"
    ) {
      throw new CLASSES.NodicsError(
        "ERR_SYS_00122",
        "Local reset provider confirmation is invalid",
      );
    }
    const { names, requiredServiceNames } = this.modelInventory(policy);
    return names.map((name) => {
      if (!/^Default[A-Z][A-Za-z0-9]{1,127}Service$/.test(name)) {
        throw new CLASSES.NodicsError(
          "ERR_SYS_00124",
          "Configured Local reset service is unavailable: " + name,
        );
      }
      if (!SERVICE[name] || typeof SERVICE[name].remove !== "function") {
        if (
          policy.allowMissingModelServices === true &&
          !requiredServiceNames.includes(name)
        ) {
          return { name: name, service: null, unavailable: true };
        }
        throw new CLASSES.NodicsError(
          "ERR_SYS_00124",
          "Configured Local reset service is unavailable: " + name,
        );
      }
      return { name: name, service: SERVICE[name] };
    });
  },
  /** Executes the documented bounded module operation. */
  authorizes: function (request) {
    return (
      Boolean(this._authority) &&
      request.localResetAuthority === this._authority
    );
  },
  /** Executes the documented bounded module operation. */
  isMissingModelRegistryError: function (error) {
    if (
      error &&
      (error.localResetMissingModel === true ||
        error.code === "LOCAL_RESET_MODEL_REGISTRY_MISSING")
    ) {
      return true;
    }
    let stack = String((error && error.stack) || "");
    let normalizedStack = stack.toLowerCase();
    let message = String((error && error.message) || "");
    return (
      (stack.includes("getModels") &&
        (message.includes("reading 'models'") ||
          message.includes('reading "models"'))) ||
      (normalizedStack.includes("modelsremoveinitializerservice") &&
        (message.includes("reading 'schemaName'") ||
          message.includes('reading "schemaName"')))
    );
  },
  /** Validates and returns the exact logical search inventory without opening a connection.
   * @param {Object} policy Effective nSystem reset policy.
   * @returns {Object[]} Distinct logical index selectors.
   * @throws {Error} For malformed, excessive or repeated selectors.
   */
  searchInventory: function (policy) {
    const definitions = policy.searchIndexes || [];
    if (!Array.isArray(definitions) || definitions.length > this.inventoryLimit(policy, "maximumSearchIndexes")) {
      throw new CLASSES.NodicsError("ERR_SYS_00123", "Local reset search boundary is invalid");
    }
    const seen = new Set();
    return definitions.map((target) => {
      if (!target || !/^[a-zA-Z][a-zA-Z0-9]*$/.test(target.moduleName) ||
          !/^[a-zA-Z][a-zA-Z0-9]*$/.test(target.indexName)) {
        throw new CLASSES.NodicsError("ERR_SYS_00123", "Local reset search target is invalid");
      }
      const key = target.moduleName + ":" + target.indexName;
      if (seen.has(key)) throw new CLASSES.NodicsError("ERR_SYS_00123", "Duplicate Local reset search target");
      seen.add(key);
      return { moduleName: target.moduleName, indexName: target.indexName };
    });
  },

  /** Resolves only statically configured search models for the authenticated tenant.
   * @param {Object} request Authenticated operation request.
   * @param {Object} [policy] Effective nSystem reset policy.
   * @returns {Object[]} Bound search models for the requested tenant.
   */
  searchTargets: function (request, policy = this.policy()) {
    if (!request.tenant) {
      throw new CLASSES.NodicsError("ERR_SYS_00123", "Local reset search boundary is invalid");
    }
    return this.searchInventory(policy).map((target) => {
      const key = target.moduleName + ":" + target.indexName;
      const model =
        NODICS.getSearchModel &&
        NODICS.getSearchModel(
          target.moduleName,
          request.tenant,
          target.indexName,
        );
      if (
        !model ||
        typeof model.doRemoveByQuery !== "function" ||
        typeof model.doRefresh !== "function" || typeof model.indexOperationConfirmed !== "function" ||
        typeof UTILS === "undefined" || typeof UTILS.searchIndexOperationConfirmed !== "function" ||
        !SERVICE.DefaultPipelineService ||
        typeof SERVICE.DefaultPipelineService.start !== "function" ||
        !SERVICE.DefaultCacheService ||
        typeof SERVICE.DefaultCacheService.invalidateResource !== "function"
      ) {
        throw new CLASSES.NodicsError(
          "ERR_SYS_00124",
          "Configured Local reset search target is unavailable: " + key,
        );
      }
      return {
        moduleName: target.moduleName,
        indexName: target.indexName,
        model,
      };
    });
  },
  /** Verifies the caller and the exact selected destination against this runtime.
   * @param {Object} request Transport-authenticated reset request with canonical placement pins.
   * @returns {Object} Local target and effective policy evidence.
   * @throws {Error} For foreign, mismatched or denied tenant, runtime and policy.
   */
  admitTarget: function (request) {
    const auth = SERVICE.DefaultServiceTokenService.requireRuntimePrincipal(request, "system");
    const current = {
      projectCode: NODICS.getEnvironmentName(),
      environmentCode: this.environment(),
      serverCode: NODICS.getServerName(),
      nodeCode: NODICS.getNodeName() || null,
      instanceId: SERVICE.DefaultModuleRegistrationAgentService.getInstanceId(),
      publication: CONFIG.get("runtimeRole")?.publication,
      runtimeRole: CONFIG.get("runtimeRole")?.code,
    };
    const evidence = this.registrationEvidence();
    const target = request.target;
    if (!evidence || SERVICE.DefaultModuleService.isLocalModuleActive("system") !== true ||
        !target || Object.keys(current).some(key => (key !== "nodeCode" && !current[key]) || target[key] !== current[key]) ||
        target.policyDigest !== evidence.policyDigest ||
        auth.runtimeScope.projectCode !== current.projectCode || auth.runtimeScope.environmentCode !== current.environmentCode ||
        !NODICS.getActiveTenants().includes(request.tenant)) {
      throw new CLASSES.NodicsError("ERR_SYS_00124", "Local reset target or tenant scope has changed");
    }
    return { ...current, policyDigest: evidence.policyDigest };
  },

  /** Resolves a model's exact admitted tenant storage using the existing database owner.
   * @param {Object} model Loaded generated database model.
   * @param {string} tenant Authenticated tenant.
   * @returns {Object} Non-secret collection, channel and database scope.
   * @throws {Error} If the effective connection no longer matches the acquired model.
   */
  modelStorage: function (model, tenant) {
    const owner = SERVICE.DefaultDatabaseConfigurationService;
    const channel = NODICS.getActiveChannel();
    const configuration = owner.getDatabaseConfiguration(model.moduleName, tenant);
    const database = owner.getAdmittedTenantDatabase(model.moduleName, tenant, configuration)?.[channel];
    if (!database?.getConnection() || model.dataBase !== database || model.tenant !== tenant ||
        model.channel !== channel || !model.modelName || typeof model.removeItems !== "function") {
      throw new CLASSES.NodicsError("ERR_SYS_00124", "Local reset model storage is unavailable");
    }
    const handler = configuration.options.connectionHandler;
    return {
      moduleName: model.moduleName, modelName: model.modelName, channel,
      databaseName: configuration[channel].databaseName,
      endpoint: owner.getTenantEndpointFingerprint(handler, configuration[channel]),
    };
  },

  /** Preflights the exact required models and physical search bindings without removing records.
   * @param {Object} request Authenticated request for an exact placement.
   * @returns {Promise<Object>} Logical and per-instance scope fingerprints.
   * @throws {Error} If identity, required service, approved index or storage admission fails.
   */
  preflight: async function (request) {
    const current = this.admitTarget(request);
    const policy = this.policy();
    const providers = this.validate(request, policy);
    const searchTargets = this.searchTargets(request, policy);
    const indexes = [];
    for (const target of searchTargets) {
      const engine = target.model.searchEngine;
      const adapter = SERVICE[engine?.getOptions()?.connectionHandler];
      if (!adapter || typeof adapter.inspectLocalResetIndex !== "function") {
        throw new CLASSES.NodicsError("ERR_SYS_00124", "Local reset search index proof is unavailable");
      }
      try {
        const index = await adapter.inspectLocalResetIndex(target.model);
        indexes.push([target.moduleName, target.indexName, index]);
      } catch (_) {
        throw new CLASSES.NodicsError("ERR_SYS_00124", "Local reset search index is unavailable");
      }
    }
    this.admitTarget(request);
    if (searchTargets.some(target => NODICS.getSearchModel(target.moduleName, request.tenant, target.indexName) !== target.model)) {
      throw new CLASSES.NodicsError("ERR_SYS_00124", "Local reset search model has changed");
    }
    const required = new Set([].concat(policy.requiredServiceNames || []));
    const models = providers.map(({ name, service }) => {
      if (service && typeof service.getLocalResetModel !== "function") {
        throw new CLASSES.NodicsError("ERR_SYS_00124", "Local reset model proof is unavailable: " + name);
      }
      const model = service?.getLocalResetModel(request.tenant);
      if (!model && (policy.allowMissingModelServices !== true || required.has(name))) {
        throw new CLASSES.NodicsError("ERR_SYS_00124", "Required Local reset model is unavailable: " + name);
      }
      return [name, model ? this.modelStorage(model, request.tenant) : null];
    });
    const scopeDigest = createHash("sha256").update(JSON.stringify([
      current.projectCode, current.environmentCode, current.serverCode, current.publication, current.runtimeRole,
      request.tenant, current.policyDigest, models, indexes,
    ])).digest("hex");
    const executionDigest = createHash("sha256").update(JSON.stringify([
      scopeDigest, current.nodeCode, current.instanceId,
    ])).digest("hex");
    return { scopeDigest, executionDigest };
  },

  /** Rechecks the exact admitted scope against its preflight immediately before mutation.
   * @param {Object} request Authenticated request and the previously checked execution digest.
   * @returns {Promise<Object>} Exact provider acknowledgement.
   * @throws {Error} For drift or failed/uncertain mutation.
   */
  executeTarget: async function (request) {
    if (this._executing) throw new CLASSES.NodicsError("ERR_SYS_00124", "A Local reset is already running on this owner");
    this._executing = true;
    try {
      const assessment = await this.preflight(request);
      if (request.executionDigest !== assessment.executionDigest) {
        throw new CLASSES.NodicsError("ERR_SYS_00124", "Local reset preflight scope has changed");
      }
      const result = await this.reset(request);
      return { ...result, executionDigest: assessment.executionDigest };
    } finally {
      this._executing = false;
    }
  },

  /** Accepts an affirmative custom remove or the original generated Database deletion with provider evidence. */
  confirmsModelRemoval: function (response) {
    if (response === true) return true;
    const successful = value => value && typeof value === "object" && !Array.isArray(value) &&
      !value.error && value.failed !== true && value.success !== false && value.acknowledged !== false &&
      (value.ok === undefined || value.ok === 1) &&
      !value.writeConcernError && ["errors", "writeErrors", "writeConcernErrors"].every(key =>
        value[key] === undefined || (Array.isArray(value[key]) && value[key].length === 0));
    if (!successful(response) || Object.hasOwn(response, "data")) return false;
    if (response.code === undefined && !Object.hasOwn(response, "result")) {
      if (response.acknowledged !== true) return false;
      const count = response.deletedCount ?? response.n;
      return count === undefined || (Number.isSafeInteger(count) && count >= 0 && (response.n === undefined || response.n === count));
    }
    const result = response.result;
    if (response.code !== "SUC_DEL_00000" || !successful(result) || result.code !== undefined ||
        Object.hasOwn(result, "result") || Object.hasOwn(result, "data")) return false;
    const count = result.deletedCount ?? result.n;
    return Number.isSafeInteger(count) && count >= 0 && (result.n === undefined || result.n === count) &&
      (result.acknowledged === true || result.ok === 1);
  },

  /** Clears tenant-scoped projections through nSearch and invalidates its read cache. */
  resetSearch: async function (request, targets) {
    for (const target of targets) {
      const input = {
        tenant: request.tenant,
        authData: request.authData,
        correlationId: request.correlationId,
        moduleName: target.moduleName,
        indexName: target.indexName,
        searchModel: target.model,
        query: { tenant: request.tenant },
      };
      const result = await SERVICE.DefaultPipelineService.start(
        "doRemoveModelsByQueryInitializerPipeline",
        input,
        {},
      );
      if (!UTILS.searchIndexOperationConfirmed(input, result, "removeByQuery")) {
        throw new CLASSES.NodicsError("ERR_SYS_00125", "Local reset search removal requires reconciliation");
      }
      const refreshed = await SERVICE.DefaultPipelineService.start(
        "doRefreshIndexInitializerPipeline", { ...input }, {},
      );
      if (!UTILS.searchIndexOperationConfirmed(input, refreshed, "refresh")) {
        throw new CLASSES.NodicsError("ERR_SYS_00125", "Local reset search refresh requires reconciliation");
      }
      await SERVICE.DefaultCacheService.invalidateResource({
        tenant: request.tenant,
        authData: request.authData,
        moduleName: target.moduleName,
        cacheType: "search",
        resourceName: target.indexName,
      });
    }
  },
  /** Executes the documented bounded module operation. */
  reset: async function (request) {
    const policy = this.policy();
    const providers = this.validate(request, policy);
    const searchTargets = this.searchTargets(request, policy);
    let removed = [];
    let skipped = [];
    for (let provider of providers) {
      if (provider.unavailable === true) {
        skipped.push({ service: provider.name, reason: "SERVICE_UNAVAILABLE" });
        continue;
      }
      try {
        let response = await provider.service.remove({
          tenant: request.tenant,
          authData: request.authData,
          correlationId: request.correlationId,
          query: { _id: { $ne: null } },
          options: { recursive: false },
          localResetAuthority: this._authority,
        });
        if (!this.confirmsModelRemoval(response)) {
          throw new CLASSES.NodicsError("ERR_SYS_00125", "Local reset model acknowledgement is unavailable");
        }
        removed.push({ service: provider.name });
      } catch (error) {
        if (!this.isMissingModelRegistryError(error)) throw error;
        skipped.push({
          service: provider.name,
          reason: "MODEL_REGISTRY_MISSING",
        });
      }
    }
    const requiredServiceNames = [].concat(policy.requiredServiceNames || []);
    const blockedSkips =
      policy.allowMissingModelServices === true
        ? skipped.filter((item) => requiredServiceNames.includes(item.service))
        : skipped;
    if (blockedSkips.length > 0) {
      throw new CLASSES.NodicsError(
        "ERR_SYS_00125",
        "Local reset did not clear every configured service: " +
          blockedSkips.map((item) => item.service).join(", "),
      );
    }
    await this.resetSearch(request, searchTargets);
    return {
      acknowledged: true,
      searchIndexes: searchTargets.map((target) => ({
        moduleName: target.moduleName,
        indexName: target.indexName,
      })),
      serviceCount: removed.length,
      services: removed.map((item) => item.service),
      skippedServiceCount: skipped.length,
      skippedServices: skipped.map((item) => item.service),
      correlationId: request.correlationId,
    };
  },
};
