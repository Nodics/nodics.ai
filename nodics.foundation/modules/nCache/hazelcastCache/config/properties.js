/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nCache/hazelcastCache/config/properties
 * @description Defines default nCache configuration used during module startup and layering.
 * @layer config
 * @owner hazelcastCache
 * @override Project, environment, server, node, tenant, or customer layers may override these defaults through Nodics configuration layering.
 * @property {Object} cache Provides hazelcastCache engine defaults for the cache selected at runtime.
 */
module.exports = {

  cache: {
    default: {
      engines: {
        hazelcast: {
          "enabled": false,
          "contractVersion": 0,
          "connectionHandler": "DefaultHazelcastCacheEngineService",
          "cacheHandler": "DefaultHazelcastCacheService",
          "distributed": true,
          "atomicConsume": true,
          "atomicVersionWrite": true,
          "capabilities": {
            "distributed": true,
            "atomicConsume": true,
            "atomicBoundedIncrement": true,
            "atomicVersionWrite": true,
            "ttl": true,
            "nonExpiringTtl": true,
            "prefixFlush": true,
            "keyFlush": true,
            "serialization": "json"
          },
          "ttl": 100,
          "options": {
            "clusterName": "dev",
            "clusterMembers": [
              "127.0.0.1:5701"
            ],
            "connectionTimeoutMs": 5000,
            "lockTimeoutMs": 5000,
            "mapNamePrefix": "nodics"
          }
        },
      },
    },
  },
};
