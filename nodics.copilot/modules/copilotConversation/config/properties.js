/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module copilotConversation/config/properties
 * @description Defines generated configurable defaults for copilotConversation.
 * @layer config
 * @owner copilotConversation
 * @override Project, environment, server, node, tenant, or customer layers may override these defaults through Nodics configuration layering.
 * @property {Object} copilot Binds conversation provider profiles and controls activity storage.
 */
module.exports = {
  copilot: {
    providers: {
      profiles: {
        customerGuidance: {
          temperature: 0.1,
          topP: 0.9,
          maximumOutputTokens: 500,
          structuredOutput: true,
        },
      },
    },
    conversation: {
      activity: {
        presentation: require("../data/backoffice/conversationPresentation.json").activity,
      },
      storage: "GENERATED_SERVICE",
      recordedSearch: {
        enabled: false,
        maximumWindowDays: 31,
        minimumTermLength: 3,
        presentation: require("../data/backoffice/conversationPresentation.json").recordedSearch,
      },
      transcriptInspection: {
        enabled: false,
        purposes: [
          {
            code: "CUSTOMER_SUPPORT",
            label: "Customer support investigation",
          },
          { code: "SECURITY_REVIEW", label: "Security review" },
          { code: "QUALITY_REVIEW", label: "Quality review" },
        ],
        presentation: require("../data/backoffice/conversationPresentation.json").transcriptInspection,
      },
      allowVolatileLocalStorage: false,
      recording: { enabled: true, version: "1" },
      replayEventLimit: 500,
      retentionDays: 90,
      writerFence: { enabled: false },
      auditRetention: {
        deletionEnabled: false,
        maximumBatch: 25,
        enterprisePolicies: [],
        presentation: require("../data/backoffice/conversationPresentation.json").auditRetention,
      },
      lifecycle: {
        enterprisePolicies: [],
        deletionEnabled: false,
        maximumBatch: 100,
        executionPresentation: require("../data/backoffice/conversationPresentation.json").lifecycleExecution,
        presentation: require("../data/backoffice/conversationPresentation.json").lifecycle,
      },
    },
  },
};
