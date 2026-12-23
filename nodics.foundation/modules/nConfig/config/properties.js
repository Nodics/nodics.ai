/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module config/config/properties
 * @description Baseline platform properties loaded before later active-module, external-file, tenant, and runtime configuration layers. These values support bootstrap when tenant-specific configuration is not yet available.
 * @layer config
 * @owner config
 * @override Later project, environment, server, and node modules may override these keys through their own `config/properties.js`; secrets and production credentials must come from governed external or runtime sources.
 * @property {string} defaultTenant Bootstrap tenant used before request tenant resolution.
 * @property {string} defaultEnterprise Bootstrap enterprise used before request enterprise resolution.
 * @property {boolean} dynamoEnabled Enables governed runtime configuration capabilities.
 * @property {Object} log Default logging transports and levels.
 * @property {Object} moduleIdentityAliases Maps earlier package identifiers to their registered module owners during loading.
 * @property {Object} servers Supplies the shared runtime storage root for owner-defined directories.
 * @property {Object} runtimeLifecycle Controls signal and fatal error handling, HTTP draining and shutdown deadlines.
 * @property {string} nodeId Identifies the node when no deployment-specific identifier is supplied.
 * @property {string[]} externalPropertyFile Lists external property sources read by the configuration loader.
 * @property {string} profileModuleName Identifies the module that resolves Profile identities.
 * @property {string} nemsModuleName Identifies the event management module for service lookup.
 * @property {string} dynamoModuleName Identifies the module responsible for dynamic configuration.
 * @property {string} systemModuleName Identifies the system module used during runtime discovery.
 * @property {Object} defaultAuthDetail Identifies the initial service authentication context before request-specific resolution.
 */
module.exports = {
  moduleIdentityAliases: {
    "nodics.core": "nodics.foundation",
  },

  servers: {
    default: {
      storage: { root: "runtimeData" },
    },
  },
  runtimeLifecycle: {
    enabled: true,
    installSignalHandlers: true,
    handleFatalErrors: true,
    exitOnSignal: true,
    contributorTimeoutMs: 10000,
    shutdownTimeoutMs: 30000,
    httpDrainTimeoutMs: 5000,
  },

  // Selects this node from the current server's servers.default.nodes registry.
  nodeId: "node0",

  // Relative files resolve from Nodics home and merge in array order after ordinary layers.
  externalPropertyFile: ["externalProps.js"],
  dynamoEnabled: false,
  defaultTenant: "default",
  defaultEnterprise: "default",
  profileModuleName: "profile",
  nemsModuleName: "nems",
  dynamoModuleName: "dynamo",
  systemModuleName: "system",
  defaultAuthDetail: {
    entCode: "default",
  },

  log: {
    enabled: true,
    level: "info",
    requestPrivacy: {
      qualified: {
        $config: "env",
        name: "NODICS_PRIVATE_CAPTURE_QUALIFIED",
        type: "boolean",
        fallback: false,
      },
      captureMode: "disabled",
    },
    redaction: {
      enabled: true,
      mask: "[REDACTED]",
      maximumStringLength: 32768,
      maximumDepth: 16,
      maximumEntries: 1024,
      maximumJsonSnippets: 16,
      sensitiveKeys: [
        "authorization",
        "authToken",
        "accessToken",
        "refreshToken",
        "token",
        "password",
        "secret",
        "credential",
        "credentials",
        "apiKey",
        "x-api-key",
        "cookie",
        "set-cookie",
        "jwtSecretKey",
        "clientSecret",
        "privateKey",
        "encryptionKey",
        "NODICS_RUNTIME_CONFIGURATION_ENCRYPTION_KEY",
        "customerEligibilityDecision",
      ],
    },
    storage: {
      defaultProvider: "local",
      providers: {
        local: {
          enabled: true,
          basePath: "logs",
        },
        nas: {
          enabled: false,
          basePath: "/mnt/nodics-logs",
        },
      },
      layout: "{filename}",
    },
    transports: {
      console: {
        consoleTransport: {
          enabled: true,
        },
      },
      file: {
        fileErrorLog: {
          enabled: false,
          format: "simple",
          options: {
            filename: "nodics-error.log",
            level: "error",
            maxsize: "20971520",
            maxFiles: "14",
            tailable: true,
            zippedArchive: true,
          },
        },
        fileRestLog: {
          enabled: false,
          format: "simple",
          options: {
            filename: "nodics.log",
            level: "info",
            maxsize: "20971520",
            maxFiles: "14",
            tailable: true,
            zippedArchive: true,
          },
        },
      },
      elastic: {
        elasticLogRecorder: {
          enabled: false,
          options: {
            level: "info",
            index: "nodicsLog",
          },
          client: {
            hosts: ["http://localhost:9200"],
          },
        },
      },
    },
  },
};
