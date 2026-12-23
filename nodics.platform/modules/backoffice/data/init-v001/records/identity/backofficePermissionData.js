/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/** @module backoffice/data/permissionCatalogue @description Owns permission seed records administered through Profile and Axis. @layer data @owner backoffice @override Import explicitly; preserve existing governed records on replay. */
module.exports = {
  "record0": {
    "code": "backoffice.registry.view",
    "name": "backoffice.registry.view",
    "active": true,
    "ownerModule": "backoffice"
  },
  "record1": {
    "code": "backoffice.registry.admin.view",
    "name": "backoffice.registry.admin.view",
    "active": true,
    "ownerModule": "backoffice"
  },
  "record2": {
    "code": "backoffice.registry.refresh",
    "name": "backoffice.registry.refresh",
    "active": true,
    "ownerModule": "backoffice"
  },
  "record3": {
    "code": "backoffice.functionalModule.register",
    "name": "backoffice.functionalModule.register",
    "active": true,
    "ownerModule": "backoffice"
  },
  "record4": {
    "code": "backoffice.functionalModule.activate",
    "name": "backoffice.functionalModule.activate",
    "active": true,
    "ownerModule": "backoffice"
  },
  "record5": {
    "code": "backoffice.functionalModule.deactivate",
    "name": "backoffice.functionalModule.deactivate",
    "active": true,
    "ownerModule": "backoffice"
  },
  "record6": {
    "code": "backoffice.functionalModule.rollback",
    "name": "backoffice.functionalModule.rollback",
    "active": true,
    "ownerModule": "backoffice"
  },
  "record7": {
    "code": "backoffice.functionalModule.deregister",
    "name": "backoffice.functionalModule.deregister",
    "active": true,
    "ownerModule": "backoffice"
  },
  "record8": {
    "code": "backoffice.bootstrap.view",
    "name": "backoffice.bootstrap.view",
    "active": true,
    "ownerModule": "backoffice"
  },
  "record9": {
    "code": "backoffice.axis.policy.view",
    "name": "backoffice.axis.policy.view",
    "active": true,
    "ownerModule": "backoffice"
  },
  "record10": {
    "code": "backoffice.axis.policy.update",
    "name": "backoffice.axis.policy.update",
    "active": true,
    "ownerModule": "backoffice"
  },
  "record11": {
    "code": "backoffice.axis.initialization.view",
    "name": "backoffice.axis.initialization.view",
    "active": true,
    "ownerModule": "backoffice"
  },
  "record12": {
    "code": "backoffice.axis.initialization.initiate",
    "name": "backoffice.axis.initialization.initiate",
    "active": true,
    "ownerModule": "backoffice"
  },
  "record13": {
    "code": "backoffice.application.initialization.view",
    "name": "backoffice.application.initialization.view",
    "active": true,
    "ownerModule": "backoffice"
  },
  "record14": {
    "code": "backoffice.application.initialization.initiate",
    "name": "backoffice.application.initialization.initiate",
    "active": true,
    "ownerModule": "backoffice"
  },
  "record15": {
    "code": "backoffice.application.initialization.rollback",
    "name": "backoffice.application.initialization.rollback",
    "active": true,
    "ownerModule": "backoffice"
  },
  "record16": {
    "code": "backoffice.application.initialization.retire",
    "name": "backoffice.application.initialization.retire",
    "active": true,
    "ownerModule": "backoffice"
  },
  "record17": {
    "code": "backoffice.localReset.view",
    "name": "backoffice.localReset.view",
    "active": true,
    "ownerModule": "backoffice"
  },
  "record18": {
    "code": "backoffice.localReset.execute",
    "name": "backoffice.localReset.execute",
    "active": true,
    "ownerModule": "backoffice"
  },
  "record19": {
    "code": "backoffice.registry.diagnostics.view",
    "name": "backoffice.registry.diagnostics.view",
    "active": true,
    "ownerModule": "backoffice"
  },
  "record20": {
    "code": "backoffice.contract.view",
    "name": "backoffice.contract.view",
    "active": true,
    "ownerModule": "backoffice"
  },
  "record21": {
    "code": "backoffice.contract.approve",
    "name": "backoffice.contract.approve",
    "active": true,
    "ownerModule": "backoffice"
  },
  "record22": {
    "code": "backoffice.contract.reject",
    "name": "backoffice.contract.reject",
    "active": true,
    "ownerModule": "backoffice"
  },
  "record23": {
    "code": "backoffice.contract.rollback",
    "name": "backoffice.contract.rollback",
    "active": true,
    "ownerModule": "backoffice"
  },
  "backofficeApplicationInitializationReconcileApproval": {
    "code": "backoffice.application.initialization.reconcileApproval",
    "name": "backoffice.application.initialization.reconcileApproval",
    "active": true,
    "ownerModule": "backoffice"
  },
  "backofficeOperationalReadinessRepair": {
    "code": "backoffice.operationalReadiness.repair",
    "name": "backoffice.operationalReadiness.repair",
    "active": true,
    "ownerModule": "backoffice"
  },
  "backofficeStartupValidationAcknowledge": {
    "code": "backoffice.startupValidation.acknowledge",
    "name": "backoffice.startupValidation.acknowledge",
    "active": true,
    "ownerModule": "backoffice"
  }
};
