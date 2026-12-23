/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const requestPromise = require("node-fetch");
const _ = require("lodash");
const http = require("http");
const https = require("https");

/**
 * @module service/module/DefaultModuleService
 * @description Builds and executes internal module-to-module and external HTTP
 * requests for Nodics. It normalizes authentication, API key, and enterprise
 * headers to the modern standard while preserving legacy header compatibility.
 * @layer service
 * @owner nService
 * @override Project modules may override this service to customize service
 * discovery, header policy, timeout handling, or fetch implementation while
 * preserving `buildRequest`, `buildExternalRequest`, and `fetch` contracts.
 *
 * @property {Object} SERVICE.DefaultRouterService Resolves module API URLs.
 * @property {Object} CLASSES.NodicsError Enriches remote-call errors with request context.
 */
module.exports = {
  /**
   * Reads the owner's explicit opt-in to the loopback HTTP exception.
   * @param {Object} [policy] Transport policy selected by the calling owner.
   * @returns {boolean} Whether the policy explicitly opts in.
   */
  permitsLoopbackHttp: function (policy) {
    return (
      policy != null &&
      Object.hasOwn(policy, "allowInsecureLoopback") &&
      policy.allowInsecureLoopback === true
    );
  },

  /**
   * Determines whether endpoint resolution must select verified HTTPS.
   * @param {Object} [policy] Transport policy selected by the calling owner.
   * @returns {boolean} Whether the call requires an HTTPS endpoint.
   */
  requiresHttps: function (policy) {
    return policy?.required === true && !this.permitsLoopbackHttp(policy);
  },

  /** Requires verified HTTPS for owner-selected sensitive calls, with an explicit exact-loopback HTTP exception only. @param {Object} requestUrl Existing resolved module transport request. @returns {void} Rejects before fetching or logging credentials. */
  assertSecureTransport: function (requestUrl) {
    const policy = requestUrl.secureTransport;
    if (policy === undefined) return;
    if (
      !policy ||
      !Object.hasOwn(policy, "required") ||
      Object.keys(policy).some(key => key !== "required" && key !== "allowInsecureLoopback") ||
      policy.required !== true ||
      (Object.hasOwn(policy, "allowInsecureLoopback") && typeof policy.allowInsecureLoopback !== "boolean")
    )
      throw new CLASSES.NodicsError("ERR_AUTH_00001");
    const target = new URL(requestUrl.uri);
    if (
      target.username ||
      target.password ||
      target.search ||
      target.hash ||
      requestUrl.followRedirects !== false
    )
      throw new CLASSES.NodicsError("ERR_AUTH_00001");
    if (
      target.protocol === "https:" &&
      process.env.NODE_TLS_REJECT_UNAUTHORIZED !== "0" &&
      requestUrl.rejectUnauthorized !== false
    )
      return;
    if (
      target.protocol === "http:" &&
      this.permitsLoopbackHttp(policy) &&
      ["localhost", "127.0.0.1", "[::1]"].includes(target.hostname)
    )
      return;
    throw new CLASSES.NodicsError("ERR_AUTH_00001");
  },
  _agents: null,
  _circuits: null,
  _diagnostics: null,
  /** Last authenticated transport outcome for each resolved receiver. No request, token, URL or body is retained. */
  recordPeerOutcome: function (request, outcome) {
    const target = request?.nodicsContext;
    if (![target?.instanceId, target?.moduleName].every(value => typeof value === "string" && /^[a-zA-Z0-9_.:-]{1,160}$/.test(value)) ||
        !request.uri?.startsWith("https://") ||
        request.rejectUnauthorized === false || !["runtime-registry", "remote-module"].includes(target.layer)) return;
    const key = JSON.stringify([target.instanceId, target.moduleName]);
    this._peerOutcomes ||= new Map();
    this._peerOutcomes.delete(key);
    this._peerOutcomes.set(key, { instanceId: target.instanceId, moduleName: target.moduleName, outcome, checkedAt: Date.now() });
    const maximum = CONFIG.get("backofficeRegistration")?.maxModulesPerRegistration;
    if (!Number.isSafeInteger(maximum) || maximum < 1) return this._peerOutcomes.clear();
    while (this._peerOutcomes.size > maximum) this._peerOutcomes.delete(this._peerOutcomes.keys().next().value);
  },

  /** Renew only recent target evidence, never a process lifetime success counter. */
  recentPeerOutcomes: function (ttl) {
    const now = Date.now();
    return Array.from(this._peerOutcomes?.values() || []).filter(item =>
      now >= item.checkedAt && now - item.checkedAt < ttl).map(item => ({ ...item }));
  },
  /**
   * This function is used to initiate entity loader process. If there is any functionalities, required to be executed on entity loading.
   * defined it that with Promise way
   * @param {*} options
   */
  init: function (options) {
    this.initializeTransport();
    if (SERVICE.DefaultRuntimeLifecycleService) {
      SERVICE.DefaultRuntimeLifecycleService.registerContributor(
        "moduleHttpTransport",
        {
          order: 900,
          shutdown: () => this.closeTransport(),
        },
      );
    }
    return Promise.resolve(true);
  },

  /**
   * This function is used to finalize entity loader process. If there is any functionalities, required to be executed after entity loading.
   * defined it that with Promise way
   * @param {*} options
   */
  postInit: function (options) {
    return new Promise((resolve, reject) => {
      resolve(true);
    });
  },

  /** Returns the effective layered HTTP resilience policy. */
  getTransportConfiguration: function () {
    let configuration = CONFIG.get("serviceCommunication");
    if (!configuration) {
      throw new CLASSES.NodicsError(
        "ERR_SYS_00000",
        "Module service communication configuration is missing",
      );
    }
    const policy = _.merge({}, configuration);
    const circuit = policy.circuitBreaker;
    if (!circuit || (circuit.enabled !== undefined && typeof circuit.enabled !== "boolean"))
      throw new TypeError("Invalid module transport circuitBreaker");
    if (circuit.enabled !== false) {
      circuit.failureThreshold = this.transportInteger(circuit.failureThreshold, "failureThreshold", 1, Number.MAX_SAFE_INTEGER);
      circuit.recoveryTimeoutMs = this.transportInteger(circuit.recoveryTimeoutMs, "recoveryTimeoutMs", 0, Number.MAX_SAFE_INTEGER);
    }
    return policy;
  },

  /** Lazily creates shared agents, circuit state, and diagnostic counters. */
  initializeTransport: function (policy = this.getTransportConfiguration()) {
    if (!this._agents) {
      const pool = policy.connectionPool;
      if (!pool || (pool.keepAlive !== undefined && typeof pool.keepAlive !== "boolean"))
        throw new TypeError("Invalid module transport connectionPool");
      const agentOptions = { keepAlive: pool.keepAlive !== false };
      if (pool.keepAliveMsecs !== undefined)
        agentOptions.keepAliveMsecs = this.transportInteger(pool.keepAliveMsecs, "keepAliveMsecs", 1, 2147483647);
      if (pool.timeoutMs !== undefined)
        agentOptions.timeout = this.transportInteger(pool.timeoutMs, "connectionPool.timeoutMs", 0, 2147483647);
      for (const key of ["maxSockets", "maxFreeSockets"]) {
        if (pool[key] !== undefined)
          agentOptions[key] = this.transportInteger(pool[key], key, key === "maxSockets" ? 1 : 0, Number.MAX_SAFE_INTEGER);
      }
      this._agents = {
        http: new http.Agent(agentOptions),
        https: new https.Agent(agentOptions),
      };
      // Node replaces a constructor value of zero with its default idle pool.
      if (agentOptions.maxFreeSockets === 0)
        for (const agent of Object.values(this._agents)) agent.maxFreeSockets = 0;
    }
    this._circuits = this._circuits || new Map();
    this._diagnostics = this._diagnostics || {
      requests: 0,
      successes: 0,
      failures: 0,
      timeouts: 0,
      retries: 0,
      circuitRejected: 0,
      totalLatencyMs: 0,
      lastFailureAt: null,
      moduleInvocation: {
        local: 0,
        runtimeRegistry: 0,
        staticFallback: 0,
        lastResolution: null,
      },
    };
    return this._agents;
  },

  /** Destroys all shared HTTP connection pools during runtime shutdown. */
  closeTransport: function () {
    if (this._agents) {
      this._agents.http.destroy();
      this._agents.https.destroy();
    }
    this._agents = null;
    return Promise.resolve(true);
  },

  /** Returns sanitized transport counters and per-target circuit state. */
  getTransportDiagnostics: function () {
    this.initializeTransport();
    let circuits = {};
    this._circuits.forEach((value, key) => {
      circuits[key] = {
        state: value.state,
        failures: value.failures,
        openedAt: value.openedAt || null,
      };
    });
    return _.merge({}, this._diagnostics, {
      averageLatencyMs: this._diagnostics.requests
        ? Math.round(
            this._diagnostics.totalLatencyMs / this._diagnostics.requests,
          )
        : 0,
      circuits: circuits,
    });
  },

  /** Records a sanitized local/remote module invocation routing decision. */
  recordInvocationResolution: function (options, resolution) {
    this._diagnostics = this._diagnostics || {
      requests: 0,
      successes: 0,
      failures: 0,
      timeouts: 0,
      retries: 0,
      circuitRejected: 0,
      totalLatencyMs: 0,
      lastFailureAt: null,
    };
    let moduleDiagnostics = (this._diagnostics.moduleInvocation = this
      ._diagnostics.moduleInvocation || {
      local: 0,
      runtimeRegistry: 0,
      staticFallback: 0,
      lastResolution: null,
    });
    let source = (resolution && resolution.source) || "unknown";
    if (moduleDiagnostics[source] !== undefined) moduleDiagnostics[source]++;
    moduleDiagnostics.lastResolution = {
      resolvedAt: new Date().toISOString(),
      source: source,
      moduleName: options.moduleName,
      connectionName: this.getModuleConnectionName(options),
      apiName: options.apiName,
      methodName: options.methodName || "POST",
      instanceId: resolution && resolution.instanceId,
      server: resolution && resolution.server,
      node: resolution && resolution.node,
      runtimeRole: resolution && resolution.runtimeRole,
    };
  },
  /** Builds credential-free operator diagnostics for runtime communication failures. */
  buildInvocationDiagnostic: function (options, phase, extra) {
    options = options || {};
    extra = extra || {};
    const targetAuthority = this.normalizeTargetAuthority(options.targetAuthority);
    let current = this.getCurrentRuntimeAuthority();
    let request = options.request || options.requestBody || {};
    return CLASSES.NodicsError.cleanContext({
      phase: phase,
      sourceEnvironment: current.environment,
      sourceServer: current.server,
      sourceNode: current.node,
      sourceRuntimeRole:
        current.runtimeRole &&
        (current.runtimeRole.code ||
          current.runtimeRole.runtimeRole ||
          current.runtimeRole.publication),
      targetModule: options.moduleName,
      targetConnection: this.getModuleConnectionName(options),
      targetServer: targetAuthority.server,
      targetPublication: targetAuthority.publication,
      targetEnvironment: targetAuthority.environment,
      targetNode: targetAuthority.node,
      apiName: options.apiName,
      methodName: options.methodName || "POST",
      tenant:
        options.tenant ||
        request.tenant ||
        CONFIG.get("defaultTenant") ||
        "default",
      requiredCredential:
        options.requireInternalAuth === false ? "none" : "internalServiceToken",
      resolutionSource: extra.resolutionSource,
      resolvedInstanceId: extra.instanceId,
      resolvedEndpoint: extra.endpoint,
      failureCode: extra.failureCode,
      failureMessage: extra.failureMessage,
      suggestedAction: extra.suggestedAction,
    });
  },

  /** Creates a Nodics error carrying the shared runtime invocation diagnostic. */
  invocationError: function (code, message, options, phase, extra) {
    return new CLASSES.NodicsError({
      code: code,
      message: message,
      metadata: {
        runtimeInvocationDiagnostic: this.buildInvocationDiagnostic(
          options,
          phase,
          extra,
        ),
      },
    });
  },

  /** Resolves the logical module or origin circuit partition for a request. */
  getCircuitKey: function (requestUrl) {
    let parsed = new URL(requestUrl.uri);
    return (
      (requestUrl.nodicsContext && requestUrl.nodicsContext.moduleName) ||
      parsed.origin
    );
  },

  /** Rejects open circuits or advances an expired circuit to half-open. */
  assertCircuitAvailable: function (key, policy) {
    if (policy.enabled === false) return;
    let circuit = this._circuits.get(key);
    if (!circuit || circuit.state === "closed") return;
    if (Date.now() - circuit.openedAt >= policy.recoveryTimeoutMs) {
      circuit.state = "half-open";
      return;
    }
    let error = new Error("Remote service circuit is open");
    error.code = "EOPENBREAKER";
    this._diagnostics.circuitRejected++;
    throw error;
  },

  /** Closes and resets a target circuit after successful communication. */
  recordCircuitSuccess: function (key) {
    this._circuits.set(key, { state: "closed", failures: 0, openedAt: null });
  },

  /** Records a terminal request failure and opens its circuit at threshold. */
  recordCircuitFailure: function (key, policy) {
    if (policy.enabled === false) return;
    let circuit = this._circuits.get(key) || {
      state: "closed",
      failures: 0,
      openedAt: null,
    };
    circuit.failures++;
    if (
      circuit.state === "half-open" ||
      circuit.failures >= policy.failureThreshold
    ) {
      circuit.state = "open";
      circuit.openedAt = Date.now();
    }
    this._circuits.set(key, circuit);
  },

  /** Recognizes a capability-declared domain refusal from actual HTTP evidence only; never grants retry or excludes security/server faults. */
  isExpectedDomainRefusal: function (error, requestUrl, policy) {
    const evidence = error && error.remoteHttpFailure;
    const moduleName =
      requestUrl.nodicsContext && requestUrl.nodicsContext.moduleName;
    const declarations = policy && policy.domainRefusals;
    if (
      !evidence ||
      ![400, 404].includes(evidence.httpStatus) ||
      !declarations ||
      !Object.hasOwn(declarations, moduleName)
    ) return false;
    const declared = declarations[moduleName];
    return Boolean(
      declared &&
      !Array.isArray(declared) &&
      Object.hasOwn(declared, evidence.code) &&
      declared[evidence.code] === evidence.httpStatus,
    );
  },

  /** Determines whether retrying a request is safe or explicitly idempotent. */
  isRetrySafe: function (requestUrl) {
    let method = String(requestUrl.method || "GET").toUpperCase();
    return (
      ["GET", "HEAD", "OPTIONS"].includes(method) ||
      Boolean(
        requestUrl.idempotencyKey ||
        (requestUrl.headers &&
          (requestUrl.headers["Idempotency-Key"] ||
            requestUrl.headers["idempotency-key"])),
      )
    );
  },

  /**
   * Returns true when the requested target module is active in this process.
   *
   * @param {string} moduleName Target module name.
   * @param {string} [connectionName] Effective topology connection alias.
   * @returns {boolean} True when local service invocation is allowed.
   */
  isLocalModuleActive: function (moduleName, connectionName) {
    if (
      !moduleName ||
      (NODICS.isModuleActive && !NODICS.isModuleActive(moduleName))
    )
      return false;
    const router = SERVICE.DefaultRouterService;
    if (!router || typeof router.getModuleServerConfig !== "function")
      return true;
    const owner = router.getModuleServerConfig(moduleName);
    if (owner.getOptions().remoteOnly === true) return false;
    const topology = router.getModuleServerConfig(connectionName || moduleName);
    return topology.getOptions().remoteOnly !== true;
  },

  /**
   * Resolves the configured connection name used for remote module calls.
   *
   * @param {Object} options Invocation options.
   * @returns {string} Connection alias or target module name.
   */
  getModuleConnectionName: function (options) {
    return options.connectionName || options.moduleName;
  },

  /** Returns the current runtime coordinates that can be compared with a target authority. */
  getCurrentRuntimeAuthority: function () {
    return {
      environment:
        NODICS.getSelectedEnvironmentName &&
        NODICS.getSelectedEnvironmentName(),
      server: NODICS.getServerName && NODICS.getServerName(),
      node: NODICS.getNodeName && NODICS.getNodeName(),
      runtimeRole: CONFIG.get("runtimeRole"),
    };
  },

  /** Validates the single explicit module-owner authority selector.
   * @param {Object|undefined} targetAuthority Publication and optional deployment pins.
   * @returns {Object} Independent canonical selector; omission means no selector.
   * @throws {Error} For retired role selectors, unknown fields or missing publication.
   */
  normalizeTargetAuthority: function (targetAuthority) {
    if (targetAuthority === undefined) return {};
    if (!targetAuthority || typeof targetAuthority !== "object" || Array.isArray(targetAuthority) ||
        Object.keys(targetAuthority).some(key => !["publication","environment","server","node"].includes(key)) ||
        !["STAGED","ONLINE","OPERATIONAL"].includes(targetAuthority.publication)) {
      throw new Error("Module target authority requires explicit publication and only environment/server/node pins");
    }
    const result = {publication:targetAuthority.publication};
    for (const key of ["environment","server","node"]) {
      if (Object.prototype.hasOwnProperty.call(targetAuthority,key)) {
        if (typeof targetAuthority[key] !== "string" || !/^[A-Za-z0-9_.-]{1,128}$/.test(targetAuthority[key])) throw new Error("Invalid module target authority pin: " + key);
        result[key]=targetAuthority[key];
      }
    }
    return result;
  },

  /** Checks local ownership against explicit publication and deployment pins.
   * @param {Object|undefined} targetAuthority Canonical selector.
   * @returns {boolean} Whether the selected local runtime matches.
   * @throws {Error} If the selector is malformed or retired.
   */
  isCurrentRuntimeAuthority: function (targetAuthority) {
    const authority=this.normalizeTargetAuthority(targetAuthority);
    const current=this.getCurrentRuntimeAuthority();
    if (authority.publication && authority.publication!==current.runtimeRole?.publication) return false;
    return ["environment","server","node"].every(key=>authority[key]===undefined || authority[key]===current[key]);
  },

  /**
   * Returns the prepared module endpoint pool used by router URL generation.
   *
   * @returns {Object|undefined} Module endpoint pool.
   */
  getModulesPool: function () {
    if (
      SERVICE.DefaultModulesConfigurationService &&
      typeof SERVICE.DefaultModulesConfigurationService
        .isAvailableModuleConfig === "function"
    ) {
      return SERVICE.DefaultModulesConfigurationService;
    }
    if (
      SERVICE.DefaultRouterService &&
      typeof SERVICE.DefaultRouterService.getModulesPool === "function"
    ) {
      return SERVICE.DefaultRouterService.getModulesPool();
    }
    return undefined;
  },

  /**
   * Returns true when an inactive target has a configured remote endpoint.
   *
   * @param {Object} options Invocation options.
   * @returns {boolean} True when the connection alias is available.
   */
  isModuleEndpointAvailable: function (options) {
    let pool = this.getModulesPool();
    let connectionName = this.getModuleConnectionName(options);
    return Boolean(
      pool &&
      typeof pool.isAvailableModuleConfig === "function" &&
      pool.isAvailableModuleConfig(connectionName),
    );
  },

  /** Resolves a live runtime owner from Runtime Registry when a provider is available. */
  resolveRuntimeOwner: function (options) {
    let resolver = SERVICE.DefaultRuntimeRegistryResolverService;
    if (!resolver || typeof resolver.resolveOwner !== "function")
      return Promise.resolve(undefined);
    return Promise.resolve(resolver.resolveOwner(options));
  },

  /**
   * Builds the standard internal authorization header for remote module calls.
   *
   * @param {Object} options Invocation options.
   * @returns {Object} Authorization header or an empty map.
   * @throws {CLASSES.NodicsError} When internal auth is required but missing.
   */
  buildInternalAuthorizationHeader: function (options) {
    // A missing personal credential must never select the runtime principal.
    const credentials = Object.entries(options.header || {}).filter(([key]) =>
      /^(authorization|authtoken)$/i.test(key));
    const explicit = Object.hasOwn(options, "authToken");
    if (credentials.length === 1 && !explicit) {
      const [name, value] = credentials[0];
      if (typeof value === "string" &&
          (/^authorization$/i.test(name) ? /^Bearer [^\s]+$/i : /^\S+$/).test(value)) return {};
    }
    if (!credentials.length) {
      if (!explicit && options.requireInternalAuth === false) return {};
      const tenant = options.tenant || options.request?.tenant || CONFIG.get("defaultTenant") || "default";
      const token = explicit ? options.authToken :
        options.requireInternalAuth === true && NODICS.getInternalAuthToken?.(tenant);
      if (typeof token === "string" && /^\S+$/.test(token)) return { Authorization: "Bearer " + token };
    }
    throw this.invocationError(
      "ERR_TNT_00002",
      "Internal service token is unavailable for remote module: " +
        options.moduleName,
      options,
      "credential",
      {
        failureCode: "INTERNAL_TOKEN_UNAVAILABLE",
        suggestedAction:
          "Verify the source runtime has a server-level API key or bootstrap proof and can obtain an internal service token.",
      },
    );
  },

  /**
   * Builds a request directly against a Runtime Registry owner endpoint.
   * @param {Object} options Remote invocation options.
   * @param {boolean} [options.responseType=true] Set false to read the response as text.
   * @param {Object} owner Qualified runtime registry owner.
   * @param {Object} header Caller and internal request headers.
   * @returns {Object} Fetch request options with runtime registry context.
   */
  buildRuntimeRegistryRequest: function (options, owner, header) {
    let apiName = options.apiName || "";
    if (!apiName.startsWith("/")) apiName = "/" + apiName;
    const endpoint = this.requiresHttps(options.secureTransport)
      ? owner.httpsEndpoint || owner.endpoint
      : owner.endpoint;
    let url = new URL(endpoint || "");
    let path = url.pathname.replace(/\/+$/, "");
    // A registry lease already supplies the owning module's canonical API path.
    // Only legacy origin-only endpoints need a context/module path appended.
    if (!path) {
      const target =
        NODICS.getRawModule && NODICS.getRawModule(options.moduleName);
      const prefix =
        (target && target.metaData && target.metaData.prefix) ||
        options.moduleName;
      let contextRoot =
        options.contextRoot || CONFIG.get("contextRoot") || "nodics";
      url.pathname =
        "/" + String(contextRoot).replace(/^\/+|\/+$/g, "") + "/" + prefix;
    }
    let base = url.toString().replace(/\/+$/, "");
    return {
      method: options.methodName || "GET",
      uri: base + "/" + (options.apiVersion || "v0") + apiName,
      headers: this.normalizeHeaders(
        _.merge(
          {
            "content-type":
              options.contentType || CONFIG.get("defaultContentType"),
          },
          header || {},
        ),
      ),
      body: options.requestBody || {},
      json: options.responseType !== false,
      timeoutMs: options.timeoutMs,
      maxAttempts: options.maxAttempts,
      maxResponseBytes: options.maxResponseBytes,
      followRedirects: options.followRedirects,
      secureTransport: options.secureTransport,
      params: options.params,
      idempotencyKey: options.idempotencyKey,
      nodicsContext: {
        layer: "runtime-registry",
        moduleName: options.moduleName,
        connectionName: options.connectionName || options.moduleName,
        methodName: options.methodName || "GET",
        apiName: options.apiName,
        instanceId: owner.instanceId,
        runtimeRole: owner.runtimeRole,
        server: owner.server,
        node: owner.node,
        targetAuthority: options.targetAuthority,
      },
    };
  },

  /**
   * Invokes a local service operation for an active target module.
   *
   * @param {Object} options Invocation options.
   * @param {string} options.serviceName Local SERVICE name.
   * @param {string} options.operationName Local operation name.
   * @param {Object} [options.request] Local request object.
   * @returns {Promise<*>} Local service response.
   */
  invokeLocalModule: function (options) {
    let serviceName = options.serviceName;
    let operationName = options.operationName || options.operation;
    let service = serviceName && SERVICE[serviceName];
    if (!service || typeof service[operationName] !== "function") {
      throw new CLASSES.NodicsError(
        "ERR_TNT_00001",
        "Local module service is not available: " +
          options.moduleName +
          "." +
          (serviceName || "unknown") +
          "." +
          (operationName || "unknown"),
      );
    }
    this.recordInvocationResolution(options, { source: "local" });
    return Promise.resolve(
      service[operationName](options.request || options.requestBody || {}),
    );
  },

  /**
   * Invokes an inactive target module through the configured module-service API.
   *
   * @param {Object} options Invocation options.
   * @param {string} options.moduleName Target module.
   * @param {string} options.apiName Remote API path.
   * @returns {Promise<*>} Remote response.
   */
  invokeRemoteModule: function (options) {
    const targetAuthority = this.normalizeTargetAuthority(options.targetAuthority);
    if (targetAuthority.publication && options.connectionName != null &&
        (typeof options.connectionName !== "string" || !options.connectionName.trim() ||
          ["default", "options"].includes(options.connectionName))) {
      throw this.invocationError("ERR_TNT_00002", "A typed module target requires a distinct connection",
        options, "runtimeResolution", { failureCode: "REMOTE_ENDPOINT_UNAVAILABLE" });
    }
    if (!options.apiName) {
      throw new CLASSES.NodicsError(
        "ERR_TNT_00003",
        "Remote module API path is required for: " + options.moduleName,
      );
    }
    let header = _.merge(
      {},
      this.buildInternalAuthorizationHeader(options),
      options.header || {},
    );
    // Only the wire model crosses the boundary. Local requests include private owner state.
    const { request, authToken, ...transport } = options;
    const requestOptions = {
      ...transport,
      tenant: options.tenant || request?.tenant,
      methodName: options.methodName || "POST",
      requestBody: options.requestBody ?? {},
      secureTransport: { required: true },
      followRedirects: false,
      header,
    };
    return this.resolveRuntimeOwner(options)
      .then((owner) => {
        if (owner && owner.endpoint) {
          this.recordInvocationResolution(
            options,
            Object.assign({ source: "runtimeRegistry" }, owner),
          );
          return this.buildRuntimeRegistryRequest(
            requestOptions,
            owner,
            header,
          );
        }
        const topology = SERVICE.DefaultDeploymentModuleOwnershipService;
        const typedFallback = targetAuthority.publication && (
          options.connectionName == null || targetAuthority.environment || targetAuthority.server ||
          targetAuthority.node || topology?.hasStaticPeerConnection?.(options.connectionName));
        const peer = typedFallback ? topology?.staticModuleReceiver?.(options.moduleName, targetAuthority,
          { connectionName: options.connectionName }) : undefined;
        const staticOptions = peer ? { ...requestOptions, connectionName: peer.connectionName,
          nodeId: peer.node || requestOptions.nodeId } : requestOptions;
        if ((typedFallback && !peer) || (peer?.node && requestOptions.nodeId !== undefined &&
            requestOptions.nodeId !== peer.node) || !this.isModuleEndpointAvailable(staticOptions)) {
          throw this.invocationError(
            "ERR_TNT_00002",
            "Remote module endpoint is unavailable: " +
              this.getModuleConnectionName(options),
            options,
            "runtimeResolution",
            {
              failureCode: "REMOTE_ENDPOINT_UNAVAILABLE",
              resolutionSource: "runtimeRegistry/staticFallback",
              suggestedAction:
                "Start the target runtime or verify it has registered an active runtime lease for the requested module and role.",
            },
          );
        }
        this.recordInvocationResolution(staticOptions, { ...peer, source: "staticFallback" });
        const request = this.buildRequest(staticOptions, peer);
        if (peer && request.nodicsContext) {
          try {
            const targets = topology.runtimeTopology?.().filter(item =>
              item.projectCode === peer.projectCode && item.environmentCode === peer.environment &&
              item.serverCode === peer.server && (item.nodeCode || null) === (peer.node || null));
            if (targets?.length === 1) request.nodicsContext.instanceId = targets[0].instanceCode;
          } catch (_) { /* Without a unique identity no peer observation is possible. */ }
        }
        return request;
      })
      .then(async requestUrl => {
        // Only an internally selected credential can supply runtime-to-runtime transport evidence.
        const observe = outcome => {
          if (!options.authToken && !Object.keys(options.header || {}).some(key =>
              ["authorization", "authtoken"].includes(key.toLowerCase())) && (header.Authorization || header.authorization)) {
            try { this.recordPeerOutcome(requestUrl, outcome); } catch (_) { /* Diagnostics cannot repeat or break delivery. */ }
          }
        };
        try {
          const response = await this.fetch(requestUrl);
          observe("RESPONDED");
          return response;
        } catch (error) {
          const status = error?.metadata?.remoteHttpFailure?.httpStatus || error?.status;
          observe([401, 403].includes(status) ? "DENIED" : "FAILED");
          throw error;
        }
      })
      .catch((error) => {
        if (
          error &&
          error.metadata &&
          error.metadata.runtimeInvocationDiagnostic
        )
          throw error;
        let diagnostic = this.buildInvocationDiagnostic(options, "transport", {
          failureCode: error && error.code,
          failureMessage: error && (error.remoteMessage || error.message),
          suggestedAction:
            "Check target runtime health, route permission, internal grant, and runtime registration.",
        });
        if (error && typeof error.addContext === "function") {
          error.addContext({ runtimeInvocationDiagnostic: diagnostic });
        }
        if (error) {
          error.metadata = Object.assign({}, error.metadata, {
            runtimeInvocationDiagnostic: diagnostic,
          });
        }
        throw error;
      })
      .then((response) => {
        if (typeof options.responseSelector === "function") {
          return options.responseSelector(response);
        }
        return response;
      });
  },

  /**
   * Invokes a module operation through the correct local or remote path.
   *
   * Active target modules use the local service implementation when the
   * requested authority belongs to this runtime. Inactive modules, or active
   * modules owned by a different target authority, are called remotely through
   * `DefaultModuleService.buildRequest/fetch`.
   *
   * @param {Object} options Invocation options.
   * @param {string} options.moduleName Target module.
   * @returns {Promise<*>} Local or remote operation response.
   */
  invokeModule: function (options) {
    try {
      if (!options || !options.moduleName) {
        throw new CLASSES.NodicsError(
          "ERR_TNT_00003",
          "Module invocation requires moduleName",
        );
      }
      this.normalizeTargetAuthority(options.targetAuthority);
      if (
        this.isLocalModuleActive(
          options.moduleName,
          this.getModuleConnectionName(options),
        ) &&
        options.local !== false &&
        this.isCurrentRuntimeAuthority(options.targetAuthority)
      ) {
        return this.invokeLocalModule(options);
      }
      return this.invokeRemoteModule(options);
    } catch (error) {
      return Promise.reject(error);
    }
  },

  /** Classifies configured transient statuses and network failures. */
  isRetryableError: function (error, retryPolicy) {
    return (
      retryPolicy.statuses.includes(error.status) ||
      retryPolicy.errorCodes.includes(error.code) ||
      error.name === "AbortError"
    );
  },

  /** Returns bounded transport unavailability evidence, independent of retry policy and human-readable messages. @param {Error} error Raw or normalized transport failure. @returns {Object|undefined} Stable transport code and optional remote HTTP status. */
  classifyTransportFailure: function (error) {
    if (!error) return undefined;
    const stored = error.metadata && error.metadata.transportFailure;
    const status = error.status !== undefined ? error.status : stored?.httpStatus;
    const code = stored ? stored.code : error.code;
    // An actual target response takes precedence over any network-like code.
    if (status !== undefined) {
      if (![502, 503, 504].includes(status)) return undefined;
      return { code: "REMOTE_HTTP_" + status, httpStatus: status };
    }
    if (
      [
        "EOPENBREAKER",
        "ECONNREFUSED",
        "ECONNRESET",
        "ETIMEDOUT",
        "ESOCKETTIMEDOUT",
        "EPIPE",
        "ENETUNREACH",
        "EHOSTUNREACH",
        "ENOTFOUND",
        "EAI_AGAIN",
      ].includes(code)
    )
      return { code: code };
    return undefined;
  },

  /** Resolves a request or policy integer without passing malformed values to the HTTP loop or Node timer. */
  transportInteger: function (value, name, minimum, maximum) {
    const number = typeof value === "string" && value.trim() ? Number(value) : value;
    if (!Number.isSafeInteger(number) || number < minimum || number > maximum)
      throw new RangeError("Invalid module transport " + name);
    return number;
  },

  /** Waits for bounded exponential backoff with configured jitter. */
  delayRetry: function (attempt, retryPolicy) {
    let base = retryPolicy.baseDelayMs === 0 ? 0 : Math.min(
      retryPolicy.maxDelayMs,
      retryPolicy.baseDelayMs * Math.pow(2, attempt - 1),
    );
    let jitter = base * retryPolicy.jitterRatio * (Math.random() * 2 - 1);
    return new Promise((resolve) => {
      let delay = Math.min(retryPolicy.maxDelayMs, Math.max(0, Math.round(base + jitter)));
      let timer = setTimeout(resolve, delay);
      if (timer.unref) timer.unref();
    });
  },

  /**
   * Normalizes standard auth, API key, and enterprise headers.
   *
   * @param {Object} headers Input header map.
   * @returns {Object} Header map using `Authorization`, `x-api-key`, and `x-enterprise-code`.
   */
  normalizeHeaders: function (headers) {
    let normalizedHeaders = {};
    let authToken =
      headers.Authorization || headers.authorization || headers.authToken;
    let apiKey = headers["x-api-key"] || headers["X-API-Key"] || headers.apiKey;
    let entCode =
      headers["x-enterprise-code"] ||
      headers["X-Enterprise-Code"] ||
      headers.entCode;

    _.each(headers, (value, key) => {
      if (
        ![
          "Authorization",
          "authorization",
          "authToken",
          "x-api-key",
          "X-API-Key",
          "apiKey",
          "x-enterprise-code",
          "X-Enterprise-Code",
          "entCode",
        ].includes(key)
      ) {
        normalizedHeaders[key] = value;
      }
    });
    if (authToken) {
      authToken = String(authToken);
      normalizedHeaders.Authorization = authToken.match(/^Bearer\s+/i)
        ? authToken
        : "Bearer " + authToken;
    }
    if (apiKey) {
      normalizedHeaders["x-api-key"] = apiKey;
    }
    if (entCode) {
      normalizedHeaders["x-enterprise-code"] = entCode;
    }
    return normalizedHeaders;
  },

  /**
   * Builds an internal module request URL and fetch options.
   *
   * @param {Object} options Module request options.
   * @param {string} options.moduleName Target module name.
   * @param {string} [options.connectionName] Optional endpoint alias when the remote deployment exposes the target module under another server connection.
   * @param {string} options.apiName API path.
   * @param {string} [options.methodName=GET] HTTP method.
   * @param {Object} [options.requestBody] Request body.
   * @param {Object} [options.header] Additional headers.
   * @param {boolean} [options.responseType=true] Set false to read the response as text.
   * @param {Object} [peer] Exact cold peer resolved from installed deployment topology.
   * @returns {Object} Fetch request options with Nodics context metadata.
   */
  buildRequest: function (options, peer) {
    this.LOG.debug("Building request url for module ", options.moduleName);
    let header = {
      "content-type": options.contentType || CONFIG.get("defaultContentType"),
    };
    if (options.header) {
      _.merge(header, options.header);
    }
    if (options.idempotencyKey) {
      header["Idempotency-Key"] = options.idempotencyKey;
    }
    header = this.normalizeHeaders(header);
    const route = this.requiresHttps(options.secureTransport)
      ? { ...options, secured: true }
      : options;
    let url = SERVICE.DefaultRouterService.prepareUrl(route, peer);
    if (peer && !/^https?:\/\//.test(url)) {
      throw this.invocationError("ERR_TNT_00002", "Remote module endpoint is unavailable: " +
        options.connectionName, options, "runtimeResolution", { failureCode: "REMOTE_ENDPOINT_UNAVAILABLE" });
    }
    if (!options.apiName.startsWith("/")) {
      url += "/";
    }
    let apiName = options.apiName || "";
    if (!apiName.startsWith("/")) apiName = "/" + apiName;
    url = url.replace(/\/+$/, "");
    return {
      method: options.methodName || "GET",
      uri: url + "/" + (options.apiVersion || "v0") + apiName,
      headers: header,
      body: options.requestBody || {},
      json: options.responseType !== false,
      timeoutMs: options.timeoutMs,
      maxAttempts: options.maxAttempts,
      maxResponseBytes: options.maxResponseBytes,
      followRedirects: options.followRedirects,
      secureTransport: options.secureTransport,
      params: options.params,
      idempotencyKey: options.idempotencyKey,
      nodicsContext: {
        layer: "remote-module",
        moduleName: options.moduleName,
        connectionName: options.connectionName || options.moduleName,
        methodName: options.methodName || "GET",
        apiName: options.apiName,
        targetAuthority: options.targetAuthority,
      },
    };
  },

  /**
   * Builds an external HTTP request and fetch options.
   *
   * @param {Object} options External request options.
   * @param {string} options.uri Absolute target URI.
   * @param {string} [options.methodName=GET] HTTP method.
   * @param {Object} [options.params] Query parameters.
   * @param {Object} [options.requestBody] Request body.
   * @param {Object} [options.header] Additional headers.
   * @param {boolean} [options.responseType=true] Set false to read the response as text.
   * @param {number} [options.maxResponseBytes] Maximum accepted response body size.
   * @param {boolean} [options.followRedirects=true] Whether HTTP redirects may be followed.
   * @returns {Object} Fetch request options with external context metadata.
   */
  buildExternalRequest: function (options) {
    this.LOG.debug("Building external request url");
    let header = {
      "content-type": options.contentType || CONFIG.get("defaultContentType"),
    };
    if (options.header) {
      _.merge(header, options.header);
    }
    if (options.idempotencyKey) {
      header["Idempotency-Key"] = options.idempotencyKey;
    }
    header = this.normalizeHeaders(header);
    let uri = options.uri;
    if (options.params && !UTILS.isBlank(options.params)) {
      uri = uri + "?";
      Object.keys(options.params).forEach((param) => {
        if (!uri.endsWith("?")) {
          uri = uri + "&";
        }
        uri = uri + param + "=" + options.params[param];
      });
    }
    return {
      method: options.methodName || "GET",
      uri: uri,
      headers: header,
      body: options.requestBody || {},
      json: options.responseType !== false,
      rejectUnauthorized: options.rejectUnauthorized !== false,
      timeoutMs: options.timeoutMs,
      maxAttempts: options.maxAttempts,
      maxResponseBytes: options.maxResponseBytes,
      followRedirects: options.followRedirects,
      secureTransport: options.secureTransport,
      idempotencyKey: options.idempotencyKey,
      nodicsContext: {
        layer: "external-http",
        methodName: options.methodName || "GET",
        uri: uri,
      },
    };
  },

  /**
   * Builds clean error context for internal/external fetch failures.
   *
   * @param {Object} requestUrl Fetch request options.
   * @returns {Object} Sanitized Nodics error context.
   */
  buildFetchErrorContext: function (requestUrl) {
    let context = _.merge({}, requestUrl.nodicsContext || {});
    context.uri = requestUrl.uri;
    context.methodName = requestUrl.method;
    if (requestUrl.body) {
      context.tenant = requestUrl.body.tenant;
      context.sourceName = requestUrl.body.sourceName;
      context.target = requestUrl.body.target;
      context.eventName = requestUrl.body.event;
    }
    return CLASSES.NodicsError.cleanContext(context);
  },

  /** Verifies the receiver before encoding a GET caller's owner-selected query fields. Diagnostics retain the query-free URI. */
  resolveFetchUri: function (requestUrl) {
    this.assertSecureTransport(requestUrl);
    if (requestUrl.params === undefined) return requestUrl.uri;
    if (requestUrl.method !== "GET" || requestUrl.secureTransport?.required !== true ||
        !(requestUrl.params instanceof URLSearchParams)) {
      throw new CLASSES.NodicsError("ERR_AUTH_00001");
    }
    const target = new URL(requestUrl.uri);
    target.search = URLSearchParams.prototype.toString.call(requestUrl.params);
    return target.href;
  },

  /**
   * Executes an internal or external HTTP request.
   *
   * @param {Object} requestUrl Fetch request options built by this service.
   * @returns {Promise<*>} Decoded JSON or text response body.
   * @throws {CLASSES.NodicsError} Rejects with enriched remote-call context.
   */
  fetch: async function (requestUrl) {
    const fetchUri = this.resolveFetchUri(requestUrl);
    this.LOG.debug("Hitting module communication URL", {
      methodName: requestUrl.method,
      uri: requestUrl.uri,
      layer: requestUrl.nodicsContext && requestUrl.nodicsContext.layer,
    });
    let policy = this.getTransportConfiguration();
    const attempts = requestUrl.maxAttempts === undefined ? policy.retry.maxAttempts : requestUrl.maxAttempts;
    let maxAttempts = this.transportInteger(attempts === undefined ? 1 : attempts, "maxAttempts", 1, Number.MAX_SAFE_INTEGER);
    const timeoutMs = this.transportInteger(
      requestUrl.timeoutMs === undefined ? policy.timeoutMs : requestUrl.timeoutMs,
      "timeoutMs", 1, 2147483647,
    );
    if (!this.isRetrySafe(requestUrl)) maxAttempts = 1;
    if (maxAttempts > 1) {
      for (const key of ["baseDelayMs", "maxDelayMs"])
        policy.retry[key] = this.transportInteger(policy.retry[key], key, 0, 2147483647);
      if (!Number.isFinite(policy.retry.jitterRatio) || policy.retry.jitterRatio < 0 || policy.retry.jitterRatio > 1)
        throw new RangeError("Invalid module transport jitterRatio");
      if (!Array.isArray(policy.retry.statuses) || !Array.isArray(policy.retry.errorCodes))
        throw new TypeError("Invalid module transport retry classifications");
    }
    this.initializeTransport(policy);
    let circuitKey = this.getCircuitKey(requestUrl);
    let startedAt = Date.now();
    let circuitAdmitted = false;
    this._diagnostics.requests++;
    try {
      this.assertCircuitAvailable(circuitKey, policy.circuitBreaker);
      circuitAdmitted = true;
      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        let controller = new AbortController();
        let timeout = setTimeout(() => controller.abort(), timeoutMs);
        if (timeout.unref) timeout.unref();
        let fetchOptions = {
          method: requestUrl.method,
          headers: requestUrl.headers,
          signal: controller.signal,
          size: requestUrl.maxResponseBytes,
          redirect: requestUrl.followRedirects === false ? "error" : "follow",
        };
        if (
          !["GET", "HEAD"].includes(String(requestUrl.method).toUpperCase()) &&
          requestUrl.body !== undefined
        ) {
          fetchOptions.body =
            typeof requestUrl.body === "string"
              ? requestUrl.body
              : JSON.stringify(requestUrl.body);
        }
        fetchOptions.agent = requestUrl.uri.startsWith("https://")
          ? this._agents.https
          : this._agents.http;
        try {
          let response = await requestPromise(fetchUri, fetchOptions);
          if (!response.ok) {
            let errorBody;
            try {
              errorBody =
                requestUrl.json === false
                  ? await response.text()
                  : await response.json();
            } catch (parseError) {
              errorBody = undefined;
            }
            let remoteCode =
              errorBody && (errorBody.code || errorBody.responseCode);
            let remoteMessage =
              errorBody &&
              (errorBody.message || errorBody.error || errorBody.reason);
            let error = new Error(
              remoteMessage ||
                "Remote module request failed with HTTP status " +
                  response.status,
            );
            error.status = response.status;
            if (remoteCode) error.code = remoteCode;
            if (remoteMessage) error.remoteMessage = remoteMessage;
            if (errorBody && typeof errorBody === "object") {
              error.remoteResponse =
                CLASSES.NodicsError.cleanContext(errorBody);
            }
            // Preserve only response-owned code/status; normalization can replace HTTP status.
            if (
              typeof remoteCode === "string" &&
              /^ERR_[A-Z0-9_]{1,120}$/.test(remoteCode)
            ) {
              error.remoteHttpFailure = Object.freeze({
                code: remoteCode,
                httpStatus: response.status,
              });
            }
            throw error;
          }
          let result =
            requestUrl.json === false
              ? await response.text()
              : await response.json();
          clearTimeout(timeout);
          this.recordCircuitSuccess(circuitKey);
          this._diagnostics.successes++;
          return result;
        } catch (error) {
          clearTimeout(timeout);
          if (requestUrl.params && typeof error.message === "string" && error.message.includes(fetchUri)) {
            error.message = error.message.replaceAll(fetchUri, requestUrl.uri);
          }
          if (error.name === "AbortError") {
            error.code = "ETIMEDOUT";
            this._diagnostics.timeouts++;
          }
          if (
            attempt < maxAttempts &&
            this.isRetryableError(error, policy.retry)
          ) {
            this._diagnostics.retries++;
            await this.delayRetry(attempt, policy.retry);
            continue;
          }
          throw error;
        }
      }
    } catch (error) {
      // Locally rejected calls must not keep moving the recovery deadline.
      if (circuitAdmitted) {
        if (this.isExpectedDomainRefusal(error, requestUrl, policy.circuitBreaker)) {
          // A half-open probe received a valid domain response; closed faults are not erased.
          if (this._circuits.get(circuitKey)?.state === "half-open")
            this.recordCircuitSuccess(circuitKey);
        } else {
          this.recordCircuitFailure(circuitKey, policy.circuitBreaker);
        }
      }
      this._diagnostics.failures++;
      this._diagnostics.lastFailureAt = new Date().toISOString();
      const transportFailure = this.classifyTransportFailure(error);
      const remoteHttpFailure = error.remoteHttpFailure;
      const enriched = CLASSES.NodicsError.enrich(
        error,
        this.buildFetchErrorContext(requestUrl),
      );
      // Normalization replaces native codes; attach only bounded evidence afterwards.
      if (transportFailure)
        enriched.metadata = Object.assign({}, enriched.metadata, { transportFailure });
      if (remoteHttpFailure)
        enriched.metadata = Object.assign({}, enriched.metadata, {
          remoteHttpFailure,
        });
      throw enriched;
    } finally {
      this._diagnostics.totalLatencyMs += Date.now() - startedAt;
    }
  },
};
