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
 * @property {Object} process Registers owner actions available to workflow definitions.
 * @property {Object} responseHandler Registers response writers for the content types served by this module.
 * @property {Object} copilot Controls exposure of the assistant API independently of model selection.
 * @property {Object} apiExposure Defines route categories for copilotApi. The router checks exposure separately from caller permissions.
 */
module.exports = {
  process: {
    actionAdapters: {
      definitions: {
        "copilotApi.refreshKnowledge": {
          description: "Refresh one explicitly assigned knowledge source",
          remote: {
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
