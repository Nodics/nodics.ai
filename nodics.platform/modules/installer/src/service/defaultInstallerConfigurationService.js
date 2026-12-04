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
      planning: Object.assign(
        {},
        defaults.planning,
        runtimeConfig.planning || {},
        (overrides && overrides.planning) || {},
        { defaultEnvironment: environment.code ?? null },
      ),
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
