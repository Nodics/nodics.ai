/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module agoraWeb/config/properties
 * @description Defines reusable browser endpoint defaults for the Agora storefront.
 * @layer config
 * @owner agoraWeb
 * @override Project, environment, server, node, tenant, or customer layers may override these defaults through Nodics configuration layering.
 * @property {Object} httpHardening Contributes storefront origins for receivers selected by the deployment graph.
 */
module.exports = {
  httpHardening: {
    cors: {
      originEndpointDefaults: {
        agora: {
          useLaunchTls: true,
          port: { $config: "env", name: "VITE_AGORA_APPAREL_PORT", type: "number", fallback: 3300 },
        },
      },
    },
  },
};
