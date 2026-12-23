/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module copilotCore/config/properties
 * @description Defines Copilot Core runtime defaults and binds its Axis presentation before project layers apply.
 * @layer config
 * @owner copilotCore
 * @override Project, environment, server, node, tenant, or customer layers may override these defaults through Nodics configuration layering.
 * @property {Object} copilot Sets the assistant locale and limits the size of incoming messages.
 */
module.exports = {
  copilot: {
    core: {
      environment: { $config: "context", name: "environmentCode" },
      defaultLocale: "en",
      maximumMessageCharacters: 32000,
      intentPlanning: {
        enabled: false,
        clarificationMessage:
          "Please provide the exact enterprise, invitation, product, price, collection-centre, process definition, instance, task or trigger details, including identifiers, required references and explicit choices. Product creation needs quantity and active true or active false. Process creation needs a graph; instance start needs a new identifier and explicit context; retries need the current attempt. Task completion needs an explicit decision; trigger execution needs an instance identifier and context. I could not prepare a fully supported plan from the supplied values. No business change has been made.",
      },
      conversationContext: require("../data/backoffice/copilotPresentation.json").conversationContext,
      workspace: {
        maximumRecentRecords: 12,
        presentation: require("../data/backoffice/copilotPresentation.json").workspace,
      },
      systemPrompt:
        "You are Nodics Copilot for an authenticated BackOffice user. Resolve material ambiguity conversationally before proposing an action. Give concise, accurate help. Never claim that you changed data or executed a tool unless a governed Nodics capability reports success.",
    },
  },
};
