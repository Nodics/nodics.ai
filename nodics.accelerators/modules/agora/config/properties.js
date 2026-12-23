/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module agora/config/properties
 * @description Declares the composition boundary for the Agora accelerator.
 * @layer config
 * @owner agora
 * @override Project, environment, server, node, tenant, or customer layers may override these defaults through Nodics configuration layering.
 * @property {Object} activeModules Defines named module selections that the loader expands before resolving dependencies.
 */
module.exports = {
  activeModules: {
    compositions: {
      agora: {
        environmentVariable: "NODICS_AGORA_DOMAINS",
        domains: [{ code: "apparel", frameworkGroup: "agora" }],
        emptySelections: ["none", "commerce"],
      },
    },
  },
};
