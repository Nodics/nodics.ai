/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/** @module installer/data/permissionCatalogue @description Owns permission seed records administered through Profile and Axis. @layer data @owner installer @override Import explicitly; preserve existing governed records on replay. */
module.exports = {
  "installerWorkspaceBuild": {
    "code": "installer.workspace.build",
    "name": "installer.workspace.build",
    "active": true,
    "ownerModule": "installer"
  },
  "installerWorkspaceEvidenceRead": {
    "code": "installer.workspace.evidence.read",
    "name": "installer.workspace.evidence.read",
    "active": true,
    "ownerModule": "installer"
  },
  "installerWorkspacePlan": {
    "code": "installer.workspace.plan",
    "name": "installer.workspace.plan",
    "active": true,
    "ownerModule": "installer"
  },
  "installerWorkspaceView": {
    "code": "installer.workspace.view",
    "name": "installer.workspace.view",
    "active": true,
    "ownerModule": "installer"
  }
};
