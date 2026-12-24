/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";
/**
 * @module nTooling/test/helpers/projectConfiguration
 * @description Serial test-only configuration consumers, delegated to existing capability owners without runtime startup.
 * @owner nTooling
 * @layer test
 * @override Place a project-specific fixture in the project test tree and import it from the tests that require it.
 */
const path = require("node:path");
const { createRequire } = require("node:module");

/** Binds an explicit customer or isolated fixture root; no project identity or environment defaults. */
function createProjectConfigurationTestHarness({ projectRoot, frameworkRoot = path.resolve(__dirname, "../../../../..") } = {}) {
  if (typeof projectRoot !== 'string' || !path.isAbsolute(projectRoot))
    throw new Error('An absolute projectRoot is required');
  const frameworkRequire = createRequire(
    path.join(frameworkRoot, "nodics.foundation/package.json"),
  );
  const merge = frameworkRequire("lodash/merge");

  const runtimeGraphs = new WeakMap();
  const runtimeInputs = new WeakMap();
  let rawSources;

  /** Evaluate an existing pure configuration consumer with isolated test globals. */
  function consume(properties, modulePath, operation) {
    const saved = new Map(['CONFIG', '_', 'NODICS', 'SERVICE', 'UTILS'].map(name =>
      [name, Object.getOwnPropertyDescriptor(global, name)]));
    const previousRuntime = global.NODICS;
    const identity = properties.runtimeIdentity || {};
    try {
      // Pure consumers may read the selected deployment's metadata through nConfig.
      // Bind the same fixture coordinates; never start peers or invent topology.
      global.NODICS = Object.assign(Object.create(previousRuntime || null), {
        getEnvironmentPath: () => projectRoot,
        getNodicsHome: () => path.join(frameworkRoot, "nodics.foundation"),
        getEnvironmentName: () => identity.projectCode,
        getSelectedEnvironmentName: () => identity.environmentCode,
        getServerName: () => identity.serverCode,
        getNodeName: () => identity.nodeCode || undefined,
        getServerRootPath: () => path.join(projectRoot, "envs", identity.environmentCode || ""),
        getServerPath: () => path.join(projectRoot, "envs", identity.environmentCode || "", identity.serverCode || ""),
      });
      global.CONFIG = { get: (key) => properties[key] };
      global._ = frameworkRequire("lodash");
      return operation(require(path.join(frameworkRoot, modulePath)));
    } finally {
      for (const [name, descriptor] of saved) {
        if (descriptor) Object.defineProperty(global, name, descriptor);
        else delete global[name];
      }
    }
  }

  return {
    /** Resolve an application profile through the actual BackOffice consumer, including owner defaults. */
    applicationProfile: (properties, code) => consume(properties, 'nodics.platform/modules/backoffice/src/service/defaultBackofficeApplicationInitializationService', service => {
      const configuration = properties.backofficeApplicationInitialization;
      const profile = configuration.profiles[code];
      const inputs = runtimeInputs.get(properties);
      const boundTarget = profile?.target?.connectionName !== undefined || configuration.target?.connectionName !== undefined;
      if (!inputs || (boundTarget && profile?.siteCode !== undefined)) {
        return profile && service.resolveProfile(profile, code);
      }
      const configServiceRoot = path.join(frameworkRoot, "nodics.foundation/modules/nConfig/src/service");
      const initializer = require(path.join(configServiceRoot, "DefaultFrameworkInitializerService"));
      const ownership = require(path.join(configServiceRoot, "defaultDeploymentModuleOwnershipService"));
      const context = initializer.deploymentPropertyContext(inputs);
      if (!boundTarget) ownership.derive(properties, context, initializer);
      global.SERVICE = { ...global.SERVICE, DefaultDeploymentModuleOwnershipService: ownership };
      if (!rawSources) {
        const nConfig = require(path.join(configServiceRoot, "../utils/utils"));
        NODICS.addRawModules = modules => { rawSources = modules; };
        nConfig.loadRawModuleRoots([frameworkRoot, projectRoot]);
      }
      NODICS.getActiveModules = () => runtimeGraphs.get(properties);
      NODICS.getRawModule = name => rawSources[name];
      NODICS.getRawModules = () => rawSources;
      if (profile?.siteCode === undefined || profile?.type === "WEBSITE_BUNDLE") {
        const services = "nodics.foundation/modules/nData/nImport/import/src/service";
        SERVICE.DefaultDataReleaseService = require(path.join(frameworkRoot, services,
          "release/defaultDataReleaseService"));
        SERVICE.DefaultImportUtilityService = require(path.join(frameworkRoot, services,
          "import/defaultImportUtilityService"));
        SERVICE.DefaultContentPackService = require(path.join(frameworkRoot, services,
          "contentPack/defaultContentPackService"));
      }
      const selected = service.profileDeclarations()[code];
      return selected && service.resolveProfile(selected, code);
    }),
    /** Resolve the selected reset inventories through the existing System owner. */
    resetPolicy: (properties) => consume(properties, 'nodics.foundation/modules/nSystem/src/service/operations/defaultLocalResetProviderService', service => service.policy()),
    /** Resolve effective module endpoints through nService without starting any client. */
    moduleConfiguration: (properties, name) => consume(properties, 'nodics.foundation/modules/nService/src/service/module/defaultModulesConfigurationService', service => {
      global.UTILS = require(path.join(frameworkRoot, 'nodics.foundation/modules/nConfig/src/utils/utils'));
      return service.normalizeModuleConfiguration(properties.servers[name], properties.servers.options);
    }),
    /** Read real layered environment tooling configuration without any descriptor. */
    loadEnvironment: (environment) => require(path.join(frameworkRoot, 'nodics.foundation/modules/nTooling/src/service/project/defaultProjectEnvironmentConfigurationService.mjs')).readProjectEnvironmentConfiguration(projectRoot, environment),
    loadContainer: (environment) => require(path.join(frameworkRoot, 'nodics.foundation/modules/nTooling/src/service/project/defaultProjectContainerConfigurationService.mjs')).readContainerEnvironmentConfiguration(projectRoot, environment),
    corsPolicy: (properties) => consume(properties, 'nodics.foundation/modules/nRouter/src/service/defaultHttpHardeningService', service => service.getPolicy().cors),
    /** Resolve nRouter's actual configured origin construction and denial policy. */
    corsOrigins: (properties) =>
      consume(
        properties,
        "nodics.foundation/modules/nRouter/src/service/defaultHttpHardeningService",
        (service) => service.resolveCorsOrigins(properties.httpHardening.cors),
      ),
    /** Resolve nRouter's actual inherited CORS header policy. */
    corsHeaders: (properties, kind) =>
      consume(
        properties,
        "nodics.foundation/modules/nRouter/src/service/defaultHttpHardeningService",
        (service) =>
          service.resolveCorsHeaderList(
            properties.httpHardening.cors[kind + "Headers"],
            properties.httpHardening.cors[kind + "HeaderOverrides"],
          ),
      ),
    /** Resolve nCache's active-module engine/channel inheritance without opening clients. */
    cacheConfiguration: async (properties, name) => consume(properties,
      "nodics.foundation/modules/nCache/cache/src/service/config/defaultCacheConfigurationService",
      service => service.resolveModuleCacheConfiguration(name, properties.cache)),
    /** Observe nDatabase's actual connection consumer for a module in a prepared project graph. */
    databaseConfiguration: (properties, name) =>
      consume(
        properties,
        "nodics.foundation/modules/nDatabase/database/src/service/config/defaultDatabaseConfigurationService",
        (service) => {
          const modules = runtimeGraphs.get(properties) || [];
          global.NODICS = {
            isModuleActive: (module) => modules.includes(module),
            getModule: (module) =>
              modules.includes(module) ? { name: module } : undefined,
            getActiveTenants: () => [],
          };
          return service.getDatabaseConfiguration(name, "default");
        },
      ),
    /** Resolve nSearch's selected engine/provider options without connecting a provider. */
    searchConfiguration: (properties, name) =>
      consume(
        properties,
        "nodics.foundation/modules/nSearch/search/src/service/config/defaultSearchConfigurationService",
        (service) => {
          const previous = global.NODICS;
          const modules = runtimeGraphs.get(properties);
          const tenant = properties.defaultTenant;
          // A prepared receiver has its selected modules and default tenant before starting their clients.
          global.NODICS = Object.assign(Object.create(previous), {
            isModuleActive: (module) => modules ? modules.includes(module) : previous.isModuleActive(module),
            getActiveTenants: () => [tenant],
          });
          return service.getSearchConfiguration(name, tenant);
        },
      ),
    /** Resolve the existing nService authority contract for a selected module. */
    authorityContext: (properties, name) =>
      consume(
        properties,
        "nodics.foundation/modules/nService/src/service/module/defaultModuleRegistrationAgentService",
        (service) => service.getAuthorityContext(name, "testRecord", {}),
      ),
    /** Resolve project/environment/server declarations through the real nConfig loader without starting runtime resources. */
    loadRuntime: function (server, environment, variables = {}) {
      const probe = require(path.join(frameworkRoot,
        "nodics.foundation/modules/nTooling/src/service/project/defaultProjectConfigurationProbeService"));
      const parsed = probe.read({ projectRoot, frameworkRoot, server, environment, variables });
      runtimeGraphs.set(parsed.properties, parsed.modules);
      runtimeInputs.set(parsed.properties, {
        projectRoot, frameworkRoot, environmentCode: environment, serverCode: server, environmentVariables: variables,
      });
      return parsed.properties;
    },
    /** Return the actual discovered and indexed graph for a loaded acceptance runtime. */
    activeModuleNames: (properties) => runtimeGraphs.get(properties) || [],
    merge,
    frameworkRoot,
  };
}
const owners = new Map();

/**
 * Resolve one installed owner artifact for offline composition tests by package, surface and filename.
 * Directory layout remains private. Reject ambiguity rather than binding a different implementation.
 * @param {string} frameworkRoot Selected Framework checkout.
 * @param {string} owner Registered package name.
 * @param {string} name Artifact filename, with optional extension.
 * @param {string} kind Supported module surface.
 * @returns {string} Absolute file path for require, import or source assertions.
 */
function ownerArtifact(frameworkRoot, owner, name, kind = 'service') {
  const home = path.resolve(frameworkRoot);
  const tooling = require(path.join(home, 'nodics.foundation/modules/nTooling/src/service/defaultToolingCommandService'));
  if (!owners.has(home)) owners.set(home, tooling.collectModules(home));
  const matches = owners.get(home).filter(item => item.name === owner);
  if (matches.length === 1 && kind === 'config' && name === 'properties') {
    const root = matches[0].path;
    return tooling.resolveOwnedExecutable(root, path.join(root, 'config/properties.js'));
  }
  if (matches.length !== 1 || !['service', 'controller', 'router', 'schemas', 'utils', 'interceptors'].includes(kind) ||
      !/^[\w-]+(?:\.[cm]?js)?$/.test(name)) throw new Error('Invalid or ambiguous test artifact: ' + owner + '/' + name);
  const root = matches[0].path;
  const files = tooling.collectServiceFiles(path.join(root, 'src', kind), name.includes('.') ? name : name + '.js');
  if (files.length !== 1) throw new Error('Expected one owner artifact: ' + owner + '/' + name);
  return tooling.resolveOwnedExecutable(root, files[0]);
}

/** Returns the selected Framework root using the same deployment rules as the project bridge. */
function selectedFramework(projectRoot, environment = process.env) {
  return require('../../src/service/project/defaultProjectRuntimeStartService').resolveFrameworkRoot(projectRoot, environment);
}

module.exports = { createProjectConfigurationTestHarness, ownerArtifact, selectedFramework };
