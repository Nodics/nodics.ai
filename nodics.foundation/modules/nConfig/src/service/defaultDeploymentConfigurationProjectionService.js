/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";

/** @module nConfig/service/defaultDeploymentConfigurationProjectionService @description Projects the selected deployment through the canonical configuration loader without lifecycle hooks, providers or listeners. @owner config @layer service @override Later layers may customize configuration while preserving exact selection and isolated read semantics. */
const fs = require("node:fs");
const path = require("node:path");
const { execFile, execFileSync } = require("node:child_process");

module.exports = {
  /** Validates one deployment selector before it is used in filesystem discovery. */
  validateSelector: function (key, value) {
    if (typeof value !== "string" || !/^[A-Za-z][A-Za-z0-9._-]*$/.test(value))
      throw new Error("Configuration probe requires a valid " + key);
  },

  /** Requires explicit customer coordinates; runtime selection must not escape its environment. @param {Object} options Selected coordinates. @returns {Object} Normalized coordinates. */
  coordinates: function (options) {
    if (!options || typeof options.projectRoot !== "string" || !options.projectRoot)
      throw new Error("Configuration probe requires a projectRoot");
    for (const key of ["server", "environment", ...(options.node ? ["node"] : [])]) {
      this.validateSelector(key, options[key]);
    }
    return {
      ...options,
      // Projection coordinates are authoritative over ambient server/node selectors.
      variables: { ...options.variables, S: options.server, SERVER: options.server,
        E: options.environment, ENV: options.environment, NODICS_NODE: options.node || "", N: "", NODE: "" },
      projectRoot: path.resolve(options.projectRoot),
      frameworkRoot: path.resolve(options.frameworkRoot || path.join(__dirname, "../../../../..")),
    };
  },
  /** Prepares the owned child, using exact placement and private environment inputs.
   * @param {Object} options Explicit projection selection.
   * @returns {Object} Child invocation settings and the safe diagnostic coordinates.
   */
  childRequest: function (options) {
    const { variables, ...coordinates } = this.coordinates(options);
    return {
      coordinates,
      args: [__filename, JSON.stringify(coordinates)],
      options: {
        env: {
          ...(options.inheritEnvironment === true ? process.env : { PATH: process.env.PATH, HOME: process.env.HOME }),
          ...variables,
        },
        encoding: "utf8",
        maxBuffer: 16 * 1024 * 1024,
        timeout: 30000,
      },
    };
  },

  /** Removes private child-output and environment material from errors.
   * @param {Object} coordinates Exact projection placement.
   * @param {Error} error Failed child or invalid private result.
   * @returns {Error} Bounded coordinate and error-code diagnostic.
   */
  projectionError: function (coordinates, error) {
    const code = /^[A-Z0-9_]+$/.test(error?.code || "") ? error.code : "CHILD_FAILED";
    return new Error("Configuration projection failed for " +
      [coordinates.environment, coordinates.server, coordinates.node].filter(Boolean).join("/") + ": " + code);
  },

  /** Runs discovery in an isolated child for synchronous tooling. @param {Object} options Exact placement and environment. @returns {Object} Private effective configuration and ownership. */
  read: function (options) {
    const child = this.childRequest(options);
    try {
      return JSON.parse(execFileSync(process.execPath, child.args, { ...child.options, stdio: "pipe" }));
    } catch (error) {
      throw this.projectionError(child.coordinates, error);
    }
  },

  /** Projects configuration from a running service without blocking its event loop.
   * @param {Object} options Exact placement and environment.
   * @returns {Promise<Object>} Private effective configuration and ownership.
   * @throws {Error} When the selected physical package fails canonical projection.
   */
  readAsync: async function (options) {
    const child = this.childRequest(options);
    try {
      const output = await new Promise((resolve, reject) => {
        execFile(process.execPath, child.args, child.options, (error, stdout) => {
          if (error) reject(error);
          else resolve(stdout);
        });
      });
      return JSON.parse(output);
    } catch (error) {
      throw this.projectionError(child.coordinates, error);
    }
  },

  /** Flushes one private result and terminates only the owned CLI child despite module-level handles. @param {Object} options Explicit projection selection. @returns {Promise<void>} Ends after output flush; library resolve/read callers retain their lifecycle. */
  runCli: async function (options) {
    try {
      const result = await this.resolve(options);
      process.stdout.write(JSON.stringify(result), () => process.exit(0));
    } catch (_) {
      process.stderr.write("Configuration projection failed.\n", () => process.exit(1));
    }
  },
  /** Projects every enabled backend and validates functional ownership using registration evidence.
   * @param {Object} options Explicit projectRoot, environment and optional frameworkRoot.
   * @returns {Object[]} Complete per-server ownership evidence after uniqueness validation.
   * @throws {Error} When projection or ownership admission fails; starts no services.
   */
  validateEnvironmentOwnership: function (options) {
    this.validateSelector("environment", options.environment);
    const project = fs.realpathSync(options.projectRoot);
    const environmentRoot = path.join(project, "envs", options.environment);
    const utils = require("../utils/utils");
    if (!utils.readInstalledSourceMetadata(environmentRoot, {root: project}))
      throw new Error("Missing installed environment metadata");
    const evidence = fs.readdirSync(environmentRoot, { withFileTypes: true }).filter(entry => entry.isDirectory()).flatMap(entry => {
      const selected = utils.readInstalledSourceMetadata(path.join(environmentRoot, entry.name), { root: project });
      const metadata = selected?.nodics || {};
      if (metadata.kind !== "server" || metadata.runtimeModule !== true || metadata.loadableByNodicsModuleLoader === false || metadata.retired === true || metadata.runtimeTooling?.enabled === false) return [];
      return [this.read({ ...options, server: entry.name }).ownershipEvidence];
    });
    const records = [], modules = Object.create(null);
    const roots = [options.frameworkRoot || path.resolve(__dirname, "../../../../.."), options.projectRoot];
    for (const root of [...new Set(roots.map(value => fs.realpathSync(value)))]) {
      utils.collectModuleRecords(root, records, null, {root, visited:new Set(), directories:0, depth:0});
    }
    utils.indexModuleRecords(records, modules);
    const resolveSource = (name, runtime) => {
      // Topology package names may repeat across environments; the selected
      // projection already supplies their exact validated coordinates.
      if (runtime && [runtime.server, runtime.environment].includes(name)) {
        const directory = name === runtime.server ? path.join(environmentRoot, runtime.server) : environmentRoot;
        const metadata = utils.readInstalledSourceMetadata(directory, {root: project});
        const kind = name === runtime.server ? "server" : "group";
        if (metadata?.name !== name || metadata.nodics?.kind !== kind || metadata.nodics.runtimeModule !== true || metadata.nodics.loadableByNodicsModuleLoader === false) throw new Error("Invalid selected topology ownership source: " + name);
        return {name, path:directory, metaData:metadata};
      }
      const matches = Object.values(modules).filter(module => module.name === name);
      if (matches.length !== 1 || records.filter(record => record.name === name).length !== 1) throw new Error("Missing or ambiguous installed ownership source: " + name);
      return matches[0];
    };
    require("./DefaultFrameworkInitializerService").validateRuntimeModuleOwnership(evidence, resolveSource);
    return evidence;
  },
  /** Child-process entry using nConfig's existing loader, never a parallel merge or activation implementation. @param {Object} input Selected coordinates. @returns {Promise<Object>} Effective properties and indexed graph after maintenance metadata preparation. */
  resolve: async function (input) {
    const { projectRoot, frameworkRoot, server, environment, node, variables = {} } = this.coordinates(input);
    const project = fs.realpathSync(projectRoot), framework = fs.realpathSync(frameworkRoot);
    Object.assign(process.env, variables);
    const root = path.join(framework, "nodics.foundation/modules/nConfig");
    const Nodics = require(path.join(root, "bin/nodics"));
    const Config = require(path.join(root, "bin/config"));
    const utils = require(path.join(root, "src/utils/utils"));
    const initializer = require(path.join(root, "src/service/DefaultFrameworkInitializerService"));
    const noop = { info() {}, debug() {}, warn() {}, error() {} };
    initializer.LOG = noop;
    utils.LOG = noop;
    const metadata = utils.readInstalledSourceMetadata(path.join(project, "envs", environment, server), { root: project });
    if (!metadata) throw new Error("Missing installed server metadata");
    const roots = [...new Set([
      path.join(framework, "nodics.foundation"),
      ...utils.configurationModuleRoots(metadata.nodics, framework, project).map(name => path.join(framework, name)),
      project,
    ])];
    if (node) initializer.deploymentPropertyContext({
      projectRoot: project, frameworkRoot: framework, environmentCode: environment, serverCode: server, nodeCode: node,
    });
    const options = { NODICS_HOME: roots[0], CUSTOM_HOME: project, MODULE_ROOTS: roots, defaultEnvironment: environment, defaultServer: server };
    global.NODICS = new Nodics();
    global.CONFIG = new Config();
    NODICS.LOG = noop;
    CONFIG.LOG = noop;
    NODICS.init(options);
    utils.loadRawModuleRoots(roots);
    NODICS.initEnvironment(options);
    initializer.prepareOptions(noop);
    initializer.loadModuleIndex();
    initializer.loadModulesMetaData();
    initializer.loadConfigurations();
    initializer.loadExternalProperties();
    initializer.validateResolvedConfiguration();
    initializer.LOG = noop;
    await initializer.loadMaintenanceServices(noop);
    const agent = SERVICE.DefaultModuleRegistrationAgentService;
    const modules = [...NODICS.getIndexedModules().values()].map(module => module.name);
    const databaseOwner = SERVICE.DefaultDatabaseConfigurationService;
    const databaseGroupMembership = typeof databaseOwner?.getDatabaseGroupName === "function" ?
      Object.fromEntries(modules.flatMap(name => {
        const group = databaseOwner.getDatabaseGroupName(name);
        return group ? [[name, group]] : [];
      })) : undefined;
    const schemas = SERVICE.DefaultFilesLoaderService.loadSchemaFiles("/src/schemas/schemas.js", {});
    await SERVICE.DefaultDatabaseSchemaHandlerService.buildDatabaseSchema(schemas);
    SERVICE.DefaultModulesConfigurationService.prepareModulesConfiguration(noop);
    const localModules = agent.getLocalModules();
    const ownershipEvidence = { projectCode: NODICS.getEnvironmentName(), environment, server,
      ...(node ? { node } : {}),
      runtimeRole: CONFIG.get("runtimeRole"),
      registrations: localModules.map(name => {
        const effective = NODICS.getModule(name);
        if (!effective) throw new Error("Effective module unavailable for ownership: " + name);
        // Successful canonical schema loading proves absence only when no module contribution exists.
        if (name !== "default" && schemas[name] && !Object.prototype.hasOwnProperty.call(effective, "rawSchema")) throw new Error("Effective schema materialization incomplete: " + name);
        return agent.buildOwnershipEvidence(name, { ...NODICS.getRawModule(name), rawSchema: effective.rawSchema || {} });
      }),
      remoteSourceModules: modules.filter(name => !localModules.includes(name)) };
    const initializationProfiles = SERVICE.DefaultDataReleaseService?.initializationProfileMetadata?.();
    const result = { properties: CONFIG.getProperties(), modules, databaseGroupMembership, ownershipEvidence, initializationProfiles };
    if (Array.isArray(input.dataReleaseSources))
      result.dataReleaseSources = SERVICE.DefaultDataReleaseService?.projectSourceSections(input.dataReleaseSources) || [];
    const setup = SERVICE.DefaultBackofficeApplicationInitializationService;
    if (input.includeApplicationProfiles === true && setup?.profileDeclarations) {
      result.applicationProfiles = Object.fromEntries(Object.entries(setup.profileDeclarations())
        .filter(([, profile]) => profile && profile.enabled !== false)
        .map(([code, profile]) => [code, setup.resolveProfile(profile, code)])
        .filter(([, profile]) => profile && profile.enabled !== false));
    }
    return result;
  },
};

if (require.main === module) {
  const options = JSON.parse(process.argv[2]);
  process.argv = process.argv.slice(0, 2);
  module.exports.runCli(options);
}
