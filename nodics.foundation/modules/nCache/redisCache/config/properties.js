/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nCache/redisCache/config/properties
 * @description Defines default nCache configuration used during module startup and layering.
 * @layer config
 * @owner redisCache
 * @override Project, environment, server, node, tenant, or customer layers may override these defaults through Nodics configuration layering.
 * @property {Object} cache Provides redisCache engine defaults for the cache selected at runtime.
 */
module.exports = {
  cache: {
    default: {
      engines: {
        redis: {
          "enabled": null,
          "contractVersion": 0,
          "connectionHandler": "DefaultRedisCacheEngineService",
          "cacheHandler": "DefaultRedisCacheService",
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
            "host": "localhost",
            "port": 6379,
            "prefix": {
              $config: "context",
              name: "environmentCode",
              suffix: "RuntimeAuth",
              fallback: "localRuntimeAuth",
            },
            "sentinel": {
              "enabled": false,
              "name": null,
              "endpoints": [],
              "connectTimeout": 10000,
              "commandTimeout": 10000,
              "enableReadyCheck": true,
              "maxRetriesPerRequest": 3,
              "retryDelayMs": 250,
              "maximumRetryDelayMs": 5000
            }
          },
          authNamespaceCleanup: {
            "maximumKeys": 50000,
            "maximumKeyBytes": 1048576,
            "maximumScanPages": 256,
            "inventoryTimeoutMs": 10000,
            "operationTimeoutMs": 5000,
            "scanCount": 100,
            "deleteBatchSize": 100
          },
        },
      },
    },
  },
};
