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
    if (a.principalType !== "service" || a.isSystem || !a.permissions?.includes("profile.customer.reference.read") ||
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
    const rows = async (name, tenant, query) => {
      check(); let result;
      const readRequest = { tenant, authData: SERVICE.DefaultIdentityGovernanceService.getSystemAuthData(),
        query, options: { recursive: false, skipItemCache: true }, searchOptions: { pageSize: 2, limit: 2, pageNumber: 1 } };
      try { result = await SERVICE[name].get(readRequest); }
      catch (_) { this.fail(); }
      check();
      if (readRequest.tenant !== tenant || !/^SUC_/.test(result?.code || "") || result.error || result.success === false || result.acknowledged === false ||
          result.errors && (!Array.isArray(result.errors) || result.errors.length) || !Array.isArray(result.result) || result.result.length !== 1 ||
          [result.count, result.total, result.totalCount].some(v => v !== undefined && v !== 1)) this.fail();
      return result.result[0];
    };
    const placement = async () => {
      const enterprise = await rows("DefaultEnterpriseService", authorityTenant, { code: p.enterpriseCode, active: true });
      const tenantCode = typeof enterprise.tenant === "string" ? enterprise.tenant : enterprise.tenant?.code;
      if (enterprise.code !== p.enterpriseCode || enterprise.active !== true || tenantCode !== a.tenant) this.fail();
      const tenant = await rows("DefaultTenantService", authorityTenant, { code: tenantCode, active: true });
      if (tenant.code !== a.tenant || tenant.active !== true) this.fail();
      return { enterprise: { code: enterprise.code, tenant: tenantCode, active: enterprise.active, revision: enterprise.revision },
        tenant: { code: tenant.code, active: tenant.active, revision: tenant.revision } };
    };
    const before = await placement();
    const customer = await rows("DefaultCustomerService", auth.tenant, { active: true, $or: [{ code: p.identifier }, { loginId: p.identifier }] });
    if (customer.tenant !== undefined && customer.tenant !== auth.tenant || customer.active !== true || !this.identifier(customer.code) || !this.identifier(customer.loginId) ||
        customer.code !== p.identifier && customer.loginId !== p.identifier || !isDeepStrictEqual(before, await placement())) this.fail();
    if (!isDeepStrictEqual(approval, await readApproval())) this.fail();
    check();
    // Customer rows omit tenant; only the original verified generated-read partition supplies the envelope.
    return { contractVersion: 1, tenant: auth.tenant, enterpriseCode: p.enterpriseCode,
      customer: { code: customer.code, loginId: customer.loginId, active: true } };
  },
};
module.exports = { /** Only the exact admitted capability is exported. */ read: function (request) { return owner.read(request); } };
