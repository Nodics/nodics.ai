/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module localizationApi/config/properties
 * @description Sets public bundle response limits, cache policy and route-category admission.
 * @layer config
 * @owner localizationApi
 * @override Project, environment, server, node, tenant, or customer layers may override these defaults through Nodics configuration layering.
 * @property {Object} localization Defines locale selection and translation handling for localized content.
 * @property {Object} apiExposure Defines route categories for localizationApi. The router checks exposure separately from caller permissions.
 */
module.exports = {
  localization: {
    api: {
      contractVersion: 0,
      maximumNamespaces: 50,
      maximumBundleKeys: 10000,
      compressionThresholdBytes: 1024,
      cacheControl: "public, max-age=60, stale-while-revalidate=300",
    },
  },
  apiExposure: {
    categories: {
      localizationManagement: {
        enabled: true,
      },
      localizationPublic: {
        enabled: true,
      },
    },
  },
};
