/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module copilotApi/config/properties
 * @description Defines generated configurable defaults for copilotApi.
 * @layer config
 * @owner copilotApi
 * @override Project, environment, server, node, tenant, or customer layers may override these defaults through Nodics configuration layering.
 */
module.exports = {
  process: {
    actionAdapters: {
      definitions: {
        "copilotApi.refreshKnowledge": {
          moduleName: "copilotApi",
          operation: "refreshKnowledge",
          description: "Refresh one explicitly assigned knowledge source",
          remote: {
            moduleName: "copilotApi",
            target: "copilotKnowledge",
            targetAuthority: { publication: "OPERATIONAL" },
            apiName: "/workflow/actions/refreshKnowledge",
            recordAttempts: true,
          },
        },
      },
    },
  },
  responseHandler: {
    copilotSseResponseHandler: "DefaultCopilotSseResponseHandlerService",
  },
  copilot: {
    api: {
      enabled: false,
    },
  },
  apiExposure: {
    categories: {
      copilotApi: {
        enabled: true,
      },
    },
  },
};
