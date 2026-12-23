/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const _ = require("lodash");
const path = require("node:path");
const moduleUtils = require("../utils/utils");

const databaseControlKeys = new Set(["default", "transactions", "tenantNamespace", "tenantNamespaceBindings"]);

/**
 * @module config/service/DefaultConfigurationBindingService
 * @description Resolves explicit declarative property bindings during the existing nConfig loading sequence, without code evaluation or a separate configuration authority.
 * @layer service
 * @owner config
 * @override Later layers customize source values and bindings. New binding operators require the same bounded bootstrap contract; no arbitrary provider, script or expression execution is supported.
 */
module.exports = {
  /** Returns retired property paths shared by source and durable configuration validation. @returns {Map<string, string>} Paths and the replacement authority for each. */
  getRetiredPropertyPaths: function () {
    return new Map([
      ["configurationValues.remoteEndpoints", "derive peer endpoints from runtime metadata"],
      ["configurationValues.runtimeAuthentication", "use the existing nAuth deployment inputs and Profile grants"],
      ["redisLocalResetMaintenance", "use cache.default.engines.redis.authNamespaceCleanup"],
      ["backofficeLocalReset", "use BackOffice backofficeReset"],
      ["localResetProvider", "use nSystem dataResetProvider"],
      ["backofficeRegistry.operations.production", "use backofficeRegistry.operations.hardening"],
      ["tooling.acceptance.localBootstrap", "use tooling.acceptance.applicationBootstrap"],
      ["installer.applicationBuilder.planning.defaultEnvironment", "derive the default from the selected environment code"],
      ["profileTenantProvisioning", "use Profile's profile.tenantProvisioning policy"],
      ["identityGovernance.migration.runtimeDeploymentBootstrapEnabled", "use profile.tenantProvisioning.runtimeDeploymentBootstrapEnabled when an override is required"],
      ["profileCouponNotifications.enabled", "use the Coupon Offer's stored reminder eligibility"],
      ["digitalCore.couponReminders.enabled", "use the Coupon Offer's stored reminder eligibility"],
      ["order.refunds.policyExceptions", "use the governed Order refund exception approval command"],
      ["eWaste.journey.reviewAssignment", "use the governed eWaste journey policy record"],
      ["loyalty.sampleCredits.approvedSources", "use the governed Loyalty Sample credit approval records"],
      ["cronjob.scheduleDrafts.targets", "use the governed Cron schedule target approval records"],
      ["enterpriseResolution.runtimeLookup.enabled", "derive Profile lookup routing from module ownership and use the governed Profile runtime approval records"],
      ...["pricing", "tax", "inventory", "promotion"].flatMap(owner =>
        ["enabled", "storeCodes", "rootCodes", "rootCodesByStore"].map(key =>
          [owner + ".publication.delivery." + key, "use the approved nPublish Store rollout record"])),
    ]);
  },

  /** Applies a resolved contribution atomically with explicit collection semantics; ordinary arrays retain positional compatibility. @param {Object|Array} inherited Earlier configuration. @param {Object|Array} contribution Resolved contribution. @returns {Object|Array} Independent effective configuration. */
  merge: function (inherited, contribution) {
    return _.mergeWith(
      _.cloneDeep(inherited),
      contribution,
      (previous, next, key, object, source) => {
        if (
          !_.isPlainObject(next) ||
          !["replace", "keyed"].includes(next.$config)
        )
          return undefined;
        if (next.$config === "replace")
          return this.merge(Array.isArray(next.value) ? [] : {}, next.value);
        return this.mergeKeyedCollection(previous, next);
      },
    );
  },

  /**
   * Resolves the concrete default listener's shared context and hosts at the layer
   * being read. A later node or server therefore inherits its effective options.
   * Only these public address fields are projected. TLS and other app options
   * remain under their own receiver policy.
   */
  readListenerProperty: function (parts, read) {
    const value = read(parts);
    if (parts[0] !== "servers" || (parts.length > 1 && parts[1] !== "default")) return value;
    const defaults = [
      ["options", "contextRoot", ["servers", "options", "contextRoot"]],
      ["endpoint", "httpHost", ["servers", "options", "endpointDefaults", "httpHost"]],
      ["endpoint", "httpsHost", ["servers", "options", "endpointDefaults", "httpsHost"]],
    ];
    if (parts.length > 4 || (parts.length > 2 && !defaults.some(([group, field]) =>
      group === parts[2] && (parts.length === 3 || field === parts[3])))) return value;
    if (parts.length === 4 && value !== undefined) return value;

    const listenerPath = ["servers", "default"];
    let listener;
    if (parts.length <= 2) {
      listener = parts.length === 1 ? value?.default : value;
      if (!_.isPlainObject(listener)) return value;
    } else {
      const group = parts[2];
      const attributes = parts.length === 3 ? value : read([...listenerPath, group]);
      if (attributes === undefined && (group !== "options" ||
          read([...listenerPath, "endpoint", "httpPort"]) === undefined &&
          read([...listenerPath, "endpoint", "httpsPort"]) === undefined)) return value;
      listener = { [group]: attributes };
    }
    let result = value;
    for (const [group, field, source] of defaults) {
      const target = [...listenerPath, group, field];
      if (!parts.every((part, i) => target[i] === part)) continue;
      const attributes = listener[group];
      if (attributes === undefined && group !== "options") continue;
      if (attributes !== undefined && (!_.isPlainObject(attributes) || Object.hasOwn(attributes, field))) continue;
      const lookup = path => parts.length === 1 ? _.get(value, path.slice(1)) : read(path);
      const localDefault = group === "endpoint" ? lookup([...listenerPath, "options", "endpointDefaults", field]) : undefined;
      const shared = localDefault === undefined ? lookup(source) : localDefault;
      if (shared === undefined) continue;
      const remaining = target.slice(parts.length);
      if (!remaining.length) return shared;
      if (result === value) result = _.cloneDeep(value) ?? {};
      _.set(result, remaining, shared);
    }
    return result;
  },

  /** Materializes final listener coordinates without changing the source layers used for later overrides. */
  projectDefaultListener: function (properties) {
    if (!properties.servers?.default) return properties;
    const servers = this.readListenerProperty(["servers"], () => properties.servers);
    return servers === properties.servers ? properties : { ...properties, servers };
  },

  /** Resolves a database package selector without changing a database control key or runtime identity. */
  databaseGroupName: function (name, context) {
    if (databaseControlKeys.has(name)) return name;
    if (context.resolveDatabaseGroup) return context.resolveDatabaseGroup(name);
    const rawModules = typeof NODICS === "undefined" ? {} : NODICS.getRawModules?.() || {};
    return moduleUtils.resolveConfigurationGroupName(name, rawModules);
  },

  /** Resolves authored module keys only for maps whose contract selects installed modules. */
  normalizeModuleMap: function (map, keyFor, label) {
    const replacement = map?.$config === "replace";
    const entries = replacement ? map.value : map;
    if (!_.isPlainObject(entries) || Object.hasOwn(entries, "$config")) return map;
    const normalized = Object.create(null);
    for (const [name, value] of Object.entries(entries)) {
      const key = keyFor(name);
      if (Object.hasOwn(normalized, key)) throw new Error("Duplicate " + label + " selector: " + key);
      normalized[key] = value;
    }
    return replacement ? { ...map, value: { ...normalized } } : { ...normalized };
  },

  /** Canonicalizes each selected module map before the normal contribution merge. */
  normalizeModuleProperties: function (properties, context, namespace) {
    let result = properties;
    if ((!namespace || namespace === "database") && properties?.database !== undefined) {
      result = { ...result, database: this.normalizeModuleMap(properties.database,
        name => this.databaseGroupName(name, context), "database group") };
    }
    const authority = properties?.runtimeAuthorityContexts;
    const replacement = authority?.$config === "replace";
    const container = replacement ? authority.value : authority;
    if ((!namespace || namespace === "runtimeAuthorityContexts") && container?.modules !== undefined) {
      const modules = this.normalizeModuleMap(container.modules,
        name => context.resolveConfigurationModule?.(name) ?? name, "authority module");
      const value = { ...container, modules };
      result = { ...result, runtimeAuthorityContexts: replacement ? { ...authority, value } : value };
    }
    return result;
  },

  /** Resolves module segments in their declared namespace. Schema names and signed context values stay exact. */
  configurationPath: function (property, context) {
    const parts = this.propertyPath(property);
    if (parts[0] === "database" && parts.length > 1) parts[1] = this.databaseGroupName(parts[1], context);
    if (parts[0] === "runtimeAuthorityContexts" && parts[1] === "modules" && parts.length > 2)
      parts[2] = context.resolveConfigurationModule?.(parts[2]) ?? parts[2];
    return parts;
  },

  /** Projects one property through the normal contribution boundaries, resolving only its dependencies. @param {Object[]} layers Authored contributions with their file directories. @param {string|string[]} property Bounded path. @param {Object} context Selected runtime binding context. @returns {*} Independent effective property. */
  resolveLayeredProperty: function (layers, property, context, { allowMissing = false } = {}) {
    const cache = new Map(),
      active = new Set(),
      moduleLayers = new Map();
    const read = (input, index) => {
      const parts = this.configurationPath(input, context);
      // Skip unrelated modules for this lookup only. A nested reference can still
      // select an earlier layer belonging to another namespace.
      while (index >= 0 && !Object.hasOwn(layers[index].properties, parts[0])) index--;
      if (index < 0) return undefined;
      const key = JSON.stringify([index, parts]);
      if (cache.has(key)) return _.cloneDeep(cache.get(key));
      if (active.has(key) || active.size >= 64 || cache.size >= 250000)
        throw new Error("Configuration projection cycle or bounded limit");
      active.add(key);
      try {
        const layer = layers[index];
        let properties = layer.properties;
        if (parts[0] === "database" || parts[0] === "runtimeAuthorityContexts") {
          const layerKey = parts[0] + ":" + index;
          if (!moduleLayers.has(layerKey)) moduleLayers.set(layerKey, this.normalizeModuleProperties(properties, context, parts[0]));
          properties = moduleLayers.get(layerKey);
        }
        for (let length = 1; length < parts.length; length++) {
          const prefix = _.get(properties, parts.slice(0, length));
          // An explicit replacement of the parent also replaces its descendants.
          if (prefix !== undefined && (!_.isPlainObject(prefix) || prefix.$config)) {
            const value = _.get(
              read(parts.slice(0, length), index),
              parts.slice(length),
            );
            cache.set(key, _.cloneDeep(value));
            return value;
          }
        }
        const earlier = read(parts, index - 1);
        const declaration = _.get(properties, parts);
        if (declaration === undefined) {
          cache.set(key, _.cloneDeep(earlier));
          return earlier;
        }
        const current = this.resolve(
          { value: declaration },
          {},
          {
            ...context,
            roots: { ...context.roots, file: layer.directory },
            readLayeredProperty: dependency => this.readListenerProperty(dependency, parts => read(parts, index)),
          },
        );
        let value = this.merge({ value: earlier }, current).value;
        if (declaration?.$config && (parts[0] === "database" || parts[0] === "runtimeAuthorityContexts")) {
          const normalized = this.normalizeModuleProperties(_.set({}, parts, value), context, parts[0]);
          value = _.get(normalized, parts);
        }
        cache.set(key, _.cloneDeep(value));
        return value;
      } finally {
        active.delete(key);
      }
    };
    const result = this.readListenerProperty(this.propertyPath(property), parts => read(parts, layers.length - 1));
    if (result === undefined && !allowMissing)
      throw new Error(
        "Configuration reference is unavailable: " +
          this.propertyPath(property).join("."),
      );
    return _.cloneDeep(result);
  },

  /** Merges explicitly identified entries, rejecting ambiguous identities and retaining order for existing entries. Removal is explicit and absent removals are idempotent. @param {Array|undefined} inherited Earlier list. @param {Object} declaration Resolved keyed operation. @returns {Array} Effective entries. */
  mergeKeyedCollection: function (inherited, declaration) {
    if (inherited !== undefined && !Array.isArray(inherited))
      throw new Error(
        "Configuration keyed collection requires an inherited array",
      );
    const entries = inherited || [],
      key = declaration.key;
    const identity = (item) => {
      if (!_.isPlainObject(item) || typeof item[key] !== "string" || !item[key])
        throw new Error(
          "Configuration collection entry requires a string identity",
        );
      return item[key];
    };
    const codes = entries.map(identity),
      updates = declaration.entries.map(identity);
    if (
      new Set(codes).size !== codes.length ||
      new Set(updates).size !== updates.length ||
      updates.some((code) => declaration.remove.includes(code))
    )
      throw new Error("Configuration collection identities conflict");
    const result = entries
      .filter((item) => !declaration.remove.includes(identity(item)))
      .map((item) => _.cloneDeep(item));
    for (const entry of declaration.entries) {
      const position = result.findIndex(
        (item) => identity(item) === identity(entry),
      );
      const value = this.merge(position < 0 ? {} : result[position], entry);
      if (position < 0) result.push(value);
      else result[position] = value;
    }
    return result;
  },

  /** Resolves one authored contribution against already loaded properties and runtime coordinates. @param {Object} contribution Source properties. @param {Object} inherited Earlier effective properties. @param {Object} context Trusted bootstrap coordinates. @returns {Object} Resolved contribution. */
  resolve: function (contribution, inherited = {}, context = {}) {
    const state = {
      contribution: this.normalizeModuleProperties(contribution, context),
      inherited,
      context,
      nodes: 0,
      references: [],
      compositions: new Map(),
    };
    const resolved = this.resolveValue(state.contribution, state, 0, false);
    return this.normalizeModuleProperties(resolved, context);
  },

  /** Walks authored values once, retaining normal object/array semantics and expanding only explicit bindings. @param {*} value Source value. @param {Object} state Resolution state. @param {number} depth Current depth. @param {boolean} arrayItem Whether spread is permitted. @returns {*} Resolved value. */
  resolveValue: function (value, state, depth, arrayItem) {
    if (++state.nodes > 250000 || depth > 64)
      throw new Error(
        "Configuration binding exceeds bounded resolution limits",
      );
    if (!value || typeof value !== "object") return value;
    if (Array.isArray(value)) {
      const result = [];
      for (const item of value) {
        const resolved = this.resolveValue(item, state, depth + 1, true);
        if (item && Object.prototype.hasOwnProperty.call(item, "$config")) {
          if (resolved === undefined) continue;
          if (item.spread === true) {
            if (!Array.isArray(resolved))
              throw new Error("Configuration spread requires an array");
            result.push(...resolved);
            continue;
          }
        }
        result.push(resolved);
      }
      return result;
    }
    if (!_.isPlainObject(value)) return _.cloneDeep(value);
    if (Object.prototype.hasOwnProperty.call(value, "$config")) {
      if (value.spread === true && !arrayItem)
        throw new Error(
          "Configuration spread is only permitted inside an array",
        );
      return this.resolveBinding(value, state, depth + 1);
    }
    const result = {};
    for (const [key, item] of Object.entries(value)) {
      if (["__proto__", "prototype", "constructor"].includes(key))
        throw new Error("Unsafe configuration property key");
      const resolved = this.resolveValue(item, state, depth + 1, false);
      if (resolved !== undefined || !(item && item.$config))
        result[key] = resolved;
    }
    return result;
  },

  /** Validates a bounded property reference without prototype traversal. @param {string|string[]} value Reference path. @returns {string[]} Safe path segments. */
  propertyPath: function (value) {
    const parts = Array.isArray(value)
      ? value.slice()
      : typeof value === "string"
        ? value.split(".")
        : [];
    if (
      !parts.length ||
      parts.length > 32 ||
      parts.some(
        (part) =>
          typeof part !== "string" ||
          !part ||
          ["__proto__", "prototype", "constructor"].includes(part),
      )
    )
      throw new Error("Invalid configuration reference path");
    return parts;
  },

  /** Resolves the finite binding vocabulary; source values never become executable code. @param {Object} binding Declarative binding. @param {Object} state Resolution state. @param {number} depth Current depth. @returns {*} Resolved value. */
  resolveBinding: function (binding, state, depth) {
    const allowed = {
      env: ["name", "names", "aliases", "fallback", "type", "definition"],
      ref: ["path", "fields", "module", "fallback", "overrides", "definition"],
      runtime: ["name", "path", "node", "fields", "overrides"],
      context: ["name", "cases", "suffix", "fallback"],
      path: ["base", "relative"],
      composition: ["name", "field"],
      domainPacks: ["groups"],
      selected: ["name", "field", "includes", "value", "otherwise"],
      all: ["values"],
      replace: ["value"],
      keyed: ["key", "entries", "remove"],
    };
    if (
      !Object.prototype.hasOwnProperty.call(allowed, binding.$config) ||
      Object.keys(binding).some(
        (key) =>
          !["$config", "spread", ...allowed[binding.$config]].includes(key),
      ) ||
      (binding.spread !== undefined && typeof binding.spread !== "boolean")
    )
      throw new Error("Invalid configuration binding declaration");
    const resolve = (value) =>
      this.resolveValue(value, state, depth + 1, false);
    if (binding.$config === "replace") {
      const value = resolve(binding.value);
      if (
        binding.spread !== undefined ||
        (!Array.isArray(value) && !_.isPlainObject(value))
      )
        throw new Error(
          "Configuration replacement requires an object or array",
        );
      return { $config: "replace", value };
    }
    if (binding.$config === "keyed") {
      const entries = resolve(binding.entries || []),
        remove = resolve(binding.remove || []);
      if (
        binding.spread !== undefined ||
        typeof binding.key !== "string" ||
        !/^[A-Za-z][A-Za-z0-9_]*$/.test(binding.key) ||
        ["constructor", "prototype"].includes(binding.key) ||
        !Array.isArray(entries) ||
        !Array.isArray(remove) ||
        entries.length + remove.length > 10000 ||
        remove.some((code) => typeof code !== "string" || !code) ||
        new Set(remove).size !== remove.length
      )
        throw new Error("Invalid configuration keyed collection");
      return { $config: "keyed", key: binding.key, entries, remove };
    }
    if (binding.$config === "env") {
      const definition = binding.definition === undefined ? binding : resolve(binding.definition);
      if (binding.definition !== undefined &&
          (binding.name !== undefined || binding.names !== undefined ||
            binding.aliases !== undefined || binding.type !== undefined ||
            !_.isPlainObject(definition) ||
            Object.keys(definition).some(key => !["name", "names", "aliases", "type", "fallback"].includes(key))))
        throw new Error("Invalid configuration environment definition");
      const { name, names, aliases, type } = definition;
      const fallback = Object.hasOwn(binding, "fallback") ? binding.fallback : definition.fallback;
      const validName = input => typeof input === "string" && /^[A-Z][A-Z0-9_]*$/.test(input);
      const validNames = input => Array.isArray(input) && input.length > 0 && input.length <= 32 &&
        new Set(input).size === input.length && input.every(validName);
      const environment = state.context.environmentVariables || process.env;
      const read = key => Object.prototype.hasOwnProperty.call(environment, key) ? environment[key] : undefined;
      if (names !== undefined) {
        if (name !== undefined || aliases !== undefined || type !== undefined || !validNames(names))
          throw new Error("Invalid configuration environment binding list");
        const values = names.map(read).filter(value => value !== undefined && value !== "");
        return values.length || fallback === undefined ? values : resolve(fallback);
      }
      if (
        !validName(name) ||
        (aliases !== undefined && (!validNames(aliases) || aliases.includes(name))) ||
        (type !== undefined &&
          !["string", "boolean", "number"].includes(type))
      )
        throw new Error("Invalid configuration environment binding");
      const selected = [name].concat(aliases || []).find(key => {
        const value = read(key);
        return value !== undefined && value !== "";
      });
      if (selected === undefined) return resolve(fallback);
      const value = read(selected);
      if (type === "boolean") {
        if (!["true", "false"].includes(value))
          throw new Error(
            "Configuration environment boolean must be true or false: " +
              selected,
          );
        return value === "true";
      }
      if (type === "number") {
        const number = Number(value);
        if (!Number.isFinite(number))
          throw new Error(
            "Configuration environment number must be finite: " + selected,
          );
        return number;
      }
      return value;
    }
    if (binding.$config === "runtime") {
      if (typeof state.context.readRuntimeProperty !== "function")
        throw new Error("Runtime binding requires a selected deployment");
      const path = this.propertyPath(binding.path);
      let value = state.context.readRuntimeProperty(binding.name, binding.path, binding.node);
      // Only an opted-in projection receives the expected native grant identifier.
      if (path.length === 1 && path[0] === "runtimeIdentity" &&
          Array.isArray(binding.fields) && binding.fields.includes("assignmentCode") &&
          _.isPlainObject(value) && !Object.hasOwn(value, "assignmentCode")) {
        const { environmentCode, serverCode } = value;
        if (typeof environmentCode !== "string" || !environmentCode || typeof serverCode !== "string" || !serverCode)
          throw new Error("Runtime assignment projection requires environment and server identity");
        const serviceToken = require("../../../nAuth/src/service/identity/defaultServiceTokenService");
        value = { ...value, assignmentCode: serviceToken.runtimeDeploymentGrantCode(environmentCode, serverCode) };
      }
      return this.overrideProjection(this.projectFields(value, binding.fields), resolve(binding.overrides));
    }
    if (binding.$config === "context") {
      const { suffix, fallback } = binding;
      const coordinates = ["projectCode", "environmentCode", "serverCode", "nodeCode"];
      if ((suffix !== undefined || fallback !== undefined) &&
          (!coordinates.includes(binding.name) || typeof suffix !== "string" ||
            (fallback !== undefined && typeof fallback !== "string"))) {
        throw new Error("Context suffix requires a deployment coordinate and literal strings");
      }
      if (binding.name === "publication") {
        const publication = typeof state.context.readRuntimeProperty === "function"
          ? state.context.readRuntimeProperty(state.context.serverCode, ["runtimeRole", "publication"], state.context.nodeCode)
          : undefined;
        const contexts = ["STAGED", "ONLINE", "OPERATIONAL"];
        if (!contexts.includes(publication)) throw new Error("Explicit valid publication context is required");
        if (binding.cases === undefined) return publication;
        if (!_.isPlainObject(binding.cases) || !Object.keys(binding.cases).length ||
            Object.keys(binding.cases).some(key => !contexts.includes(key)) ||
            !Object.prototype.hasOwnProperty.call(binding.cases, publication)) {
          throw new Error("Publication context requires an explicit bounded case");
        }
        return resolve(binding.cases[publication]);
      }
      if (binding.cases !== undefined) throw new Error("Context cases require publication selection");
      if (binding.name === "moduleCode") {
        if (typeof state.context.readContributionModuleCode !== "function")
          throw new Error("Module context requires an installed configuration contribution");
        return state.context.readContributionModuleCode(state.context.roots?.file);
      }

      if (
        ![
          ...coordinates,
          "projectVersion",
          "frameworkVersion",
        ].includes(binding.name)
      )
        throw new Error("Unknown configuration context field");
      if (["projectVersion", "frameworkVersion"].includes(binding.name)) {
        if (typeof state.context.readPackageVersion !== "function")
          throw new Error(
            "Package version requires a selected runtime context",
          );
        return state.context.readPackageVersion(
          binding.name === "projectVersion" ? "project" : "framework",
        );
      }
      const coordinate = state.context[binding.name];
      if (suffix === undefined) return coordinate;
      if (coordinate == null || coordinate === "") return fallback;
      if (typeof coordinate !== "string") throw new Error("Deployment coordinate must be a string");
      return coordinate + suffix;
    }
    if (binding.$config === "path") {
      const base =
        typeof binding.base === "string" &&
        ["project", "framework", "environment", "server", "file"].includes(
          binding.base,
        )
          ? state.context.roots && state.context.roots[binding.base]
          : resolve(binding.base);
      if (
        typeof base !== "string" ||
        !base ||
        !path.isAbsolute(base) ||
        typeof binding.relative !== "string"
      )
        throw new Error(
          "Configuration path requires a trusted absolute base and relative string",
        );
      return path.resolve(base, binding.relative);
    }
    if (binding.$config === "all") {
      if (
        !Array.isArray(binding.values) ||
        binding.values.length === 0 ||
        binding.values.length > 32
      )
        throw new Error(
          "Configuration all binding requires bounded boolean inputs",
        );
      const values = binding.values.map(resolve);
      if (values.some((value) => typeof value !== "boolean"))
        throw new Error("Configuration all binding requires boolean values");
      return values.every(Boolean);
    }
    if (binding.$config === "ref") {
      const definition = binding.definition === undefined ? binding : resolve(binding.definition);
      if (binding.definition !== undefined &&
          (binding.path !== undefined || binding.module !== undefined || Object.hasOwn(binding, "fallback") ||
            !_.isPlainObject(definition) ||
            Object.keys(definition).some(key => !["path", "fallbackModule"].includes(key)) ||
            typeof definition.fallbackModule !== "string"))
        throw new Error("Invalid configuration reference definition");
      const hasFallback = Object.hasOwn(binding, "fallback") || definition.fallbackModule !== undefined;
      const fallback = () => {
        if (definition.fallbackModule === undefined) return resolve(binding.fallback);
        if (typeof state.context.readModuleProperty !== "function")
          throw new Error("Module reference requires selected deployment roots");
        return state.context.readModuleProperty(definition.fallbackModule, definition.path);
      };
      const project = (value) => this.overrideProjection(
        this.projectFields(
          value === undefined && hasFallback ? fallback() : value,
          binding.fields,
        ),
        resolve(binding.overrides),
      );
      if (binding.module !== undefined) {
        if (typeof state.context.readModuleProperty !== "function") {
          throw new Error("Module reference requires selected deployment roots");
        }
        return project(state.context.readModuleProperty(binding.module, binding.path, {
          optionalOwner: hasFallback,
        }));
      }
      if (typeof state.context.readLayeredProperty === "function") {
        const value = state.context.readLayeredProperty(
          this.propertyPath(definition.path),
        );
        if (value === undefined && !hasFallback)
          throw new Error("Configuration reference is unavailable");
        return project(value);
      }
      const parts = this.configurationPath(definition.path, state.context);
      const read = path => {
        const key = JSON.stringify(path);
        if (state.references.includes(key)) throw new Error("Configuration reference cycle");
        state.references.push(key);
        try {
          // A bound or replaced parent owns its descendants, just as in resolveLayeredProperty.
          for (let length = 1; length < path.length; length++) {
            const parent = path.slice(0, length);
            const prefix = _.get(state.contribution, parent);
            if (prefix !== undefined && (!_.isPlainObject(prefix) || prefix.$config))
              return _.get(read(parent), path.slice(length));
          }
          const earlier = _.get(state.inherited, path);
          const current = _.get(state.contribution, path);
          if (earlier === undefined && current === undefined) return undefined;
          const resolved = resolve(current === undefined ? earlier : current);
          if (current !== undefined && _.isPlainObject(current) && !current.$config && _.isPlainObject(earlier))
            return this.merge(earlier, resolved);
          return this.merge({ value: earlier }, { value: resolved }).value;
        } finally { state.references.pop(); }
      };
      const value = this.readListenerProperty(parts, read);
      if (value === undefined && !hasFallback)
        throw new Error("Configuration reference is unavailable: " + parts.join("."));
      return project(value);
    }
    if (binding.$config === "domainPacks") {
      const groups = binding.groups;
      if (!Array.isArray(groups) || !groups.length || groups.length > 256 ||
          groups.some(code => typeof code !== "string" || !/^[A-Za-z][A-Za-z0-9_.-]{0,127}$/.test(code)) ||
          new Set(groups).size !== groups.length || typeof state.context.readDomainPacks !== "function")
        throw new Error("Domain pack binding requires distinct groups in an installed project");
      return state.context.readDomainPacks(groups);
    }
    if (
      typeof binding.name !== "string" ||
      !/^[A-Za-z][A-Za-z0-9_.-]{0,127}$/.test(binding.name)
    )
      throw new Error("Invalid configuration composition name");
    if (!state.compositions.has(binding.name)) {
      const definitions =
        typeof state.context.readLayeredProperty === "function"
          ? state.context.readLayeredProperty([
              "activeModules",
              "compositions",
            ]) || {}
          : this.merge(
              _.get(state.inherited, "activeModules.compositions", {}),
              _.get(state.contribution, "activeModules.compositions", {}),
            );
      const bootstrapDefinitions =
        typeof state.context.readBootstrapCompositionDefinitions === "function"
          ? state.context.readBootstrapCompositionDefinitions()
          : {};
      // A selected runtime's canonical bootstrap projection already includes
      // later deployment choices. A Framework contribution must not overwrite
      // them while its defaults are being loaded. Explicit layered readers keep
      // their existing dependency boundary and precedence.
      const selectedRuntimeBootstrap =
        typeof state.context.readLayeredProperty !== "function" &&
        typeof state.context.readBootstrapCompositionDefinitions === "function" &&
        state.context.roots &&
        ["project", "environment", "server", "node"].some(key => state.context.roots[key]);
      const effectiveDefinitions = selectedRuntimeBootstrap
        ? this.merge(definitions, bootstrapDefinitions)
        : this.merge(bootstrapDefinitions, definitions);
      if (
        !Object.prototype.hasOwnProperty.call(
          effectiveDefinitions,
          binding.name,
        )
      )
        throw new Error(
          "Configuration composition is unavailable: " + binding.name,
        );
      const definition = effectiveDefinitions[binding.name];
      const domains = definition.domains?.$config === "domainPacks"
        ? resolve(definition.domains) : definition.domains;
      state.compositions.set(
        binding.name,
        this.resolveDomainComposition(
          { ...definition, domains },
          "",
          state.context.environmentVariables || process.env,
        ),
      );
    }
    const composition = state.compositions.get(binding.name);
    // Only a receiver explicitly selecting reference content requires an installed demo pack.
    if (binding.$config === "composition" && binding.field === "referencePacks") {
      if (!composition.frameworkGroups.length) return [];
      if (typeof state.context.readDomainPacks !== "function")
        throw new Error("Reference pack discovery is unavailable");
      return state.context.readDomainPacks(composition.frameworkGroups).map(entry => entry.projectPack);
    }
    const value = binding.field
      ? _.get(composition, this.propertyPath(binding.field))
      : composition;
    if (binding.field && value === undefined)
      throw new Error("Configuration composition field is unavailable");
    if (binding.$config === "selected") {
      if (!Array.isArray(value) || typeof binding.includes !== "string")
        throw new Error(
          "Configuration selected binding requires an array and item name",
        );
      return resolve(
        value.includes(binding.includes) ? binding.value : binding.otherwise,
      );
    }
    return resolve(value);
  },

  /** Applies explicit object deltas to one resolved projection through the ordinary configuration merge. @param {*} value Projected input. @param {Object|undefined} overrides Resolved local differences. @returns {*} Independent merged object when differences are supplied. */
  overrideProjection: function (value, overrides) {
    if (overrides === undefined) return value;
    if (!_.isPlainObject(value) || !_.isPlainObject(overrides) || overrides.$config)
      throw new Error("Configuration projection overrides require plain objects");
    return this.merge(value, overrides);
  },

  /** Projects bounded direct fields from a resolved property without creating another configuration source. @param {*} value Resolved input. @param {string[]} fields Optional selected fields. @returns {*} Independent projection. */
  projectFields: function (value, fields) {
    if (fields === undefined) return value;
    if (
      !Array.isArray(fields) ||
      !fields.length ||
      fields.length > 64 ||
      new Set(fields).size !== fields.length ||
      fields.some(
        (field) =>
          typeof field !== "string" || this.propertyPath(field).length !== 1,
      )
    )
      throw new Error(
        "Configuration projection fields must be distinct property names",
      );
    const pick = (item) => {
      if (
        !_.isPlainObject(item) ||
        fields.some(
          (field) => !Object.prototype.hasOwnProperty.call(item, field),
        )
      )
        throw new Error("Configuration projection field is unavailable");
      return Object.fromEntries(
        fields.map((field) => [field, _.cloneDeep(item[field])]),
      );
    };
    if (Array.isArray(value)) {
      if (value.length > 10000)
        throw new Error("Configuration projection exceeds bounded limits");
      return value.map(pick);
    }
    return pick(value);
  },

  /** Resolves the existing environment-owned domain composition contract for runtime and tooling consumers. @param {Object} config Declared composition. @param {string} value Explicit selection. @param {Object} environment Environment values. @returns {Object} Selected module/contribution facts. */
  resolveDomainComposition: function (
    config = {},
    value = "",
    environment = process.env,
  ) {
    const entries = config.domains || [];
    if (
      !Array.isArray(entries) ||
      entries.length > 256 ||
      entries.some(
        (entry) =>
          !entry ||
          typeof entry.code !== "string" ||
          !/^[A-Za-z][A-Za-z0-9_.-]{0,127}$/.test(entry.code),
      ) ||
      new Set(entries.map((entry) => entry.code)).size !== entries.length
    )
      throw new Error("Invalid environment composition domains");
    const supported = Object.fromEntries(
      entries.map((entry) => [entry.code, entry]),
    );
    const variable = config.environmentVariable;
    if (
      variable !== undefined &&
      (typeof variable !== "string" || !/^[A-Z][A-Z0-9_]*$/.test(variable))
    )
      throw new Error(
        "Composition environmentVariable must be an explicit environment variable name",
      );
    const selection =
      value ||
      (variable ? environment[variable] : "") ||
      config.selection ||
      "all";
    if (typeof selection !== "string")
      throw new Error("Composition selection must be a string");
    const emptySelections = config.emptySelections || ["none"];
    if (
      !Array.isArray(emptySelections) ||
      emptySelections.some((item) => typeof item !== "string")
    )
      throw new Error("Invalid composition emptySelections");
    const requested =
      selection === "all"
        ? entries.map((entry) => entry.code)
        : emptySelections.includes(selection)
          ? []
          : selection
              .split(",")
              .map((item) => item.trim())
              .filter(Boolean);
    const domains = [...new Set(requested)];
    if (
      domains.some(
        (domain) => !Object.prototype.hasOwnProperty.call(supported, domain),
      )
    )
      throw new Error("Unsupported domain composition selection");
    return {
      domains,
      frameworkGroups: domains
        .map((domain) => supported[domain].frameworkGroup)
        .filter(Boolean),
      sharedModules: (config.sharedModules || [])
        .filter(
          (rule) => domains.length >= Number(rule.minSelectedDomains || 0),
        )
        .map((rule) => rule.module)
        .filter(Boolean),
      projectPacks: domains
        .map((domain) => supported[domain].projectPack)
        .filter(Boolean),
    };
  },
};
