/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/** @module copilotCore/data/permissionCatalogue @description Owns permission seed records administered through Profile and Axis. @layer data @owner copilotCore @override Import explicitly; preserve existing governed records on replay. */
module.exports = {
  "record0": {
    "code": "copilot.configuration.read",
    "name": "copilot.configuration.read",
    "active": true,
    "ownerModule": "copilotCore"
  },
  "record1": {
    "code": "copilot.configuration.manage",
    "name": "copilot.configuration.manage",
    "active": true,
    "ownerModule": "copilotCore"
  },
  "record2": {
    "code": "copilot.configuration.admin",
    "name": "copilot.configuration.admin",
    "active": true,
    "ownerModule": "copilotCore"
  },
  "record3": {
    "code": "copilot.provider.check",
    "name": "copilot.provider.check",
    "active": true,
    "ownerModule": "copilotCore"
  },
  "record4": {
    "code": "copilot.usage.read",
    "name": "copilot.usage.read",
    "active": true,
    "ownerModule": "copilotCore"
  },
  "record5": {
    "code": "copilot.usage.reconcile",
    "name": "copilot.usage.reconcile",
    "active": true,
    "ownerModule": "copilotCore"
  },
  "record6": {
    "code": "copilot.budget.enterprise.manage",
    "name": "copilot.budget.enterprise.manage",
    "active": true,
    "ownerModule": "copilotCore"
  },
  "record7": {
    "code": "copilot.budget.user.manage",
    "name": "copilot.budget.user.manage",
    "active": true,
    "ownerModule": "copilotCore"
  },
  "record8": {
    "code": "copilot.audit.retention.execute",
    "name": "copilot.audit.retention.execute",
    "active": true,
    "ownerModule": "copilotCore"
  }
};
