/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/** @module engagementCore/data/permissionCatalogue @description Owns permission seed records administered through Profile and Axis. @layer data @owner engagementCore @override Import explicitly; preserve existing governed records on replay. */
module.exports = {
  "record0": {
    "code": "engagement.backoffice.view",
    "name": "engagement.backoffice.view",
    "active": true,
    "ownerModule": "engagementCore"
  },
  "record1": {
    "code": "engagement.form.read",
    "name": "engagement.form.read",
    "active": true,
    "ownerModule": "engagementCore"
  },
  "record2": {
    "code": "engagement.customer.read",
    "name": "engagement.customer.read",
    "active": true,
    "ownerModule": "engagementCore"
  },
  "record3": {
    "code": "engagement.operator.read",
    "name": "engagement.operator.read",
    "active": true,
    "ownerModule": "engagementCore"
  },
  "record4": {
    "code": "engagement.operator.act",
    "name": "engagement.operator.act",
    "active": true,
    "ownerModule": "engagementCore"
  },
  "record5": {
    "code": "engagement.handoff.recover",
    "name": "engagement.handoff.recover",
    "active": true,
    "ownerModule": "engagementCore"
  },
  "record6": {
    "code": "engagement.handoff.reconcile",
    "name": "engagement.handoff.reconcile",
    "active": true,
    "ownerModule": "engagementCore"
  },
  "record7": {
    "code": "engagement.integration.callback",
    "name": "engagement.integration.callback",
    "active": true,
    "ownerModule": "engagementCore"
  },
  "record8": {
    "code": "engagement.operations.read",
    "name": "engagement.operations.read",
    "active": true,
    "ownerModule": "engagementCore"
  },
  "record9": {
    "code": "engagement.operations.batch",
    "name": "engagement.operations.batch",
    "active": true,
    "ownerModule": "engagementCore"
  },
  "record10": {
    "code": "engagement.operations.export",
    "name": "engagement.operations.export",
    "active": true,
    "ownerModule": "engagementCore"
  },
  "record11": {
    "code": "engagement.operations.repair",
    "name": "engagement.operations.repair",
    "active": true,
    "ownerModule": "engagementCore"
  },
  "record12": {
    "code": "engagement.automation.review",
    "name": "engagement.automation.review",
    "active": true,
    "ownerModule": "engagementCore"
  },
  "record13": {
    "code": "engagement.automation.evaluate",
    "name": "engagement.automation.evaluate",
    "active": true,
    "ownerModule": "engagementCore"
  },
  "record14": {
    "code": "engagement.resilience.read",
    "name": "engagement.resilience.read",
    "active": true,
    "ownerModule": "engagementCore"
  },
  "record15": {
    "code": "engagement.compatibility.read",
    "name": "engagement.compatibility.read",
    "active": true,
    "ownerModule": "engagementCore"
  },
  "engagementOperationsBatchExecute": {
    "code": "engagement.operations.batch.execute",
    "name": "engagement.operations.batch.execute",
    "active": true,
    "ownerModule": "engagementCore"
  },
  "engagementOperationsExportExecute": {
    "code": "engagement.operations.export.execute",
    "name": "engagement.operations.export.execute",
    "active": true,
    "ownerModule": "engagementCore"
  },
  "engagementOperationsRepairExecute": {
    "code": "engagement.operations.repair.execute",
    "name": "engagement.operations.repair.execute",
    "active": true,
    "ownerModule": "engagementCore"
  },
  "engagementPrivacyExecute": {
    "code": "engagement.privacy.execute",
    "name": "engagement.privacy.execute",
    "active": true,
    "ownerModule": "engagementCore"
  }
};
