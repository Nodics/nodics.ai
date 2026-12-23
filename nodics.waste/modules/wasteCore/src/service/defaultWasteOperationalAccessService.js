/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";
const { getModuleClientTarget, confirmedModuleResponsePayload } = require("../../../../../nodics.foundation/modules/nService/src/utils/utils");
/** @module wasteCore/service/defaultWasteOperationalAccessService @description Enforces granular staff permissions and Profile-owned operational scopes before Waste records or evidence are exposed or mutated. @layer service @owner wasteCore @override Configure the owning Profile transport and scope policy without accepting caller-supplied grants. */
const { isDeepStrictEqual } = require("node:util");
const contexts = new WeakMap();
module.exports = {
  /** Reads operational policy for the authenticated tenant. @param {string} tenant Signed tenant code. @returns {Object} Effective Waste operations policy. */
  settings: function (tenant) {
    return (CONFIG.get("waste", tenant) || {}).operations || {};
  },
  /** Resolves current grants through the existing router permission authority. */
  permissions: function (request) {
    return SERVICE.DefaultSecuredRequestPipelineService.getGrantedPermissions(
      request,
    );
  },
  /** Uses the canonical permission matcher without relaxing its enforcement mode. */
  granted: function (request, permission) {
    return SERVICE.DefaultSecuredRequestPipelineService.isPermissionGranted(
      permission,
      this.permissions(request),
      {},
    );
  },
  /** Records a sanitized denied action before returning a stable authorization failure. */
  deny: async function (request, reason) {
    if (SERVICE.DefaultAuthAuditService)
      await SERVICE.DefaultAuthAuditService.record({
        eventType: "WASTE_OPERATION_DENIED",
        outcome: "DENIED",
        tenant: request.tenant,
        entCode: request.authData && request.authData.entCode,
        principalId: request.authData && request.authData.loginId,
        reasonCode: reason,
        correlationId: request.correlationId,
        source: "wasteCore",
      });
    SERVICE.DefaultWastePersistenceService.fail(
      "ERR_WASTE_REVIEW_FORBIDDEN",
      "This operation is outside your assigned permission or collection-centre scope",
    );
  },
  /** Requires an authenticated human and the exact operation grant. */
  authorize: async function (request, permission) {
    const auth = request.authData || {};
    if (
      auth.principalType !== "human" ||
      !auth.loginId || typeof auth.tenant !== "string" || !auth.tenant.trim() ||
      (request.tenant !== undefined && request.tenant !== auth.tenant) ||
      !this.granted(request, permission)
    )
      await this.deny(request, permission);
  },
  /** Applies the loaded Profile self-read route and original bearer before local service dispatch. */
  localProfileScopeRequest: async function (request) {
    const route = NODICS.getRouter("profile_principalscopes_mine", "profile");
    const router = SERVICE.DefaultRequestHandlerPipelineService;
    const secured = SERVICE.DefaultSecuredRequestPipelineService;
    if (
      route?.active !== true ||
      route.secured !== true ||
      route.moduleName !== "profile" ||
      route.method !== "get" ||
      route.operation !== "mine" ||
      route.key !== "/identity/scopes/me" ||
      route.controller !== "DefaultPrincipalScopeController" ||
      !router.isApiExposureEnabled(router.getApiExposureCategory(route), {
        requireAdmission: route.apiExposure?.requireAdmission === true,
      })
    ) return this.deny(request, "PROFILE_SCOPE_ROUTE_UNAVAILABLE");

    const authToken = router.getBearerToken(request.authorization);
    if (!authToken) return this.deny(request, "PROFILE_SCOPE_TOKEN_REQUIRED");
    const verified = await SERVICE.DefaultAuthorizationProviderService.authorizeToken({
      authToken,
      moduleName: "profile",
      router: route,
    });
    const authData = verified?.result;
    const scopedRequest = {
      tenant: request.tenant,
      authData,
      authorization: request.authorization,
    };
    const gate = { ...scopedRequest, router: route };
    if (
      verified?.code !== "SUC_SYS_00000" || verified.error || verified.success === false ||
      (verified.errors !== undefined && (!Array.isArray(verified.errors) || verified.errors.length > 0)) ||
      authData?.tenant !== request.tenant ||
      authData?.runtimeScope ||
      !isDeepStrictEqual(authData, request.authData) ||
      !secured.hasAcceptedTokenType(gate) ||
      !secured.hasAccessGroup(gate) ||
      !secured.hasRoutePermission(gate)
    ) return this.deny(request, "PROFILE_SCOPE_LOCAL_ACTOR_INVALID");
    return scopedRequest;
  },
  /** Reads only this authenticated employee's scopes from Profile and keeps them request-local. */
  context: async function (request) {
    const { tenant, entCode, loginId, principalType } = request.authData || {};
    const authorization = request.authorization;
    // Bind both the awaited response and a reused request to the original Profile actor.
    const currentActor = () => principalType === "human" && typeof entCode === "string" && entCode.trim() &&
      typeof tenant === "string" && tenant.trim() && typeof loginId === "string" && loginId.trim() &&
      [request.entCode, request.enterpriseCode, request.authData?.enterpriseCode].every(code =>
        code === undefined || code === entCode) &&
      request.tenant === tenant && request.authData?.tenant === tenant &&
      request.authData.entCode === entCode && request.authData.loginId === loginId &&
      request.authData.principalType === principalType && request.authorization === authorization;
    const cached = contexts.get(request);
    if (cached) {
      const scopes = await cached.promise;
      if (!cached.currentActor()) return this.deny(request, "PROFILE_SCOPE_RESPONSE_INVALID");
      return scopes;
    }
    if (!currentActor()) return this.deny(request, "PROFILE_SCOPE_RESPONSE_INVALID");
    const promise = (async () => {
      if (!request.authorization || !/^Bearer /i.test(request.authorization))
        await this.deny(request, "PROFILE_SCOPE_TOKEN_REQUIRED");
      const target = this.settings(request.authData?.tenant).profileTarget || {};
      const client = getModuleClientTarget("profile", target);
      if (Object.hasOwn(target, 'runtimeRole') || !client || !target.targetAuthority || target.targetAuthority.publication !== 'OPERATIONAL' ||
            Object.keys(target.targetAuthority).some(key => !['publication', 'server', 'environment'].includes(key)) ||
            Object.values(target.targetAuthority).some(value => typeof value !== 'string' || !value.trim() || value !== value.trim()))
        await this.deny(request, "PROFILE_SCOPE_TARGET_INVALID");
      const modules = SERVICE.DefaultModuleService;
      const targetAuthority = { ...target.targetAuthority };
      const owner = { ...client, targetAuthority };
      const local = modules.isLocalModuleActive?.(client.moduleName, client.connectionName) === true &&
        modules.isCurrentRuntimeAuthority?.(targetAuthority) === true;
      const response = local
        ? await modules.invokeLocalModule({
            ...owner,
            serviceName: "DefaultPrincipalScopeGovernanceService",
            operationName: "getCurrentPrincipalScopes",
            request: await this.localProfileScopeRequest(request),
          })
        : await modules.invokeModule({
            ...owner,
            local: false,
            apiName: "/identity/scopes/me",
            methodName: "GET",
            tenant: request.tenant,
            request: { tenant: request.tenant },
            header: {
              Authorization: request.authorization,
              "X-Enterprise-Code": request.authData.entCode,
            },
            secureTransport: { required: true },
            followRedirects: false,
            timeoutMs: 10000,
            maxAttempts: 1,
          });
      const value = confirmedModuleResponsePayload(response, 6);
      if (
        !value || !currentActor() || value.enterprise?.code !== entCode ||
        [value.tenant, value.tenantCode, value.enterprise?.tenant, value.enterprise?.tenantCode]
          .some(code => code !== undefined && code !== tenant) ||
        value.principalCode !== loginId ||
        !Array.isArray(value.scopes) ||
        !Array.isArray(value.deniedScopes)
      )
        await this.deny(request, "PROFILE_SCOPE_RESPONSE_INVALID");
      return value;
    })();
    contexts.set(request, { promise, currentActor });
    return promise;
  },
  /** Matches one scope's capability and permission without expanding a business-unit grant. */
  matchesOperation: function (scope, permission, request) {
    if (scope.tenantCode && scope.tenantCode !== request.tenant) return false;
    // A direct point grant belongs to the issuing employee context. Keep all applicable denials.
    if (scope.effect === "ALLOW" && scope.enterpriseCode != null &&
        scope.enterpriseCode !== request.authData.entCode) return false;
    if (
      scope.capabilityCode &&
      !["waste", "wasteCore"].includes(scope.capabilityCode)
    )
      return false;
    if (
      scope.permissionCode &&
      !SERVICE.DefaultSecuredRequestPipelineService.isPermissionGranted(
        permission,
        [scope.permissionCode],
        {},
      )
    )
      return false;
    return true;
  },
  /** Validate both authored and resolved Enterprise references before applying Profile grants. */
  pointOwnership: function (point) {
    const reference = point?.operatorEnterpriseRef;
    return point == null || (!!reference && typeof reference.code === "string" && !!reference.code.trim() &&
      [reference.module, reference.moduleName].every(name => name === undefined || name === "profile") &&
      [reference.schema, reference.schemaName].every(name => name === undefined || name === "enterprise"));
  },
  /** Require a complete authored or resolved Profile relationship before Enterprise-scoped inventory use. */
  operatedBy: function (point, enterprise) {
    const ref = point?.operatorEnterpriseRef;
    return !!ref && this.pointOwnership(point) && ref.code === enterprise &&
      ((ref.module === "profile" && ref.schema === "enterprise") ||
        (ref.moduleName === "profile" && ref.schemaName === "enterprise"));
  },
  /** Maps canonical scope kinds to the collection-point ownership reference. */
  matchesPoint: function (scope, point, request) {
    if (!this.pointOwnership(point)) return false;
    if (scope.scopeType === "GLOBAL" && scope.scopeCode === "*") return true;
    if (scope.scopeType === "TENANT") return scope.scopeCode === request.tenant;
    if (!point) return false;
    if (scope.scopeType === "BUSINESS_UNIT")
      return scope.scopeCode === point.code;
    return (
      scope.scopeType === "ENTERPRISE" &&
      scope.scopeCode ===
        (point.operatorEnterpriseRef && point.operatorEnterpriseRef.code)
    );
  },
  /** Resolves the submission's selected point from persisted facts only. */
  pointCode: function (record) {
    return (
      record &&
      (record.preferredCollectionPointCode ||
        (record.confirmedFacts &&
          record.confirmedFacts.preferredCollectionPointCode) ||
        (record.submittedFacts &&
          record.submittedFacts.preferredCollectionPointCode))
    );
  },
  /** Filters a bounded record selection using current Profile allow and deny scopes. */
  visible: async function (request, permission, records) {
    await this.authorize(request, permission);
    const context = await this.context(request);
    const codes = [
      ...new Set(
        records.map((record) => this.pointCode(record)).filter(Boolean),
      ),
    ];
    const points = codes.length
      ? await this.pointInventory(request, permission, { code: { $in: codes } })
      : [];
    if (points.some(point => !codes.includes(point.code)))
      return this.deny(request, "SCOPE_RESOLUTION_INCOMPLETE");
    const byCode = new Map(points.map((point) => [point.code, point]));
    const applicable = (values) =>
      values.filter((scope) =>
        this.matchesOperation(scope, permission, request),
      );
    const allow = applicable(context.scopes),
      deny = applicable(context.deniedScopes);
    return records.filter((record) => {
      const point = byCode.get(this.pointCode(record));
      return (
        allow.some((scope) => this.matchesPoint(scope, point, request)) &&
        !deny.some((scope) => this.matchesPoint(scope, point, request) ||
          (scope.scopeType === "BUSINESS_UNIT" && scope.scopeCode === this.pointCode(record)))
      );
    });
  },
  /** Matches a point code with the same persisted-fact precedence as pointCode; conflicting stale copies cannot widen access. */
  pointQuery: function (codes) {
    const fields = [
      "preferredCollectionPointCode",
      "confirmedFacts.preferredCollectionPointCode",
      "submittedFacts.preferredCollectionPointCode",
    ];
    return {
      $or: fields.map((field, index) => ({
        $and: [
          ...fields
            .slice(0, index)
            .map((previous) => ({
              $or: [
                { [previous]: { $exists: false } },
                { [previous]: null },
                { [previous]: "" },
              ],
            })),
          { [field]: { $in: codes } },
        ],
      })),
    };
  },
  /** Read one complete, stable and ordered point selection before applying either grants or denials. */
  pointInventory: async function (request, permission, query) {
    const maximum = this.settings(request.authData?.tenant).maximumScopePoints;
    if (!Number.isSafeInteger(maximum) || maximum < 1) return this.deny(request, "SCOPE_LIMIT_UNCONFIGURED");
    const limit = Math.min(500, maximum), points = [];
    const selection = structuredClone(query);
    const original = structuredClone(await this.context(request));
    let total;
    for (let page = 1; ; page++) {
      const result = await SERVICE.DefaultWastePersistenceService.page(
        "wasteCollectionPoint", request, query, page, limit, { code: 1 },
      );
      await this.authorize(request, permission);
      if (!isDeepStrictEqual(original, await this.context(request)) || !isDeepStrictEqual(query, selection))
        return this.deny(request, "PROFILE_SCOPE_RESPONSE_INVALID");
      if (result.total > maximum) return this.deny(request, "SCOPE_RESOLUTION_LIMIT");
      total ??= result.total;
      if (!Number.isSafeInteger(total) || total < 0 || total !== result.total ||
          !Array.isArray(result.items) || result.items.length !== Math.min(limit, total - points.length))
        return this.deny(request, "SCOPE_RESOLUTION_INCOMPLETE");
      for (const point of result.items) {
        if (typeof point?.code !== "string" || !point.code.trim() ||
            [point.tenant, point.tenantCode].some(value => value !== undefined && value !== request.tenant) ||
            !this.pointOwnership(point) ||
            (points.length && points.at(-1).code >= point.code))
          return this.deny(request, "SCOPE_RESOLUTION_INCOMPLETE");
        points.push(structuredClone(point));
      }
      if (points.length === total) return points;
    }
  },
  /** Compiles Profile scopes to a generated-service query before record paging/counting. Enterprise scopes resolve their owned points in bounded pages; no submissions are scanned in memory. */
  scopeQuery: async function (request, permission) {
    await this.authorize(request, permission);
    const context = await this.context(request);
    const applicable = (values) =>
      values.filter((scope) =>
        this.matchesOperation(scope, permission, request),
      );
    const allow = applicable(context.scopes),
      deny = applicable(context.deniedScopes);
    const broad = (scopes) =>
      scopes.some((scope) => this.matchesPoint(scope, null, request));
    if (broad(deny) || !allow.length) return { code: { $in: [] } };
    const enterpriseCodes = [
      ...new Set(
        [...allow, ...deny]
          .filter((scope) => scope.scopeType === "ENTERPRISE")
          .map((scope) => scope.scopeCode),
      ),
    ];
    const directCodes = [
      ...new Set(
        [...allow, ...deny]
          .filter((scope) => scope.scopeType === "BUSINESS_UNIT")
          .map((scope) => scope.scopeCode),
      ),
    ];
    const points = enterpriseCodes.length || directCodes.length
      ? await this.pointInventory(request, permission, {
          $or: [
            { "operatorEnterpriseRef.code": { $in: enterpriseCodes } },
            { code: { $in: directCodes } },
          ],
        })
      : [];
    const codes = (scopes) => [
      ...new Set([
        ...points
          .filter((point) =>
            scopes.some((scope) => this.matchesPoint(scope, point, request)),
          )
          .map((point) => point.code),
      ]),
    ];
    const allowQuery = broad(allow) ? {} : this.pointQuery(codes(allow));
    // A direct denial survives a missing/archived directory row under a broader allow.
    const deniedCodes = [...new Set([...codes(deny),
      ...deny.filter(scope => scope.scopeType === "BUSINESS_UNIT").map(scope => scope.scopeCode)])];
    return deniedCodes.length
      ? { $and: [allowQuery, { $nor: [this.pointQuery(deniedCodes)] }] }
      : allowQuery;
  },
  /** Resolves complete permitted collection-point choices using the same Profile allow/deny semantics as review queries. Never truncates the catalogue silently. */
  collectionPoints: async function (request, permission) {
    await this.authorize(request, permission);
    const context = await this.context(request);
    const applicable = values => (values || []).filter(scope => this.matchesOperation(scope, permission, request));
    const allow = applicable(context.scopes), deny = applicable(context.deniedScopes);
    const original = structuredClone(context);
    const records = await this.pointInventory(request, permission, {});
    if (!isDeepStrictEqual(original, await this.context(request))) return this.deny(request, "PROFILE_SCOPE_RESPONSE_INVALID");
    return records.filter(point => allow.some(scope => this.matchesPoint(scope, point, request)) &&
      !deny.some(scope => this.matchesPoint(scope, point, request)));
  },
  /** Rejects individual record access before any business mutation or Media call. */
  assertRecord: async function (request, permission, record) {
    if (!(await this.visible(request, permission, [record])).length)
      await this.deny(request, permission + ":SCOPE");
  },
  /** Projects only UI action availability; business services repeat authorization on every command. */
  describe: async function (request) {
    await this.authorize(request, "waste.review.queue.read");
    await this.context(request);
    const tenant = request.authData.tenant;
    const policy = this.settings(tenant);
    const permissions = this.permissions(request);
    const allowed = duty => SERVICE.DefaultSecuredRequestPipelineService.isPermissionGranted(duty, permissions, {});
    const canVerify = allowed("waste.verification.record");
    const canApprove = allowed("waste.review.approve");
    return {
      impactAssessment: { labels: (CONFIG.get('wasteImpact', tenant) || {}).assessments?.presentation || {} },
      principalCode: request.authData.loginId,
      presentation: policy.presentation || {},
      canVerify,
      canApprove,
      canReadEvidence: allowed("waste.review.evidence.read"),
      canAudit: allowed("waste.audit.read"),
      canAssign: canVerify || canApprove,
      reviewWorkspace: SERVICE.DefaultWasteReviewWorkspaceService?.presentation
        ? SERVICE.DefaultWasteReviewWorkspaceService.presentation(tenant)
        : (CONFIG.get("waste", tenant) || {}).reviewWorkspace || {},
      requireVerification: policy.requireVerification !== false,
      requireDifferentApprover:
        policy.requireDifferentApprover === true,
    };
  },
};
