/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nSystem/config/properties
 * @description Defines default nSystem configuration used during module startup and layering.
 * @layer config
 * @owner system
 * @override Project, environment, server, node, tenant, or customer layers may override these defaults through Nodics configuration layering.
 * @property {Object} runtimeConfigurationSchemas Describes settings available for governed runtime edits and validation.
 * @property {Object} runtimeConfiguration Supplies values to the runtime configuration layer for supported settings.
 * @property {Object} secureConfiguration Defines how protected configuration entries are resolved.
 * @property {Object} credentials Provides named credential bindings for consumers that require private values.
 * @property {Object} runtimeConfigurationSecurity Binds the encryption key used to protect runtime configuration.
 * @property {Object} dataResetProvider Describes the services and indexes the reset provider can process within an admitted reset.
 * @property {Object} readiness Bounds readiness probes and determines how degraded contributors affect the result.
 * @property {Object} apiExposure Defines route categories for system. The router checks exposure separately from caller permissions.
 */
module.exports = {
  // Registry mechanics belong here; active owners supply schemas and later
  // deployment/runtime layers supply explicit values, never default credentials.
  runtimeConfigurationSchemas: {},
  runtimeConfiguration: {},
  secureConfiguration: {},
  credentials: {},
  runtimeConfigurationSecurity: {
    encryptionKey: {
      $config: "env",
      name: "NODICS_RUNTIME_CONFIGURATION_ENCRYPTION_KEY",
      type: "string",
      fallback: null,
    },
  },
  dataResetProvider: {
    enabled: false,
    environmentAllowlist: null,
    confirmation: "RESET_LOCAL_NODICS_DATA",
    maximumServices: 128,
    maximumSearchIndexes: 32,
    allowMissingModelServices: false,
    serviceNames: [],
    requiredServiceNames: [],
    searchIndexes: [],
    contributions: {
      system: {
        serviceNames: {
          DefaultConfigurationService: true,
          DefaultEventListenerService: true,
          DefaultInterceptorService: true,
        },
      },
    },
  },
  readiness: {
    contributorTimeoutMs: 1000,
    cacheTtlMs: 1000,
    degradedIsReady: false,
  },
  apiExposure: {
    categories: {
      logManagement: {
        enabled: false,
      },
      openApiContract: {
        enabled: true,
      },
      operationalHealth: {
        enabled: true,
      },
      runtimeConfiguration: {
        enabled: true,
      },
    },
  },
};
