/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const _ = require("lodash");
const fs = require("fs");
const path = require("node:path");
const props = require("../../config/properties");
const logger = require("./DefaultLoggerService");
const enumService = require("./defaultEnumService");
const fileLoader = require("./defaultFilesLoaderService");
const classesLoader = require("./defaultClassesHandlerService");
const utils = require("../utils/utils");
const infra = require("./defaultInfraService");
const configurationBindings = require("./defaultConfigurationBindingService");
const replacedCollections = new WeakMap();

/**
 * @module config/service/DefaultFrameworkInitializerService
 * @description Core Nodics startup coordinator. It resolves the active module hierarchy,
 * validates environment/server/node topology, loads layered configuration, initializes
 * global registries, loads services/pipelines/facades/controllers, and executes entity
 * lifecycle hooks in module index order.
 * @layer service
 * @owner config
 * @override Project modules should not normally replace this service wholesale; instead
 * they should contribute module metadata, properties, pre/post scripts, services, pipelines,
 * facades, and controllers through the active module hierarchy. If replacement is required,
 * preserve ordering, validation, and registry contracts documented here.
 *
 * @property {Object} CONFIG Global layered configuration registry.
 * @property {Object} NODICS Global runtime registry for module metadata, active modules, paths, and indexed modules.
 * @property {Object} SERVICE Dynamic service registry loaded from active modules.
 * @property {Object} PIPELINE Dynamic pipeline definition registry loaded from active modules.
 * @property {Object} FACADE Dynamic facade registry loaded from active modules.
 * @property {Object} CONTROLLER Dynamic controller registry loaded from active modules.
 * @property {Object} CLASSES Dynamic class registry loaded from active modules.
 * @property {Object} ENUMS Dynamic enum registry loaded from active modules.
 * @property {Object} TEST Dynamic test registry separated into environment and universal test pools.
 */
const maximumRuntimeConfigurationContributions = 32;
const forbiddenOwnerConfigurationNamespaces = new Set([
  "activeModules", "requiredModules", "runtimeRole", "runtimeIdentity", "servers",
  "database", "authSecurity", "defaultAuthDetail", "__proto__", "prototype", "constructor",
]);

module.exports = {
  /**
   * Initializes the framework initializer service.
   *
   * @param {Object} options Startup options supplied by the Nodics launcher.
   * @returns {Promise<boolean>} Resolves when initialization is complete.
   */
  init: function (options) {
    return new Promise((resolve, reject) => {
      resolve(true);
    });
  },

  /**
   * Finalizes the framework initializer service after entity loading.
   *
   * @param {Object} options Startup options supplied by the Nodics launcher.
   * @returns {Promise<boolean>} Resolves when post-initialization is complete.
   */
  postInit: function (options) {
    return new Promise((resolve, reject) => {
      resolve(true);
    });
  },

  /**
   * Sorts dotted module indexes numerically while preserving hierarchy semantics.
   *
   * @param {string[]} rawData Module index values such as `1.11` or `1000.10.1`.
   * @returns {string[]} Sorted module indexes.
   */
  sortModules: function (rawData) {
    return rawData.slice().sort((left, right) => {
      let leftParts = String(left).split(".").map(Number);
      let rightParts = String(right).split(".").map(Number);
      let length = Math.max(leftParts.length, rightParts.length);
      for (let index = 0; index < length; index++) {
        let difference = (leftParts[index] || 0) - (rightParts[index] || 0);
        if (difference !== 0) return difference;
      }
      return String(left).localeCompare(String(right));
    });
  },

  /**
   * Logs resolved Nodics paths and active module load sequence.
   *
   * @returns {void}
   * @sideEffects Logs runtime paths and exits on missing runtime registry.
   */
  printInfo: function () {
    if (!NODICS) {
      this.LOG.error(
        "System initialization error: options cannot be null or empty",
      );
      process.exit(1);
    }
    this.LOG.info(
      "###   Initializing Nodics, Node based enterprise application solution   ###",
    );
    this.LOG.info(
      "---------------------------------------------------------------------------",
    );
    this.LOG.info("NODICS_HOME   : " + NODICS.getNodicsHome());
    this.LOG.info("NODICS_ENV    : " + NODICS.getEnvironmentPath());
    this.LOG.info("SERVER_ROOT   : " + NODICS.getServerRootPath());
    this.LOG.info("SERVER        : " + NODICS.getServerPath());
    if (NODICS.getNodePath()) {
      this.LOG.info("NODE     : " + NODICS.getNodePath());
    }
    this.LOG.info(
      "---------------------------------------------------------------------------\n",
    );
    this.LOG.info(
      "###   Sequence in which modules have been loaded (Top to Bottom)   ###\n",
    );
    let counter = 1;
    let maxLength = 30;
    let space = " ";
    NODICS.getIndexedModules().forEach((obj, key) => {
      let spaces = maxLength - obj.name.length;
      this.LOG.info(
        "  " +
          (counter < 10 ? "0" + counter : counter) +
          "  module=" +
          obj.name +
          space.repeat(Math.max(0, spaces)) +
          " index=" +
          key,
      );
      counter++;
    });
    console.log();
  },

  /**
   * Resets global runtime registries and validates the initial activation configuration.
   *
   * @returns {void}
   * @sideEffects Reinitializes global `CLASSES`, `ENUMS`, `UTILS`, `SERVICE`, `PIPELINE`, `FACADE`, `CONTROLLER`, and `TEST`.
   * @throws Propagates invalid activation configuration errors.
   */
  prepareOptions: function (discoveryLogger) {
    NODICS.setActiveModules(this.getActiveModules(discoveryLogger));
    this.validateModuleActivationConfiguration();
    replacedCollections.delete(CONFIG);
    CONFIG.setProperties({});
    global.CLASSES = {};
    global.ENUMS = {};
    global.UTILS = {};
    global.SERVICE = {};
    global.PIPELINE = {};
    global.FACADE = {};
    global.CONTROLLER = {};
    global.TEST = {
      nTestPool: {
        data: {
          // Test cases that must execute in a specific environment.
        },
        suites: {
          // Best use case could be testing all created pages.
        },
      },
      uTestPool: {
        data: {
          // This pool for all test cases
        },
        suites: {
          // This pool for all test cases
        },
      },
    };
  },

  /**
   * Returns the documented precedence for configuration loading.
   *
   * @returns {string[]} Human-readable configuration load order.
   */
  getConfigurationLoadOrder: function () {
    return [
      "nodics.foundation/modules/nConfig/config/properties.js",
      "active module /config/properties.js files in module index order",
      "externalPropertyFile entries",
      "tenant properties loaded from active enterprise tenant records",
      "runtime persisted configuration records",
    ];
  },

  /**
   * Logs configuration and environment/server/node load precedence.
   *
   * @returns {void}
   * @sideEffects Writes startup contract information to the logger.
   */
  printConfigurationLoadOrder: function () {
    this.LOG.info("###   Configuration loading contract   ###");
    this.getConfigurationLoadOrder().forEach((entry, index) => {
      this.LOG.info("  " + (index + 1) + ". " + entry);
    });
    this.LOG.info(
      "###   Environment/server/node configuration precedence   ###",
    );
    this.getServerConfigurationLoadOrder().forEach((entry, index) => {
      this.LOG.info("  " + (index + 1) + ". " + entry);
    });
  },

  /**
   * Returns the environment/server/node properties file precedence for the selected runtime.
   *
   * @returns {string[]} Human-readable file descriptions containing resolved file paths.
   */
  getServerConfigurationLoadOrder: function () {
    return [
      "project config: " +
        NODICS.getEnvironmentPath() +
        "/config/properties.js",
      "environment config: " +
        NODICS.getServerRootPath() +
        "/config/properties.js",
      "server config: " + NODICS.getServerPath() + "/config/properties.js",
      NODICS.getNodePath()
        ? "node config: " + NODICS.getNodePath() + "/config/properties.js"
        : null,
    ].filter(Boolean);
  },

  /**
   * Loads and merges environment, server-root, server, and optional node properties.
   *
   * @returns {Object} Merged server properties for startup resolution.
   * @sideEffects Requires discovered property files into Node module cache.
   */
  loadServerProperties: function () {
    const context = this.getPropertyBindingContext(__filename);
    return this.mergeDeploymentPropertyLayers(this.deploymentPropertyLayers(context), context, {});
  },

  /**
   * Returns active module groups with the framework group always first.
   *
   * @param {Object} serverProperties Merged selected-runtime properties.
   * @returns {string[]} Configured active module groups.
   */
  getConfiguredActiveModuleGroups: function (serverProperties) {
    let groups = [];
    this.resolveExtendedModuleGroups(NODICS.getServerName(), groups, []);
    (serverProperties.activeModules
      ? serverProperties.activeModules.groups || []
      : []
    ).forEach((groupName) => {
      this.resolveExtendedModuleGroups(groupName, groups, []);
    });
    return groups;
  },

  /**
   * Resolves a configured module selector against canonical runtime discoveries.
   *
   * Exact registrations take precedence. A governed legacy alias or unique
   * short selector may refer to an existing module without renaming it.
   *
   * @param {string} moduleName Configured module selector.
   * @param {Object} [options] Trusted registry and governed alias overrides for an isolated projection.
   * @returns {string} Canonical module identity used for discovery and activation.
   */
  normalizeModuleIdentity: function (moduleName, { modules, aliases } = {}) {
    const registry = modules ?? (typeof NODICS !== "undefined" ? NODICS?.getRawModules?.() : undefined) ?? {};
    if (Object.hasOwn(registry, moduleName)) return moduleName;
    let configurationReady =
      typeof CONFIG !== "undefined" &&
      CONFIG &&
      typeof CONFIG.get === "function" &&
      typeof CONFIG.getProperties === "function" &&
      CONFIG.getProperties();
    const configuredAliases = aliases ?? (configurationReady
      ? CONFIG.get("moduleIdentityAliases") || {}
      : props.moduleIdentityAliases || {});
    const selected = Object.hasOwn(configuredAliases, moduleName) ? configuredAliases[moduleName] : moduleName;
    return utils.resolveConfigurationModuleName(selected, registry);
  },

  /** Exposes canonical module names in effective activation properties while retaining group member selectors. */
  normalizeActiveModuleConfiguration: function (properties, normalize = name => this.normalizeModuleIdentity(name)) {
    const active = properties?.activeModules;
    if (!_.isPlainObject(active)) return properties;
    const resolved = { ...active };
    if (Array.isArray(active.groups)) resolved.groups = active.groups.map(group => {
      if (typeof group !== "string") return group;
      const separator = group.indexOf(":");
      return separator < 0 ? normalize(group) : normalize(group.slice(0, separator)) + group.slice(separator);
    });
    if (Array.isArray(active.modules)) resolved.modules = active.modules.map(name =>
      typeof name === "string" ? normalize(name) : name);
    return { ...properties, activeModules: resolved };
  },

  /** Resolves functional availability independently from index-based loading. */
  resolveExtendedModuleGroups: function (moduleName, groups, visiting) {
    moduleName = this.normalizeModuleIdentity(moduleName);
    let moduleObject = NODICS.getRawModule(moduleName);
    if (!moduleObject)
      this.failConfiguration(
        "extends references unknown module: " + moduleName,
      );
    if (visiting.includes(moduleName)) {
      this.failConfiguration(
        "circular module extends hierarchy: " +
          visiting.concat([moduleName]).join(" -> "),
      );
    }
    let metadata = this.getModuleNodicsMetadata(moduleObject);
    let parents = metadata.extends || [];
    if (!Array.isArray(parents)) parents = [parents];
    parents.filter(Boolean).forEach((selector) => {
      const parentName = typeof selector === "string" ? selector :
        (NODICS.resolveModuleExtension?.(selector) ?? utils.resolveModuleExtension(selector, NODICS.getRawModules?.()));
      this.resolveExtendedModuleGroups(
        parentName,
        groups,
        visiting.concat([moduleName]),
      );
    });
    if (metadata.kind === "group" && !groups.includes(moduleName))
      groups.push(moduleName);
  },

  /**
   * Returns configured active modules plus the selected node without mutating configuration.
   *
   * @param {Object} serverProperties Merged selected-runtime properties.
   * @returns {string[]} Configured active module names.
   */
  getConfiguredActiveModuleNames: function (serverProperties) {
    let configuredModules = [].concat(
      serverProperties.activeModules
        ? serverProperties.activeModules.modules || []
        : [],
    );
    if (
      NODICS.getNodePath() &&
      !configuredModules.includes(NODICS.getNodeName())
    ) {
      configuredModules.push(NODICS.getNodeName());
    }
    return configuredModules;
  },

  /**
   * Returns module endpoint names declared under `servers.*` configuration.
   *
   * Endpoint coordinates describe where a module can be reached. They do not
   * activate that module locally; local activation remains owned by `activeModules`.
   *
   * @param {Object} serverProperties Merged selected-runtime properties.
   * @returns {string[]} Configured module endpoint names, excluding framework control keys.
   */
  getConfiguredServerEndpointNames: function (serverProperties) {
    return Object.keys(serverProperties.servers || {}).filter((moduleName) => {
      return moduleName !== "default" && moduleName !== "options";
    });
  },

  /**
   * Returns configured endpoint names for modules that are not active in this process.
   *
   * @param {Object} serverProperties Merged selected-runtime properties.
   * @returns {string[]} Remote module endpoint names.
   */
  getConfiguredRemoteModuleNames: function (serverProperties) {
    return this.getConfiguredServerEndpointNames(serverProperties).filter(
      (moduleName) => {
        return !NODICS.isModuleActive(moduleName);
      },
    );
  },

  /**
   * Returns the selected runtime topology sequence in parent-to-child order.
   *
   * The sequence is derived from startup selection and parent relationships:
   * environment group -> environment/server-root -> server -> optional node.
   *
   * @returns {string[]} Selected runtime module names.
   */
  getSelectedRuntimeModuleNames: function () {
    return [
      NODICS.getEnvironmentName(),
      NODICS.getServerRootName(),
      NODICS.getServerName(),
      NODICS.getNodeName(),
    ].filter(Boolean);
  },

  /**
   * Adds one module to the active list when metadata marks it loadable in the current runtime.
   *
   * Explicit server activation accepts every runtime-loadable package kind so
   * customer data/content packs can be selected without becoming group
   * children. Plain group activation remains limited to standard always-
   * loadable kinds or publish-enabled modules.
   *
   * @param {Object} prop Effective startup properties controlling optional runtime kinds.
   * @param {string} moduleName Module name to add.
   * @param {string[]} modules Mutable active module list.
   * @param {Object} [options] Activation options.
   * @param {boolean} [options.explicit=false] True when the module was named directly by runtime configuration.
   * @returns {boolean} True when the module was added.
   */
  addRuntimeActiveModule: function (prop, moduleName, modules, options) {
    options = options || {};
    moduleName = this.normalizeModuleIdentity(moduleName);
    if (!moduleName || modules.includes(moduleName)) return false;
    let moduleObject = NODICS.getRawModule(moduleName);
    if (!moduleObject)
      this.failConfiguration(
        "active module references unknown module: " + moduleName,
      );
    if (
      moduleName === this.normalizeModuleIdentity(prop.dynamoModuleName || props.dynamoModuleName) &&
      prop.dynamoEnabled !== true
    )
      return false;
    let metadata = this.getModuleNodicsMetadata(moduleObject);
    if (
      (options.explicit &&
        metadata.runtimeModule !== false &&
        metadata.loadableByNodicsModuleLoader !== false) ||
      (utils.isPublishModule(moduleObject.metaData) && prop.publishEnabled === true) ||
      utils.isAlwaysLoadableModule(moduleObject.metaData)
    ) {
      modules.push(moduleName);
      return true;
    }
    return false;
  },

  /**
   * Adds a group package without recursively activating every child capability.
   *
   * Selector syntax such as `group:selector` remains an explicit local module
   * selection mechanism. Plain group activation only
   * loads the group package itself so it can contribute configuration/defaults.
   *
   * @param {Object} prop Effective startup properties.
   * @param {string} groupName Group module name, optionally followed by a selector.
   * @param {string[]} modules Mutable active module list.
   * @returns {void}
   */
  prepareModuleLevelActiveGroup: function (prop, groupName, modules) {
    if (!groupName) return;
    let moduleName = groupName;
    let selector = null;
    if (moduleName.indexOf(":") > 0) {
      selector = moduleName.substring(moduleName.indexOf(":") + 1);
      moduleName = moduleName.substring(0, moduleName.indexOf(":"));
    }
    moduleName = this.normalizeModuleIdentity(moduleName);
    let moduleObject = NODICS.getRawModule(moduleName);
    if (!moduleObject)
      this.failConfiguration(
        "activeModules.groups references unknown module: " + moduleName,
      );
    this.addRuntimeActiveModule(prop, moduleName, modules);
    if (
      selector &&
      moduleObject.metaData[selector] &&
      moduleObject.metaData[selector].length > 0
    ) {
      moduleObject.metaData[selector].forEach((childName) => {
        this.addRuntimeActiveModule(prop, childName, modules, {
          explicit: true,
        });
      });
    }
  },

  /**
   * Resolves active modules from nodics.foundation, configured groups/modules, selected node, parents, and dependencies.
   *
   * @returns {string[]} Active module names that should participate in startup.
   * @sideEffects Defers file logging until all configuration layers have been validated.
   */
  getActiveModules: function (discoveryLogger) {
    const serverProperties = this.deriveRuntimePublicationFlag(this.loadServerProperties());
    const prop = this.deriveRuntimePublicationFlag(_.merge({}, props, serverProperties));
    // The server layer alone cannot select a file destination for a node.
    this.LOG = discoveryLogger || logger.createLogger("DefaultModuleInitializerService", {
      ...prop.log,
      transports: _.omit(prop.log.transports, "file"),
    });
    // Discover missing explicit dependencies only inside canonical trusted installation
    // roots. Stage descriptors until the complete graph passes cycle/admission checks.
    let installedIndex, installed;
    const discovered = Object.create(null);
    const getInstalledIndex = () => installedIndex ||= utils.readInstalledSourceIndex();
    const normalize = name => {
      if (NODICS.getRawModule(name)) return name;
      const selected = this.normalizeModuleIdentity(name, { modules: {}, aliases: prop.moduleIdentityAliases });
      if (NODICS.getRawModule(selected) || typeof selected !== "string" || !/^[A-Za-z][A-Za-z0-9_-]*$/.test(selected)) {
        return selected;
      }
      const available = typeof NODICS.getNodicsHome === "function" && typeof NODICS.getCustomHome === "function"
        ? getInstalledIndex().modules : NODICS.getRawModules?.();
      return utils.resolveConfigurationModuleName(selected, available);
    };
    const resolveModule = name => {
      const existing = NODICS.getRawModule(name);
      if (existing) return existing;
      if (!installed) installed = utils.createInstalledSourceResolver(undefined, getInstalledIndex());
      const descriptor = installed(name, { ordinaryProperty: true });
      discovered[descriptor.registryKey || descriptor.name] = descriptor;
      return descriptor;
    };
    const selection = require("./defaultActiveModuleGraphService").resolve({
      properties: prop,
      serverName: NODICS.getServerName(),
      rootName: NODICS.getServerRootName(),
      nodeName: NODICS.getNodeName(),
      projectName: NODICS.getEnvironmentName(),
      projectPath: NODICS.getEnvironmentPath(),
      resolveModule,
      normalizeModuleIdentity: normalize,
      resolveModuleExtension: selector => utils.resolveModuleExtension(selector,
        typeof NODICS.getNodicsHome === "function" && typeof NODICS.getCustomHome === "function"
          ? getInstalledIndex().modules : NODICS.getRawModules?.()),
    });
    // Inherited group containers validate their declared members as metadata,
    // but do not activate those members unless the group was an entry selection.
    for (const name of selection.modules) {
      const descriptor = resolveModule(name);
      if (utils.getModuleKind(descriptor.metaData) === "group") {
        const required = descriptor.metaData.requiredModules || [];
        this.validateArrayProperty(required, name + ".requiredModules");
        required.forEach(dependency => resolveModule(normalize(dependency)));
      }
    }
    if (Object.keys(discovered).length) {
      NODICS.addRawModules({ ...NODICS.getRawModules(), ...discovered });
    }
    return selection.modules;
  },

  /**
   * Raises a standardized configuration validation failure.
   *
   * @param {string} message Validation failure detail.
   * @returns {never}
   * @throws {Error} Always throws invalid Nodics configuration error.
   */
  failConfiguration: function (message) {
    throw new Error("Invalid Nodics configuration: " + message);
  },

  /**
   * Validates that a configuration property is an array.
   *
   * @param {*} value Configuration value.
   * @param {string} propertyPath Human-readable property path.
   * @returns {void}
   * @throws Invalid configuration error when the value is not an array.
   */
  validateArrayProperty: function (value, propertyPath) {
    if (!Array.isArray(value)) {
      this.failConfiguration(propertyPath + " must be an array");
    }
  },

  /**
   * Validates that a module reference exists in raw module metadata.
   *
   * @param {string} moduleName Referenced module name.
   * @param {string} source Configuration source for diagnostics.
   * @returns {void}
   * @throws Invalid configuration error when the module cannot be resolved.
   */
  validateModuleReference: function (moduleName, source) {
    moduleName = this.normalizeModuleIdentity(moduleName);
    if (!moduleName || !NODICS.getRawModule(moduleName)) {
      this.failConfiguration(
        source + " references unknown module: " + moduleName,
      );
    }
  },

  /**
   * Returns the standardized Nodics module metadata block for a runtime module.
   *
   * @param {Object} moduleObject Raw module object from the Nodics registry.
   * @returns {Object} Nodics metadata from package.json.
   */
  getModuleNodicsMetadata: function (moduleObject) {
    return utils.getNodicsMetadata(moduleObject && moduleObject.metaData);
  },

  /**
   * Validates the finalized module metadata contract.
   *
   * @param {Object} moduleObject Raw module object from the Nodics registry.
   * @returns {void}
   * @throws Invalid configuration error when legacy or incomplete metadata is found.
   */
  validateModuleMetadataContract: function (moduleObject) {
    if (!moduleObject || !moduleObject.metaData) {
      this.failConfiguration("runtime module metadata is missing");
    }
    let moduleName = moduleObject.name || moduleObject.metaData.name;
    let nodics = this.getModuleNodicsMetadata(moduleObject);
    if (moduleObject.metaData.type) {
      this.failConfiguration(
        moduleName +
          " must not use package.json.type for Nodics module classification; use package.json.nodics.kind",
      );
    }
    if (nodics.moduleType) {
      this.failConfiguration(
        moduleName +
          " must not use package.json.nodics.moduleType; use package.json.nodics.kind",
      );
    }
    if (!nodics.kind) {
      this.failConfiguration(
        moduleName + " must define package.json.nodics.kind",
      );
    }
    if (
      typeof nodics.displayName !== "string" ||
      !nodics.displayName.trim() ||
      nodics.displayName.length > 160
    ) {
      this.failConfiguration(
        moduleName + " must define a bounded package.json.nodics.displayName",
      );
    }
    if (!nodics.runtime || typeof nodics.runtime !== "object") {
      this.failConfiguration(
        moduleName + " must define package.json.nodics.runtime",
      );
    }
    ["router", "publish", "web"].forEach((flag) => {
      if (typeof nodics.runtime[flag] !== "boolean") {
        this.failConfiguration(
          moduleName + " nodics.runtime." + flag + " must be a boolean",
        );
      }
    });
    if (!Array.isArray(nodics.owns)) {
      this.failConfiguration(
        moduleName + " must define package.json.nodics.owns as an array",
      );
    }
  },

  /**
   * Validates metadata for all raw runtime modules.
   *
   * @returns {void}
   * @throws Invalid configuration error for stale or incomplete metadata.
   */
  validateRuntimeModuleMetadata: function () {
    _.each(NODICS.getRawModules(), (moduleObject) => {
      this.validateModuleMetadataContract(moduleObject);
    });
  },

  /**
   * Validates that a runtime module has the expected Nodics kind.
   *
   * @param {string} moduleName Module name to validate.
   * @param {string|string[]} expectedKind Allowed kind or kinds.
   * @param {string} source Diagnostic source.
   * @returns {void}
   * @throws Invalid configuration error when the module has a different kind.
   */
  validateModuleKind: function (moduleName, expectedKind, source) {
    moduleName = this.normalizeModuleIdentity(moduleName);
    this.validateModuleReference(moduleName, source);
    let moduleObject = NODICS.getRawModule(moduleName);
    let kind = this.getModuleNodicsMetadata(moduleObject).kind;
    let allowedKinds = Array.isArray(expectedKind)
      ? expectedKind
      : [expectedKind];
    if (!allowedKinds.includes(kind)) {
      this.failConfiguration(
        source +
          " module " +
          moduleName +
          " must have nodics.kind " +
          allowedKinds.join(" or ") +
          ", found: " +
          kind,
      );
    }
  },

  /**
   * Validates selected environment group, environment, server, and optional node kinds.
   *
   * @returns {void}
   * @throws Invalid configuration error when selected runtime modules do not match the topology contract.
   */
  validateSelectedRuntimeKinds: function () {
    this.validateModuleKind(
      NODICS.getEnvironmentName(),
      "application",
      "selected project",
    );
    this.validateModuleKind(
      NODICS.getServerRootName(),
      ["group", "environment"],
      "selected environment",
    );
    this.validateModuleKind(
      NODICS.getServerName(),
      "server",
      "selected server",
    );
    if (NODICS.getNodeName()) {
      this.validateModuleKind(NODICS.getNodeName(), "node", "selected node");
    }
  },

  /**
   * Validates that selected runtime hierarchy modules provide their configuration files.
   *
   * @returns {void}
   * @throws Invalid configuration error when a selected runtime config file is missing.
   */
  validateSelectedRuntimeConfigurationFiles: function () {
    [
      { label: "project", path: NODICS.getEnvironmentPath() },
      { label: "environment", path: NODICS.getServerRootPath() },
      { label: "server", path: NODICS.getServerPath() },
      NODICS.getNodePath()
        ? { label: "node", path: NODICS.getNodePath() }
        : null,
    ]
      .filter(Boolean)
      .forEach((entry) => {
        let propertiesFile = entry.path + "/config/properties.js";
        if (!fs.existsSync(propertiesFile)) {
          this.failConfiguration(
            "selected " +
              entry.label +
              " must provide config/properties.js: " +
              propertiesFile,
          );
        }
      });
  },

  /**
   * Validates required module dependencies for active modules.
   *
   * @returns {void}
   * @throws Invalid configuration error when dependencies are missing, inactive, or load after the dependent module.
   */
  validateRequiredModuleDependencies: function () {
    NODICS.getActiveModules().forEach((moduleName) => {
      let moduleObject = NODICS.getRawModule(moduleName);
      let moduleKind = this.getModuleNodicsMetadata(moduleObject).kind;
      let requiredModules = moduleObject.metaData.requiredModules || [];
      this.validateArrayProperty(
        requiredModules,
        moduleName + ".requiredModules",
      );
      requiredModules.forEach((selector) => {
        const requiredModuleName = this.normalizeModuleIdentity(selector);
        this.validateModuleReference(
          requiredModuleName,
          moduleName + ".requiredModules",
        );
        if (
          moduleKind !== "group" &&
          !NODICS.isModuleActive(requiredModuleName)
        ) {
          this.failConfiguration(
            moduleName + " requires inactive module: " + requiredModuleName,
          );
        }
        this.validateModuleIndexOrder(
          NODICS.getRawModule(requiredModuleName),
          moduleObject,
          moduleName + " requiredModules",
        );
      });
    });
  },

  /** Validates derived functional ownership without creating a placement authority.
   * @param {Object[]} runtimes Resolved project/environment/server coordinates with runtimeRole and registrations from the registration builder.
   * @param {Function} [resolveSource] Trusted installed-source descriptor lookup for offline callers.
   * @returns {boolean} True when functional owners are unique and local mechanics are server-scoped.
   * @throws {Error} For incomplete contexts or duplicate functional ownership.
   */
  validateRuntimeModuleOwnership: function (runtimes, resolveSource) {
    const agent = require("../../../nService/src/service/module/defaultModuleRegistrationAgentService");
    const owners = new Map();
    for (const runtime of runtimes) {
      if (!runtime.server || !Array.isArray(runtime.registrations)) this.failConfiguration("Ownership validation requires resolved registration evidence");
      for (const registration of runtime.registrations) {
        const source = resolveSource ? resolveSource(registration.moduleName, runtime) : undefined;
        const scope = agent.getModuleOwnershipScope(registration.moduleName, source);
        if (registration.ownershipScope !== undefined && registration.ownershipScope !== scope) this.failConfiguration("Ownership evidence differs from installed source: " + registration.moduleName);
        const key = agent.getModuleOwnershipKey(runtime, registration, source);
        if (registration.schemaEvidenceComplete !== true) this.failConfiguration("Incomplete schema ownership evidence: " + registration.moduleName);
        if (!agent.isOwningRegistration(registration, source)) continue;
        const previous = owners.get(key);
        if (previous && previous !== runtime.server) this.failConfiguration("Duplicate module owner " + key + ": " + previous + ", " + runtime.server);
        owners.set(key, runtime.server);
      }
    }
    return true;
  },

  /**
   * Validates server topology smoke-test configuration when a project defines it.
   *
   * @param {Object} serverProperties Merged server properties.
   * @returns {void}
   * @throws Invalid configuration error for missing servers, invalid kinds, duplicate entries, or bad communication checks.
   */
  validateRuntimeTopologyConfiguration: function (serverProperties) {
    let runtimeTopology = _.get(serverProperties, "test.runtimeTopology");
    if (!runtimeTopology) {
      return;
    }
    if (!runtimeTopology.monoServer) {
      this.failConfiguration("test.runtimeTopology.monoServer must be defined");
    }
    this.validateModuleKind(
      runtimeTopology.monoServer,
      "server",
      "test.runtimeTopology.monoServer",
    );
    this.validateArrayProperty(
      runtimeTopology.modularServers,
      "test.runtimeTopology.modularServers",
    );
    if (runtimeTopology.modularServers.length === 0) {
      this.failConfiguration(
        "test.runtimeTopology.modularServers must define at least one server",
      );
    }
    let seenServers = {};
    runtimeTopology.modularServers.forEach((serverName) => {
      if (seenServers[serverName]) {
        this.failConfiguration(
          "test.runtimeTopology.modularServers contains duplicate server: " +
            serverName,
        );
      }
      seenServers[serverName] = true;
      this.validateModuleKind(
        serverName,
        "server",
        "test.runtimeTopology.modularServers",
      );
      let serverModule = NODICS.getRawModule(serverName);
      this.validateModuleKind(
        serverModule.parent,
        ["group", "environment"],
        "test.runtimeTopology.modularServers parent",
      );
      let propertiesFile = serverModule.path + "/config/properties.js";
      if (!fs.existsSync(propertiesFile)) {
        this.failConfiguration(
          "test.runtimeTopology server must provide config/properties.js: " +
            serverName,
        );
      }
    });
    let communicationChecks = runtimeTopology.communicationChecks || [];
    this.validateArrayProperty(
      communicationChecks,
      "test.runtimeTopology.communicationChecks",
    );
    communicationChecks.forEach((check, index) => {
      if (!check.server || !seenServers[check.server]) {
        this.failConfiguration(
          "test.runtimeTopology.communicationChecks[" +
            index +
            "].server must reference a modular server",
        );
      }
      this.validateModuleReference(
        check.moduleName,
        "test.runtimeTopology.communicationChecks[" + index + "].moduleName",
      );
      if (!check.path || typeof check.path !== "string") {
        this.failConfiguration(
          "test.runtimeTopology.communicationChecks[" +
            index +
            "].path must be defined",
        );
      }
    });
  },

  /**
   * Validates configured module groups, modules, and resolved active module references.
   *
   * @param {Object} serverProperties Merged server properties.
   * @returns {void}
   * @sideEffects Normalizes missing `activeModules.groups` and `activeModules.modules` to arrays.
   * @throws Invalid configuration error for missing or unknown module references.
   */
  validateConfiguredModules: function (serverProperties) {
    if (!serverProperties.activeModules) {
      this.failConfiguration(
        "activeModules must be defined for server: " + NODICS.getServerName(),
      );
    }
    serverProperties.activeModules.groups =
      serverProperties.activeModules.groups || [];
    serverProperties.activeModules.modules =
      serverProperties.activeModules.modules || [];
    this.validateArrayProperty(
      serverProperties.activeModules.groups,
      "activeModules.groups",
    );
    this.validateArrayProperty(
      serverProperties.activeModules.modules,
      "activeModules.modules",
    );
    this.getConfiguredActiveModuleGroups(serverProperties).forEach(
      (groupName) => {
        let moduleName = groupName;
        if (moduleName && moduleName.indexOf(":") > 0) {
          moduleName = moduleName.substring(0, moduleName.indexOf(":"));
        }
        this.validateModuleReference(moduleName, "activeModules.groups");
      },
    );
    serverProperties.activeModules.modules.forEach((moduleName) => {
      this.validateModuleReference(moduleName, "activeModules.modules");
    });
    NODICS.getActiveModules().forEach((moduleName) => {
      this.validateModuleReference(moduleName, "resolved activeModules");
    });
  },

  /**
   * Validates that raw module indexes are unique.
   *
   * @returns {void}
   * @throws Invalid configuration error when two modules share the same index.
   */
  validateRawModuleIndexes: function () {
    let indexes = {};
    _.each(NODICS.getRawModules(), (moduleObject) => {
      if (indexes[moduleObject.index]) {
        this.failConfiguration(
          "duplicate module index " +
            moduleObject.index +
            " for modules " +
            indexes[moduleObject.index] +
            " and " +
            moduleObject.name,
        );
      }
      indexes[moduleObject.index] = moduleObject.name;
    });
  },

  /**
   * Checks whether one module index sorts before another.
   *
   * @param {Object} parentModule Parent or earlier module metadata.
   * @param {Object} childModule Child or later module metadata.
   * @returns {boolean} True when parent index loads before child index.
   */
  isModuleIndexBefore: function (parentModule, childModule) {
    return (
      this.sortModules([parentModule.index, childModule.index])[0] ===
      parentModule.index
    );
  },

  /**
   * Validates index ordering for a parent/child or dependency relation.
   *
   * @param {Object} parentModule Expected earlier module metadata.
   * @param {Object} childModule Expected later module metadata.
   * @param {string} relation Human-readable relation name.
   * @returns {void}
   * @throws Invalid configuration error when module indexes violate load order.
   */
  validateModuleIndexOrder: function (parentModule, childModule, relation) {
    if (!this.isModuleIndexBefore(parentModule, childModule)) {
      this.failConfiguration(
        relation +
          " index order is invalid: " +
          parentModule.name +
          " (" +
          parentModule.index +
          ") must load before " +
          childModule.name +
          " (" +
          childModule.index +
          ")",
      );
    }
  },

  /**
   * Validates selected server-root, server, and optional node hierarchy.
   *
   * @returns {void}
   * @throws Invalid configuration error when selected runtime modules are unknown, inactive, incorrectly parented, or mis-indexed.
   */
  validateSelectedRuntimeHierarchy: function () {
    let environmentName = NODICS.getEnvironmentName();
    let serverName = NODICS.getServerName();
    let serverRootName = NODICS.getServerRootName();
    let environmentModule = NODICS.getRawModule(environmentName);
    let serverModule = NODICS.getRawModule(serverName);
    let serverRootModule = NODICS.getRawModule(serverRootName);
    if (!environmentModule) {
      this.failConfiguration(
        "selected project module is not valid: " + environmentName,
      );
    }
    if (!serverModule) {
      this.failConfiguration(
        "selected server module is not valid: " + serverName,
      );
    }
    if (!serverRootModule) {
      this.failConfiguration(
        "selected server root module is not valid for server " +
          serverName +
          ": " +
          serverRootName,
      );
    }
    if (serverRootModule.parent !== environmentName) {
      this.failConfiguration(
        "selected environment " +
          serverRootName +
          " must be a child of project " +
          environmentName,
      );
    }
    if (serverModule.parent !== serverRootName) {
      this.failConfiguration(
        "selected server " +
          serverName +
          " must be a child of server root " +
          serverRootName,
      );
    }
    if (!NODICS.isModuleActive(serverRootName)) {
      this.failConfiguration(
        "selected server root module must be active before server startup: " +
          serverRootName,
      );
    }
    if (!NODICS.isModuleActive(serverName)) {
      this.failConfiguration(
        "selected server module must be active for startup: " + serverName,
      );
    }
    this.validateModuleIndexOrder(
      environmentModule,
      serverRootModule,
      "project to environment",
    );
    this.validateModuleIndexOrder(
      serverRootModule,
      serverModule,
      "environment to server",
    );
    if (NODICS.getNodeName()) {
      let nodeModule = NODICS.getRawModule(NODICS.getNodeName());
      if (!nodeModule) {
        this.failConfiguration(
          "selected node module is not valid: " + NODICS.getNodeName(),
        );
      }
      if (nodeModule.parent !== serverName) {
        this.failConfiguration(
          "selected node " +
            NODICS.getNodeName() +
            " must be a child of selected server " +
            serverName,
        );
      }
      if (!NODICS.isModuleActive(NODICS.getNodeName())) {
        this.failConfiguration(
          "selected node module must be active for startup: " +
            NODICS.getNodeName(),
        );
      }
      this.validateModuleIndexOrder(serverModule, nodeModule, "server to node");
    }
  },

  /**
   * Validates a server or module server configuration block.
   *
   * @param {string} moduleName Module name under `servers` configuration.
   * @param {Object} moduleConfig Server configuration for the module.
   * @returns {void}
   * @throws Invalid configuration error when host, port, or node endpoint details are missing.
   */
  validateServerDefinition: function (moduleName, moduleConfig, endpointDefaults = {}) {
    if (!moduleConfig || !moduleConfig.endpoint) {
      this.failConfiguration(
        "servers." + moduleName + ".endpoint must be defined",
      );
    }
    const endpoint = _.merge({}, endpointDefaults, moduleConfig.endpoint);
    if (!endpoint.httpHost || !endpoint.httpPort) {
      this.failConfiguration(
        "servers." + moduleName + ".endpoint requires httpHost and httpPort",
      );
    }
    if (moduleConfig.nodes && !utils.isBlank(moduleConfig.nodes)) {
      _.each(moduleConfig.nodes, (nodeConfig, nodeName) => {
        const nodeEndpoint = _.merge({}, endpoint, nodeConfig);
        if (!nodeEndpoint.httpHost || !nodeEndpoint.httpPort) {
          this.failConfiguration(
            "servers." +
              moduleName +
              ".nodes." +
              nodeName +
              " requires httpHost and httpPort",
          );
        }
      });
    }
  },

  /**
   * Validates the complete `servers` configuration object.
   *
   * @param {Object} serverProperties Merged server properties.
   * @returns {void}
   * @throws Invalid configuration error when default or module server definitions are invalid.
   */
  validateServerConfiguration: function (serverProperties) {
    if (!serverProperties.servers || !serverProperties.servers.default) {
      this.failConfiguration(
        "servers.default must be defined for server: " + NODICS.getServerName(),
      );
    }
    _.each(serverProperties.servers, (moduleConfig, moduleName) => {
      if (moduleName !== "options") {
        this.validateServerDefinition(moduleName, moduleConfig, serverProperties.servers.options?.endpointDefaults);
      }
    });
  },

  /**
   * Validates selected node configuration when Nodics starts a node-specific runtime.
   *
   * @param {Object} serverProperties Merged server properties.
   * @returns {void}
   * @throws Invalid configuration error when selected node does not belong to the selected server or lacks node config.
   */
  validateNodeConfiguration: function (serverProperties) {
    if (!NODICS.getNodeName()) {
      return;
    }
    let nodeModule = NODICS.getRawModule(NODICS.getNodeName());
    if (!nodeModule) {
      this.failConfiguration("unknown node module: " + NODICS.getNodeName());
    }
    if (nodeModule.parent !== NODICS.getServerName()) {
      this.failConfiguration(
        "node " +
          NODICS.getNodeName() +
          " does not belong to server " +
          NODICS.getServerName(),
      );
    }
    let nodeId = serverProperties.nodeId || props.nodeId;
    if (
      !serverProperties.servers.default.nodes ||
      !serverProperties.servers.default.nodes[nodeId]
    ) {
      this.failConfiguration(
        "servers.default.nodes must define nodeId: " + nodeId,
      );
    }
  },

  /**
   * Validates profile module access for modular deployments.
   *
   * Profile may be local or remote. When not active locally, its server endpoint must
   * be configured because other modules may require profile services for auth/tenant data.
   *
   * @param {Object} serverProperties Merged server properties.
   * @returns {void}
   * @throws Invalid configuration error when remote profile server details are missing.
   */
  validateModularProfileConfiguration: function (serverProperties) {
    let profileModuleName = props.profileModuleName;
    if (!NODICS.isModuleActive(profileModuleName)) {
      if (
        !this.getConfiguredRemoteModuleNames(serverProperties).includes(
          profileModuleName,
        )
      ) {
        this.failConfiguration(
          "servers." +
            profileModuleName +
            " must be defined when profile module is not active locally",
        );
      }
      this.validateServerDefinition(
        profileModuleName,
        serverProperties.servers[profileModuleName],
        serverProperties.servers.options?.endpointDefaults,
      );
    }
  },

  /**
   * Runs full resolved configuration validation after CONFIG has been loaded.
   *
   * @returns {void}
   * @throws Invalid configuration error for module, hierarchy, server, node, or modular profile problems.
   */
  validateResolvedConfiguration: function () {
    let serverProperties =
      CONFIG.getProperties() || this.loadServerProperties();
    serverProperties = this.deriveCurrentRuntimeConfiguration(serverProperties);
    if (CONFIG && typeof CONFIG.setProperties === "function") {
      CONFIG.setProperties(serverProperties);
    }
    this.validateRawModuleIndexes();
    this.validateRuntimeModuleMetadata();
    this.validateConfiguredModules(serverProperties);
    this.validateSelectedRuntimeHierarchy();
    this.validateSelectedRuntimeKinds();
    this.validateSelectedRuntimeConfigurationFiles();
    this.validateRequiredModuleDependencies();
    this.validateServerConfiguration(serverProperties);
    this.validateNodeConfiguration(serverProperties);
    this.validateModularProfileConfiguration(serverProperties);
    this.validateRuntimeTopologyConfiguration(serverProperties);
  },

  /** Adds source-derived deployment metadata for the selected live runtime before validation and service registry preparation. @param {Object} properties Loaded runtime properties. @returns {Object} Properties with derived runtime metadata. */
  deriveCurrentRuntimeConfiguration: function (properties) {
    properties = configurationBindings.projectDefaultListener(properties);
    if (
      typeof NODICS === "undefined" ||
      !NODICS ||
      typeof NODICS.getServerPath !== "function"
    ) {
      return properties;
    }
    const serverPath = NODICS.getServerPath && NODICS.getServerPath();
    if (!serverPath) return properties;
    const context = this.getPropertyBindingContext(require("node:path").join(serverPath, "config", "properties.js"));
    let resolved = this.deriveDeploymentEnvironmentMetadata(properties, context);
    resolved = this.normalizeActiveModuleConfiguration(resolved);
    resolved = this.deriveDatabaseModuleDefaults(resolved);
    resolved = this.deriveRuntimePublicationFlag(resolved);
    resolved = this.deriveDeploymentRuntimeIdentity(resolved, context);
    resolved = require("./defaultDeploymentModuleOwnershipService").derive(resolved, context, this);
    this.validateCapabilityConfiguration(resolved);
    return resolved;
  },

  /**
   * Runs early activation validation before global runtime registries are reset.
   *
   * @returns {void}
   * @throws Invalid configuration error for raw indexes, active modules, or selected runtime hierarchy.
   */
  validateModuleActivationConfiguration: function () {
    let serverProperties = this.loadServerProperties();
    this.validateRawModuleIndexes();
    this.validateRuntimeModuleMetadata();
    this.validateConfiguredModules(serverProperties);
    this.validateSelectedRuntimeHierarchy();
    this.validateSelectedRuntimeKinds();
    this.validateSelectedRuntimeConfigurationFiles();
    this.validateRequiredModuleDependencies();
  },

  /**
   * Resolves active-runtime parent hierarchy for a module while respecting
   * selected environment boundary modules.
   *
   * This differs from the discovery utility resolver: active runtime expansion
   * stops before the selected environment group/application boundary so startup
   * does not accidentally activate project containers as capability modules.
   *
   * @param {string} moduleName Module to resolve.
   * @returns {string[]} Module and parent hierarchy names inside the selected runtime boundary.
   * @sideEffects Caches `parentModules` on raw module metadata.
   */
  resolveModuleHierarchy: function (moduleName) {
    let moduleObject = NODICS.getRawModule(moduleName);
    let modules = [moduleName];
    if (!moduleObject.parent) {
      return modules;
    } else if (
      moduleName === NODICS.getEnvironmentName() ||
      utils.isProjectDirectoryOrAncestor(moduleObject.path, NODICS.getEnvironmentPath())
    ) {
      return [];
    } else {
      if (!moduleObject.parentModules) {
        moduleObject.parentModules = this.resolveModuleHierarchy(
          moduleObject.parent,
        );
      }
      modules = modules.concat(moduleObject.parentModules);
      return modules;
    }
  },

  /** Backward-compatible alias for legacy callers. */
  resolveModuleHiererchy: function (moduleName) {
    return this.resolveModuleHierarchy(moduleName);
  },

  /**
   * Recursively resolves required modules declared by module metadata.
   *
   * @param {string} moduleName Module whose required modules should be resolved.
   * @param {string[]} dependantModules Accumulator for dependency module names.
   * @returns {void}
   * @sideEffects Adds dependency names to `dependantModules` and exits process for invalid module metadata.
   */
  resolveSubDependency: function (moduleName, dependantModules, visiting = []) {
    moduleName = this.normalizeModuleIdentity(moduleName);
    if (visiting.includes(moduleName)) this.failConfiguration("Circular requiredModules dependency: " + visiting.concat(moduleName).join(" -> "));
    let _self = this;
    let rawModule = NODICS.getRawModule(moduleName);
    if (!rawModule || !rawModule.metaData) {
      console.error("Invalid module name: ", moduleName);
      process.exit(1);
    } else {
      if (
        rawModule.metaData.requiredModules &&
        rawModule.metaData.requiredModules.length > 0
      ) {
        rawModule.metaData.requiredModules.forEach((selector) => {
          const dependency = _self.normalizeModuleIdentity(selector);
          if (!dependantModules.includes(dependency))
            dependantModules.push(dependency);
          _self.resolveSubDependency(dependency, dependantModules, visiting.concat(moduleName));
        });
      }
    }
  },

  /** Backward-compatible alias for legacy callers. */
  resolveSubDependancy: function (moduleName, dependantModules) {
    return this.resolveSubDependency(moduleName, dependantModules);
  },

  /**
   * Recursively resolves parent modules for an active module.
   *
   * @param {string} moduleName Module whose parent modules should be resolved.
   * @param {string[]} dependantModules Accumulator for parent module names.
   * @returns {void}
   * @sideEffects Adds parent module names to `dependantModules` and exits process for invalid module metadata.
   */
  resolveParentDependency: function (moduleName, dependantModules) {
    let _self = this;
    let rawModule = NODICS.getRawModule(moduleName);
    if (!rawModule || !rawModule.metaData) {
      console.error("Invalid module name : ", moduleName);
      process.exit(1);
    } else {
      if (rawModule.parentModules && rawModule.parentModules.length > 0) {
        rawModule.parentModules.forEach((pModuleName) => {
          if (!dependantModules.includes(pModuleName))
            dependantModules.push(pModuleName);
          _self.resolveParentDependency(pModuleName, dependantModules);
        });
      }
    }
  },

  /** Backward-compatible alias for legacy callers. */
  resolveParentDependancy: function (moduleName, dependantModules) {
    return this.resolveParentDependency(moduleName, dependantModules);
  },

  /**
   * Builds the sorted active module index map used for deterministic loading.
   *
   * @returns {void}
   * @sideEffects Publishes the ordered index and its matching active module list after validation.
   * @throws Error when two active modules share the same index.
   */
  loadModuleIndex: function () {
    let _self = this;
    let moduleIndex = {};
    let indexValue = [];
    _.each(NODICS.getRawModules(), (moduleObject, moduleName) => {
      if (
        NODICS.isModuleActive(moduleObject.metaData.name) &&
        NODICS.getRawModule(moduleObject.metaData.name) === moduleObject
      ) {
        indexValue.push(moduleObject.index);
        if (!moduleIndex[moduleObject.index]) {
          moduleIndex[moduleObject.index] = {
            index: moduleObject.index,
            name: moduleObject.name,
            path: moduleObject.path,
          };
        } else {
          throw new Error(
            "Module with index: " +
              moduleObject.index +
              " already exists: " +
              moduleIndex[moduleObject.index].name,
          );
        }
      }
    });

    let indexedValue = _self.sortModules(indexValue);
    let moduleList = new Map();
    indexedValue.forEach((key) => {
      moduleList.set(key, moduleIndex[key]);
    });
    NODICS.setIndexedModules(moduleList);
    NODICS.setActiveModules([...moduleList.values()].map(module => module.name));
  },

  /**
   * Loads metadata for every indexed active module into the runtime module registry.
   *
   * @returns {void}
   * @sideEffects Populates `NODICS.modules` metadata entries.
   */
  loadModulesMetaData: function () {
    let _self = this;
    NODICS.getIndexedModules().forEach(function (moduleObject, index) {
      _self.loadModuleMetaData(moduleObject.name);
    });
  },

  /**
   * Loads metadata for one active module into the runtime module registry.
   *
   * @param {string} moduleName Active module name.
   * @returns {void}
   * @sideEffects Adds module metadata and path to `NODICS.modules`.
   */
  loadModuleMetaData: function (moduleName) {
    let module = NODICS.getRawModule(moduleName);
    if (module) {
      NODICS.addModule({
        metaData: module.metaData,
        modulePath: module.path,
      });
    }
  },

  /**
   * Loads configuration files from all indexed active modules.
   *
   * @param {string} [fileName=/config/properties.js] Module-relative configuration file path.
   * @returns {void}
   * @sideEffects Merges discovered configuration into `CONFIG`.
   */
  loadConfigurations: function (fileName) {
    let _self = this;
    fileName = fileName || "/config/properties.js";
    const serverPath = NODICS.getServerPath && NODICS.getServerPath();
    let selectedDefaults;
    let projectRoot;
    let frameworkRoot;
    if (fileName === "/config/properties.js" && serverPath) {
      const path = require("node:path");
      const packageFile = path.join(serverPath, "package.json");
      const selectors = fs.existsSync(packageFile)
        ? JSON.parse(fs.readFileSync(packageFile, "utf8")).nodics?.runtimeConfigurationContributions : undefined;
      if (selectors !== undefined && (!Array.isArray(selectors) || selectors.length > maximumRuntimeConfigurationContributions)) {
        throw new Error("Invalid runtime configuration selectors");
      }
      if (selectors && selectors.length) {
        const context = this.getPropertyBindingContext(path.join(serverPath, "config", "properties.js"));
        selectedDefaults = this.readInactiveModuleConfiguration(this.loadServerProperties(), context);
        projectRoot = context.roots.project;
        frameworkRoot = context.roots.framework;
      }
    }
    const applySelectedDefaults = () => {
      if (!selectedDefaults) return;
      CONFIG.setProperties(configurationBindings.merge(CONFIG.getProperties() || {}, selectedDefaults));
      selectedDefaults = undefined;
    };
    NODICS.getIndexedModules().forEach(function (moduleObject, index) {
      if (selectedDefaults && projectRoot) {
        const path = require("node:path");
        const modulePath = NODICS.getRawModule(moduleObject.name)?.path;
        const relative = modulePath && path.relative(projectRoot, modulePath);
        const frameworkRelative = modulePath && frameworkRoot && path.relative(frameworkRoot, modulePath);
        const isFramework = typeof frameworkRelative === "string" && frameworkRelative !== ".." &&
          !frameworkRelative.startsWith(".." + path.sep) && !path.isAbsolute(frameworkRelative);
        if (!isFramework && typeof relative === "string" &&
            relative !== ".." && !relative.startsWith(".." + path.sep) && !path.isAbsolute(relative)) {
          applySelectedDefaults();
        }
      }
      _self.loadModuleConfiguration(moduleObject.name, fileName);
    });
    applySelectedDefaults();
  },

  /**
   * Loads one module's configuration file.
   *
   * @param {string} moduleName Active module name.
   * @param {string} fileName Module-relative configuration file path.
   * @returns {void}
   * @sideEffects Merges module configuration into `CONFIG`.
   */
  loadModuleConfiguration: function (moduleName, fileName) {
    let module = NODICS.getRawModule(moduleName);
    if (module) {
      if (fileName === "/config/properties.js" && moduleName === NODICS.getServerName?.()) {
        const topology = this.readServerTopologyProperties(module.path);
        if (Object.keys(topology).length) {
          const inherited = CONFIG.getProperties() || {};
          const context = this.getPropertyBindingContext(module.path + fileName);
          CONFIG.setProperties(configurationBindings.merge(inherited, configurationBindings.resolve(topology, inherited, context)));
        }
      }
      this.loadConfiguration(module.path + fileName);
    }
  },

  /** Builds a transient binding context from the same selected runtime, without alternate topology discovery. @param {string} filePath Authored file. @returns {Object} Trusted coordinates and lazy selected-environment metadata. */
  getPropertyBindingContext: function (filePath) {
    const runtime = (typeof NODICS !== "undefined" && NODICS) || {};
    const read = (name) =>
      typeof runtime[name] === "function" ? runtime[name]() : undefined;
    const foundationRoot = read("getNodicsHome");
    const context = {
      roots: {
        project: read("getEnvironmentPath"),
        environment: read("getServerRootPath"),
        server: read("getServerPath"),
        framework: foundationRoot && require("path").dirname(foundationRoot),
        file: require("path").dirname(filePath),
      },
      projectCode: read("getEnvironmentName"),
      environmentCode: read("getSelectedEnvironmentName"),
      serverCode: read("getServerName"),
      nodeCode: read("getNodeName"),
      environmentVariables: process.env,
    };
    context.roots.node = read("getNodePath");
    context.readPackageVersion = base => this.readConfigurationPackageVersion(context, base);
    context.readContributionModuleCode = directory => this.readContributionModuleCode(context, directory);
    context.readDomainPacks = this.createDomainPackReader(context.roots);
    context.readRuntimeProperty = (name, property, node, owner) =>
      this.readRuntimeProperty(context, name, property, node, owner);
    context.readModuleProperty = this.createModulePropertyReader(context);
    context.resolveConfigurationModule = utils.createConfigurationSelectorReader(context.roots,
      typeof NODICS === "undefined" ? {} : NODICS.getRawModules?.());
    context.resolveDatabaseGroup = name => context.resolveConfigurationModule(name, { groupOnly: true });
    context.readBootstrapCompositionDefinitions = () =>
      this.readBootstrapCompositionDefinitions(context);
    return context;
  },

  /** Returns the owner's declared properties. Planning metadata never supplies activation. */
  modulePropertySource: function (file) {
    return require(file);
  },

  /** Collects each physical composition once, preserving dotted package order across sibling trees. */
  collectBootstrapCompositions: function (directory, contributions, recursive = true) {
    const path = require("node:path");
    if (!directory || !fs.existsSync(directory)) return;
    const file = path.join(directory, "config", "properties.js");
    if (fs.existsSync(file) && !contributions.has(file)) {
      const definitions = this.modulePropertySource(file)?.activeModules?.compositions;
      if (definitions) {
        const manifest = path.join(directory, "package.json");
        const index = fs.existsSync(manifest) ? JSON.parse(fs.readFileSync(manifest, "utf8")).index : undefined;
        contributions.set(file, { index: String(index ?? "0"), definitions });
      }
    }
    const children = path.join(directory, "modules");
    if (recursive && fs.existsSync(children)) {
      for (const entry of fs.readdirSync(children, { withFileTypes: true })) {
        if (entry.isDirectory()) this.collectBootstrapCompositions(path.join(children, entry.name), contributions);
      }
    }
  },

  /** Projects the same module order as startup before evaluating any selection binding. */
  readBootstrapCompositionDefinitions: function (context) {
    const path = require("node:path");
    const roots = context?.roots || {};
    const scopes = [roots.project, roots.environment, roots.server, roots.node].filter(Boolean);
    const framework = new Map();
    const customer = new Map();
    if (roots.framework && roots.server) {
      const file = path.join(roots.server, "package.json");
      if (fs.existsSync(file)) {
        const metadata = JSON.parse(fs.readFileSync(file, "utf8"));
        for (const name of utils.configurationModuleRoots(metadata.nodics, roots.framework, roots.project))
          this.collectBootstrapCompositions(path.join(roots.framework, name), framework);
      }
    }
    if (typeof NODICS !== "undefined" && typeof NODICS?.getRawModules === "function") {
      for (const entry of Object.values(NODICS.getRawModules() || {})) {
        if (!entry?.path || scopes.includes(entry.path) ||
            ["project", "environment", "server", "node"].includes(this.getModuleNodicsMetadata(entry).kind)) continue;
        const local = roots.project && entry.path.startsWith(roots.project + path.sep);
        if (local && !entry.path.startsWith(path.join(roots.project, "modules") + path.sep)) continue;
        this.collectBootstrapCompositions(entry.path, local ? customer : framework, false);
      }
    }
    this.collectBootstrapCompositions(roots.project, customer);
    let definitions = {};
    const mergeLayer = layer => {
      const indexes = this.sortModules([...new Set([...layer.values()].map(item => item.index))]);
      for (const index of indexes) {
        for (const item of layer.values()) {
          if (item.index === index) definitions = configurationBindings.merge(definitions, item.definitions);
        }
      }
    };
    mergeLayer(framework);
    mergeLayer(customer);
    for (const scope of scopes.filter(scope => scope !== roots.project)) {
      const layer = new Map();
      this.collectBootstrapCompositions(scope, layer);
      mergeLayer(layer);
    }
    return definitions;
  },

  /** Resolves explicit property bindings at the existing contribution boundary, before its normal layered merge. @param {string} filePath Existing source file. @param {Object} inherited Earlier properties. @returns {Object} Effective contribution. */
  readPropertyContribution: function (filePath, inherited, context) {
    return configurationBindings.resolve(
      this.modulePropertySource(filePath),
      inherited,
      context ? { ...context, roots: { ...context.roots, file: require("path").dirname(filePath) } } : this.getPropertyBindingContext(filePath),
    );
  },

  /** Reads the existing project/environment/server/node contributions for pre-start tooling without loading services or another descriptor. @param {Object} options Explicit deployment coordinates. @returns {Object} Resolved properties. */
  readDeploymentConfiguration: function (options) {
    const context = this.deploymentPropertyContext(options);
    const layers = this.deploymentPropertyLayers(context);
    const readLayers = inherited => this.mergeDeploymentPropertyLayers(layers, context, inherited);
    let properties = readLayers(configurationBindings.merge({}, options.inheritedProperties || {}));
    const defaults = this.readInactiveModuleConfiguration(properties, context);
    if (Object.keys(defaults).length) properties = readLayers(configurationBindings.merge(defaults, options.inheritedProperties || {}));
    let resolved = this.deriveDeploymentEnvironmentMetadata(properties, context);
    const aliases = resolved.moduleIdentityAliases ?? props.moduleIdentityAliases ?? {};
    let aliasSources;
    resolved = this.normalizeActiveModuleConfiguration(resolved, name => {
      if (!Object.hasOwn(aliases, name)) return context.resolveConfigurationModule(name);
      // Verify an exact installed registration before applying a migration alias.
      aliasSources ||= fs.existsSync(path.join(context.roots.framework, "package.json"))
        ? utils.readInstalledSourceIndex(context.roots).modules : {};
      return this.normalizeModuleIdentity(name, { modules: aliasSources, aliases });
    });
    resolved = this.deriveDatabaseModuleDefaults(resolved);
    resolved = this.deriveRuntimePublicationFlag(resolved);
    resolved = this.deriveDeploymentRuntimeIdentity(resolved, context);
    resolved = this.deriveDeploymentServerReferences(configurationBindings.projectDefaultListener(resolved), context);
    this.validateCapabilityConfiguration(resolved);
    return resolved;
  },

  /** Projects selected environment metadata into effective configuration without requiring authored environment properties. @param {Object} properties Resolved deployment configuration. @param {Object} context Trusted binding context. @returns {Object} Resolved configuration with derived environment identity. */
  deriveDeploymentEnvironmentMetadata: function (properties, context) {
    const path = require("node:path");
    if (!context.roots.environment || !fs.existsSync(context.roots.environment)) return properties;
    const metadata = JSON.parse(fs.readFileSync(path.join(context.roots.environment, "package.json"), "utf8"));
    const deploymentClass = metadata.nodics?.deploymentClass || metadata.nodics?.environmentClass;
    const derived = { environment: { code: context.environmentCode, module: metadata.name || context.environmentCode } };
    if (deploymentClass) derived.environment.class = String(deploymentClass).toUpperCase();
    return configurationBindings.merge(derived, properties);
  },

  /** Projects instance metadata plus canonical coordinates from the validated topology. No instance or permission is fabricated when package identity is absent. @param {Object} properties Resolved deployment configuration. @param {Object} context Trusted binding context. @returns {Object} Resolved configuration with independent runtime identity metadata. */
  deriveDeploymentRuntimeIdentity: function (properties, context) {
    const path = require("node:path");
    if (!context.roots.server || !fs.existsSync(context.roots.server)) return properties;
    const packageFile = path.join(context.roots.server, "package.json");
    if (!fs.existsSync(packageFile)) return properties;
    const metadata = JSON.parse(fs.readFileSync(packageFile, "utf8"));
    const identity = metadata.nodics?.runtimeIdentity || {};
    if (!_.isPlainObject(identity)) throw new Error("Runtime identity metadata is invalid");
    if (properties.runtimeIdentity !== undefined && !_.isPlainObject(properties.runtimeIdentity)) {
      throw new Error("Runtime identity properties are invalid");
    }
    const coordinates = {
      projectCode: context.projectCode,
      environmentCode: context.environmentCode,
      serverCode: context.serverCode,
    };
    if (context.nodeCode) coordinates.nodeCode = context.nodeCode;
    for (const [key, value] of Object.entries(coordinates)) {
      if (Object.prototype.hasOwnProperty.call(identity, key) && identity[key] !== value) {
        throw new Error("Runtime identity metadata contradicts selected topology");
      }
      if (properties.runtimeIdentity && Object.prototype.hasOwnProperty.call(properties.runtimeIdentity, key) && properties.runtimeIdentity[key] !== value) {
        throw new Error("Runtime identity properties contradict selected topology");
      }
    }
    const result = configurationBindings.merge({ runtimeIdentity: { ...identity, ...coordinates } }, properties);
    if (properties.runtimeIdentity?.remoteModules !== undefined) {
      if (identity.remoteModules !== undefined && (!Array.isArray(identity.remoteModules) || !Array.isArray(properties.runtimeIdentity.remoteModules) ||
          properties.runtimeIdentity.remoteModules.some(name => !identity.remoteModules.includes(name)))) throw new Error("Remote module override exceeds the server boundary");
      result.runtimeIdentity.remoteModules = _.cloneDeep(properties.runtimeIdentity.remoteModules);
    }
    return result;
  },

  /** Derives the legacy publish activation flag from the semantic publication runtime role. @param {Object} properties Resolved deployment configuration. @returns {Object} Configuration with effective publish activation. */
  deriveRuntimePublicationFlag: function (properties) {
    const publicationRole = properties && properties.runtimeRole && properties.runtimeRole.publication;
    if (!publicationRole) return properties;
    const resolved = _.cloneDeep(properties);
    resolved.publishEnabled = publicationRole === "STAGED";
    return resolved;
  },

  /** Adds default database participation for active modules that own schemas, while preserving explicit module database overrides. @param {Object} properties Resolved deployment configuration. @returns {Object} Configuration with derived database module entries. */
  deriveDatabaseModuleDefaults: function (properties) {
    const activeModules = typeof NODICS !== "undefined" && NODICS && typeof NODICS.getActiveModules === "function"
      ? NODICS.getActiveModules() || []
      : properties?.activeModules?.modules || [];
    const derived = { database: {} };
    activeModules.forEach(moduleName => {
      if (this.moduleOwnsSchema(moduleName) && !properties?.database?.[moduleName]) {
        derived.database[moduleName] = {};
      }
    });
    return Object.keys(derived.database).length > 0
      ? configurationBindings.merge(derived, properties)
      : properties;
  },

  /** Checks package metadata for schema ownership without requiring authored database placeholders. @param {string} moduleName Active module name. @returns {boolean} True when the module owns schemas. */
  moduleOwnsSchema: function (moduleName) {
    if (typeof NODICS === "undefined" || !NODICS || typeof NODICS.getRawModule !== "function") return false;
    const rawModule = NODICS.getRawModule(moduleName);
    if (!rawModule || !rawModule.path) return false;
    const file = require("path").join(rawModule.path, "package.json");
    if (!fs.existsSync(file)) return false;
    const owns = JSON.parse(fs.readFileSync(file, "utf8")).nodics?.owns || [];
    return Array.isArray(owns) && owns.includes("schema");
  },

  /** Rejects retired role-group configuration instead of silently losing owner defaults.
   * @param {Object} properties Effective layered configuration.
   * @returns {void} No result for valid ordinary owner configuration.
   * @throws {Error} When retired role selectors remain in the source composition.
   */
  validateCapabilityConfiguration: function (properties) {
    if (Object.prototype.hasOwnProperty.call(properties.runtimeRole || {}, "roles")) this.failConfiguration("runtimeRole.roles is retired; select capability ownership through module topology");
    const visit = (value, path) => {
      if (!value || typeof value !== "object") return;
      for (const key of Object.keys(value)) {
        if (key === "runtimeRoleProfiles") this.failConfiguration("Retired runtimeRoleProfiles at " + path + "; migrate defaults to the implementing module and intentional deployment overrides");
        visit(value[key], path + "." + key);
      }
    };
    visit(properties, "configuration");
  },

  /** Reads selected ordinary owner namespaces without activating their modules.
   * @param {Object} properties Deployment properties.
   * @param {Object} context Existing bounded discovery coordinates.
   * @returns {Object} Selected defaults for canonical layered merging.
   * @throws {Error} For unsafe paths, ambiguous owners, invalid selectors or unavailable namespaces.
   */
  readInactiveModuleConfiguration: function (properties, context) {
    const path = require("node:path");
    if (!context.roots.server) return {};
    const packageFile = path.join(context.roots.server, "package.json");
    if (!fs.existsSync(packageFile)) return {};
    const metadata = JSON.parse(fs.readFileSync(packageFile, "utf8"));
    const selectors = metadata.nodics?.runtimeConfigurationContributions;
    if (selectors === undefined) return {};
    if (!Array.isArray(selectors) || selectors.length > maximumRuntimeConfigurationContributions) throw new Error("Invalid runtime configuration selectors");
    const roots = [...new Set(["nodics.foundation", "modules",
      ...utils.configurationModuleRoots(metadata.nodics, context.roots.framework, context.roots.project)])];
    const selections = [];
    let discovered;
    let defaults = {};
    for (const selector of selectors) {
      if (!selector || typeof selector !== "object" || Array.isArray(selector) ||
          !["moduleName,namespace", "moduleName,namespace,path"].includes(Object.keys(selector).sort().join(",")) ||
          [selector.moduleName, selector.namespace].some(value => typeof value !== "string") ||
          !/^[A-Za-z][A-Za-z0-9_.-]{0,127}$/.test(selector.moduleName || "") ||
          !/^[A-Za-z][A-Za-z0-9]{0,127}$/.test(selector.namespace || "") ||
          forbiddenOwnerConfigurationNamespaces.has(selector.namespace)) {
        throw new Error("Invalid runtime configuration selector");
      }
      if (selector.path !== undefined && (!Array.isArray(selector.path) || selector.path.length < 1 ||
          selector.path.length > 8 || selector.path.some(segment => typeof segment !== "string" ||
            !/^[A-Za-z][A-Za-z0-9_.:-]{0,127}$/.test(segment)))) throw new Error("Invalid runtime configuration selector path");
      const parts = configurationBindings.propertyPath([selector.namespace, ...(selector.path || [])]);
      if (selections.some(previous => previous.slice(0, parts.length).every((key, index) => key === parts[index]) ||
          parts.slice(0, previous.length).every((key, index) => key === previous[index]))) {
        throw new Error("Ambiguous runtime configuration selector");
      }
      selections.push(parts);
      if (!discovered) {
        const utils = require("../utils/utils");
        const records = [];
        for (const root of roots) {
          if (typeof root !== "string" || path.isAbsolute(root) || root.split(/[\\/]/).includes("..")) {
            throw new Error("Invalid runtime configuration discovery root");
          }
          const directory = [context.roots.framework, context.roots.project].filter(Boolean)
            .map(base => path.join(base, root)).find(candidate => fs.existsSync(candidate));
          if (directory) utils.collectModuleRecords(directory, records, null);
        }
        discovered = {};
        utils.indexModuleRecords(records, discovered);
      }
      const ownerName = utils.resolveConfigurationModuleName(selector.moduleName, discovered);
      const owner = Object.hasOwn(discovered, ownerName) ? discovered[ownerName] : undefined;
      if (!owner?.path) throw new Error("Runtime configuration owner is not discovered: " + selector.moduleName);
      if (!utils.isConfigurationModule(owner.metaData))
        throw new Error("Runtime configuration owner must not be a topology package: " + selector.moduleName);
      const file = path.join(owner.path, "config", "properties.js");
      if (!fs.existsSync(file)) throw new Error("Runtime configuration owner has no properties: " + selector.moduleName);
      const realFile = fs.realpathSync(file);
      const contained = roots.some(root => typeof root === "string" && !path.isAbsolute(root) &&
        !root.split(/[\\/]/).includes("..") && [context.roots.framework, context.roots.project].filter(Boolean).some(base => {
          const directory = path.join(base, root);
          if (!fs.existsSync(directory)) return false;
          const relative = path.relative(fs.realpathSync(directory), realFile);
          return relative && !relative.startsWith(".." + path.sep) && relative !== ".." && !path.isAbsolute(relative);
        }));
      if (!contained) throw new Error("Runtime configuration owner is outside declared discovery roots");
      const contribution = require(realFile);
      const profile = _.get(contribution, parts);
      if (!_.isPlainObject(profile) || !_.has(contribution, parts)) throw new Error("Runtime configuration namespace is unavailable");
      const resolved = configurationBindings.resolve(profile, contribution,
        { ...context, roots: { ...context.roots, file: path.dirname(realFile) } });
      if (!resolved || typeof resolved !== "object" || Array.isArray(resolved)) throw new Error("Invalid runtime configuration namespace");
      // Exact package selections of owner-declared route surfaces are deliberate admission.
      const selectsReceiver = parts.length === 3 && parts[0] === "apiExposure" &&
        parts[1] === "categories" && resolved.receiverSelectable === true;
      _.set(defaults, parts, selectsReceiver ? { ...resolved, receiverSelected: true } : resolved);
    }
    return defaults;
  },

  /** Discovers sibling runtime server packages for a selected deployment environment. @param {Object} context Trusted binding context. @returns {Object[]} Server descriptors. */
  discoverDeploymentServers: function (context) {
    const path = require("node:path");
    if (!context.roots.environment || !fs.existsSync(context.roots.environment)) return [];
    return fs.readdirSync(context.roots.environment, { withFileTypes: true }).filter(entry => entry.isDirectory()).flatMap(entry => {
      const packageFile = path.join(context.roots.environment, entry.name, "package.json");
      if (!fs.existsSync(packageFile)) return [];
      const metadata = JSON.parse(fs.readFileSync(packageFile, "utf8"));
      return metadata.nodics?.kind === "server" && metadata.nodics.runtimeModule === true && metadata.nodics.loadableByNodicsModuleLoader !== false && metadata.nodics.retired !== true
        ? [{ code: entry.name, metadata }] : [];
    });
  },

  /** Reads a sibling server property without requiring an authored environment-level endpoint map. @param {Object} context Trusted binding context. @param {string} serverCode Target server code. @param {string} property Property path. @returns {*} Resolved value or undefined. */
  tryReadRuntimeProperty: function (context, serverCode, property) {
    try {
      return this.readRuntimeProperty(context, serverCode, property);
    } catch (error) {
      return undefined;
    }
  },

  /** Builds declared server aliases and adds unambiguous module aliases from a resolved ownership graph.
   * @param {Object} context Trusted deployment binding context.
   * @param {Object[]} servers Discovered servers.
   * @param {Object} [ownership] The resolved runtimes and functional assignments, when available.
   * @returns {Object} Alias list per server.
   */
  deriveDeploymentServerAliases: function (context, servers, { assignments = [], runtimes = [] } = {}) {
    const serverCodes = new Set(servers.map(server => server.code));
    const aliases = Object.fromEntries(servers.map(({ code, metadata }) => {
      const names = new Set([code]);
      if (/Server$/u.test(code)) names.add(code.replace(/Server$/u, ""));
      for (const alias of [].concat(metadata.nodics?.runtimeAliases || [])) {
        if (typeof alias === "string" && alias) names.add(alias);
      }
      return [code, [...names].filter(alias => alias === code || !serverCodes.has(alias))];
    }));
    const declared = new Set(Object.values(aliases).flat());
    const moduleOwners = new Map();
    for (const { projectCode, environment, moduleName, server } of assignments) {
      if (projectCode !== context.projectCode || environment !== context.environmentCode) continue;
      if (!moduleOwners.has(moduleName)) moduleOwners.set(moduleName, new Set());
      moduleOwners.get(moduleName).add(server);
    }
    for (const [moduleName, owners] of moduleOwners) {
      if (owners.size !== 1 || declared.has(moduleName)) continue;
      const [server] = owners;
      // An unpinned alias addresses the base server endpoint.
      if (runtimes.some(runtime => runtime.server === server && !runtime.nodeName &&
          runtime.modules.includes(moduleName) && !runtime.remoteModules.includes(moduleName))) {
        aliases[server].push(moduleName);
      }
    }
    for (const names of Object.values(aliases)) names.sort();
    return aliases;
  },

  /** Adds sibling runtime endpoints and preserves explicit deployment/server/node overrides.
   * @param {Object} properties Resolved deployment configuration.
   * @param {Object} context Trusted binding context.
   * @param {Object[]} [servers] Discovered servers.
   * @param {Object} [aliases] The alias map, including functional placements when available.
   * @returns {Object} Effective peer endpoints.
   */
  deriveDeploymentServerReferences: function (properties, context, servers = this.discoverDeploymentServers(context),
    aliases = this.deriveDeploymentServerAliases(context, servers)) {
    if (!servers.length) return properties;
    const counts = new Map();
    for (const alias of Object.values(aliases).flat()) counts.set(alias, (counts.get(alias) || 0) + 1);
    let derived = { servers: {} };
    servers.forEach(server => {
      const endpoint = this.tryReadRuntimeProperty(context, server.code, "servers.default.abstractEndpoint") ||
        this.tryReadRuntimeProperty(context, server.code, "servers.default.endpoint");
      if (!endpoint) return;
      const browserEndpoint = this.tryReadRuntimeProperty(context, server.code, "servers.default.browserEndpoint");
      (aliases[server.code] || [server.code]).forEach(alias => {
        if (counts.get(alias) !== 1) return;
        derived.servers[alias] = { endpoint: _.cloneDeep(endpoint) };
        if (server.code !== context.serverCode) derived.servers[alias].remoteOnly = true;
        if (browserEndpoint) derived.servers[alias].browserEndpoint = _.cloneDeep(browserEndpoint);
      });
    });
    return configurationBindings.merge(derived, properties);
  },

  /** Validates concrete deployment boundaries and creates the same binding coordinates used at startup. @param {Object} options Explicit project/environment and optional server/node. @returns {Object} Trusted binding context. */
  deploymentPropertyContext: function (options) {
    const path = require("node:path");
    const project = path.resolve(options.projectRoot);
    const validName = value => typeof value === "string" && /^[A-Za-z][A-Za-z0-9_.-]{0,127}$/.test(value) && ![".", ".."].includes(value);
    if (!validName(options.environmentCode) || (options.serverCode && !validName(options.serverCode)) ||
        (options.nodeCode && (!options.serverCode || !validName(options.nodeCode))))
      throw new Error("Configuration requires valid selected deployment coordinates");
    const environment = path.join(project, "envs", options.environmentCode);
    const server = options.serverCode ? path.join(environment, options.serverCode) : undefined;
    const node = options.nodeCode ? path.join(server, options.nodeCode) : undefined;
    for (const [root, kind] of [[environment, "group"], [server, "server"], [node, "node"]]) {
      if (!root) continue;
      const relative = path.relative(fs.realpathSync(project), fs.realpathSync(root));
      if (relative.startsWith("..") || path.isAbsolute(relative)) throw new Error("Runtime configuration escapes project boundary");
      const metadata = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
      if (metadata.nodics?.kind !== kind || metadata.nodics.runtimeModule !== true || metadata.nodics.loadableByNodicsModuleLoader === false || metadata.nodics.retired === true)
        throw new Error("Configuration target is not a declared runtime " + kind);
    }
    const metadata = JSON.parse(fs.readFileSync(path.join(project, "package.json"), "utf8"));
    const context = {
      roots: { project, environment, server, node, framework: options.frameworkRoot || require("node:path").resolve(__dirname, "../../../../..") },
      projectCode: metadata.name,
      environmentCode: options.environmentCode,
      serverCode: options.serverCode,
      nodeCode: options.nodeCode,
      environmentVariables: options.environmentVariables || process.env,
      runtimeReferences: options.runtimeReferences || [],
    };
    context.readPackageVersion = base => this.readConfigurationPackageVersion(context, base);
    context.readContributionModuleCode = directory => this.readContributionModuleCode(context, directory);
    context.readDomainPacks = this.createDomainPackReader(context.roots);
    context.readRuntimeProperty = (name, property, selectedNode, owner) =>
      this.readRuntimeProperty(context, name, property, selectedNode, owner);
    context.readModuleProperty = this.createModulePropertyReader(context);
    context.resolveConfigurationModule = utils.createConfigurationSelectorReader(context.roots);
    context.resolveDatabaseGroup = name => context.resolveConfigurationModule(name, { groupOnly: true });
    context.readBootstrapCompositionDefinitions = () => this.readBootstrapCompositionDefinitions(context);
    return context;
  },

  /** Creates a lazy reader of explicitly named owner defaults from the existing installed module hierarchy.
   * @param {Object} context Selected deployment binding coordinates.
   * @returns {Function} Reads one own path without activating or registering the owner.
   * Optional owner or property lookup leaves invalid declarations and invalid sources as errors.
   */
  createModulePropertyReader: function (context) {
    const path = require("node:path");
    let resolveOwner;
    return (name, property, { optionalOwner = false, optionalProperty = false } = {}) => {
      const parts = configurationBindings.propertyPath(property);
      if (forbiddenOwnerConfigurationNamespaces.has(parts[0])) {
        throw new Error("Module reference requires an ordinary owner property");
      }
      resolveOwner ||= utils.createInstalledSourceResolver(context.roots);
      const owner = resolveOwner(name, { optional: optionalOwner, ordinaryProperty: true });
      if (!owner) return undefined;
      const references = context.runtimeReferences || (context.runtimeReferences = []);
      const key = JSON.stringify([owner.canonicalIdentity, parts]);
      if (references.length >= 32 || references.includes(key)) {
        throw new Error("Module configuration reference cycle or depth limit");
      }
      references.push(key);
      try {
        const file = path.join(owner.path, "config", "properties.js");
        if (optionalProperty && !fs.lstatSync(file, { throwIfNoEntry: false })) return undefined;
        if (!fs.existsSync(file) || fs.realpathSync(file) !== file || !fs.statSync(file).isFile()) {
          throw new Error("Module configuration requires a local owner properties file: " + name);
        }
        const properties = this.modulePropertySource(file);
        if (!_.has(properties, parts)) {
          if (optionalProperty) return undefined;
          throw new Error("Module configuration property is unavailable: " + name);
        }
        const layers = [{ properties, directory: path.dirname(file) }];
        return configurationBindings.resolveLayeredProperty(layers, parts, context);
      } finally {
        references.pop();
      }
    };
  },

  /** Reads a selected package version from its existing manifest, without a second metadata registry. @param {Object} context Trusted binding roots. @param {string} base Project or framework. @returns {string} Declared package version. */
  readConfigurationPackageVersion: function (context, base) {
    if (!["project", "framework"].includes(base) || !context.roots[base]) throw new Error("Package version requires a selected package root");
    const metadata = JSON.parse(fs.readFileSync(require("node:path").join(context.roots[base], "package.json"), "utf8"));
    if (typeof metadata.version !== "string" || !metadata.version || metadata.version.length > 128) throw new Error("Selected package requires a declared version");
    return metadata.version;
  },

  /** Reads the canonical package name for the module that authored a properties contribution. */
  readContributionModuleCode: function (context, directory) {
    const path = require("node:path");
    if (typeof directory !== "string" || path.basename(directory) !== "config")
      throw new Error("Module context requires a local configuration directory");
    const owner = path.dirname(fs.realpathSync(directory));
    const roots = [context.roots.project, context.roots.framework].filter(Boolean);
    const permitted = roots.some(root => owner.startsWith(fs.realpathSync(root) + path.sep));
    if (!permitted || fs.realpathSync(directory) !== directory)
      throw new Error("Module context is outside the installed module roots");
    const metadata = utils.readInstalledSourceMetadata(owner, { root: owner });
    if (!utils.isRuntimeModule(metadata) ||
        !["capability", "application", "content-pack", "group", "publish", "template"].includes(utils.getModuleKind(metadata)))
      throw new Error("Module context requires an installed module package");
    return metadata.name;
  },

  /** Finds the unique project reference pack extending each explicitly selected Framework group. */
  createDomainPackReader: function (roots) {
    const path = require("node:path");
    let index;
    return groups => {
      index ||= utils.readInstalledSourceIndex(roots);
      const installed = Object.values(index.modules);
      const packs = installed.filter(module =>
        module.path.startsWith(index.project + path.sep) &&
        utils.getModuleKind(module.metaData) === "content-pack" &&
        module.metaData.nodics.referenceDemo === true);
      const canonicalGroups = groups.map(code => utils.resolveConfigurationGroupName(code, index.modules));
      if (new Set(canonicalGroups).size !== canonicalGroups.length)
        throw new Error("Domain pack binding requires distinct groups in an installed project");
      return groups.map((code, position) => {
        const groupName = canonicalGroups[position];
        const group = index.modules[groupName];
        const matches = packs.filter(pack => {
          const extensions = pack.metaData.nodics.extends;
          if (!Array.isArray(extensions)) return false;
          const owners = extensions.map(selector => typeof selector === "string" &&
            (selector === groupName || groupName.endsWith("." + selector)) &&
            utils.resolveConfigurationGroupName(selector, index.modules) === groupName
            ? groupName : utils.resolveModuleExtension(selector, index.modules));
          return utils.referencePackGroup(owners, index.modules) === groupName;
        });
        if (!group || !group.path.startsWith(index.framework + path.sep) ||
            utils.getModuleKind(group.metaData) !== "group" || matches.length !== 1)
          throw new Error("Domain composition requires one project reference pack for " + code);
        const projectPack = matches[0].name;
        return { code: group.name, frameworkGroup: group.name, projectPack };
      });
    };
  },

  /** Returns existing configuration paths in the selected-runtime order; structural envs containers contribute no runtime properties. @param {Object} context Deployment binding context. @returns {string[]} Files. */
  deploymentPropertyFiles: function (context) {
    const path = require("node:path");
    return [context.roots.project, context.roots.environment, context.roots.server, context.roots.node]
      .filter(Boolean).map(root => path.join(root, "config", "properties.js"));
  },

  /**
   * Reads only activation and role from selected server metadata.
   * @param {string} serverPath Selected server directory.
   * @returns {Object} The server's declarative topology contribution.
   * @override Keep deployment policy and endpoints in ordinary owner properties.
   */
  readServerTopologyProperties: function (serverPath) {
    if (!serverPath) return {};
    const file = require("node:path").join(serverPath, "package.json");
    if (!fs.existsSync(file)) return {};
    const manifest = JSON.parse(fs.readFileSync(file, "utf8"));
    const metadata = manifest.nodics || {};
    if (metadata.kind !== "server") return {};
    const result = {};
    if (metadata.activeModules !== undefined) {
      const activation = metadata.activeModules;
      const composition = (kind, value) =>
        _.isPlainObject(value) && Object.keys(value).length === 4 &&
        value.$config === "composition" && value.spread === true &&
        typeof value.name === "string" && /^[A-Za-z][A-Za-z0-9_.-]{0,127}$/.test(value.name) &&
        (kind === "groups" ? value.field === "frameworkGroups"
          : ["sharedModules", "projectPacks", "referencePacks"].includes(value.field));
      if (!_.isPlainObject(activation) ||
        Object.entries(activation).some(([kind, values]) =>
          !["groups", "modules"].includes(kind) || !Array.isArray(values) ||
          values.some(value => !(typeof value === "string" && value.trim()) && !composition(kind, value)))) {
        throw new Error("Invalid selected server activation metadata");
      }
      result.activeModules = activation;
      const dynamo = props.dynamoModuleName;
      if (Array.isArray(manifest.requiredModules) && manifest.requiredModules.includes(dynamo)) {
        result.dynamoEnabled = true;
      }
    }
    if (metadata.runtimeRole !== undefined) {
      const role = metadata.runtimeRole;
      if (!_.isPlainObject(role) || Object.keys(role).length !== 2 ||
        typeof role.code !== "string" || !role.code.trim() ||
        !["OPERATIONAL", "STAGED", "ONLINE"].includes(role.publication)) {
        throw new Error("Invalid selected server role metadata");
      }
      result.runtimeRole = role;
    }
    return result;
  },

  /**
   * Projects the same selected-runtime layers for startup and peer reads.
   * @param {Object} context Deployment binding context.
   * @returns {Object[]} Ordered owner, deployment and topology contributions.
   */
  deploymentPropertyLayers: function (context) {
    const path = require("node:path");
    const topology = this.readServerTopologyProperties(context.roots.server);
    const serverFile = context.roots.server && path.join(context.roots.server, "config", "properties.js");
    return this.deploymentPropertyFiles(context).flatMap(file => {
      const directory = path.dirname(file);
      const layers = [];
      if (file === serverFile && Object.keys(topology).length) layers.push({ properties: topology, directory });
      if (fs.existsSync(file)) layers.push({ properties: require(file), directory, file });
      return layers;
    });
  },

  /**
   * Applies selected runtime contributions through the existing property merge.
   * @param {Object[]} layers Ordered selected-runtime contributions.
   * @param {Object} context Deployment binding context.
   * @param {Object} inherited Earlier properties.
   * @returns {Object} Effective properties.
   */
  mergeDeploymentPropertyLayers: function (layers, context, inherited) {
    return layers.reduce((properties, layer) => {
      const contribution = layer.file
        ? this.readPropertyContribution(layer.file, properties, context)
        : configurationBindings.resolve(layer.properties, properties, { ...context, roots: { ...context.roots, file: layer.directory } });
      return configurationBindings.merge(properties, contribution);
    }, inherited);
  },

  /** Projects one declared sibling configuration field without starting it. A caller that verifies placement can supply the exact module whose defaults are inherited before deployment layers. */
  readRuntimeProperty: function (parent, name, property, node, owner) {
    const parts = configurationBindings.propertyPath(property);
    if (typeof name !== "string" || !/^[A-Za-z][A-Za-z0-9_.-]{0,127}$/.test(name) || [".", ".."].includes(name)) {
      throw new Error("Configuration requires valid selected deployment coordinates");
    }
    const servers = this.discoverDeploymentServers(parent);
    if (!servers.some(server => server.code === name)) {
      // Property bindings also build the graph itself. Resolve only declared
      // deployment aliases here so graph resolution never calls itself.
      const aliases = this.deriveDeploymentServerAliases(parent, servers);
      const matches = servers.filter(server => aliases[server.code].includes(name));
      if (matches.length !== 1) {
        throw new Error("Runtime reference requires one declared deployment server");
      }
      name = matches[0].code;
    }
    const references = parent.runtimeReferences || (parent.runtimeReferences = []);
    const key = JSON.stringify([parent.environmentCode, name, node || "", parts]);
    if (references.length >= 32 || references.includes(key)) throw new Error("Runtime configuration reference cycle or depth limit");
    references.push(key);
    try {
      const context = this.deploymentPropertyContext({ projectRoot: parent.roots.project,
        environmentCode: parent.environmentCode, serverCode: name, nodeCode: node,
        frameworkRoot: parent.roots.framework, environmentVariables: parent.environmentVariables, runtimeReferences: references });
      const layers = this.deploymentPropertyLayers(context);
      if (owner !== undefined) {
        const path = require("node:path");
        const ownerName = utils.resolveConfigurationModuleName(owner, NODICS.getRawModules?.());
        const source = NODICS.getRawModule(ownerName);
        if (!source?.path || source.name !== ownerName || forbiddenOwnerConfigurationNamespaces.has(parts[0])) {
          throw new Error("Peer configuration requires an installed property owner");
        }
        const directory = path.join(fs.realpathSync(source.path), "config");
        const file = path.join(directory, "properties.js");
        if (fs.realpathSync(file) !== file || !fs.statSync(file).isFile()) {
          throw new Error("Peer configuration requires a local owner properties file");
        }
        return configurationBindings.resolveLayeredProperty(
          [{ properties: this.modulePropertySource(file), directory }, ...layers], parts, context, { allowMissing: true });
      }
      if (parts[0] === "runtimeIdentity") {
        const baseline = this.deriveDeploymentRuntimeIdentity({}, context);
        const declared = configurationBindings.resolveLayeredProperty(
          [{ properties: baseline, directory: context.roots.server }, ...layers], ["runtimeIdentity"], context);
        const identity = this.deriveDeploymentRuntimeIdentity({ runtimeIdentity: declared }, context);
        if (!_.has(identity, parts)) {
          throw new Error("Runtime identity reference is unavailable");
        }
        return _.cloneDeep(_.get(identity, parts));
      }
      // Resolve only the requested property and its references. Resolving all peers would
      // turn valid bidirectional service connections into recursive full server loads.
      return configurationBindings.resolveLayeredProperty(layers, parts, context);
    } finally { references.pop(); }
  },

  /** Discovers selectable environment modules by explicit package kind, without deriving identity from a naming convention. @param {string} projectRoot Project directory. @returns {Object[]} Environment coordinates and metadata. */
  discoverDeploymentEnvironments: function (projectRoot) {
    const path = require("node:path");
    const root = path.join(projectRoot, "envs");
    if (!fs.existsSync(root)) return [];
    return fs.readdirSync(root, { withFileTypes: true }).filter(entry => entry.isDirectory()).flatMap(entry => {
      const packageFile = path.join(root, entry.name, "package.json");
      if (!fs.existsSync(packageFile)) return [];
      const metadata = JSON.parse(fs.readFileSync(packageFile, "utf8"));
      return metadata.nodics?.kind === "group" && metadata.nodics.runtimeModule === true && metadata.nodics.loadableByNodicsModuleLoader !== false
        ? [{ code: entry.name, metadata }] : [];
    });
  },

  /**
   * Loads a concrete configuration file if it exists.
   *
   * @param {string} filePath Absolute configuration file path.
   * @returns {void}
   * @sideEffects Requires file and merges exports into `CONFIG.properties`.
   */
  loadConfiguration: function (filePath) {
    let config = CONFIG.getProperties() || {};
    if (fs.existsSync(filePath)) {
      this.LOG.debug(
        "Loading configuration file from : " +
          filePath.replace(NODICS.getNodicsHome(), "."),
      );
      var propertyFile = this.readPropertyContribution(filePath, config);
      CONFIG.setProperties(configurationBindings.merge(config, propertyFile));
      this.recordCollectionReplacements(propertyFile);
    }
  },

  /** Keeps only replacement paths for this configuration, so owner discovery respects explicit empty selections. */
  recordCollectionReplacements: function (contribution) {
    const paths = replacedCollections.get(CONFIG) || new Set();
    const visit = (value, keys) => {
      if (!value || typeof value !== "object" || Array.isArray(value)) return;
      if (value.$config === "replace") paths.add(JSON.stringify(keys));
      else if (!value.$config) {
        for (const [key, child] of Object.entries(value)) visit(child, [...keys, key]);
      }
    };
    visit(contribution, []);
    replacedCollections.set(CONFIG, paths);
  },

  /** Reports whether a layer explicitly replaced this collection or an ancestor. */
  collectionReplaced: function (keys) {
    const paths = replacedCollections.get(CONFIG);
    return keys.some((_, index) => paths?.has(JSON.stringify(keys.slice(0, index + 1))));
  },

  /**
   * Loads external property files into default or tenant-specific configuration.
   * Relative paths resolve from Nodics home. Absolute paths are used directly.
   *
   * @param {string[]} [externalFiles] Explicit property file list; defaults to `CONFIG.externalPropertyFile`.
   * @param {string} [tntCode] Tenant code for tenant-specific config merge.
   * @returns {void}
   * @sideEffects Merges external files into `CONFIG`, logs missing files.
   */
  loadExternalProperties: function (externalFiles, tntCode) {
    let _self = this;
    let files = externalFiles || CONFIG.get("externalPropertyFile");
    if (files && files.length > 0) {
      const home = NODICS.getNodicsHome();
      files.forEach(function (file) {
        const filePath = path.resolve(home, file);
        if (fs.existsSync(filePath)) {
          _self.LOG.debug(
            "Loading configuration file from : " +
              filePath.replace(home, "."),
          );
          let props = tntCode
            ? CONFIG.getProperties(tntCode) || {}
            : CONFIG.getProperties() || {};
          const contribution = _self.readPropertyContribution(filePath, props);
          CONFIG.setProperties(configurationBindings.merge(props, contribution), tntCode);
          if (!tntCode) _self.recordCollectionReplacements(contribution);
        } else {
          _self.LOG.warn(
            "System cannot find configuration at : " +
              filePath.replace(home, "."),
          );
        }
      });
    }
  },

  /**
   * Initializes shared enums and classes before module entities are loaded.
   *
   * @param {Object} options Startup options.
   * @returns {Promise<boolean>} Resolves after enum and class registries are loaded.
   * @sideEffects Populates `ENUMS` and `CLASSES`; exits process if core registries are missing.
   */
  initUtilities: function (options) {
    return new Promise((resolve, reject) => {
      try {
        if (!CONFIG || !NODICS) {
          this.LOG.error(
            "System initialization error: configuration initializer failure.",
          );
          process.exit(1);
        }
        enumService.LOG.info("Starting Enums loader process");
        enumService.loadEnums();
        classesLoader.LOG.info("Starting Classes loader process");
        classesLoader.loadClasses();
        resolve(true);
      } catch (error) {
        reject(error);
      }
    });
  },

  /**
   * Loads effective services, schema utilities and inert status definitions for explicit offline maintenance.
   * Requires configuration discovery first; never invokes module/entity lifecycle,
   * deployment scripts, generated runtime startup or provider initialization.
   * @returns {Promise<void>} Resolves with the existing service registry loaded.
   */
  loadMaintenanceServices: async function (discoveryLogger) {
    require('../../config/prescripts').addStringCamelCaseFunction();
    const log = this.LOG;
    enumService.LOG = log;
    classesLoader.LOG = log;
    fileLoader.LOG = log;
    fileLoader.loadFiles('/src/utils/utils.js', global.UTILS);
    UTILS.LOG = log;
    await this.initUtilities();
    for (const module of NODICS.getIndexedModules().values()) {
      await this.loadServices(module, discoveryLogger);
    }
    // Source status metadata is required by NodicsError; this is not a lifecycle hook.
    const statusOwner = global.SERVICE?.DefaultStatusService;
    if (typeof statusOwner?.loadStatusDefinitions === "function") {
      await statusOwner.loadStatusDefinitions();
    }
  },

  /**
   * Loads all indexed active modules recursively in sorted module index order.
   * @param {string[]} [modules] Module index values to load; defaults to all indexed modules.
   * @returns {Promise<boolean>} Resolves after all modules are loaded.
   * @throws Rejects when any module load fails.
   */
  loadModules: async function (modules) {
    if (modules === undefined) {
      if (NODICS.getLifecycleOperation() === "start")
        infra.validateBuildManifest();
      const generated = {
        name: NODICS.getServerName(),
        path: NODICS.getServerPath(),
        generatedBaseline: true,
      };
      for (const layer of ["Services", "Facades", "Controllers"]) {
        await this["load" + layer](generated);
      }
      modules = Array.from(NODICS.getIndexedModules().keys());
    }
    for (const moduleIndex of modules) {
      await this.loadModule(NODICS.getIndexedModules().get(moduleIndex).name);
    }
    return true;
  },

  /**
   * Loads one module's nodics.js lifecycle, services, pipelines, facades, and controllers.
   *
   * @param {string} moduleName Active module name.
   * @returns {Promise<boolean>} Resolves after module runtime artifacts are loaded.
   * @sideEffects Requires module `nodics.js`, populates dynamic registries, and creates module logger.
   * @throws Rejects when module init or artifact loading fails.
   */
  loadModule: function (moduleName) {
    let _self = this;
    return new Promise((resolve, reject) => {
      _self.LOG.debug("Starting process for module : " + moduleName);
      let moduleObject = NODICS.getRawModule(moduleName);
      let moduleFile = require(moduleObject.path + "/nodics.js");
      if (moduleFile.init || typeof moduleFile.postInit === "function") {
        moduleFile.LOG = logger.createLogger("Module-" + moduleName);
      }
      if (moduleFile.init) {
        Promise.resolve(moduleFile.init(moduleObject))
          .then((success) => {
            _self
              .loadServices(moduleObject)
              .then(() => {
                return _self.loadPipelinesDefinition(moduleObject);
              })
              .then(() => {
                return _self.loadFacades(moduleObject);
              })
              .then(() => {
                return _self.loadControllers(moduleObject);
              })
              .then(() => {
                resolve(true);
              })
              .catch((error) => {
                reject(error);
              });
          })
          .catch((error) => {
            reject(error);
          });
      } else {
        _self
          .loadServices(moduleObject)
          .then(() => {
            return _self.loadPipelinesDefinition(moduleObject);
          })
          .then(() => {
            return _self.loadFacades(moduleObject);
          })
          .then(() => {
            return _self.loadControllers(moduleObject);
          })
          .then(() => {
            resolve(true);
          })
          .catch((error) => {
            reject(error);
          });
      }
    });
  },

  /**
   * Loads service artifacts from a module and merges with existing services by name.
   *
   * Later-loaded modules may override or extend earlier services by exporting the same
   * service name, preserving Nodics layered override behavior.
   *
   * @param {Object} module Raw module metadata containing path and name.
   * @returns {Promise<boolean>} Resolves after services are loaded.
   * @sideEffects Populates or merges entries in global `SERVICE` and assigns service loggers.
   */
  loadServices: function (module, discoveryLogger) {
    let _self = this;
    return new Promise((resolve, reject) => {
      _self.LOG.debug("  Loading all module services");
      let path = module.generatedBaseline
        ? NODICS.getGeneratedArtifactPath("service")
        : module.path + "/src/service";
      try {
        if (
          module.generatedBaseline &&
          !fs.existsSync(path) &&
          NODICS.getLifecycleOperation() === "start"
        ) {
          throw new Error(
            "Generated service artifacts are missing for server " +
              module.name +
              ". Run the selected project server build before startup: " +
              path,
          );
        }
        fileLoader.processFiles(
          path,
          "Service.js",
          (file) => {
            let serviceName = UTILS.getFileNameWithoutExtension(file);
            if (module.generatedBaseline)
              delete require.cache[require.resolve(file)];
            let artifact = _.merge({}, require(file));
            if (SERVICE[serviceName]) {
              SERVICE[serviceName] = _.merge(SERVICE[serviceName], artifact);
              fileLoader.recordArtifactContribution(SERVICE[serviceName], {
                name: serviceName,
                layer: "service",
                sourceModule: module.name,
                action: "override",
                filePath: file,
                contribution: artifact,
                generatedBaseline: module.generatedBaseline === true,
              });
            } else {
              SERVICE[serviceName] = artifact;
              SERVICE[serviceName].LOG = discoveryLogger || logger.createLogger(serviceName);
              fileLoader.recordArtifactContribution(SERVICE[serviceName], {
                name: serviceName,
                layer: "service",
                sourceModule: module.name,
                action: "create",
                filePath: file,
                contribution: artifact,
                generatedBaseline: module.generatedBaseline === true,
              });
            }
          },
          { excludeGenerated: !module.generatedBaseline },
        );
        resolve(true);
      } catch (error) {
        reject(error);
      }
    });
  },

  /**
   * Loads pipeline definition artifacts from a module and merges with existing definitions.
   *
   * @param {Object} module Raw module metadata containing path and name.
   * @returns {Promise<boolean>} Resolves after pipeline definitions are loaded.
   * @sideEffects Populates or merges entries in global `PIPELINE`.
   */
  loadPipelinesDefinition: function (module) {
    let _self = this;
    return new Promise((resolve, reject) => {
      _self.LOG.debug("  Loading all module process definitions");
      let pipelinePath = module.path + "/src/pipelines";
      try {
        fileLoader.processFiles(pipelinePath, "Definition.js", (file) => {
          let processName = UTILS.getFileNameWithoutExtension(file);
          let artifact = require(file);
          if (PIPELINE[processName]) {
            PIPELINE[processName] = _.merge(PIPELINE[processName], artifact);
            fileLoader.recordArtifactContribution(PIPELINE[processName], {
              name: processName,
              layer: "pipeline",
              sourceModule: module.name,
              action: "override",
              filePath: file,
              contribution: artifact,
              generatedBaseline: module.generatedBaseline === true,
            });
          } else {
            PIPELINE[processName] = artifact;
            fileLoader.recordArtifactContribution(PIPELINE[processName], {
              name: processName,
              layer: "pipeline",
              sourceModule: module.name,
              action: "create",
              filePath: file,
              contribution: artifact,
              generatedBaseline: module.generatedBaseline === true,
            });
          }
        });
        let registryPath = pipelinePath + "/pipelines.js";
        if (fs.existsSync(registryPath)) {
          let pipelineRegistry = require(registryPath);
          Object.keys(pipelineRegistry).forEach((processName) => {
            let artifact = pipelineRegistry[processName];
            if (PIPELINE[processName]) {
              PIPELINE[processName] = _.merge(PIPELINE[processName], artifact);
              fileLoader.recordArtifactContribution(PIPELINE[processName], {
                name: processName,
                layer: "pipeline",
                sourceModule: module.name,
                action: "override",
                filePath: registryPath,
                contribution: artifact,
              });
            } else {
              PIPELINE[processName] = artifact;
              fileLoader.recordArtifactContribution(PIPELINE[processName], {
                name: processName,
                layer: "pipeline",
                sourceModule: module.name,
                action: "create",
                filePath: registryPath,
                contribution: artifact,
              });
            }
          });
        }
        resolve(true);
      } catch (error) {
        reject(error);
      }
    });
  },

  /**
   * Loads facade artifacts from a module and merges with existing facades by name.
   *
   * @param {Object} module Raw module metadata containing path and name.
   * @returns {Promise<boolean>} Resolves after facades are loaded.
   * @sideEffects Populates or merges entries in global `FACADE` and assigns facade loggers.
   */
  loadFacades: function (module) {
    let _self = this;
    return new Promise((resolve, reject) => {
      _self.LOG.debug("  Loading all module facades");
      let path = module.generatedBaseline
        ? NODICS.getGeneratedArtifactPath("facade")
        : module.path + "/src/facade";
      try {
        if (
          module.generatedBaseline &&
          !fs.existsSync(path) &&
          NODICS.getLifecycleOperation() === "start"
        ) {
          throw new Error(
            "Generated facade artifacts are missing for server " +
              module.name +
              ". Run the selected project server build before startup: " +
              path,
          );
        }
        fileLoader.processFiles(
          path,
          "Facade.js",
          (file) => {
            let facadeName = UTILS.getFileNameWithoutExtension(file);
            if (module.generatedBaseline)
              delete require.cache[require.resolve(file)];
            let artifact = _.merge({}, require(file));
            if (FACADE[facadeName]) {
              FACADE[facadeName] = _.merge(FACADE[facadeName], artifact);
              fileLoader.recordArtifactContribution(FACADE[facadeName], {
                name: facadeName,
                layer: "facade",
                sourceModule: module.name,
                action: "override",
                filePath: file,
                contribution: artifact,
                generatedBaseline: module.generatedBaseline === true,
              });
            } else {
              FACADE[facadeName] = artifact;
              FACADE[facadeName].LOG = logger.createLogger(facadeName);
              fileLoader.recordArtifactContribution(FACADE[facadeName], {
                name: facadeName,
                layer: "facade",
                sourceModule: module.name,
                action: "create",
                filePath: file,
                contribution: artifact,
                generatedBaseline: module.generatedBaseline === true,
              });
            }
          },
          { excludeGenerated: !module.generatedBaseline },
        );
        resolve(true);
      } catch (error) {
        reject(error);
      }
    });
  },

  /**
   * Loads controller artifacts from a module and merges with existing controllers by name.
   *
   * @param {Object} module Raw module metadata containing path and name.
   * @returns {Promise<boolean>} Resolves after controllers are loaded.
   * @sideEffects Populates or merges entries in global `CONTROLLER` and assigns controller loggers.
   */
  loadControllers: function (module) {
    let _self = this;
    return new Promise((resolve, reject) => {
      _self.LOG.debug("  Loading all module controllers");
      let path = module.generatedBaseline
        ? NODICS.getGeneratedArtifactPath("controller")
        : module.path + "/src/controller";
      try {
        if (
          module.generatedBaseline &&
          !fs.existsSync(path) &&
          NODICS.getLifecycleOperation() === "start"
        ) {
          throw new Error(
            "Generated controller artifacts are missing for server " +
              module.name +
              ". Run the selected project server build before startup: " +
              path,
          );
        }
        fileLoader.processFiles(
          path,
          "Controller.js",
          (file) => {
            let controllerName = UTILS.getFileNameWithoutExtension(file);
            if (module.generatedBaseline)
              delete require.cache[require.resolve(file)];
            let artifact = _.merge({}, require(file));
            if (CONTROLLER[controllerName]) {
              CONTROLLER[controllerName] = _.merge(
                CONTROLLER[controllerName],
                artifact,
              );
              fileLoader.recordArtifactContribution(
                CONTROLLER[controllerName],
                {
                  name: controllerName,
                  layer: "controller",
                  sourceModule: module.name,
                  action: "override",
                  filePath: file,
                  contribution: artifact,
                  generatedBaseline: module.generatedBaseline === true,
                },
              );
            } else {
              CONTROLLER[controllerName] = artifact;
              CONTROLLER[controllerName].LOG =
                logger.createLogger(controllerName);
              fileLoader.recordArtifactContribution(
                CONTROLLER[controllerName],
                {
                  name: controllerName,
                  layer: "controller",
                  sourceModule: module.name,
                  action: "create",
                  filePath: file,
                  contribution: artifact,
                  generatedBaseline: module.generatedBaseline === true,
                },
              );
            }
          },
          { excludeGenerated: !module.generatedBaseline },
        );
        resolve(true);
      } catch (error) {
        reject(error);
      }
    });
  },

  /**
   * Invokes a lifecycle phase concurrently in registry order. Before failure
   * cleanup starts, every hook already invoked must finish acquiring resources.
   * @param {Object} registry Selected service, facade or controller registry.
   * @param {string} phase Lifecycle method name.
   * @returns {Promise<boolean>} Resolves after all invoked hooks complete.
   */
  runEntityHooks: async function (registry, phase) {
    const pending = [];
    let failed = false;
    let firstError;
    const recordFailure = (name, error) => {
      if (!failed) {
        failed = true;
        firstError = error;
      } else {
        this.LOG?.error?.("Additional entity lifecycle failure in " + name + "." + phase, error);
      }
    };
    for (const [name, entity] of Object.entries(registry)) {
      try {
        if (typeof entity?.[phase] !== "function") continue;
        pending.push(Promise.resolve(entity[phase]()).catch(error => recordFailure(name, error)));
      } catch (error) {
        recordFailure(name, error);
        break;
      }
    }
    await Promise.all(pending);
    if (failed) throw firstError;
    return true;
  },

  /**
   * Executes entity initialization in service, facade, then controller order.
   *
   * @returns {Promise<boolean>} Resolves after all entity init hooks complete.
   * @throws Rejects when any entity init hook fails.
   */
  initEntities: function () {
    let _self = this;
    return new Promise((resolve, reject) => {
      _self.LOG.debug("Initializing all entities");
      _self
        .initServices()
        .then(() => {
          return _self.initFacades();
        })
        .then(() => {
          return _self.initControllers();
        })
        .then(() => {
          resolve(true);
        })
        .catch((error) => {
          reject(error);
        });
    });
  },

  /**
   * Executes `init` hooks for all loaded services.
   *
   * @returns {Promise<boolean>} Resolves after service init hooks complete.
   * @throws Rejects when any service init hook fails.
   */
  initServices: function () {
    return this.runEntityHooks(SERVICE, "init");
  },

  /**
   * Executes `init` hooks for all loaded facades.
   *
   * @returns {Promise<boolean>} Resolves after facade init hooks complete.
   * @throws Rejects when any facade init hook fails.
   */
  initFacades: function () {
    return this.runEntityHooks(FACADE, "init");
  },

  /**
   * Executes `init` hooks for all loaded controllers.
   *
   * @returns {Promise<boolean>} Resolves after controller init hooks complete.
   * @throws Rejects when any controller init hook fails.
   */
  initControllers: function () {
    return this.runEntityHooks(CONTROLLER, "init");
  },

  /**
   * Executes post-initialization in service, facade, then controller order.
   *
   * @returns {Promise<boolean>} Resolves after all entity post-init hooks complete.
   * @throws Rejects when any entity post-init hook fails.
   */
  finalizeEntities: function () {
    let _self = this;
    return new Promise((resolve, reject) => {
      _self.LOG.debug("Finalizing all entities");
      _self
        .finalizeServices()
        .then(() => {
          return _self.finalizeFacades();
        })
        .then(() => {
          return _self.finalizeControllers();
        })
        .then(() => {
          resolve(true);
        })
        .catch((error) => {
          reject(error);
        });
    });
  },

  /**
   * Executes `postInit` hooks for all loaded services.
   *
   * @returns {Promise<boolean>} Resolves after service post-init hooks complete.
   * @throws Rejects when any service post-init hook fails.
   */
  finalizeServices: function () {
    return this.runEntityHooks(SERVICE, "postInit");
  },

  /**
   * Executes `postInit` hooks for all loaded facades.
   *
   * @returns {Promise<boolean>} Resolves after facade post-init hooks complete.
   * @throws Rejects when any facade post-init hook fails.
   */
  finalizeFacades: function () {
    return this.runEntityHooks(FACADE, "postInit");
  },

  /**
   * Executes `postInit` hooks for all loaded controllers.
   *
   * @returns {Promise<boolean>} Resolves after controller post-init hooks complete.
   * @throws Rejects when any controller post-init hook fails.
   */
  finalizeControllers: function () {
    return this.runEntityHooks(CONTROLLER, "postInit");
  },

  /**
   * Finalizes all indexed active modules recursively in module index order.
   *
   * @param {string[]} [modules] Module index values to finalize; defaults to all indexed modules.
   * @returns {Promise<boolean>} Resolves after all module post-init hooks complete.
   * @throws Rejects when any module finalize hook fails.
   */
  finalizeModules: function (
    modules = Array.from(NODICS.getIndexedModules().keys()),
  ) {
    let _self = this;
    return new Promise((resolve, reject) => {
      if (modules && modules.length > 0) {
        let moduleIndex = modules.shift();
        let moduleName = NODICS.getIndexedModules().get(moduleIndex).name;
        _self
          .finalizeModule(moduleName)
          .then((success) => {
            _self
              .finalizeModules(modules)
              .then((success) => {
                resolve(true);
              })
              .catch((error) => {
                reject(error);
              });
          })
          .catch((error) => {
            reject(error);
          });
      } else {
        resolve(true);
      }
    });
  },

  /**
   * Executes one module's `nodics.js` postInit hook when present.
   *
   * @param {string} moduleName Active module name.
   * @returns {Promise<boolean>} Resolves after module post-init completes or when no hook exists.
   * @throws Rejects when module post-init fails.
   */
  finalizeModule: function (moduleName) {
    let _self = this;
    return new Promise((resolve, reject) => {
      _self.LOG.debug("Starting process to finalize module : " + moduleName);
      let moduleObject = NODICS.getRawModule(moduleName);
      let moduleFile = require(moduleObject.path + "/nodics.js");
      if (moduleFile.postInit && typeof moduleFile.postInit === "function") {
        Promise.resolve(moduleFile.postInit(moduleObject))
          .then((success) => {
            resolve(true);
          })
          .catch((error) => {
            reject(error);
          });
      } else {
        resolve(true);
      }
    });
  },
};
