/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module copilotWorkbench/config/properties
 * @description Defines copilotWorkbench technical defaults and binds its owner-authored Axis presentation.
 * @layer config
 * @owner copilotWorkbench
 * @override Project, environment, server, node, tenant, or customer layers may override these defaults through Nodics configuration layering.
 * @property {Object} copilot Identifies the workbench destination and recovery options for existing receipts.
 */
module.exports = {
  copilot: {
    workbench: {
      target: { productModule: "product", pricingModule: "pricing" },
      receiptRecovery: {
        enabled: false,
        label: require("../data/backoffice/workbenchPresentation.json").receiptRecovery.label,
        continuation:
          require("../data/backoffice/workbenchPresentation.json").receiptRecovery.continuation,
      },
      standaloneInvitationsEnabled: false,
      standalonePricesEnabled: false,
      processTaskTarget: {
        enabled: false,
        moduleName: "workflow",
        connectionName: null,
        targetAuthority: null,
      },
      processTriggerTarget: {
        enabled: false,
        moduleName: "workflow",
        connectionName: null,
        targetAuthority: null,
      },
      processLifecycleTarget: {
        enabled: false,
        moduleName: "workflow",
        connectionName: null,
        targetAuthority: null,
      },
      processLifecycleTimeoutMs: 30000,
      schemaActions: {
        enabled: false,
        sources: {},
        timeoutMs: 30000,
      },
      processTriggerTimeoutMs: 10000,
      processTriggerPresentation: require("../data/backoffice/workbenchPresentation.json").processTriggerPresentation,
      couponTarget: {
        enabled: false,
        moduleName: "digitalCore",
        targetAuthority: { publication: "OPERATIONAL" },
      },
      orderNotificationTarget: {
        enabled: false,
        moduleName: "digitalCore",
        targetAuthority: { publication: "OPERATIONAL" },
      },
      couponPresentation: require("../data/backoffice/workbenchPresentation.json").couponPresentation,
      enterpriseTarget: {
        enabled: false,
        moduleName: null,
        connectionName: null,
        targetAuthority: null,
      },
      collectionCentreTarget: {
        enabled: false,
        moduleName: "wasteCollection",
        connectionName: null,
        targetAuthority: null,
      },
      collectionCentreReview: require("../data/backoffice/workbenchPresentation.json").collectionCentreReview,
    },
  },
};
