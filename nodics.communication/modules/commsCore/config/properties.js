/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/** @module commsCore/config/properties @description Defines provider-neutral Communication intent, rendering and delivery defaults. @layer config @owner commsCore @override Projects configure providers and stricter policy through secured layered configuration.
 * @property {Object} runtimeConfigurationSchemas Describes settings available for governed runtime edits and validation.
 * @property {Object} activeModules Defines named module selections that the loader expands before resolving dependencies.
 * @property {Object} communication Contributes dispatch eligibility, message resources or provider settings for communications.
 */
module.exports = {
  runtimeConfigurationSchemas: {
    telegramDelivery: {
      code: "telegramDelivery",
      ownerModule: "commsCore",
      capabilityGroup: "communication",
      category: "delivery",
      label: "Telegram delivery channel",
      description:
        "Logical bot credential for the Communication delivery runtime. Configuration authoring does not enable a provider or qualify sending.",
      refreshBehavior: "runtime",
      updatePermission: "runtime.config.update",
      viewPermission: "runtime.config.effective.view",
      fields: [
        {
          code: "botToken",
          label: "Telegram bot token",
          type: "string",
          required: true,
          sensitive: true,
          credentialReferenceResolver: "DefaultCommunicationRuntimeService",
          defaultCredentialReference: "telegram.bot.delivery",
          pattern: "^\\d+:[^\\s]+$",
          restartRequired: false,
          unconfiguredValues: ["", "sample", "placeholder", "changeme"],
        },
      ],
    },
  },
  activeModules: {
    compositions: {
      employeeMail: {
        selection: "none",
        domains: [{ code: "employee" }],
      },
    },
  },
  communication: {
    telegramDelivery: {
      launchCredential: {
        $config: "ref",
        module: "profile",
        path: "profileExternalIdentity.providers.TELEGRAM.launchCredential",
        fallback: null,
      },
    },
    telegramInbound: {
      enabled: false,
      receivers: {},
      maximumPayloadBytes: 65536,
      maximumPayloadDepth: 16,
      maximumPayloadNodes: 4096,
    },
    // Domain modules contribute fixed source-type validators; no delivery is enabled here.
    dispatchEligibilityOwners: {},
    sourceEligibilityTransport: {
      timeoutMs: 10000,
      maxResponseBytes: 8192,
      validation: { minimum: 1, maximum: 60000,
        responseBytes: { minimum: 1, maximum: 1048576 } },
    },
    templates: {},
    templateResources: {
      enabled: true,
      modules: {
        profile: {
          $config: "selected",
          name: "employeeMail",
          field: "domains",
          includes: "employee",
          value: true,
          otherwise: false,
        },
      },
      selections: {},
      maximumFileBytes: 65536,
      maximumTemplatesPerModule: 100,
      maximumLayers: 512,
    },
    providers: {},
    providerTypes: {
      TELEGRAM: {
        code: "telegram",
        service: "DefaultTelegramCommunicationProviderService",
        timeoutMilliseconds: 10000,
      },
    },
    deliveryLeaseMilliseconds: 120000,
    allowedChannels: ["EMAIL", "SMS", "IN_APP", "TELEGRAM"],
    maximumAttempts: 5,
    baseRetryMilliseconds: 1000,
    maximumRetryMilliseconds: 300000,
    rendering: {
      dateTime: { locale: "en-GB", timeZone: "UTC" },
      maximumVariables: 50,
      maximumRenderedBytes: 65536,
    },
  },
};
