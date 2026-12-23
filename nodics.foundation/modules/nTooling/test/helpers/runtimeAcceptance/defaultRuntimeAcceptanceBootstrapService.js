/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nTooling/test/helpers/runtimeAcceptance/DefaultRuntimeAcceptanceBootstrapService
 * @description Confirms Profile Init enrollment for each disposable worker without writing assignments.
 * @layer test
 * @owner nTooling
 * @override Place a project-specific fixture in the project test tree and import it from the tests that require it.
 */
const path = require("node:path");
module.exports = {
  /** Verify each enrolled worker through the same current Profile reader used by renewal. */
  reconcile: async function () {
    const root = process.env.NODICS_RUNTIME_ACCEPTANCE_ROOT;
    if (!root) throw new Error("An isolated acceptance root is required");
    const fixture = require(path.join(root, "selection.json"));
    const auth = SERVICE.DefaultRuntimeAuthorizationService;
    const identity = { tenant: "default", entCode: "default", serviceId: "apiAdmin" };
    for (const file of fixture.clusterSelections || [path.join(root, "worker-selection.json")]) {
      const selection = require(file);
      const instanceCode = selection.instanceCode || "worker-1";
      const matches = SERVICE.DefaultDeploymentModuleOwnershipService.runtimePlacements().filter(
        row => row.serverCode === selection.serverName && row.instanceCode === instanceCode,
      );
      if (matches.length !== 1 || !matches[0].modules.includes("profile") ||
          !await auth.approvedDeployment(identity, matches[0], ["profile"], "profile.enterprise.search"))
        throw new Error("Missing worker startup grant");
    }
    return true;
  },
};
