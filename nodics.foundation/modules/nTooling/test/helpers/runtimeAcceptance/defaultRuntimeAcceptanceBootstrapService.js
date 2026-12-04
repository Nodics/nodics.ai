/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nTooling/test/helpers/runtimeAcceptance/DefaultRuntimeAcceptanceBootstrapService
 * @description Adopts one exact disposable deployment approval for the selected worker without restoring a revoked decision.
 * @layer test
 * @owner nTooling
 * @override Place a project-specific fixture in the project test tree and import it from the tests that require it.
 */
const path = require("node:path");
module.exports = {
  /** Selects an exact worker from the installation topology and leaves an already reviewed decision intact on restart. */
  reconcile: async function () {
    const root = process.env.NODICS_RUNTIME_ACCEPTANCE_ROOT;
    if (!root) throw new Error("An isolated acceptance root is required");
    const fixture = require(path.join(root, "selection.json"));
    const selection = require(fixture.clusterSelections?.[0] || path.join(root, "worker-selection.json"));
    const instanceCode = selection.instanceCode || "worker-1";
    const matches = SERVICE.DefaultDeploymentModuleOwnershipService.runtimePlacements().filter(
      (row) => row.serverCode === selection.serverName && row.instanceCode === instanceCode,
    );
    if (matches.length !== 1 || !matches[0].modules.includes("profile"))
      throw new Error("Exactly one fixture deployment owning the selected proof is required");
    const { projectCode, environmentCode, serverCode } = matches[0];
    const code = SERVICE.DefaultServiceTokenService.runtimeDeploymentGrantCode(environmentCode, serverCode);
    const owner = SERVICE.DefaultPrincipalScopeAssignmentService;
    const authData = SERVICE.DefaultIdentityGovernanceService.getSystemAuthData();
    const known = await SERVICE.DefaultPrincipalSecurityStampGovernanceService.inventory(owner, "default", { code });
    if (known.length > 1) throw new Error("Disposable deployment approval is ambiguous");
    if (known.length) return true;
    const result = await owner.save({
      tenant: "default", authData, options: { insertOnly: true },
      model: {
        code, scopeCode: code, scopeType: "RUNTIME_DEPLOYMENT",
        principalType: "service", principalCode: "apiAdmin", tenantCode: "default",
        enterpriseCode: "default", inheritanceMode: "DIRECT", effect: "ALLOW", status: "ACTIVE", active: true,
        runtimeScope: {
          projectCode, environmentCode, serverCode, instanceCode,
          modules: ["profile"], permissions: ["profile.enterprise.search"],
        },
      },
    });
    if (!/^SUC_/.test(result?.code || "")) throw new Error("Disposable deployment approval was not saved");
    return true;
  },
};
