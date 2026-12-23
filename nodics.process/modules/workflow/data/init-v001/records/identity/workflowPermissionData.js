/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/** @module workflow/data/permissionCatalogue @description Owns permission seed records administered through Profile and Axis. @layer data @owner workflow @override Import explicitly; preserve existing governed records on replay. */
module.exports = {
  "record0": {
    "code": "process.backoffice.view",
    "name": "process.backoffice.view",
    "active": true,
    "ownerModule": "workflow"
  },
  "record1": {
    "code": "process.definition.read",
    "name": "process.definition.read",
    "active": true,
    "ownerModule": "workflow"
  },
  "record2": {
    "code": "process.definition.create",
    "name": "process.definition.create",
    "active": true,
    "ownerModule": "workflow"
  },
  "record3": {
    "code": "process.definition.update",
    "name": "process.definition.update",
    "active": true,
    "ownerModule": "workflow"
  },
  "record4": {
    "code": "process.definition.validate",
    "name": "process.definition.validate",
    "active": true,
    "ownerModule": "workflow"
  },
  "record5": {
    "code": "process.definition.publish",
    "name": "process.definition.publish",
    "active": true,
    "ownerModule": "workflow"
  },
  "record6": {
    "code": "process.definition.delete",
    "name": "process.definition.delete",
    "active": true,
    "ownerModule": "workflow"
  },
  "record7": {
    "code": "process.instance.start",
    "name": "process.instance.start",
    "active": true,
    "ownerModule": "workflow"
  },
  "record8": {
    "code": "process.instance.start.internal",
    "name": "process.instance.start.internal",
    "active": true,
    "ownerModule": "workflow"
  },
  "record9": {
    "code": "process.instance.cancel",
    "name": "process.instance.cancel",
    "active": true,
    "ownerModule": "workflow"
  },
  "record10": {
    "code": "process.instance.retry",
    "name": "process.instance.retry",
    "active": true,
    "ownerModule": "workflow"
  },
  "record11": {
    "code": "process.instance.compensate",
    "name": "process.instance.compensate",
    "active": true,
    "ownerModule": "workflow"
  },
  "record12": {
    "code": "process.incident.read",
    "name": "process.incident.read",
    "active": true,
    "ownerModule": "workflow"
  },
  "record13": {
    "code": "process.task.claim",
    "name": "process.task.claim",
    "active": true,
    "ownerModule": "workflow"
  },
  "record14": {
    "code": "process.task.assign",
    "name": "process.task.assign",
    "active": true,
    "ownerModule": "workflow"
  },
  "record15": {
    "code": "process.task.complete",
    "name": "process.task.complete",
    "active": true,
    "ownerModule": "workflow"
  },
  "record16": {
    "code": "process.task.cancel",
    "name": "process.task.cancel",
    "active": true,
    "ownerModule": "workflow"
  },
  "record17": {
    "code": "process.trigger.manage",
    "name": "process.trigger.manage",
    "active": true,
    "ownerModule": "workflow"
  },
  "record18": {
    "code": "process.trigger.execute",
    "name": "process.trigger.execute",
    "active": true,
    "ownerModule": "workflow"
  },
  "processInstanceRetireInternal": {
    "code": "process.instance.retire.internal",
    "name": "process.instance.retire.internal",
    "active": true,
    "ownerModule": "workflow"
  }
};
