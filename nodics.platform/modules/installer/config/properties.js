/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";

/**
 * @module installer/config/properties
 * @description Reserves layered defaults for installed-runtime Application Builder governance.
 * @layer config
 * @owner installer
 * @override Customer projects may override allowlists and operation policy through normal Nodics configuration layering.
 * @property {Object} installer Defines workspace and build constraints for the application builder.
 * @property {Object} apiExposure Defines route categories for installer. The router checks exposure separately from caller permissions.
 */
module.exports = {
  installer: {
    applicationBuilder: {
      enabled: true,
      apiOperationsEnabled: true,
      buildExecution: {
        enabled: {
          $config: "env",
          name: "NODICS_BUILDER_EXECUTION_ENABLED",
          type: "boolean",
          fallback: false,
        },
        experienceRoot: {
          $config: "env",
          name: "NODICS_BUILDER_EXPERIENCE_ROOT",
          type: "string",
          fallback: { $config: "env", name: "NODICS_LOCAL_BUILDER_EXPERIENCE_ROOT", type: "string", fallback: null },
        },
        frontendCode: {
          $config: "env",
          name: "NODICS_BUILDER_FRONTEND_CODE",
          type: "string",
          fallback: null,
        },
        allowedPresets: {
          $config: "env",
          name: "NODICS_BUILDER_ALLOWED_PRESETS",
          type: "string",
          fallback: [],
        },
      },
      standaloneBootstrapRepository: "Nodics/nodics.installer",
      latestVerifiedStandaloneVersion: "0.7.2",
      protectVendorRepositories: ["nodics.ai", "nodics.axis"],
      evidenceDirectoryName: ".nodics-installer",
      workspaceManifestName: ".nodics-workspace.json",
      workspaceIdentityName: ".nodics-installer-identity.json",
      workspaceLockName: ".nodics-installer-lock.json",
      planning: {
        nameMaxLength: 128,
      },
      presentation: require("../data/backoffice/applicationBuilderPresentation.json"),
      workspace: {
        // An omitted allowlist uses only the selected Local project root.
        allowRequestWorkspaceRoot: true,
        maxEvidenceBytes: 65536,
        portProbeTimeoutMs: 250,
        allowedEvidenceFiles: [
          ".nodics-workspace.json",
          ".nodics-installer-identity.json",
          ".nodics-installer-lock.json",
          "summary.json",
          "setup.log",
          "preflight.log",
        ],
      },
    },
  },
  apiExposure: {
    categories: {
      installerManagement: {
        enabled: true,
      },
    },
  },
};
