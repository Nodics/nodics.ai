/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics. Copyright (c) 2026. Governed by the root LICENSE. */
"use strict";
const { isDeepStrictEqual } = require("node:util");
/** @module profile/service/identity/defaultProfileCustomerEvidenceService
 * @description Exact private customer code/login evidence for an approved runtime deployment and business enterprise. No credentials, membership, eligibility or generic queries.
 * @layer service @owner profile
 * @override A later active module can extend DefaultProfileCustomerEvidenceService through the service loader using the same artifact name.
 */
const owner = {
  fail() { throw new Error("Exact authorized Profile customer evidence is unavailable"); },
  identifier(value) { return typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9_.:@|\-]{0,191}$/.test(value); },
  async read(request) {
    const p = request.payload, logger = SERVICE.DefaultLoggerService;
    const authorityTenant = CONFIG.get("defaultTenant");
    if (!this.identifier(authorityTenant)) this.fail();
    const enabled = () => CONFIG.get("profileCustomerEvidence")?.enabled === true &&
      SERVICE.DefaultModuleService?.isLocalModuleActive?.("profile") === true && CONFIG.get("runtimeRole")?.publication === "OPERATIONAL" &&
      logger?.hasPrivateCaptureProtection?.(request) === true;
    if (!enabled()) this.fail();
    const a = SERVICE.DefaultServiceTokenService.requireRuntimePrincipal(request, "profile");
    if (a.principalType !== "service" || a.isSystem || !a.permissions?.includes(serviceRoutePermission(evidenceRoute)) ||
        !p || Object.keys(p).sort().join() !== "contractVersion,enterpriseCode,identifier" || p.contractVersion !== 1 ||
        !this.identifier(p.enterpriseCode) || !this.identifier(p.identifier) ||
        a.enterpriseCode !== undefined && a.enterpriseCode !== a.entCode) this.fail();
    const auth = structuredClone(a), selection = structuredClone(p);
    const check = () => {
      if (!enabled() || CONFIG.get("defaultTenant") !== authorityTenant || !isDeepStrictEqual(request.authData, auth) || !isDeepStrictEqual(request.payload, selection) ||
          NODICS.getSelectedEnvironmentName() !== auth.runtimeScope.environmentCode || request.tenant !== auth.tenant ||
          Object.keys(request.query || {}).length ||
          [request.tenantCode, request.authData.tenantCode].some(value => value !== undefined && value !== auth.tenant) ||
          [request.enterpriseCode, request.entCode, request.httpRequest?.headers?.["x-enterprise-code"]]
            .some(value => value !== undefined && value !== auth.entCode)) this.fail();
    };
    const readApproval = async () => {
      check();
      try {
        const approval = await SERVICE.DefaultRuntimeCallerApprovalService.requireApproval(
          "RUNTIME_CUSTOMER_EVIDENCE", auth, selection.enterpriseCode,
        );
        check();
        return approval;
      } catch (_) { this.fail(); }
    };
    const approval = await readApproval();
    // Profile owns placement. Pin record identities as well as revisions across the private read.
    const placement = async () => {
      check();
      try {
        const current = await SERVICE.DefaultRuntimeCallerApprovalService.placement(selection.enterpriseCode, check);
        check();
        if (current.code !== selection.enterpriseCode || current.tenant.code !== auth.tenant ||
            current.id == null || current.tenant.id == null) this.fail();
        return current;
      } catch (_) { this.fail(); }
    };
    const before = await placement();
    check();
    const readRequest = { tenant: auth.tenant, authData: SERVICE.DefaultIdentityGovernanceService.getSystemAuthData(),
      query: { active: true, $or: [{ code: selection.identifier }, { loginId: selection.identifier }] },
      options: { recursive: false, skipItemCache: true }, searchOptions: { pageSize: 2, limit: 2, pageNumber: 1 } };
    let result;
    try { result = await SERVICE.DefaultCustomerService.get(readRequest); }
    catch (_) { this.fail(); }
    check();
    if (readRequest.tenant !== auth.tenant || result?.code !== "SUC_FIND_00000" || !isAcknowledgedGeneratedFind(result) ||
        !Array.isArray(result.result) || result.result.length !== 1 ||
        [result.count, result.total, result.totalCount].some(v => v !== undefined && v !== 1)) this.fail();
    const [customer] = result.result;
    if (!customer || customer.tenant !== undefined && customer.tenant !== auth.tenant || customer.active !== true || !this.identifier(customer.code) || !this.identifier(customer.loginId) ||
        customer.code !== p.identifier && customer.loginId !== p.identifier || !isDeepStrictEqual(before, await placement())) this.fail();
    if (!isDeepStrictEqual(approval, await readApproval())) this.fail();
    check();
    // Customer rows omit tenant; only the original verified generated-read partition supplies the envelope.
    return { contractVersion: 1, tenant: auth.tenant, enterpriseCode: p.enterpriseCode,
      customer: { code: customer.code, loginId: customer.loginId, active: true } };
  },
};
const { isAcknowledgedGeneratedFind } = require('../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils');
const { serviceRoutePermission } = require('../../../../../../nodics.foundation/modules/nAuth/src/utils/utils');
const evidenceRoute = require('../../router/routers').profile.references.customerEvidence;

module.exports = { /** Only the exact admitted capability is exported. */ read: function (request) { return owner.read(request); } };
