/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nCache/nodeCache/config/properties
 * @description Defines default nCache configuration used during module startup and layering.
 * @layer config
 * @owner nodeCache
 * @override Project, environment, server, node, tenant, or customer layers may override these defaults through Nodics configuration layering.
 * @property {Object} cache Provides nodeCache engine defaults for the cache selected at runtime.
 */
module.exports = {

  cache: {
    default: {
      engines: {
        local: {
          "enabled": true,
          "contractVersion": 0,
          "connectionHandler": "DefaultLocalCacheEngineService",
          "cacheHandler": "DefaultLocalCacheService",
          "distributed": false,
          "atomicConsume": true,
          "atomicVersionWrite": true,
          "capabilities": {
            "distributed": false,
            "atomicConsume": true,
            "atomicBoundedIncrement": true,
            "atomicVersionWrite": true,
            "ttl": true,
            "nonExpiringTtl": true,
            "prefixFlush": true,
            "keyFlush": true,
            "serialization": "clone"
          },
          "ttl": 100,
          "options": {
            "stdTTL": 100,
            "checkperiod": 10,
            "useClones": true
          }
        },
      },
    },
  },
};
