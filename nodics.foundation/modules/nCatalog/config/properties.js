/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nCatalog/config/properties
 * @description Defines default nCatalog configuration used during module startup and layering.
 * @layer config
 * @owner catalog
 * @override Project, environment, server, node, tenant, or customer layers may override these defaults through Nodics configuration layering.
 * @property {Object} dataResetProvider Lists catalog resources for an explicitly authorized reset. This inventory cannot enable reset.
 */
module.exports = {
  dataResetProvider: {
    contributions: {
      catalog: {
        serviceNames: {
          DefaultCatalogService: true,
        },
      },
    },
  },
};
