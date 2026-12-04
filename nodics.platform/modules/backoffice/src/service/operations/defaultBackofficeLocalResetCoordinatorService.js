/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module backoffice/service/operations/DefaultBackofficeLocalResetCoordinatorService
 * @description Coordinates enrolled Local reset owners from the deployment graph and fresh leases.
 * @layer service
 * @owner backoffice
 * @override Preserve exact owner admission, whole-roster preflight and single-attempt dispatch.
 */
module.exports = {
  _executing: false,

  /** Completes the standard service initialization contract. */
  init: function () { return Promise.resolve(true); },

  /** Completes the standard service post-initialization contract. */
  postInit: function () { return Promise.resolve(true); },

  /** Returns Framework defaults plus intentional runtime overrides. */
  policy: function () { return CONFIG.get("backofficeReset") || {}; },

  /** Reads the selected environment, never a caller-supplied deployment name. */
  environment: function () { return NODICS.getSelectedEnvironmentName(); },

  /** Checks the independent coordinator gate against the actual Local deployment. */
  environmentAllowed: function () {
    const environment = this.environment();
    return CONFIG.get("environment")?.class === "LOCAL" && CONFIG.get("environment")?.code === environment &&
      [].concat(this.policy().environmentAllowlist || []).includes(environment);
  },

  /** Derives the complete expected roster from nConfig, independently of lease availability.
   * @returns {Promise<Object[]>} Exact enrolled placements and admitted nSystem policy digests.
   * @throws {Error} If the selected deployment graph or an eligible placement cannot be resolved.
   */
  expectedProviders: async function () {
    const path = require("node:path");
    const projectCode = NODICS.getEnvironmentName();
    const environmentCode = this.environment();
    const projectRoot = NODICS.getEnvironmentPath();
    const frameworkRoot = path.dirname(NODICS.getNodicsHome());
    const coordinator = NODICS.getServerName();
    const graph = SERVICE.DefaultDeploymentModuleOwnershipService.runtimeTopology();
    const projection = SERVICE.DefaultDeploymentConfigurationProjectionService;
    const reset = SERVICE.DefaultLocalResetProviderService;
    const placements = graph.filter(item => item.projectCode === projectCode && item.environmentCode === environmentCode);
    if (!placements.length) throw new CLASSES.NodicsError("ERR_BOF_00091", "Local reset deployment topology is unavailable");
    const providers = [];
    const keys = new Set();
    for (const placement of placements) {
      if (!placement.modules.includes("system") || placement.remoteModules.includes("system")) continue;
      const { serverCode, nodeCode, instanceCode, runtimeRole } = placement;
      const selected = await projection.readAsync({
        projectRoot, frameworkRoot, environment: environmentCode, server: serverCode, node: nodeCode, inheritEnvironment: true,
      });
      const owner = selected.ownershipEvidence;
      const properties = selected.properties;
      if (owner.projectCode !== projectCode || owner.environment !== environmentCode ||
          owner.server !== serverCode || (owner.node || null) !== nodeCode ||
          owner.runtimeRole?.code !== runtimeRole.code || owner.runtimeRole?.publication !== runtimeRole.publication) {
        throw new CLASSES.NodicsError("ERR_BOF_00091", "Local reset deployment topology has changed");
      }
      if (!owner.registrations.some(entry => entry.moduleName === "system" &&
          entry.ownershipScope === "runtimeLocal" && entry.clientCallable === true)) continue;
      const policy = reset.describePolicy(properties, environmentCode);
      if (!policy) continue;
      const key = JSON.stringify([serverCode, nodeCode]);
      if (!instanceCode || instanceCode !== properties.runtimeIdentity?.instanceCode || keys.has(key)) {
        throw new CLASSES.NodicsError("ERR_BOF_00091", "Local reset owner identity is unavailable or ambiguous");
      }
      keys.add(key);
      providers.push({
        projectCode, environmentCode, serverCode, nodeCode, instanceId: instanceCode,
        runtimeRole: runtimeRole.code, publication: runtimeRole.publication, policyDigest: policy.policyDigest,
      });
    }
    const limit = this.policy().maximumTargets;
    if (!Number.isSafeInteger(limit) || limit < 1 || providers.length > limit) {
      throw new CLASSES.NodicsError("ERR_BOF_00090", "Local reset target boundary exceeded");
    }
    // The coordinator can own Profile and state used for peer authorization. Keep it last.
    return providers.sort((left, right) =>
      Number(left.serverCode === coordinator) - Number(right.serverCode === coordinator) ||
      left.serverCode.localeCompare(right.serverCode) || (left.nodeCode || "").localeCompare(right.nodeCode || ""));
  },

  /** Matches every expected participant with one admitted, current lease.
   * @param {Object[]} expected Selected canonical placements.
   * @returns {Promise<Object[]>} Exact targets with private transport pins.
   * @throws {Error} For an absent, foreign, ambiguous or changed participant.
   */
  resolveProviders: async function (expected) {
    if (!expected.length) {
      throw new CLASSES.NodicsError("ERR_BOF_00091", "No eligible Local reset providers are selected");
    }
    const { projectCode, environmentCode } = expected[0];
    const leases = await SERVICE.DefaultBackofficeRegistryService.localResetLeases({ projectCode, environmentCode });
    const selected = new Set();
    const providers = expected.map(target => {
      const matches = leases.filter(lease =>
        lease.server === target.serverCode && (lease.node || null) === target.nodeCode);
      const owner = matches[0];
      if (matches.length !== 1 || owner.instanceId !== target.instanceId ||
          owner.runtimeRole?.code !== target.runtimeRole || owner.runtimeRole?.publication !== target.publication ||
          owner.localReset?.policyDigest !== target.policyDigest) {
        throw new CLASSES.NodicsError("ERR_BOF_00091", "Local reset owner is missing or changed: " + this.label(target));
      }
      selected.add(owner);
      return { target, owner };
    });
    if (leases.some(lease => lease.localReset && !selected.has(lease))) {
      throw new CLASSES.NodicsError("ERR_BOF_00091", "Unselected Local reset owner advertised eligibility");
    }
    return providers;
  },

  /** Formats a scope label for a human receipt without emitting an endpoint or storage identifier. */
  label: function (target) { return [target.serverCode, target.nodeCode].filter(Boolean).join("/"); },

  /** Obtains the coordinator's authenticated service credential for this tenant. */
  providerToken: async function (tenant) {
    await SERVICE.DefaultInternalAuthenticationProviderService?.refreshInternalAuthTokens();
    const token = NODICS.getInternalAuthToken(tenant);
    if (!token) throw new CLASSES.NodicsError("ERR_BOF_00097", "Local reset service authentication is unavailable");
    return token;
  },

  /** Sends a single request to the exact authenticated lease using the existing module transport.
   * @param {Object} provider Pinned target, owner and optional execution digest.
   * @param {Object} request Authenticated human operation context.
   * @param {string} token Independently issued service token for the tenant.
   * @param {boolean} execute True only after the complete target roster passed preflight.
   * @returns {Promise<Object>} Exact nSystem response.
   */
  invokeProvider: async function (provider, request, token, execute) {
    const transport = SERVICE.DefaultModuleService;
    const { target } = provider;
    const targetAuthority = { environment: target.environmentCode, server: target.serverCode, publication: target.publication };
    if (target.nodeCode) targetAuthority.node = target.nodeCode;
    const options = {
      moduleName: "system", methodName: "POST", targetAuthority,
      apiName: execute ? "/operations/local-reset" : "/operations/local-reset/preflight",
      timeoutMs: this.policy().providerTimeoutMs, maxAttempts: 1, followRedirects: false,
      requestBody: {
        target, confirmation: this.policy().confirmation, resetScope: "LOCAL_ACCEPTANCE",
        reason: request.localReset.reason, correlationId: request.correlationId,
        ...(execute ? { executionDigest: provider.executionDigest } : {}),
      },
    };
    const header = { Authorization: "Bearer " + token };
    const response = await transport.fetch(transport.buildRuntimeRegistryRequest(options, provider.owner, header));
    return response?.result;
  },

  /** Projects readiness from the selected roster and lease attestations without inspecting tenant data.
   * @returns {Promise<Object>} Disabled, missing-provider or ready status for Axis.
   */
  status: async function () {
    const enabled = this.policy().enabled === true;
    const environmentAllowed = this.environmentAllowed();
    const base = { enabled, destructive: true, apiOnly: true, environmentAllowed, providerCount: 0, ready: false };
    if (!enabled || !environmentAllowed) {
      return { ...base, reason: enabled ? "ENVIRONMENT_NOT_ALLOWED" : "LOCAL_RESET_DISABLED" };
    }
    let expected;
    try {
      expected = await this.expectedProviders();
      await this.resolveProviders(expected);
      return { ...base, providerCount: expected.length, ready: true };
    } catch (_) {
      return { ...base, providerCount: expected?.length || 0, reason: "RESET_PROVIDERS_MISSING" };
    }
  },

  /** Preflights all placements and coalesces only independently proven replicas of the same owner.
   * @param {Object[]} providers Exact transport pins in dispatch order.
   * @param {Object} request Authenticated reset request.
   * @param {string} token Authenticated tenant-scoped service token.
   * @returns {Promise<Object[]>} One selected endpoint per verified reset scope.
   */
  preflight: async function (providers, request, token) {
    const scopes = new Map();
    for (const provider of providers) {
      let proof;
      try {
        proof = await this.invokeProvider(provider, request, token, false);
      } catch (_) {
        throw new CLASSES.NodicsError("ERR_BOF_00091", "Local reset preflight failed: " + this.label(provider.target));
      }
      if (!/^[a-f0-9]{64}$/.test(proof?.scopeDigest || "") ||
          !/^[a-f0-9]{64}$/.test(proof?.executionDigest || "")) {
        throw new CLASSES.NodicsError("ERR_BOF_00091", "Local reset preflight is unavailable: " + this.label(provider.target));
      }
      const selector = JSON.stringify([provider.target.serverCode, provider.target.publication]);
      const host = new URL(provider.owner.endpoint).hostname;
      const prior = scopes.get(selector);
      if (prior && (prior.scopeDigest !== proof.scopeDigest || prior.host !== host)) {
        throw new CLASSES.NodicsError("ERR_BOF_00091", "Local reset replica scope is ambiguous: " + this.label(provider.target));
      }
      if (!prior) scopes.set(selector, { ...provider, ...proof, host });
    }
    return [...scopes.values()];
  },

  /** Records a bounded outcome for one participant through the existing BackOffice audit owner. */
  audit: function (request, target, outcome, reasonCode) {
    return SERVICE.DefaultBackofficeRegistryService.audit({
      ...SERVICE.DefaultBackofficeAdministrativeSecurityService.getAuditContext(request),
      eventType: "backoffice.localReset", operation: "localReset", outcome, reasonCode,
      moduleName: "system", instanceId: target.instanceId,
    });
  },

  /** Runs a human-approved Local reset after the entire roster has passed preflight.
   * @param {Object} request Authenticated operator context and confirmation.
   * @returns {Promise<Object>} Exact acknowledged reset scopes.
   * @throws {Error} For failed admission or an incomplete operation, with bounded reconciliation evidence.
   */
  execute: async function (request) {
    const policy = this.policy();
    const input = request.localReset || request;
    if (policy.enabled !== true) throw new CLASSES.NodicsError("ERR_BOF_00092", "Local reset is disabled");
    if (!this.environmentAllowed()) throw new CLASSES.NodicsError("ERR_BOF_00096", "Local reset is not allowed in this environment");
    const auth = request.authData || {};
    const principal = auth.principalId || auth.loginId || auth.code;
    if (!principal || auth.tokenType !== "access" || auth.principalType === "service" ||
        auth.serviceId || !request.tenant || auth.tenant !== request.tenant) {
      throw new CLASSES.NodicsError("ERR_BOF_00093", "Local reset requires a human administrator");
    }
    if (input.confirmation !== policy.confirmation || typeof input.reason !== "string" ||
        input.reason.trim().length < 8 || input.reason.length > 1000) {
      throw new CLASSES.NodicsError("ERR_BOF_00094", "Local reset confirmation and reason are required");
    }
    if (this._executing) throw new CLASSES.NodicsError("ERR_BOF_00091", "A Local reset is already in progress");
    this._executing = true;
    try {
      const operation = { ...request, localReset: { reason: input.reason } };
      const expected = await this.expectedProviders();
      const original = await this.resolveProviders(expected);
      const token = await this.providerToken(request.tenant);
      const providers = await this.preflight(original, operation, token);
      const results = [];
      for (const provider of providers) {
        try {
          // Re-read all selected leases before every dispatch. A lease change must stop the operation.
          const current = await this.resolveProviders(expected);
          if (current.some((candidate, index) => candidate.owner.endpoint !== original[index].owner.endpoint)) {
            throw new CLASSES.NodicsError("ERR_BOF_00091", "Local reset owner endpoint has changed");
          }
          await this.audit(request, provider.target, "started", "PROVIDER_DISPATCH");
          const result = await this.invokeProvider(provider, operation, token, true);
          if (result?.acknowledged !== true || result.executionDigest !== provider.executionDigest) {
            throw new CLASSES.NodicsError("ERR_BOF_00095", "Local reset provider did not acknowledge completion");
          }
          results.push({ provider: this.label(provider.target), acknowledged: true });
          await this.audit(request, provider.target, "acknowledged", "PROVIDER_ACKNOWLEDGED");
        } catch (_) {
          const unresolved = providers.slice(results.length).map(item => this.label(item.target));
          await this.audit(request, provider.target, "unresolved", "RECONCILIATION_REQUIRED").catch(() => false);
          const error = new CLASSES.NodicsError("ERR_BOF_00095", "Local reset requires reconciliation");
          const evidence = { acknowledged: results.map(item => item.provider), unresolved, correlationId: request.correlationId };
          if (typeof error.addContext === "function") error.addContext({ localReset: evidence });
          else error.metadata = { localReset: evidence };
          throw error;
        }
      }
      return { acknowledged: true, providerCount: results.length, providers: results, requestedBy: principal,
        correlationId: request.correlationId };
    } finally {
      this._executing = false;
    }
  },
};
