/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.location/config/properties
 * @description Defines generated configurable defaults for nodics.location.
 * @layer config
 * @owner nodics.location
 * @override Project, environment, server, node, tenant, or customer layers may override these defaults through Nodics configuration layering.
 * @property {Object} apiExposure Defines route categories for nodics.location. The router checks exposure separately from caller permissions.
 */
module.exports = {

  apiExposure: {
    categories: {
      locationInternal: { enabled: true },
    },
  },
};
