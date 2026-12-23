/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nEms/emsClient/config/properties
 * @description Defines default nEms configuration used during module startup and layering.
 * @layer config
 * @owner emsClient
 * @override Project, environment, server, node, tenant, or customer layers may override these defaults through Nodics configuration layering.
 * @property {Object} nodePingableModules Identifies modules that participate in node health checks.
 * @property {Object} emsClient Configures the client used to communicate with the event management service.
 * @property {Object} dataResetProvider Lists emsClient resources for an explicitly authorized reset. This inventory cannot enable reset.
 */
module.exports = {
  nodePingableModules: {
    emsClient: {
      enabled: false,
      nodeUpHandler: "defaultEmsNodeUpHandlerPipeline",
      nodeDownHandler: "defaultEmsNodeDownHandlerPipeline",
    },
  },

  emsClient: {
    processRetrySleepTime: 2000,
    logFailedMessages: false,
    messageHandlers: {
      jsonMessageHandler: "jsonMessageHandlerPipeline",
      xmlMessageHandler: "xmlMessageHandlerPipeline",
      textMessageHandler: "textMessageHandlerPipeline",
    },
  },
  dataResetProvider: {
    contributions: {
      emsClient: {
        serviceNames: {
          DefaultEmsFailedMessagesService: true,
        },
      },
    },
  },
};
