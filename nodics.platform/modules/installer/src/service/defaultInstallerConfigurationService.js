/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";

const path = require("node:path");
const localProperties = require("../../config/properties");

/**
 * @module installer/service/DefaultInstallerConfigurationService
 * @description Resolves installer Application Builder configuration from Nodics layered config with local test fallbacks.
 * @layer service
 * @owner installer
 * @override Customer projects may override allowlists through normal configuration layering.
 */
module.exports = {
  /** Initializes the configuration service lifecycle boundary. */
  init: function () {
    return Promise.resolve(true);
  },
  /** Completes post-initialization for the configuration service lifecycle boundary. */
  postInit: function () {
    return Promise.resolve(true);
  },

  /** Clones static configuration defaults for isolated mutation-safe merging. */
  deepClone: function (value) {
    return JSON.parse(JSON.stringify(value));
  },

  /** Reads layered runtime installer configuration when CONFIG is available. */
  readRuntimeConfig: function () {
    return global.CONFIG?.get?.("installer")?.applicationBuilder || {};
  },

  /** Reads the selected deployment identity supplied by nConfig. */
  getDeploymentEnvironment: function () {
    return global.CONFIG?.get?.("environment") || {};
  },

  /** Checks an explicit planning selection against Nodics deployment coordinate syntax. */
  isEnvironmentCode: function (code) {
    return typeof code === "string" && /^[A-Za-z][A-Za-z0-9_.-]{0,127}$/.test(code);
  },

  /** Uses installed group declarations only. Invalid or ambiguous selections cannot offer an accelerator. */
  installedAccelerators: function (runtime) {
    const sources = Object.values(runtime?.getRawModules?.() || {});
    const project = sources.find(item => item.metaData?.name === runtime.getEnvironmentName?.());
    if (!project) return [];
    const home = runtime.getNodicsHome?.();
    const framework = home && path.dirname(home);
    const packages = sources.filter(item => item.metaData?.nodics?.kind === "group" &&
      (!framework || item.path?.startsWith(framework + path.sep)))
      .map(item => ({ ...item.metaData, moduleRoot: framework && path.relative(framework, item.path) }));
    const resolve = selector => runtime.resolveConfigurationModuleName?.(selector) ?? selector;
    try {
      const catalogue = require("../../../../../nodics.foundation/modules/nTooling/src/service/applicationBuilder/defaultApplicationBuilderCatalogueService");
      const groups = catalogue.builderGroups(packages, group => framework &&
        catalogue.readOwnerComposition(group, framework, global.SERVICE?.DefaultFrameworkInitializerService));
      const { metadata, owners } = catalogue.resolveBuilderPresets(
        project.metaData.nodics?.applicationBuilder, groups, resolve);
      return Object.entries(metadata.presets).filter(([code, preset]) => {
        const group = owners.get(code);
        if (!group || !Array.isArray(preset.selected) ||
            !preset.selected.some(selector => resolve(selector) === group.name)) return false;
        const domains = group.presets[code].domains;
        const composed = metadata.compositions.filter(item =>
          item.code === preset.composition && item.frontend === preset.storefront);
        if (!Array.isArray(domains) || !domains.length || !domains.every(domain => typeof domain === "string") ||
            !Array.isArray(preset.domains) || composed.length !== 1) return false;
        const supported = new Set(domains.map(domain => domain.toLowerCase()));
        const matches = values => Array.isArray(values) && values.length === supported.size &&
          new Set(values).size === supported.size && values.every(domain => supported.has(domain));
        return supported.size === domains.length && matches(composed[0].domains) &&
          matches(preset.domains.map(domain => domain.toLowerCase()));
      }).map(([code]) => code);
    } catch {
      return [];
    }
  },

  /** Narrows the planning list independently of the explicit build allowlist and permission. */
  planningChoices: function (planning) {
    const choices = this.installedAccelerators(global.NODICS);
    const supportedAccelerators = planning.supportedAccelerators === undefined ? choices :
      choices.filter(code => Array.isArray(planning.supportedAccelerators) && planning.supportedAccelerators.includes(code));
    const defaultAccelerator = planning.defaultAccelerator === undefined
      ? (supportedAccelerators.length === 1 ? supportedAccelerators[0] : undefined)
      : (supportedAccelerators.includes(planning.defaultAccelerator) ? planning.defaultAccelerator : undefined);
    return { ...planning, supportedAccelerators, defaultAccelerator };
  },

  /**
   * Resolves Application Builder configuration from framework defaults, layered runtime config and trusted overrides.
   * @param {Object} overrides Optional configuration overrides for tests or controlled runtime calls.
   * @returns {Object} Effective Application Builder configuration.
   */
  getApplicationBuilderConfig: function (overrides) {
    const defaults = this.deepClone(
      localProperties.installer.applicationBuilder,
    );
    const runtimeConfig = this.readRuntimeConfig();
    const environment = this.getDeploymentEnvironment();
    const workspace = Object.assign(
      {},
      defaults.workspace || {},
      runtimeConfig.workspace || {},
      (overrides && overrides.workspace) || {},
    );
    const legacyRoots = overrides?.allowedWorkspaceRoots;
    const useLocalProjectRoot =
      workspace.allowedRoots === undefined &&
      legacyRoots === undefined &&
      environment.class === "LOCAL";
    const projectRoot = useLocalProjectRoot ? global.NODICS?.getCustomHome?.() : undefined;
    const projectRoots = typeof projectRoot === "string" && path.isAbsolute(projectRoot)
      ? [projectRoot]
      : [];
    const allowedRoots = []
      .concat(workspace.allowedRoots || projectRoots)
      .concat(legacyRoots || []);

    // Launch bindings are resolved by nConfig. Without runtime selection
    // the executing capability stays disabled.
    const buildExecution = { ...runtimeConfig.buildExecution, ...overrides?.buildExecution };
    const presets = typeof buildExecution.allowedPresets === "string"
      ? buildExecution.allowedPresets.split(",").map((preset) => preset.trim())
      : buildExecution.allowedPresets;
    const allowedPresets = Array.isArray(presets) &&
        presets.every((preset) => typeof preset === "string" && preset.length && preset.trim() === preset)
      ? [...new Set(presets)]
      : [];

    const effective = { ...defaults, ...runtimeConfig, ...overrides };
    if (effective.standaloneBootstrapCommand === undefined) {
      const repository = effective.standaloneBootstrapRepository;
      if (typeof repository !== "string" || !/^[A-Za-z0-9][A-Za-z0-9_.-]*\/[A-Za-z0-9][A-Za-z0-9_.-]*$/.test(repository))
        throw new Error("Invalid Application Builder bootstrap repository");
      effective.standaloneBootstrapCommand = "npx github:" + repository;
    }
    return Object.assign(effective, {
      buildExecution: {
        ...buildExecution,
        enabled: buildExecution.enabled === true,
        experienceRoot: buildExecution.experienceRoot ?? null,
        frontendCode: buildExecution.frontendCode ?? null,
        allowedPresets,
      },
      planning: this.planningChoices(Object.assign(
        {},
        defaults.planning,
        runtimeConfig.planning || {},
        (overrides && overrides.planning) || {},
        { defaultEnvironment: environment.code ?? null },
      )),
      presentation: Object.assign(
        {},
        defaults.presentation,
        runtimeConfig.presentation || {},
        (overrides && overrides.presentation) || {},
      ),
      workspace: Object.assign({}, workspace, {
        allowedRoots: allowedRoots,
      }),
    });
  },
};
