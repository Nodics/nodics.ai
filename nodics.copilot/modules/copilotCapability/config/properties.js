/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module copilotCapability/config/properties
 * @description Defines copilotCapability technical defaults and binds its owner-authored Axis presentation.
 * @layer config
 * @owner copilotCapability
 * @override Project, environment, server, node, tenant, or customer layers may override these defaults through Nodics configuration layering.
 * @property {Object} copilot Bounds the capability rows exposed to the assistant and the modules it can enumerate.
 */
module.exports = {
  copilot: {
    capability: {
      maximumRows: 10000,
      maximumModuleRows: 500,
      allowedExportFormats: ["csv", "xlsx", "text"],
      importInspection: {
        enabled: false,
        connectionName: null,
        targetAuthority: null,
        maximumRows: 25,
        scopes: [],
        presentation: require("../data/backoffice/capabilityPresentation.json").importInspection,
      },
      processInspection: {
        enabled: false,
        connectionName: null,
        targetAuthority: null,
        maximumRows: 25,
        scopes: [],
        presentation: require("../data/backoffice/capabilityPresentation.json").processInspection,
      },
      rulesInspection: {
        enabled: false,
        connectionName: null,
        targetAuthority: null,
        maximumRows: 25,
        scopes: [],
        presentation: require("../data/backoffice/capabilityPresentation.json").rulesInspection,
      },
      orderNotificationInspection: {
        enabled: false,
        connectionName: null,
        targetAuthority: null,
        scopes: [],
        presentation: require("../data/backoffice/capabilityPresentation.json").orderNotificationInspection,
      },
    },
  },
};
