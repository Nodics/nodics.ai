/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const { confirmedModuleResponsePayload, confirmedModuleResult } = require("../../utils/utils");

/**
 * @module nService/service/module/DefaultModuleRegistrationAgentService
 * @description Registers locally served modules with BackOffice asynchronously after traffic startup and renews their observed leases.
 * @layer service
 * @owner nService
 * @override Projects may replace identity, capability, or registration policy while preserving non-blocking startup and service-token boundaries.
 */
module.exports = {
  _timer: null,
  _started: false,
  _registrationPromise: null,
  _running: false,
  _registered: [],
  _registeredTarget: null,
  _operationalState: null,
  _terminalRegistrationFailure: false,
  _backofficeCapabilityProviders: new Map(),
  _metrics: {
    attempts: 0,
    successes: 0,
    failures: 0,
    deregistrations: 0,
    lastSuccessAt: null,
    lastFailureAt: null,
  },

  /** Registers this agent with the central runtime lifecycle. */
  init: function () {
    if (SERVICE.DefaultRuntimeLifecycleService) {
      SERVICE.DefaultRuntimeLifecycleService.registerContributor(
        "moduleRegistrationAgent",
        {
          order: 700,
          ready: () => {
            this.start();
            return true;
          },
          drain: () => this.stop(true),
          shutdown: () => this.stop(false),
        },
      );
    }
    if (SERVICE.DefaultHealthService && typeof SERVICE.DefaultHealthService.registerReadinessContributor === "function") {
      try {
        SERVICE.DefaultHealthService.registerReadinessContributor("backofficeRegistration", {
          order: 700,
          required: this.getConfiguration().enabled !== false,
          description: "BackOffice registration and runtime operational state must be current",
          check: () => this.getReadinessStatus(),
        });
      } catch (error) {
        if (!/already registered/i.test(String(error && error.message || ""))) throw error;
      }
    }
    return Promise.resolve(true);
  },

  /** Completes the standard service post-initialization contract. */
  postInit: function () {
    return Promise.resolve(true);
  },
  /** Returns effective registration and heartbeat policy. */
  getConfiguration: function () {
    let config = CONFIG.get("backofficeRegistration");
    if (!config)
      throw new Error("BackOffice registration configuration is missing");
    const timer = value => Number.isSafeInteger(value) && value > 0 && value <= 2147483647;
    if (
      config.enabled !== false &&
      (!config.moduleName ||
        !timer(config.heartbeatIntervalMs) ||
        !timer(config.retryIntervalMs) ||
        (config.requestTimeoutMs !== undefined && !timer(config.requestTimeoutMs)) ||
        (config.leaseTtlMs !== undefined && (!Number.isSafeInteger(config.leaseTtlMs) || config.leaseTtlMs < 1000)) ||
        !Number.isSafeInteger(config.maxModulesPerRegistration) || config.maxModulesPerRegistration < 1 ||
        !Number.isSafeInteger(config.operationalStateTtlMs) ||
        config.operationalStateTtlMs < 1000 ||
        config.operationalStateTtlMs > 60000)
    ) {
      throw new Error("BackOffice registration configuration is incomplete");
    }
    return config;
  },

  /** Starts asynchronous registration and lease renewal without blocking readiness. */
  start: function () {
    let config = this.getConfiguration();
    if (config.enabled === false || this._started) return false;
    this._started = true;
    let schedule = () => {
      if (!this._started) return;
      this._timer = null;
      this.runRegistration()
        .then((success) => {
          if (!this._started || this._terminalRegistrationFailure) return;
          let delay = Number(
            success ? config.heartbeatIntervalMs : config.retryIntervalMs,
          );
          this._timer = setTimeout(schedule, delay);
          if (this._timer.unref) this._timer.unref();
        })
        .catch(() => {
          if (!this._started || this._terminalRegistrationFailure) return;
          this._timer = setTimeout(schedule, Number(config.retryIntervalMs));
          if (this._timer.unref) this._timer.unref();
        });
    };
    this._timer = setTimeout(schedule, 0);
    if (this._timer.unref) this._timer.unref();
    return true;
  },

  /** Returns active local modules, excluding remote-only dependencies using the router's effective topology. */
  getLocalModules: function () {
    return (NODICS.getActiveModules() || []).filter(
      (moduleName) =>
        SERVICE.DefaultRouterService.getModuleServerConfig(
          moduleName,
        ).getOptions().remoteOnly !== true,
    );
  },

  /** Registers one concrete module-owned BackOffice capability provider for this runtime instance. */
  registerBackofficeCapabilityProvider: function (moduleName, provider) {
    if (
      !/^[A-Za-z][A-Za-z0-9_-]{0,127}$/.test(moduleName || "") ||
      !provider ||
      typeof provider.getCapability !== "function"
    ) {
      throw new Error("BackOffice capability provider contract is invalid");
    }
    if (
      this._backofficeCapabilityProviders.has(moduleName) &&
      this._backofficeCapabilityProviders.get(moduleName) !== provider
    ) {
      throw new Error(
        "Duplicate BackOffice capability provider for module " + moduleName,
      );
    }
    this._backofficeCapabilityProviders.set(moduleName, provider);
    return true;
  },

  /** Resolves module-owned capability metadata, retaining configuration only as a disable switch. */
  getBackofficeCapability: function (moduleName, context) {
    let legacy = (CONFIG.get("backofficeCapabilities") || {})[moduleName];
    if (legacy && legacy.enabled === false) return undefined;
    let provider = this._backofficeCapabilityProviders.get(moduleName);
    let capability = provider && provider.getCapability(context || {});
    if (capability && typeof capability.then === "function") {
      throw new Error(
        "BackOffice capability providers must return synchronously during registration",
      );
    }
    if (!capability || capability.enabled === false) return undefined;
    return JSON.parse(JSON.stringify(capability));
  },

  /** Reuses the explicitly enrolled instance identity carried by service credentials. */
  getInstanceId: function () {
    return SERVICE.DefaultInternalAuthenticationProviderService.buildRuntimeIdentityHeaders()[
      "x-nodics-runtime-instance"
    ];
  },

  /** Finds the installed active group that directly requires this active member. */
  getActiveAuthorityGroup: function (moduleName) {
    if (typeof NODICS === "undefined" || typeof NODICS.getRawModule !== "function" ||
        typeof NODICS.isModuleActive !== "function")
      return undefined;
    const parent = NODICS.getRawModule(moduleName)?.parent;
    if (!parent || !NODICS.isModuleActive(parent) || !NODICS.isModuleActive(moduleName))
      return undefined;
    const group = NODICS.getRawModule(parent)?.metaData;
    if (group?.nodics?.kind === "group" && Array.isArray(group.requiredModules) &&
        group.requiredModules.some(name => (NODICS.resolveConfigurationModuleName?.(name) ?? name) === moduleName))
      return parent;
    return undefined;
  },

  /** Selects an explicit module value or the default selected for its active package group's direct members. */
  getModuleAuthoritySelection: function (moduleName, selections) {
    if (Object.hasOwn(selections, moduleName)) {
      const selected = selections[moduleName];
      return selected?.includeMembers === true ? undefined : selected;
    }
    const group = this.getActiveAuthorityGroup(moduleName);
    return group && Object.hasOwn(selections, group) && selections[group]?.includeMembers === true
      ? true : undefined;
  },

  /** Resolves one active canonical family's label for the current publication. */
  getAuthorityFamilyContext: function (selector, publication, moduleName) {
    let ownerName;
    if (typeof selector === "string" && /^[A-Za-z][A-Za-z0-9_.-]{0,127}$/.test(selector)) {
      ownerName = NODICS.resolveConfigurationModuleName?.(selector) ?? selector;
    } else if (selector && typeof selector === "object" && !Array.isArray(selector) &&
        Object.keys(selector).length === 1 && Object.hasOwn(selector, "family") &&
        typeof selector.family === "string" && /^[a-z][a-z0-9_-]{0,63}$/.test(selector.family)) {
      ownerName = NODICS.resolveConfigurationModuleName(selector.family, {
        readOwnerCode: metadata => metadata.nodics.kind === "group" ? metadata.nodics.authorityContextFamily?.code : undefined,
      });
    } else {
      throw new Error("Invalid authority context owner: " + moduleName);
    }
    if (ownerName === undefined || !NODICS.isModuleActive(ownerName)) return undefined;

    const owner = NODICS.getRawModule(ownerName)?.metaData;
    const family = owner?.nodics?.authorityContextFamily;
    if (owner?.name !== ownerName || owner.nodics?.kind !== "group" ||
        (typeof selector === "object" && family?.code !== selector.family) ||
        typeof family?.code !== "string" || !/^[a-z][a-z0-9_-]{0,63}$/.test(family.code) ||
        !Array.isArray(family.publications) || !family.publications.length ||
        new Set(family.publications).size !== family.publications.length ||
        family.publications.some(value => !["STAGED", "ONLINE", "OPERATIONAL"].includes(value)))
      throw new Error("Invalid authority context family: " + ownerName);

    return family.publications.includes(publication) ? family.code + "." + publication.toLowerCase() : undefined;
  },

  /** Derives a context for an exact installed participant or a uniquely placed shared participant. */
  getOwnedAuthorityContext: function (moduleName, selections) {
    if (typeof NODICS === "undefined" || typeof NODICS.getRawModule !== "function" ||
        NODICS.isModuleActive?.(moduleName) !== true) return undefined;
    const module = NODICS.getRawModule(moduleName)?.metaData?.nodics;
    if (!module) return undefined;

    const parent = this.getActiveAuthorityGroup(moduleName);
    const group = parent && !Object.hasOwn(selections, parent) ? parent : undefined;
    const moduleOwner = module.kind === "group" ? undefined : module.authorityContextOwner;
    const owned = moduleOwner === undefined && group
      ? NODICS.getRawModule(group)?.metaData?.nodics?.authorityContextOwner : moduleOwner;
    const publication = CONFIG.get("runtimeRole")?.publication;
    if (owned !== undefined) return this.getAuthorityFamilyContext(owned, publication, moduleName);

    const matches = [];
    for (const ownerName of NODICS.getActiveModules?.() || []) {
      const shared = NODICS.getRawModule(ownerName)?.metaData?.nodics?.authorityContextFamily?.sharedModules;
      if (shared === undefined) continue;
      if (!Array.isArray(shared) || new Set(shared).size !== shared.length ||
          shared.some(name => typeof name !== "string" || !/^[A-Za-z][A-Za-z0-9_.-]{0,127}$/.test(name)))
        throw new Error("Invalid shared authority participants: " + ownerName);
      const participants = shared.map(name => NODICS.resolveConfigurationModuleName?.(name) ?? name);
      if (new Set(participants).size !== participants.length) throw new Error("Duplicate shared authority participant: " + ownerName);
      if (!(module.kind !== "group" && participants.includes(moduleName)) && !participants.includes(group)) continue;
      const context = this.getAuthorityFamilyContext(ownerName, publication, moduleName);
      if (context !== undefined) matches.push(context);
    }
    // A shared capability keeps its per-schema fallback until there is a unique placement.
    return matches.length === 1 ? matches[0] : undefined;
  },

  /** Returns a bounded authority context for a schema/service claim. */
  getAuthorityContext: function (moduleName, schemaName, schema) {
    let configured = CONFIG.get("runtimeAuthorityContexts") || {};
    let schemas = configured.schemas || {};
    let modules = configured.modules || {};
    const selected = this.getModuleAuthoritySelection(moduleName, modules);
    const schemaContext = schema.authorityContext || schema.runtimeAuthority || schemas[moduleName + "." + schemaName];
    const derived = selected === undefined && !schemaContext && !Object.hasOwn(modules, moduleName)
      ? this.getOwnedAuthorityContext(moduleName, modules) : undefined;
    const useDefault = selected === true || derived !== undefined && configured.default != null;
    const moduleContext = useDefault ? configured.default : selected ?? derived;
    if (
      useDefault &&
      (typeof configured.default !== "string" || !configured.default.trim())
    ) {
      throw new Error(
        "Runtime authority context selection requires an explicit default",
      );
    }
    const context = schemaContext || moduleContext || moduleName + "." + schemaName;
    if (typeof context !== "string" || !context.trim())
      throw new Error("Runtime authority context must be a nonempty string");
    return context;
  },

  /** Builds registry authority claims from the local module's materialized schemas. */
  buildAuthorityClaims: function (moduleName, rawModule) {
    let rawSchema = rawModule.rawSchema || {};
    let claims = [];
    Object.keys(rawSchema)
      .sort()
      .forEach((schemaName) => {
        let schema = rawSchema[schemaName];
        if (!schema || typeof schema !== "object") return;
        let authorityContext = this.getAuthorityContext(
          moduleName,
          schemaName,
          schema,
        );
        if (schema.model === true) {
          claims.push({
            kind: "schema",
            moduleName: moduleName,
            claimName: schemaName,
            authorityContext: authorityContext,
          });
        }
        if (schema.service && schema.service.enabled === true) {
          claims.push({
            kind: "service",
            moduleName: moduleName,
            claimName: schemaName,
            authorityContext: authorityContext,
          });
        }
      });
    return claims;
  },

  /** Finds the nearest functional owner without relying on a package name or a fixed group depth. */
  activationPackageOwner: function (rawModule) {
    const seen = new Set();
    for (let current = rawModule; current; current = NODICS.getRawModule(current.parent)) {
      if (current.metaData?.nodics?.functionalModule?.identity) return current;
      if (!current.parent || seen.has(current.parent)) break;
      seen.add(current.parent);
    }
  },

  /** Reads activation defaults on the registering owner runtime, before BackOffice applies deployment routing. */
  getOwnerActivationPackages: function (rawModule) {
    const modules = typeof CONFIG !== "undefined" && CONFIG.get("backofficeFunctionalModuleActivationData")?.modules;
    if (!modules) return [];
    const group = this.activationPackageOwner(rawModule);
    return group ? modules[group.metaData.nodics.functionalModule.identity]?.dataPackages || [] : [];
  },

  /**
   * Select owner-authored routes shared by the enabled source placements. Later deployment layers
   * may narrow or redirect an existing route. A routing override cannot invent a source release.
   * @param {Object} owner Installed peer capability.
   * @param {Object[]} peers Same-deployment peers from the receiver's ownership projection.
   * @param {Object} context Receiver binding context.
   * @param {string[]} targets Local destination modules accepted by the caller.
   * @returns {Object[]} Verified routes only. Registration and execution are independent.
   */
  peerActivationPackages: function (owner, peers, context, targets) {
    const group = this.activationPackageOwner(owner);
    const placements = peers.filter(peer => peer.modules.includes(owner.name));
    if (!group || !placements.length || !context.readRuntimeProperty || !targets.length) return [];
    const key = ["backofficeFunctionalModuleActivationData", "modules",
      group.metaData.nodics.functionalModule.identity, "dataPackages"];
    const routes = new Map();
    for (const source of new Set([group, owner])) {
      const declared = context.readModuleProperty(source.name, key, { optionalProperty: true }) || [];
      const candidates = declared.filter(pack => pack.code.startsWith(owner.name + ":") &&
        targets.includes(pack.targetModule));
      if (!candidates.length) continue;
      const layers = placements.map(peer =>
        context.readRuntimeProperty(peer.serverCode, key, peer.nodeCode, source.name) || []);
      for (const pack of candidates) {
        if (routes.has(pack.code)) throw new Error("Ambiguous owner activation package: " + pack.code);
        const required = pack.required === true && pack.trigger === "ACTIVATION";
        // A group declares activation prerequisites. Optional routes must come from the capability itself.
        if (!required && (source !== owner || pack.required || (pack.trigger && pack.trigger !== "USER"))) continue;
        const matches = layers.every(entries => {
          const effective = entries.find(entry => entry.code === pack.code);
          return effective?.targetModule === pack.targetModule && effective.enabled !== false &&
            effective.required === pack.required && effective.trigger === pack.trigger &&
            this.activationDataTargetServer(effective) === context.serverCode;
        });
        if (matches) routes.set(pack.code, { code: pack.code, targetModule: pack.targetModule, required });
      }
    }
    return [...routes.values()];
  },
  /** Resolves an omitted activation receiver from nConfig's existing functional ownership.
   * @param {Object} pack Advertised package facts plus optional explicit deployment routing.
   * @returns {string|undefined} Explicit target or the unique importable logical server; ambiguity stays unresolved.
   * @override Preserve explicit targets, source-owned defaults, publication bounds and replica coalescing.
   */
  activationDataTargetServer: function (pack) {
    if (pack.targetServer) return pack.targetServer;
    const ownership = typeof SERVICE === "undefined" ? undefined : SERVICE.DefaultDeploymentModuleOwnershipService;
    if (!pack.targetModule || typeof ownership?.functionalModulePlacements !== "function") return undefined;
    const servers = new Set(ownership.functionalModulePlacements(pack.targetModule)
      .filter(placement => ["OPERATIONAL", "STAGED"].includes(placement.publication))
      .map(placement => placement.server).filter(Boolean));
    return servers.size === 1 ? [...servers][0] : undefined;
  },
  /** Returns module-owned activation data packages declared in this module's data manifest. */
  buildActivationDataPackages: function (moduleName, rawModule) {
    if (!rawModule || !rawModule.path) return [];
    let fs = require("fs");
    let path = require("path");
    let manifestPath = path.join(rawModule.path, "data", "manifest.json");
    if (!fs.existsSync(manifestPath)) return [];
    let manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    let sections = (manifest && manifest.sections) || {};
    const defaults = this.getOwnerActivationPackages(rawModule);
    return Object.keys(sections)
      .sort()
      .map((sectionCode) => {
        let section = sections[sectionCode] || {};
        if (section.kind !== "DATA_RELEASE") return undefined;
        if (section.selectionPolicy !== undefined &&
            !["DEFAULT", "EXPLICIT"].includes(section.selectionPolicy)) {
          throw new Error("Data release selectionPolicy must be DEFAULT or EXPLICIT");
        }
        let dataType = String(
          section.dataType ||
            this.inferActivationDataType(section, sectionCode),
        );
        const code = String((manifest.module || moduleName) + ":" + sectionCode);
        const routing = defaults.find(pack => pack.code === code);
        const selected = dataType === "init" && section.selectionPolicy === "EXPLICIT" &&
          routing?.required === true && routing.trigger === "ACTIVATION";
        let isActivationRequired = Boolean(selected) ||
          section.selectionPolicy !== "EXPLICIT" &&
          dataType !== "sample" &&
          section.initialPublicationPolicy !== "ADMIN_INITIATED";
        let pack = {
          code,
          classification: String(
            dataType === "sample"
              ? "sample"
              : section.lifecycle || dataType || "core",
          ).toLowerCase(),
          owner: String(moduleName),
          required: isActivationRequired,
          trigger: isActivationRequired ? "ACTIVATION" : "USER",
          targetModule: routing?.targetModule || String(moduleName),
          operation: "IMPORT",
          dataType: dataType,
        };
        let targetServer =
          typeof NODICS !== "undefined" && NODICS.getServerName
            ? String(NODICS.getServerName() || "")
            : "";
        if (routing?.targetServer) pack.targetServer = routing.targetServer;
        else if (targetServer && pack.targetModule === moduleName) pack.targetServer = targetServer;
        const destination = this.activationDataTargetServer(pack);
        if (destination) pack.targetServer = destination;
        return pack;
      })
      .filter(Boolean);
  },

  /** Infers a release type for activation package descriptors from manifest metadata. */
  inferActivationDataType: function (section, sectionCode) {
    let sourceRoot = String(
      section.sourceRoot || sectionCode || "",
    ).toLowerCase();
    let code = String(sectionCode || "").toLowerCase();
    if (sourceRoot.startsWith("sample") || code.includes("sample"))
      return "sample";
    if (sourceRoot.startsWith("init") || code.includes("init")) return "init";
    return "core";
  },

  /** Identifies functional authority from an existing registration, without package-name exemptions.
   * @param {Object} registration Module registration evidence.
   * @param {Object} [sourceModule] Trusted installed owner descriptor.
   * @returns {boolean} Callable/state authority or explicitly declared functional service authority.
   * @throws {Error} When source-only metadata contradicts authority or a non-callable state owner lacks explicit classification.
   */
  isOwningRegistration: function (registration, sourceModule) {
    const source = this.getModuleOwnershipSource(registration?.moduleName, sourceModule);
    const declared = source?.metaData?.nodics?.runtime?.ownership;
    const scope = this.getModuleOwnershipScope(registration?.moduleName, source);
    const evidence = registration?.clientCallable === true || (Array.isArray(registration?.authorityClaims) && registration.authorityClaims.length > 0);
    if (scope === "sourceOnly" && evidence) throw new Error("Source-only helper cannot expose callable or persisted authority: " + registration.moduleName);
    if (registration?.clientCallable !== true && Array.isArray(registration?.authorityClaims) &&
        registration.authorityClaims.length > 0 && declared === undefined) {
      throw new Error("Non-callable module authority requires explicit installed ownership metadata: " + registration.moduleName);
    }
    return evidence || declared === "functional";
  },

  /** Creates a lazy installed-source reader for one bounded registration operation.
   * @returns {Function} Trusted descriptor reader; retain only until the operation settles.
   * @throws {Error} Propagates canonical discovery failures without fallback or cached authority.
   * @override Preserve loaded-source precedence and fresh discovery between operations.
   */
  createOwnershipSourceResolver: function () {
    let installed, discoveryFailure;
    return moduleName => {
      const loaded = typeof NODICS !== "undefined" && typeof NODICS.getRawModule === "function"
        ? NODICS.getRawModule(moduleName) : undefined;
      if (loaded) return loaded;
      if (typeof UTILS !== "undefined" && typeof UTILS.createInstalledSourceResolver === "function") {
        if (discoveryFailure) throw discoveryFailure;
        try { installed ||= UTILS.createInstalledSourceResolver(); }
        catch (error) { discoveryFailure = error; throw error; }
        return installed(moduleName);
      }
      return this.getModuleOwnershipSource(moduleName);
    };
  },

  /** Reads an installed ownership descriptor, never incoming registration fields.
   * @param {string} moduleName Canonical module identity.
   * @param {Object} [sourceModule] Canonical loader descriptor.
   * @returns {Object|undefined} Trusted descriptor if installed.
   * @throws {Error} If installed discovery is ambiguous or invalid.
   */
  getModuleOwnershipSource: function (moduleName, sourceModule) {
    let source = sourceModule;
    if (!source && typeof NODICS !== "undefined" && typeof NODICS.getRawModule === "function") source = NODICS.getRawModule(moduleName);
    if (!source && typeof UTILS !== "undefined" && typeof UTILS.resolveInstalledSourceDescriptor === "function") source = UTILS.resolveInstalledSourceDescriptor(moduleName);
    return source;
  },

  /** Resolves ownership scope from trusted installed owner metadata, never wire assertions.
   * @param {string} moduleName Canonical module identity.
   * @param {Object} [sourceModule] Trusted source descriptor supplied by the canonical loader.
   * @returns {string} functional, runtimeLocal or sourceOnly; omission defaults to functional.
   * @throws {Error} When declared ownership is invalid or source discovery fails.
   */
  getModuleOwnershipScope: function (moduleName, sourceModule) {
    const source = this.getModuleOwnershipSource(moduleName, sourceModule);
    const scope = source?.metaData?.nodics?.runtime?.ownership;
    if (scope === undefined) return "functional";
    if (!["functional", "runtimeLocal", "sourceOnly"].includes(scope)) throw new Error("Invalid module ownership scope: " + moduleName);
    return scope;
  },

  /** Builds the shared project/environment/module/publication ownership key.
   * @param {Object} coordinates Explicit runtime coordinates and runtimeRole.publication.
   * @param {Object} registration Registration carrying moduleName.
   * @param {Object} [sourceModule] Trusted source descriptor; omitted callers resolve installed metadata.
   * @returns {string} Unambiguous serialized ownership key.
   * @throws {Error} When ownership coordinates are incomplete.
   */
  getModuleOwnershipKey: function (coordinates, registration, sourceModule) {
    const publication = coordinates?.runtimeRole?.publication;
    if (![coordinates?.projectCode, coordinates?.environment, registration?.moduleName].every(value => typeof value === "string" && value.length > 0) ||
        !["STAGED", "ONLINE", "OPERATIONAL"].includes(publication)) throw new Error("Module ownership requires explicit project, environment, module and publication context");
    const parts = [coordinates.projectCode, coordinates.environment, registration.moduleName, publication];
    if (this.getModuleOwnershipScope(registration.moduleName, sourceModule) === "runtimeLocal") {
      if (typeof coordinates.server !== "string" || !coordinates.server) throw new Error("Runtime-local ownership requires an explicit logical server");
      parts.push(coordinates.server);
    }
    return JSON.stringify(parts);
  },

  /** Projects registration authority without tokens, endpoints, providers or registration writes.
   * @param {string} moduleName Canonical active module identity.
   * @param {Object} rawModule Module with effective metadata and materialized rawSchema when available.
   * @returns {Object} Authority evidence; absent effective schemas are explicitly incomplete.
   */
  buildOwnershipEvidence: function (moduleName, rawModule) {
    return { moduleName, ownershipScope: this.getModuleOwnershipScope(moduleName, rawModule), clientCallable: rawModule.metaData?.nodics?.runtime?.router === true,
      authorityClaims: this.buildAuthorityClaims(moduleName, rawModule),
      schemaEvidenceComplete: Object.prototype.hasOwnProperty.call(rawModule, "rawSchema") };
  },

  /** Gets the local low-disclosure readiness route after router activation. */
  getReadinessPath: function () {
    if (!NODICS.getActiveModules?.().includes("system")) return undefined;
    const route = NODICS.getRouter?.("system_health_getreadiness", "system");
    if (route?.active !== false && route?.publicProbe === true && route.secured === false &&
        route.method === "get" && typeof route.url === "string" && route.url.startsWith("/") && !route.url.startsWith("//"))
      return route.url;
    return undefined;
  },

  /** Builds a bounded module registration payload from authoritative runtime metadata. */
  buildRegistration: function (moduleName) {
    const sourceModule = NODICS.getRawModule(moduleName) || {};
    const effectiveModule = NODICS.getModule(moduleName);
    let rawModule = { ...sourceModule, rawSchema: effectiveModule?.rawSchema };
    let metadata = rawModule.metaData || {};
    let nodicsMetadata = metadata.nodics || {};
    let runtime = nodicsMetadata.runtime || {};
    let config = this.getConfiguration();
    let registration = {
      moduleName: moduleName,
      displayName: nodicsMetadata.displayName || moduleName,
      parentModule: rawModule.parent || undefined,
      canonicalIdentity: rawModule.canonicalIdentity || moduleName,
      instanceId: this.getInstanceId(),
      version: metadata.version || "unknown",
      moduleIndex: metadata.index || undefined,
      moduleKind: nodicsMetadata.kind || "unknown",
      capabilities: (nodicsMetadata.owns || []).slice(),
      clientCallable: this.buildOwnershipEvidence(moduleName, rawModule).clientCallable,
      runtime: {
        router: runtime.router === true,
        publish: runtime.publish === true,
        web: runtime.web === true,
      },
      healthPath: config.healthPath === undefined ? this.getReadinessPath() : config.healthPath,
      leaseTtlMs: config.leaseTtlMs,
      authorityClaims: this.buildAuthorityClaims(moduleName, rawModule),
      activationDataPackages: this.buildActivationDataPackages(
        moduleName,
        rawModule,
      ),
    };
    this.isOwningRegistration(registration, rawModule);
    if (nodicsMetadata.functionalModule) {
      registration.functionalModule = JSON.parse(
        JSON.stringify(nodicsMetadata.functionalModule),
      );
    }
    let backoffice = this.getBackofficeCapability(moduleName, {
      moduleName: moduleName,
      rawModule: rawModule,
      runtime: runtime,
    });
    if (backoffice) registration.backoffice = backoffice;
    if (moduleName === "system") {
      const peers = SERVICE.DefaultModuleService?.recentPeerOutcomes?.(config.leaseTtlMs);
      if (peers?.length) registration.peerObservations = peers.slice(-512);
    }
    if (moduleName === "system" && this._configurationObservation &&
        this._configurationObservation.instanceId === registration.instanceId &&
        this._configurationObservation.expiresAt > Date.now()) {
      registration.configurationObservation = { ...this._configurationObservation.receipt };
    }
    if (registration.clientCallable) {
      if (moduleName === "system") {
        try {
          const policy = SERVICE.DefaultLocalResetProviderService?.registrationEvidence();
          if (policy) registration.localReset = policy;
        } catch (_) {
          // A broken reset policy withholds its attestation without breaking general registration.
        }
      }
      const router = SERVICE.DefaultRouterService;
      const route = { moduleName: metadata.prefix || moduleName };
      registration.endpoint = router.prepareUrl(route);
      const httpsEndpoint = router.prepareListeningHttpsUrl?.({ ...route, connectionName: moduleName });
      if (httpsEndpoint) registration.httpsEndpoint = httpsEndpoint;
    }
    return registration;
  },

  /** Resolves the tenant-scoped internal service authorization header. */
  getAuthorizationHeader: function () {
    let tenant = CONFIG.get("defaultTenant");
    if (!tenant) throw new Error("Default tenant configuration is missing");
    let token = NODICS.getInternalAuthToken(tenant);
    return token ? { Authorization: "Bearer " + token } : null;
  },

  /** Returns true when a registration failure can be repaired by refreshing the runtime service token. */
  isRefreshableAuthorizationFailure: function (error) {
    const refusal = error?.metadata?.remoteHttpFailure || error?.remoteHttpFailure;
    return Boolean(refusal && [401, 403].includes(refusal.httpStatus) &&
      ["ERR_AUTH_00001", "ERR_AUTH_00002", "ERR_AUTH_00003"].includes(refusal.code));
  },

  /** Recognizes the registry owner's fixed validation rejection, never message text or an arbitrary HTTP 400. */
  isPermanentRegistrationFailure: function (error) {
    const status = error?.status ?? error?.metadata?.transportFailure?.httpStatus ?? error?.responseCode;
    return error?.code === "ERR_BOF_00000" &&
      (status === 400 || status === "400");
  },

  /** Refreshes tenant-scoped runtime credentials when the authentication owner supports renewal. */
  refreshRegistrationToken: async function () {
    const provider = SERVICE.DefaultInternalAuthenticationProviderService;
    if (!provider || typeof provider.refreshInternalAuthTokens !== "function") return false;
    await provider.refreshInternalAuthTokens();
    return true;
  },

  /** After authenticated registration, refresh committed state without delaying the next lease.
   * Only the next signed System registration can present this observation. Failure is retried by the existing heartbeat.
   */
  observeConfiguration: function (modules) {
    const owner = SERVICE.DefaultRuntimeConfigurationSchemaService;
    if (!modules.includes("system") || typeof owner?.reconcileNode !== "function" || this._configurationPending) return;
    const admission = this._operationalState;
    const instanceId = this.getInstanceId();
    this._configurationObservation = null;
    const checkedAt = Date.now();
    this._configurationPending = Promise.resolve().then(() => owner.reconcileNode(async tenant => {
      const auth = await this.assertModuleOperational("system", tenant);
      if (this._operationalState !== admission || Date.now() >= admission.expiresAt || this._terminalRegistrationFailure)
        throw new Error("Registration changed during configuration recovery");
      if (modules.includes("dynamo") && (admission.modules.get("dynamo") !== true || !auth.modules.includes("dynamo")))
        throw new Error("Configuration owner is inactive");
      return auth;
    })).catch(() => ({ state: "UNAVAILABLE" })).then(receipt => {
      if (this._operationalState === admission && !this._terminalRegistrationFailure && admission.expiresAt > Date.now()) {
        this._configurationObservation = { instanceId, expiresAt: admission.expiresAt, receipt: { ...receipt, checkedAt } };
      }
    }).finally(() => { this._configurationPending = null; });
  },

  /** Registers or renews all locally served module leases in one bounded cycle. */
  runRegistration: function () {
    if (this._terminalRegistrationFailure) return Promise.resolve(false);
    if (this._registrationPromise) return Promise.resolve(false);
    this._registrationPromise = this.performRegistration().finally(() => {
      this._registrationPromise = null;
    });
    return this._registrationPromise;
  },

  /** Performs the single tracked registration operation and records its outcome. */
  performRegistration: async function () {
    if (this._running || this._terminalRegistrationFailure) return false;
    this._running = true;
    this._metrics.attempts++;
    try {
      let config = this.getConfiguration();
      let modules = this.getLocalModules();
      if (modules.length > Number(config.maxModulesPerRegistration))
        throw new Error("Active module registration limit exceeded");
      const buildRequest = () => {
        let header = this.getAuthorizationHeader();
        if (!header) throw new Error("Internal service token is not available");
        return SERVICE.DefaultModuleService.buildRequest({
          moduleName: config.moduleName,
          connectionName: config.connectionName,
          secureTransport: { required: true },
          followRedirects: false,
          apiName: "/registry/instances",
          methodName: "PUT",
          header: Object.assign(
            { "Idempotency-Key": this.getInstanceId() },
            header,
          ),
          requestBody: {
            instanceId: this.getInstanceId(),
            project: NODICS.getEnvironmentName(),
            environment: NODICS.getSelectedEnvironmentName(),
            server: NODICS.getServerName(),
            node: NODICS.getNodeName() || null,
            runtimeRole: CONFIG.get("runtimeRole"),
            registrations: modules.map((moduleName) =>
              this.buildRegistration(moduleName),
            ),
          },
          timeoutMs: config.requestTimeoutMs,
        });
      };
      let response;
      try {
        response = await SERVICE.DefaultModuleService.fetch(buildRequest());
      } catch (error) {
        if (!this.isRefreshableAuthorizationFailure(error)) throw error;
        await this.refreshRegistrationToken();
        response = await SERVICE.DefaultModuleService.fetch(buildRequest());
      }
      this.recordOperationalState(response, modules);
      this.observeConfiguration(modules);
      this._registered = modules;
      this._registeredTarget = { moduleName: config.moduleName, connectionName: config.connectionName };
      this._metrics.successes++;
      this._metrics.lastSuccessAt = new Date().toISOString();
      return true;
    } catch (error) {
      this._configurationObservation = null;
      if (this.isPermanentRegistrationFailure(error)) {
        this._terminalRegistrationFailure = true;
        this._operationalState = null;
      }
      this._metrics.failures++;
      this._metrics.lastFailureAt = new Date().toISOString();
      this._metrics.lastFailureCode =
        error.code || error.name || "REGISTRATION_FAILED";
      this.LOG.warn(
        "BackOffice registration is unavailable; protected workload admission requires fresh operational state",
        {
          server: NODICS.getServerName(),
          code: this._metrics.lastFailureCode,
          reason: String(this._terminalRegistrationFailure ? "Registration metadata or deployment scope requires repair" : error.message || "Registration request failed").slice(
            0,
            256,
          ),
        },
      );
      return false;
    } finally {
      this._running = false;
    }
  },

  /** Keeps the authority response for a bounded period; observations never imply business activation. */
  recordOperationalState: function (response, modules) {
    const data = response?.code === "SUC_BOF_00000" && Object.hasOwn(response, "data")
      ? confirmedModuleResponsePayload(response, 1) : undefined;
    const state = data && data.operationalState;
    if (
      !state || data.instanceId !== this.getInstanceId() || data.registeredModules !== modules.length ||
      state.instanceId !== this.getInstanceId() ||
      state.projectCode !== NODICS.getEnvironmentName() ||
      !Number.isSafeInteger(state.expiresAt) ||
      state.expiresAt <= Date.now() ||
      !Array.isArray(state.modules) ||
      state.modules.length !== modules.length ||
      state.modules.some(item => !item || typeof item !== "object") ||
      new Set(state.modules.map((item) => item.moduleName)).size !==
        modules.length ||
      state.modules.some(
        (item) =>
          !modules.includes(item.moduleName) ||
          typeof item.enabled !== "boolean",
      )
    ) {
      this._operationalState = null;
      throw new Error("Registry operational state is missing or invalid");
    }
    this._operationalState = {
      expiresAt: Math.min(
        state.expiresAt,
        Date.now() + this.getConfiguration().operationalStateTtlMs,
      ),
      modules: new Map(
        state.modules.map((item) => [item.moduleName, item.enabled]),
      ),
    };
  },

  /** Checks bounded activation state and current runtime credentials before an owner accepts protected work. */
  assertModuleOperational: async function (moduleName, tenant) {
    const state = this._operationalState;
    if (
      !state ||
      Date.now() >= state.expiresAt ||
      state.modules.get(moduleName) !== true
    ) {
      throw new CLASSES.NodicsError(
        "ERR_AUTH_00003",
        "Capability is inactive or its operational state is unavailable",
      );
    }
    const token = NODICS.getInternalAuthToken(tenant);
    if (!token)
      throw new CLASSES.NodicsError(
        "ERR_AUTH_00003",
        "Runtime credential is unavailable",
      );
    const verified =
      await SERVICE.DefaultAuthorizationProviderService.authorizeToken({
        authToken: token,
      });
    const auth = confirmedModuleResult(verified, "SUC_SYS_00000");
    if (
      !auth ||
      auth.tokenType !== "service" ||
      auth.tenant !== tenant ||
      !auth.runtimeScope ||
      auth.runtimeScope.instanceCode !== this.getInstanceId() ||
      auth.runtimeScope.projectCode !== NODICS.getEnvironmentName() ||
      auth.runtimeScope.environmentCode !==
        NODICS.getSelectedEnvironmentName() ||
      auth.runtimeScope.serverCode !== NODICS.getServerName() ||
      !Array.isArray(auth.modules) ||
      !auth.modules.includes(moduleName)
    ) {
      throw new CLASSES.NodicsError(
        "ERR_AUTH_00003",
        "Runtime credential does not authorize this capability",
      );
    }
    if (
      state !== this._operationalState ||
      Date.now() >= state.expiresAt ||
      state.modules.get(moduleName) !== true
    ) {
      throw new CLASSES.NodicsError(
        "ERR_AUTH_00003",
        "Capability operational state changed during admission",
      );
    }
    return auth;
  },

  /** Attempts idempotent removal of locally registered leases during drain. */
  deregister: async function () {
    let header = this.getAuthorizationHeader();
    if (!header || !this._registeredTarget || this._registered.length === 0) return false;
    const target = this._registeredTarget;
    const config = this.getConfiguration();
    try {
      const response = await SERVICE.DefaultModuleService.fetch(
        SERVICE.DefaultModuleService.buildRequest({
          ...target,
          secureTransport: { required: true },
          followRedirects: false,
          apiName:
            "/registry/instances/" + encodeURIComponent(this.getInstanceId()),
          methodName: "DELETE",
          header: Object.assign(
            { "Idempotency-Key": this.getInstanceId() + ":delete" },
            header,
          ),
          requestBody: {},
          timeoutMs: config.requestTimeoutMs,
        }),
      );
      const data = response?.code === "SUC_BOF_00001" && Object.hasOwn(response, "data")
        ? confirmedModuleResponsePayload(response, 1) : undefined;
      if (!Number.isSafeInteger(data?.removed) || data.removed < 0) return false;
      this._metrics.deregistrations++;
      return true;
    } catch (error) {
      return false;
    }
  },

  /** Stops heartbeat scheduling and optionally deregisters observed instances. */
  stop: async function (deregister) {
    this._started = false;
    this._operationalState = null;
    if (this._timer) clearTimeout(this._timer);
    this._timer = null;
    if (this._registrationPromise) await this._registrationPromise;
    this._operationalState = null;
    this._terminalRegistrationFailure = false;
    this._configurationObservation = null;
    if (deregister) await this.deregister();
    return true;
  },

  /** Returns a sanitized readiness contribution for System Information and traffic admission. */
  getReadinessStatus: function () {
    const config = this.getConfiguration();
    if (config.enabled === false) return {
      status: "UP",
      reasonCode: "BACKOFFICE_REGISTRATION_DISABLED",
      suggestedAction: "Enable BackOffice registration for governed runtime visibility.",
    };
    if (this._terminalRegistrationFailure) return {
      status: "DOWN",
      reasonCode: "BACKOFFICE_REGISTRATION_REPAIR_REQUIRED",
      lastFailureAt: this._metrics.lastFailureAt || undefined,
      suggestedAction: "Repair module registration metadata or approved deployment scope, then explicitly restart registration.",
    };
    const state = this._operationalState;
    if (state && Date.now() < state.expiresAt) return {
      status: "UP",
      reasonCode: "BACKOFFICE_REGISTRATION_CURRENT",
      lastSuccessAt: this._metrics.lastSuccessAt || undefined,
      observedAt: this._metrics.lastSuccessAt || undefined,
    };
    return {
      status: "DOWN",
      reasonCode: this._metrics.lastFailureCode || "BACKOFFICE_OPERATIONAL_STATE_MISSING",
      lastSuccessAt: this._metrics.lastSuccessAt || undefined,
      lastFailureAt: this._metrics.lastFailureAt || undefined,
      suggestedAction: "Start Platform/BackOffice, verify runtime service credentials, then wait for the registration retry.",
    };
  },

  /** Returns sanitized registration attempt and outcome counters. */
  getDiagnostics: function () {
    return Object.assign({}, this._metrics, {
      registeredModuleCount: this._registered.length,
      readiness: this.getReadinessStatus(),
    });
  },
};
