/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
"use strict";
/**
 * @module profile/service/authorization/DefaultProfileSessionContextValidationService
 * @description Adapts already verified typed session claims to live Profile owner validation without exposing canonical records.
 * @layer service
 * @owner profile
 * @override Later Profile layers may tighten admission or provide a qualified remote adapter; preserve current owner evidence and exact proof matching.
 */
module.exports = {
  /** Resolves the authenticated receiver and both deployment and hosted tenant admission. */
  remoteAdmission: function (request) {
    SERVICE.DefaultLoggerService.assertSensitiveRequest(request);
    const moduleName = CONFIG.get("profileModuleName");
    const caller = SERVICE.DefaultServiceTokenService.requireRuntimePrincipal(request, moduleName);
    const deployment = CONFIG.get("authSecurity")?.sessionContextValidation;
    const hosted = CONFIG.getProperties(request.tenant);
    const policies = [deployment];
    const scoped = hosted && CONFIG.get("authSecurity", request.tenant)?.sessionContextValidation;
    if (hosted) policies.push(scoped);
    const connection = deployment?.connectionName || moduleName;
    if (policies.some(policy =>
      policy?.qualified !== true || policy.remoteQualified !== true || policy.captureProtectionQualified !== true) ||
      SERVICE.DefaultModuleService.isLocalModuleActive(moduleName, connection) !== true ||
      (scoped?.connectionName && scoped.connectionName !== connection) ||
      caller.principalType !== "service" || caller.tenant !== request.tenant || caller.entCode !== request.entCode ||
      !Array.isArray(caller.permissions) || !caller.permissions.includes(deployment.permission) ||
      (scoped?.permission !== undefined && !caller.permissions.includes(scoped.permission)))
      throw new Error();
    return { tenant: caller.tenant, entCode: caller.entCode, serviceId: caller.serviceId,
      instance: caller.runtimeInstanceId, assignment: caller.runtimeScope?.assignmentCode,
      moduleName, connection, permission: deployment.permission, tenantPermission: scoped?.permission };
  },
  /** Validates a signed subject credential on a scoped runtime-only route; unsigned claims are never admitted. @param {Object} request Verified runtime request with transient authToken body. @returns {Promise<Object>} Matched public live proof only. */
  validateRemote: async function (request) {
    try {
      const admitted = this.remoteAdmission(request);
      const body = request.body;
      if (
        !body ||
        Object.keys(body).join(",") !== "authToken" ||
        typeof body.authToken !== "string" ||
        body.authToken.length > 65536 ||
        !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(body.authToken)
      )
        throw new Error();
      const token = body.authToken;
      delete body.authToken;
      const verified =
        await SERVICE.DefaultAuthorizationProviderService.authorizeToken({
          authToken: token,
        });
      const payload = verified?.result;
      if (
        verified?.code !== "SUC_SYS_00000" ||
        payload?.tenant !== admitted.tenant ||
        payload?.entCode !== admitted.entCode
      )
        throw new Error();
      const result = await this.validate(
        SERVICE.DefaultAuthSecurityService.cloneAuthorizationClaims(payload),
      );
      const current = this.remoteAdmission(request);
      if (Object.keys(admitted).some(key => current[key] !== admitted[key])) throw new Error();
      return result;
    } catch {
      throw new CLASSES.NodicsError("ERR_AUTH_00001");
    } finally {
      if (request.body && typeof request.body === "object")
        delete request.body.authToken;
    }
  },
  /** Validates only Profile-owned access contexts; JWT verification remains with nService/nAuth before invocation. @param {Object} payload Verified access claims, never browser-supplied unsigned authority. @returns {Promise<Object>} Exact redacted owner proof or stable rejection. */
  validate: async function (payload) {
    try {
      const context = payload?.sessionContext;
      if (
        payload?.tokenType !== "access" ||
        !["human", "customer"].includes(payload.principalType) ||
        payload.isSystem ||
        !context ||
        ![
          "profile",
          "profile.customerParticipation",
          "profile.customerEligibility",
        ].includes(context.owner) ||
        Object.keys(context).sort().join(",") !== "code,owner,version" ||
        typeof context.code !== "string" ||
        !/^[A-Za-z0-9_.:-]{1,192}$/.test(context.code) ||
        !Number.isSafeInteger(context.version) ||
        context.version < 1 ||
        typeof SERVICE.DefaultEnterpriseMembershipService?.validateContext !==
          "function"
      )
        throw new Error("Invalid owner context");
      const binding = {
        owner: context.owner,
        code: context.code,
        version: context.version,
      };
      const anchor =
        await SERVICE.DefaultEnterpriseMembershipService.validateContext(
          payload,
        );
      if (
        !anchor ||
        typeof anchor.identity !== "object" ||
        !anchor.identity ||
        typeof anchor.person !== "object" ||
        !anchor.person ||
        payload.sessionContext?.owner !== binding.owner ||
        payload.sessionContext?.code !== binding.code ||
        payload.sessionContext?.version !== binding.version
      )
        throw new Error("Unconfirmed owner context");
      return { valid: true, ...binding };
    } catch {
      throw new CLASSES.NodicsError("ERR_AUTH_00001");
    }
  },
};
