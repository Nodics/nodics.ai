/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";

const { isDeepStrictEqual } = require("node:util");
let deploymentOwnership = { runtimes: [], assignments: [] };

/**
 * @module config/service/defaultDeploymentModuleOwnershipService
 * @description Derives functional placement from canonical activation graphs; keeps no registry or authored owner catalogue.
 * @layer service
 * @owner config
 * @override A later active module can extend DefaultDeploymentModuleOwnershipService through the service loader using the same artifact name.
 */
module.exports = {
  /** Returns detached non-secret placements from the last successful local graph derivation. */
  runtimePlacements: function () {
    return this.runtimeTopology().filter(placement => placement.instanceCode).map(
      ({ projectCode, environmentCode, serverCode, instanceCode, modules, remoteModuleGrants }) =>
        ({ projectCode, environmentCode, serverCode, instanceCode,
          modules: [...new Set([...modules, ...remoteModuleGrants])].sort() }),
    );
  },

  /** Returns each declared backend placement from the same graph, including nodes and unenrolled placements.
   * @returns {Object[]} Detached deployment coordinates, selected local modules and identity evidence.
   * @override Read the validated graph; observations and remote grants cannot select a local owner.
   */
  runtimeTopology: function () { return structuredClone(deploymentOwnership.runtimes); },

  /**
   * Resolve one admitted service client on this deployment. A route is placement
   * evidence only. A missing, inactive or competing client supplies no decision.
   * @param {string} target Owning receiver module.
   * @param {Object} operation Exact receiver method, path and duty selected by its owner.
   * @param {string} publication Required caller publication.
   * @returns {Object|undefined} Detached placement and its unique calling module.
   */
  operationCaller: function (target, operation, publication) {
    const candidates = [];
    for (const row of this.runtimeTopology()) {
      if (row.projectCode !== NODICS.getEnvironmentName() || row.environmentCode !== NODICS.getSelectedEnvironmentName() ||
          row.runtimeRole?.publication !== publication || !row.remoteModuleGrants?.includes(target)) continue;
      const clients = new Set((row.serviceClients || []).filter(item =>
        item.target === target && item.receiver === NODICS.getServerName() &&
        item.publication === CONFIG.get("runtimeRole")?.publication && item.method === operation.method &&
        item.key === operation.key && item.permission === operation.permission &&
        row.modules.includes(item.caller) && !row.remoteModules.includes(item.caller)).map(item => item.caller));
      for (const caller of clients) candidates.push({ placement: row, caller });
    }
    if (candidates.length === 1) return candidates[0];
  },

  /** Projects declarations of deliberately selected modules for one publication from the resolved deployment graph. */
  selectedModuleMetadata: function (key, publication) {
    const modules = deploymentOwnership.selectedMetadata?.get(publication);
    if (!modules || typeof key !== "string" || !/^[A-Za-z][A-Za-z0-9]*$/.test(key)) return [];
    const declarations = [];
    for (const [moduleName, selections] of modules) {
      const [first, ...others] = [...selections].map(metadata => Object.hasOwn(metadata, key) ? metadata[key] : undefined);
      if (others.some(value => !isDeepStrictEqual(value, first))) throw new Error("Ambiguous selected module metadata: " + moduleName);
      if (first !== undefined) declarations.push({ moduleName, value: first });
    }
    return structuredClone(declarations);
  },

  /** Reads one declared technical group's own metadata and direct physical members on an exact selected deployment. */
  runtimeGroupDeclaration: function (placement, name, key) {
    if (!placement || typeof name !== "string" || !/^[A-Za-z][A-Za-z0-9]*$/.test(key)) return undefined;
    return deploymentOwnership.readGroupDeclaration?.(placement, name, key);
  },

  /** Reads one selected module's existing ordinary owner property through nConfig. */
  readSelectedModuleProperty: function (moduleName, path, publication, options) {
    if (!deploymentOwnership.selectedMetadata?.get(publication)?.has(moduleName) ||
      typeof deploymentOwnership.readModuleProperty !== "function")
      throw new Error("Unknown selected module: " + moduleName);
    return deploymentOwnership.readModuleProperty(moduleName, path, options);
  },

  /** Project the minimum and effective route on every node of one local owner. Never expose configuration or credentials. */
  receiverRoutes: function (name, group, operation, server) {
    return deploymentOwnership.receiverRoutes?.(name, group, operation, server) || [];
  },

  /** Resolve a selected provider's named API from the same Framework source used in discovery. */
  selectedModuleRoute: function (moduleName, publication, group, operation) {
    if (!deploymentOwnership.selectedMetadata?.get(publication)?.has(moduleName)) return undefined;
    const directory = deploymentOwnership.sources.get(moduleName)?.directory;
    if (!directory) return undefined;
    return require("../../../nService/src/service/authentication/defaultRuntimeRemoteScopeService")
      .ownerRoute(directory, moduleName, group, operation);
  },

  /** Projects the functional assignments already computed from the same canonical graph.
   * @param {string} moduleName Logical implementing module identity.
   * @returns {Object[]} Detached module/publication/logical-server placements; no registry or grant is created.
   * @override Keep declared ownership separate from observed leases and remote grants.
   */
  functionalModulePlacements: function (moduleName) {
    return structuredClone(deploymentOwnership.assignments.filter(assignment => assignment.moduleName === moduleName));
  },

  /**
   * Resolves an unambiguous declared receiver and its existing connection alias.
   * @param {string} moduleName Logical implementing module.
   * @param {string} publication Required publication authority.
   * @returns {Object|undefined} Receiver coordinates without execution or lease authority.
   */
  functionalModuleReceiver: function (moduleName, publication) {
    const matches = this.functionalModulePlacements(moduleName).filter(owner => owner.publication === publication);
    if (matches.length !== 1) return undefined;
    const owner = matches[0];
    return { ...owner, connectionName: deploymentOwnership.connections?.get(owner.server) || owner.server };
  },

  /** Gives callers the finalized alias map for their selected deployment. */
  peerAliases: function (context) {
    const placement = deploymentOwnership.runtimes[0];
    if (placement && placement.projectCode === context.projectCode && placement.environmentCode === context.environmentCode)
      return structuredClone(deploymentOwnership.aliases);
  },

  /** Marks aliases and logical module names that must resolve through declared ownership. */
  hasStaticPeerConnection: function (connectionName) {
    return Object.values(deploymentOwnership.aliases || {}).some(names => names.includes(connectionName)) ||
      deploymentOwnership.assignments.some(owner => owner.moduleName === connectionName);
  },

  /**
   * Resolves one cold module peer from the installed graph and existing connection projection.
   * @param {string} moduleName Logical implementing module.
   * @param {Object} authority Validated publication and optional deployment pins.
   * @param {Object} options Explicit, optional connection alias and exact installed owner contribution.
   * @returns {Object|undefined} Exact declared routing evidence without execution or permission authority.
   */
  staticModuleReceiver: function (moduleName, authority, { connectionName, ownerContribution } = {}) {
    const source = deploymentOwnership.sources?.get(moduleName);
    if (!source || source.scope === "sourceOnly" || (source.scope === "runtimeLocal" && !authority.server))
      return undefined;
    const matches = (environment, server) =>
      (!authority.environment || authority.environment === environment) &&
      (!authority.server || authority.server === server);
    const runtimes = deploymentOwnership.runtimes.filter(runtime =>
      runtime.runtimeRole.publication === authority.publication &&
      matches(runtime.environmentCode, runtime.serverCode) &&
      runtime.nodeCode === (authority.node || null) &&
      runtime.modules.includes(moduleName) && !runtime.remoteModules.includes(moduleName));
    const owners = source.scope === "runtimeLocal" ? [...new Set(runtimes.map(runtime => runtime.serverCode))] :
      this.functionalModulePlacements(moduleName).filter(owner => owner.publication === authority.publication &&
        matches(owner.environment, owner.server) &&
        runtimes.some(runtime => runtime.environmentCode === owner.environment && runtime.serverCode === owner.server))
        .map(owner => owner.server);
    if (owners.length !== 1) return undefined;
    const [server] = owners;
    const selected = runtimes.find(runtime => runtime.serverCode === server);
    const peer = deploymentOwnership.peers.get(JSON.stringify([server, authority.node || null]));
    const aliasLists = Object.values(deploymentOwnership.aliases);
    // The live resolver already treats the logical module name as a module
    // selector. Use the qualified owner when there is no bare deployment alias.
    const logicalName = connectionName === moduleName && !aliasLists.some(names => names.includes(connectionName));
    const alias = !connectionName || logicalName ? deploymentOwnership.connections.get(server) : connectionName;
    if (!peer || !alias || ["default", "options"].includes(alias) ||
        !deploymentOwnership.aliases[server]?.includes(alias) ||
        aliasLists.filter(names => names.includes(alias)).length !== 1)
      return undefined;
    if (ownerContribution) {
      const actual = deploymentOwnership.readModuleProperty?.(moduleName, ownerContribution.path, { optionalProperty: true });
      if (actual === undefined || !isDeepStrictEqual(actual, ownerContribution.expected)) return undefined;
    }
    return { projectCode: selected.projectCode, environment: selected.environmentCode, server,
      node: authority.node, runtimeRole: { ...selected.runtimeRole }, connectionName: alias,
      prefix: source.prefix || moduleName,
      contextRoot: peer.contextRoot, nodeEndpoint: authority.node && peer.endpoint ? { ...peer.endpoint } : undefined };
  },

  /** Resolves one common logical receiver for already selected modules and publication. */
  commonFunctionalModuleReceiver: function (modules, publication) {
    if (!Array.isArray(modules) || !modules.length) return undefined;
    const selected = [...new Set(modules)].map(moduleName => this.functionalModuleReceiver(moduleName, publication));
    const [first] = selected;
    if (!first || !selected.every(owner => owner?.projectCode === first.projectCode &&
        owner.environment === first.environment && owner.server === first.server &&
        owner.connectionName === first.connectionName)) return undefined;
    return first;
  },

  /** Computes one owner per publication context from resolved runtime graphs.
   * @param {Object[]} runtimes Canonical graphs with server, publication, modules, explicitModules and explicitGroups.
   * @param {Function} resolveModule Trusted installed-source resolver.
   * @returns {Object[]} Derived module/publication/server assignments.
   * @throws {Error} When source, context or ownership is ambiguous.
   */
  plan: function (runtimes, resolveModule) {
    const claims = new Map();
    const contains = (source, group) => {
      const seen = new Set();
      while (source) {
        if (source.name === group) return true;
        if (seen.has(source.name)) throw new Error("Cyclic module containment: " + source.name);
        seen.add(source.name);
        source = source.parent ? resolveModule(source.parent) : undefined;
      }
      return false;
    };
    for (const runtime of runtimes) {
      if (!runtime.projectCode || !runtime.environment || !runtime.server || !["STAGED", "ONLINE", "OPERATIONAL"].includes(runtime.publication) || !Array.isArray(runtime.modules))
        throw new Error("Functional ownership requires a resolved runtime and publication context");
      const explicit = new Set(runtime.explicitModules || []);
      const groups = runtime.explicitGroups || [];
      const remote = new Set(runtime.remoteModules || []);
      for (const moduleName of runtime.modules) {
        const source = resolveModule(moduleName, runtime);
        if (!source?.metaData?.nodics) throw new Error("Missing installed ownership source: " + moduleName);
        const metadata = source.metaData.nodics, scope = metadata.runtime?.ownership || "functional";
        if (!["functional", "runtimeLocal", "sourceOnly"].includes(scope)) throw new Error("Invalid ownership scope: " + moduleName);
        if (scope === "sourceOnly" && metadata.runtime?.router === true)
          throw new Error("Source-only helper cannot expose callable authority: " + moduleName);
        if (scope !== "functional" || remote.has(moduleName)) continue;
        // Source-only helpers and runtime mechanics are explicitly classified by
        // their owner; functional HTTP, persistence and service authority remains unique.
        if (metadata.runtime?.router !== true && metadata.runtime?.ownership !== "functional") continue;
        const key = JSON.stringify([runtime.projectCode, runtime.environment, moduleName, runtime.publication]);
        if (!claims.has(key)) claims.set(key, { projectCode: runtime.projectCode, environment: runtime.environment, moduleName, publication: runtime.publication, demanded: new Set(), direct: new Set(), grouped: new Set() });
        const claim = claims.get(key);
        claim.demanded.add(runtime.server);
        if (explicit.has(moduleName)) claim.direct.add(runtime.server);
        else if (groups.some(group => contains(source, group))) claim.grouped.add(runtime.server);
      }
    }
    return [...claims.values()].map(claim => {
      const candidates = claim.direct.size ? claim.direct : claim.grouped.size ? claim.grouped : claim.demanded;
      if (candidates.size !== 1) throw new Error("Ambiguous functional owner for " + claim.moduleName + "/" + claim.publication +
        ": " + [...candidates].sort().join(", ") + "; select the capability in one runtime only");
      return { projectCode: claim.projectCode, environment: claim.environment, moduleName: claim.moduleName, publication: claim.publication, server: [...candidates][0] };
    });
  },
  /** Projects sibling activation selections using the shared loader graph and derives remote dependencies.
   * @param {Object} properties Current effective configuration.
   * @param {Object} context Canonical nConfig deployment binding context.
   * @param {Object} initializer Existing initializer property/source helpers.
   * @returns {Object} Effective configuration with source-derived remote module endpoints.
   * @throws {Error} For ambiguous ownership, missing sources or missing selected owner endpoints.
   */
  derive: function (properties, context, initializer) {
    deploymentOwnership = { runtimes: [], assignments: [] };
    const fs = require("node:fs"), path = require("node:path");
    if (!context.roots.project || !context.roots.framework || !context.serverCode)
      return initializer.deriveDeploymentServerReferences(properties, context);
    const discovered = initializer.discoverDeploymentServers(context);
    const servers = discovered.filter(server => server.metadata.nodics.runtimeTooling?.enabled !== false);
    if (!servers.length) return initializer.deriveDeploymentServerReferences(properties, context, discovered);
    const utils = require("../utils/utils"), bindings = require("./defaultConfigurationBindingService");
    const graph = require("./defaultActiveModuleGraphService");
    const records = [], modules = Object.create(null);
    const environmentRoot = fs.realpathSync(context.roots.environment), projectRoot = fs.realpathSync(context.roots.project);
    const frameworkRoot = fs.realpathSync(context.roots.framework);
    for (const root of new Set([frameworkRoot, projectRoot])) {
      utils.collectModuleRecords(root, records, null, { root, visited: new Set(), directories: 0, depth: 0 });
    }
    utils.indexModuleRecords(records, modules);
    const resolve = (name, runtime) => {
      const candidates = Object.values(modules).filter(source => source.name === name);
      if (candidates.length === 1) return candidates[0];
      const selected = runtime && candidates.filter(source => source.path === path.join(environmentRoot, runtime.server) ||
        runtime.nodeName === name && source.parent === runtime.server &&
        source.path.startsWith(path.join(environmentRoot, runtime.server) + path.sep));
      if (selected?.length === 1) return selected[0];
      throw new Error("Missing or ambiguous installed activation source: " + name);
    };
    const defaults = require("../../config/properties");
    const normalizers = new Map();
    const resolveExtension = (selector, runtime) => {
      const normalize = normalizers.get(runtime);
      return typeof selector === "string" && normalize ? normalize(selector) : utils.resolveModuleExtension(selector, modules);
    };
    const scopes = require("../../../nService/src/service/authentication/defaultRuntimeRemoteScopeService");
    const scoped = new Map();
    const runtimes = servers.flatMap(server => {
      // A nested package selected as a loader root has no enclosing runtime parent.
      const rootPaths = new Set(utils.configurationModuleRoots(server.metadata.nodics, frameworkRoot, projectRoot, modules)
        .map(root => path.resolve(frameworkRoot, root)));
      const nodeNames = Object.values(modules).filter(source => source.metaData.nodics?.kind === "node" &&
        source.metaData.nodics.retired !== true && source.metaData.nodics.runtimeTooling?.enabled !== false &&
        source.parent === server.code && source.path.startsWith(path.join(environmentRoot, server.code) + path.sep))
        .map(source => source.name);
      return [undefined, ...nodeNames].map(nodeName => {
        const read = (key, fallback) => {
          try { return initializer.readRuntimeProperty(context, server.code, [key], nodeName); }
          catch (error) {
            if (error.message !== "Configuration reference is unavailable: " + key) throw error;
            return fallback;
          }
        };
        // Both local and peer intent come from the same authored layers. Derived
        // endpoint flags must never feed back into functional owner selection.
        const activeModules = read("activeModules", {}), endpoints = read("servers", {});
        const role = read("runtimeRole", {}), aliases = read("moduleIdentityAliases", defaults.moduleIdentityAliases || {});
        const runtime = { projectCode: context.projectCode, environment: context.environmentCode,
          server: server.code, publication: role.publication, roleCode: role.code, nodeName };
        const normalize = name => initializer.normalizeModuleIdentity(name, { modules, aliases });
        const selection = graph.resolve({ properties: { ...defaults, activeModules,
          dynamoEnabled: read("dynamoEnabled", defaults.dynamoEnabled),
          publishEnabled: role.publication === "STAGED", runtimeRole: role },
          serverName: server.code, rootName: context.environmentCode, nodeName,
          projectName: context.projectCode, projectPath: projectRoot,
          resolveModule: name => {
            const source = resolve(name, runtime);
            return rootPaths.has(source.path) ? { ...source, parent: null } : source;
          }, normalizeModuleIdentity: normalize, moduleRegistry: modules });
        // The narrow peer reader already applied server identity and any node replacement.
        const identity = read("runtimeIdentity", {});
        const listener = endpoints?.default || {};
        const contextRoot = listener.options?.contextRoot || endpoints?.options?.contextRoot;
        const endpoint = listener.endpoint ?
          { ...endpoints.options?.endpointDefaults, ...listener.options?.endpointDefaults, ...listener.endpoint } : undefined;
        const placement = { ...runtime, ...selection, identity, contextRoot, endpoint, remoteModules: Object.entries(endpoints || {})
          .filter(([, options]) => options?.remoteOnly === true).map(([name]) => name) };
        scoped.set(placement, { read, contributions: server.metadata.nodics.runtimeConfigurationContributions });
        normalizers.set(placement, normalize);
        return placement;
      });
    });
    const assignments = this.plan(runtimes, resolve);
    // Resolve the same peer property layers and governed router files before Profile builds its first assignment.
    const files = require("./defaultFilesLoaderService");
    const projections = new Map();
    const projection = placement => {
      if (projections.has(placement)) return projections.get(placement);
      const selected = initializer.deploymentPropertyContext({ projectRoot, frameworkRoot,
        environmentCode: context.environmentCode, serverCode: placement.server, nodeCode: placement.nodeName,
        environmentVariables: context.environmentVariables });
      const layers = [], routers = {}, cache = new Map();
      // Match loadConfigurations. Selected owner defaults precede the first customer layer.
      const { contributions } = scoped.get(placement);
      let selectedDefaults = contributions?.length && initializer.readInactiveModuleConfiguration({}, selected);
      const deployment = initializer.deploymentPropertyLayers(selected);
      const filesAtDeployment = new Set(deployment.map(layer => layer.file).filter(Boolean));
      const active = new Map();
      for (const name of placement.modules) {
        if (placement.remoteModules.includes(name)) continue;
        const source = resolve(name, placement);
        if (active.has(source.index)) throw new Error("Duplicate active module index: " + source.index);
        active.set(source.index, source);
      }
      for (const index of initializer.sortModules([...active.keys()])) {
        const { name, path: directory } = active.get(index);
        if (selectedDefaults && directory.startsWith(projectRoot + path.sep) && !directory.startsWith(frameworkRoot + path.sep)) {
          layers.push({ properties: selectedDefaults, directory: selected.roots.server });
          selectedDefaults = undefined;
        }
        const file = path.join(directory, "config", "properties.js");
        if (!filesAtDeployment.has(file) && fs.existsSync(file))
          layers.push({ properties: initializer.modulePropertySource(file), directory: path.dirname(file) });
        for (const suffix of files.getRouterRegistryFileNames("/src/router/routers.js")) {
          const filePath = directory + suffix;
          if (!fs.existsSync(filePath)) continue;
          if (fs.realpathSync(filePath) !== filePath || !fs.statSync(filePath).isFile()) throw new Error("Invalid receiver route source");
          files.mergeGovernedFile({ mergedFile: routers, incomingFile: require(filePath), sourceModule: name,
            filePath, policy: files.getRouterGovernancePolicy() });
        }
      }
      if (selectedDefaults) layers.push({ properties: selectedDefaults, directory: selected.roots.server });
      layers.push(...deployment);
      const result = { routers, read: key => {
        if (!cache.has(key)) {
          cache.set(key, bindings.resolveLayeredProperty(layers, key, selected, { allowMissing: true }));
        }
        return cache.get(key);
      } };
      projections.set(placement, result);
      return result;
    };
    for (const [runtime, { read, contributions }] of scoped) {
      if (!runtime.identity.instanceCode) continue;
      runtime.serviceClients = [];
      const selection = scopes.project(runtime, assignments, context, read, name => {
        const source = resolve(name, runtime);
        return source.path.startsWith(frameworkRoot + path.sep) ? source.path : undefined;
      }, {
        contributions,
        admitClient: client => runtime.serviceClients.push(client),
        setting: key => projection(runtime).read(key),
        receivers: row => runtimes.filter(peer => peer.server === row.server && peer.publication === row.publication)
          .map(projection),
        kind: name => resolve(name, runtime).metaData.nodics.kind,
        entry: name => {
          const metadata = resolve(name, runtime).metaData;
          return metadata.nodics?.runtimeModule === true && metadata.main === "nodics.js";
        },
      });
      runtime.identity.remoteModules = selection.names;
      runtime.startupTargets = selection.startup;
      runtime.standardIntegrations = selection.integrations;
    }
    const current = runtimes.find(runtime => runtime.server === context.serverCode && runtime.nodeName === (context.nodeCode || undefined));
    if (!current) throw new Error("Selected runtime is not an enabled deployment owner");
    const derived = { servers: {} };
    for (const assignment of assignments) {
      if (assignment.publication !== current.publication || !current.modules.includes(assignment.moduleName)) continue;
      const remote = assignment.server !== current.server;
      if (!remote) {
        const endpoint = properties.servers?.default?.abstractEndpoint || properties.servers?.default?.endpoint;
        if (!endpoint) throw new Error("Selected local owner has no endpoint: " + current.server);
        derived.servers[assignment.moduleName] = { endpoint, remoteOnly: false };
        continue;
      }
      const destination = initializer.readRuntimeProperty(context, assignment.server, ["servers", "default"]);
      const endpoint = destination?.abstractEndpoint || destination?.endpoint;
      if (!endpoint) throw new Error("Selected functional owner has no endpoint: " + assignment.server);
      derived.servers[assignment.moduleName] = { endpoint, remoteOnly: true };
    }
    // Deployment endpoint/protocol overrides remain effective. Ownership itself
    // is derived from activation intent and cannot be reversed by an endpoint flag.
    const effective = initializer.normalizeActiveModuleConfiguration(properties, normalizers.get(current));
    const result = bindings.merge(derived, effective);
    if (current.identity.instanceCode) result.runtimeIdentity = structuredClone(current.identity);
    for (const [name, owner] of Object.entries(derived.servers)) result.servers[name].remoteOnly = owner.remoteOnly;
    if (result.httpHardening?.cors) {
      const router = require("../../../nRouter/src/service/defaultHttpHardeningService");
      result.httpHardening.cors = router.deriveStorefrontCors(result.httpHardening.cors, {
        current, runtimes, assignments, sources: Object.values(modules), resolve,
        readModuleProperty: context.readModuleProperty,
        resolveModuleExtension: resolveExtension,
        resolveConfigurationModule: (name, runtime) =>
          (runtime ? normalizers.get(runtime) : context.resolveConfigurationModule)?.(name) ?? name,
      });
    }
    const sources = new Map();
    const selectedMetadata = new Map();
    for (const runtime of runtimes) {
      const direct = new Set([...runtime.explicitGroups, ...runtime.explicitModules]);
      const remote = new Set(runtime.remoteModules);
      if (!selectedMetadata.has(runtime.publication)) selectedMetadata.set(runtime.publication, new Map());
      const selections = selectedMetadata.get(runtime.publication);
      const select = (name, metadata) => {
        if (remote.has(name) || metadata.runtime?.ownership === "sourceOnly") return;
        if (!selections.has(name)) selections.set(name, new Set());
        selections.get(name).add(metadata);
      };
      for (const moduleName of runtime.modules) {
        const { metaData: metadata, path: directory } = resolve(moduleName, runtime);
        if (!sources.has(moduleName))
          sources.set(moduleName, { prefix: metadata.prefix, scope: metadata.nodics.runtime?.ownership || "functional",
            directory: directory.startsWith(frameworkRoot + path.sep) ? directory : undefined });
        if (remote.has(moduleName)) continue;
        if (metadata.nodics.kind !== "group" || direct.has(moduleName)) select(moduleName, metadata.nodics);
        if (metadata.nodics.kind === "content-pack") {
          for (const selector of [].concat(metadata.nodics.extends || [])) {
            const owner = resolveExtension(selector, runtime);
            if (runtime.modules.includes(owner)) select(owner, resolve(owner, runtime).metaData.nodics);
          }
        }
      }
    }
    const aliases = initializer.deriveDeploymentServerAliases(context, discovered, { runtimes, assignments });
    const aliasLists = Object.values(aliases);
    const connections = new Map(servers.map(({ code, metadata }) => {
      const launchCode = metadata.nodics.runtimeTooling?.code;
      const unique = typeof launchCode === "string" && aliases[code].includes(launchCode) &&
        aliasLists.filter(names => names.includes(launchCode)).length === 1;
      return [code, unique ? launchCode : code];
    }));
    const resolved = initializer.deriveDeploymentServerReferences(result, context, discovered, aliases);
    // Publish a projection of the very same installed activation graph. Identity metadata
    // selects a placement; Profile separately authenticates the installation principal.
    const peers = new Map(runtimes.map(({ server, nodeName, contextRoot, endpoint }) =>
      [JSON.stringify([server, nodeName || null]), { contextRoot, endpoint }]));
    deploymentOwnership = { assignments: structuredClone(assignments), connections, aliases, peers, sources, selectedMetadata,
      receiverRoutes: (name, group, operation, server) => {
        const directory = sources.get(name)?.directory;
        const placements = runtimes.filter(row => row.server === server && row.modules.includes(name) &&
          !row.remoteModules.includes(name));
        if (!placements.length || !directory) return [];
        const baseline = scopes.source(directory, "src/router/routers.js")?.[name]?.[group]?.[operation];
        if (!baseline?.key) return [];
        const select = route => Object.fromEntries(["key", "method", "operation", "controller", "active", "secured",
          "permission", "permissions", "permissionConfig", "accessGroups", "authTokenTypes", "apiExposure"]
          .filter(key => Object.hasOwn(route, key)).map(key => [key, structuredClone(route[key])]));
        return placements.map(row => {
          const peer = projection(row);
          const route = peer.routers[name]?.[group]?.[operation];
          if (!route || route.permissionConfig || baseline.permissionConfig) return undefined;
          return { definition: select(baseline), route: select(route), exposure: structuredClone(peer.read("apiExposure")) };
        });
      },
      readGroupDeclaration: (placement, name, key) => {
        const matches = runtimes.filter(item => item.projectCode === placement.projectCode && item.environment === placement.environmentCode &&
          item.server === placement.serverCode && (item.nodeName || null) === (placement.nodeCode || null) &&
          item.identity.instanceCode === placement.instanceCode);
        if (matches.length !== 1) return undefined;
        const [selected] = matches, local = new Set(selected.modules.filter(module => !selected.remoteModules.includes(module)));
        if (!local.has(name)) return undefined;
        const group = resolve(name, selected), metadata = group.metaData.nodics;
        if (metadata.kind !== "group" || !Object.hasOwn(metadata, key) || !Array.isArray(group.metaData.requiredModules)) return undefined;
        const children = group.metaData.requiredModules.map(selector => resolveExtension(selector, selected));
        if (children.some(child => !local.has(child) || resolve(child, selected).parent !== name)) return undefined;
        return structuredClone({members: children, value: metadata[key]});
      },
      readModuleProperty: context.readModuleProperty, runtimes: runtimes.map(runtime => ({
      projectCode: runtime.projectCode, environmentCode: runtime.environment, serverCode: runtime.server,
      nodeCode: runtime.nodeName || null, runtimeRole: { code: runtime.roleCode, publication: runtime.publication },
      instanceCode: runtime.identity.instanceCode,
      modules: runtime.modules, remoteModules: runtime.remoteModules,
      remoteModuleGrants: runtime.identity.remoteModules || [],
      serviceClients: runtime.serviceClients || [],
      startupTargets: runtime.startupTargets || [],
      standardIntegrations: runtime.standardIntegrations || [],
    })) };
    return resolved;
  },
};
