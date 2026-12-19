/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module backoffice/service/operations/defaultBackofficeRepairPeerService
 * @description Forward a signed employee repair to a unique remote Staged owner through the existing module transport.
 * @owner backoffice
 * @layer service
 * @override Preserve the deployment selection, exact claim and receiver acknowledgement.
 */
const { confirmedModuleResult } = require("../../../../../../nodics.foundation/modules/nService/src/utils/utils");
module.exports = {
  /** Only an active remote Staged Media owner implements this exchange. */
  receiver: function (repair) {
    if (repair.ownerModule !== "media") return undefined;
    const topology = SERVICE.DefaultDeploymentModuleOwnershipService?.runtimeTopology?.() || [];
    const hosts = (row, name) => row.modules.includes(name) && !row.remoteModules.includes(name);
    const owners = topology.filter(row => hosts(row, repair.ownerModule) && row.runtimeRole?.publication === "STAGED");
    const source = topology.filter(row => hosts(row, "backoffice"));
    const build = SERVICE.DefaultInfraService?.getValidatedBuildIdentity?.();
    if (source.length !== 1 || owners.length !== 1 || source[0].serverCode !== build?.server ||
        owners[0].serverCode === build.server || [source[0],owners[0]].some(row =>
          row.projectCode !== build.project || row.environmentCode !== build.environment)) return undefined;
    return owners[0].serverCode;
  },
  /** Require the original authenticated bearer and never fall back to the system account. */
  exchange: async function (repair, request, phase, ticket) {
    const server = this.receiver(repair);
    const { authorization } = SERVICE.DefaultBackofficeApplicationInitializationService.cmsBaselineOperator(request);
    if (!server || (phase === "execute" && !ticket)) throw new CLASSES.NodicsError("ERR_BOF_00101");
    return SERVICE.DefaultModuleService.invokeModule({ tenant:request.tenant, moduleName:repair.ownerModule,
      targetAuthority:{server, publication:"STAGED"}, local:false, secureTransport:{required:true}, followRedirects:false,
      methodName:"POST", apiName:"/operations/readiness/receive", timeoutMs:repair.timeoutMs, maxAttempts:1,
      header:{Authorization:authorization,"x-enterprise-code":request.authData.entCode},
      requestBody:{repair,phase,ticket}, responseSelector:response => {
        const value = confirmedModuleResult(response,"SUC_SYS_00000");
        if (!value || value.receiver !== server || value.phase !== phase) throw new CLASSES.NodicsError("ERR_BOF_00101");
        return value;
      } });
  },
  /** Read bounded Staged findings from the same receiver selected for dispatch. */
  readiness: async function (request) {
    const reply = await this.exchange({ ownerModule:"media" },request,"readiness");
    if (reply.report?.source !== "MEDIA_READINESS" || !Array.isArray(reply.report.blockers))
      throw new CLASSES.NodicsError("ERR_BOF_00101");
    return reply.report;
  },
  /** Reauthorize both new commands and receipt replay at the owner. */
  authorizeRepair: async function (repair, request) {
    return (await this.exchange(repair,request,"authorize")).authorized === true;
  },
  /** Fail stale reviews before claiming the target. */
  checkProposal: async function (repair,request) {
    if (!(await this.exchange(repair,request,"check")).checked) throw new CLASSES.NodicsError("ERR_BOF_00101");
  },
  /** Never consider a network response alone proof of a write. */
  executeRepair: async function (repair, request, ticket) {
    if (repair.dryRun) return (await this.exchange(repair,request,"preview")).previewResult;
    await this.exchange(repair,request,"execute",ticket);
    return this.reconcileRepair(repair,request);
  },
  /** Reconcile an original owner callback without redelivery. */
  reconcileRepair: async function (repair,request) {
    return SERVICE.DefaultBackofficeRepairEvidenceService.handoffResult(request,repair);
  }
};
