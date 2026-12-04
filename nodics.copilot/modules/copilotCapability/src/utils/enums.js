/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module copilotCapability/src/utils/enums
 * @description Enum definition registry for this boundary.
 * @layer config
 * @owner copilotCapability
 * @override Later active modules may extend or replace this registry through Nodics layering.
 */
module.exports = {
  copilotImportIntent: { definition: { INSPECT: "copilot.import.inspect" } },
  copilotRulesIntent: { definition: { INSPECT: "copilot.rules.inspect" } },
  copilotProcessIntent: { definition: { INSPECT: "copilot.process.inspect" } },
  copilotOrderNotificationIntent: {
    definition: { INSPECT: "copilot.commerce.notification.inspect" },
  },
};
