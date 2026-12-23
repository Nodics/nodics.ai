/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module profile/service/identity/DefaultPrincipalScopeGovernanceService
 * @description Validates and resolves tenant, enterprise, catalog, and operational scope assignments for Profile-owned principals.
 * @layer service
 * @owner profile
 * @override Project modules may extend scope types, effects, and resolver behavior through configuration and later-layer services.
 */
const { isAcknowledgedGeneratedFind, isConfirmedGeneratedRevisionUpdate } = require("../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils");
const { isDeepStrictEqual } = require("node:util");
const scopeMutationTargets = new WeakMap();
const runtimeApprovalScopes = require("./defaultRuntimeCallerApprovalService").scopeTypes();
const assignmentDefaults = require("../../../config/properties").principalAuthorizationScopes;

module.exports = {
  /**
   * Projects scopes and only the signed human's current Enterprise display.
   * @param {Object} request Original authenticated self-read; selectors are refused.
   * @returns {Promise<Object>} Effective scopes plus enterprise {code, displayName}; missing names stay null.
   * @override Later Profile layers may customize display, preserving fresh actor/binding checks,
   * exact tenant/Enterprise selection and the private-field allowlist. Performs no writes.
   */
  getCurrentPrincipalScopes: async function (request) {
    const auth = structuredClone(request.authData || {}), tenant = request.tenant;
    const fail = () => { throw new CLASSES.NodicsError("ERR_AUTH_00003"); };
    const maximumNameLength = CONFIG.get("enterpriseManagement")?.search?.maximumNameLength;
    const headers = () => [request.headers, request.header, request.httpRequest?.headers, request.httpRequest?.header]
      .map(value => value && typeof value === "object" && !Array.isArray(value)
        ? Object.fromEntries(Object.entries(value).filter(([key]) =>
          ["x-tenant-code", "x-enterprise-code"].includes(key.toLowerCase()))) : null);
    const pin = { headers: structuredClone(headers()), authorization: request.authorization };
    const bound = () => {
      if (!isDeepStrictEqual(request.authData, auth) || request.tenant !== tenant ||
        request.authorization !== pin.authorization || !isDeepStrictEqual(headers(), pin.headers) ||
        !Number.isSafeInteger(maximumNameLength) || maximumNameLength < 1 ||
        CONFIG.get("enterpriseManagement")?.search?.maximumNameLength !== maximumNameLength ||
        !tenant || auth.tenant !== tenant || auth.tokenType !== "access" || auth.principalType !== "human" ||
        auth.isSystem || typeof auth.loginId !== "string" || !auth.loginId.trim() ||
        typeof auth.entCode !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(auth.entCode) ||
        [request.query, request.body, request.payload, request.httpRequest?.query, request.httpRequest?.body]
          .some(value => value !== undefined && (!value ||
            ![Object.prototype, null].includes(Object.getPrototypeOf(value)) || Reflect.ownKeys(value).length)) ||
        [auth.tenantCode, request.tenantCode].some(value => value !== undefined && value !== tenant) ||
        [auth.enterpriseCode, request.enterpriseCode, request.entCode].some(value => value !== undefined && value !== auth.entCode) ||
        pin.headers.some(value => Object.entries(value || {}).some(([key, code]) =>
          key.toLowerCase() === "x-tenant-code" ? code !== tenant : code !== auth.entCode))) fail();
    };
    try {
      bound();
      const membership = SERVICE.DefaultEnterpriseMembershipService;
      const readCurrentEnterprise = async () => {
        const actor = await membership.verifyAuthenticatedActor(request);
        bound();
        const target = await membership.enterprise(auth.entCode);
        bound();
        const enterprise = target.enterprise;
        if (target.tenantCode !== tenant || enterprise?.tenant?.code !== tenant ||
          enterprise?.code !== auth.entCode || enterprise.active !== true ||
          enterprise.disabled === true || enterprise.registrationSuspended === true ||
          enterprise.tenant.active !== true) fail();
        if (!auth.sessionContext)
          await SERVICE.DefaultAuthenticationProviderService.assertEmployeeRegistrationSession(actor.person, enterprise);
        bound();
        return enterprise;
      };
      await readCurrentEnterprise();
      const scopes = await this.getEffectiveScopes({ tenant, authData: auth });
      bound();
      // Membership and Enterprise placement can change independently during the scope read.
      const enterprise = await readCurrentEnterprise();
      const name = enterprise.name;
      const displayName = typeof name === "string" && name.trim() && name.length <= maximumNameLength &&
        !/[\u0000-\u001f\u007f]/.test(name) ? name.trim() : null;
      return { ...scopes, enterprise: { code: auth.entCode, displayName } };
    } catch (_) {
      // Dependency and identity failures must not disclose private owner records.
      fail();
    }
  },
  /** Captures private old/new non-runtime scope targets and awaits pre-write invalidation. */
  prepareScopeInvalidation: async function (request, assignments) {
    const targets = assignments
      // Lookup approvals are re-read on every use and never participate in session scope snapshots.
      .filter((item) => item.scopeType !== "RUNTIME_DEPLOYMENT" && !runtimeApprovalScopes.includes(item.scopeType))
      .map((item) => ({
        principalType: item.principalType,
        principalCode: item.principalCode,
        groupCode: item.groupCode,
      }));
    scopeMutationTargets.set(request, targets);
    return this.invalidateScopeCredentials(request);
  },
  /** Invalidates current direct/group principals after persistence using captured private targets. */
  invalidateScopeCredentials: async function (request) {
    const targets = scopeMutationTargets.get(request);
    if (!targets)
      throw new CLASSES.NodicsError(
        "ERR_AUTH_00003",
        "Prepared scope invalidation is required",
      );
    if (!targets.length) return true;
    const stamps = SERVICE.DefaultPrincipalSecurityStampGovernanceService;
    const groups = targets.some((target) => target.principalType === "group")
      ? await stamps.inventory(
          SERVICE.DefaultUserGroupService,
          request.tenant,
          {},
        )
      : [];
    const groupCodes = [
      ...new Set(
        targets
          .filter((target) => target.principalType === "group")
          .flatMap((target) => {
            if (
              typeof target.groupCode !== "string" ||
              !target.groupCode.trim()
            )
              throw new CLASSES.NodicsError("ERR_AUTH_00003");
            return stamps.getAffectedGroupCodes(groups, target.groupCode);
          }),
      ),
    ];
    const seen = new Set(),
      membershipIds = [],
      customerIds = [];
    for (const [service, kinds, recordKind] of [
      [SERVICE.DefaultEmployeeService, ["human", "service"], "EMPLOYEE"],
      [SERVICE.DefaultCustomerService, ["customer"], "CUSTOMER"],
    ]) {
      const selectors = groupCodes.length
        ? [{ userGroups: { $in: groupCodes } }]
        : [];
      for (const target of targets) {
        if (
          !["human", "service", "customer", "group"].includes(
            target.principalType,
          )
        )
          throw new CLASSES.NodicsError("ERR_AUTH_00003");
        if (kinds.includes(target.principalType)) {
          if (
            typeof target.principalCode !== "string" ||
            !target.principalCode.trim()
          )
            throw new CLASSES.NodicsError("ERR_AUTH_00003");
          selectors.push({
            principalType: target.principalType,
            $or: [
              { loginId: target.principalCode },
              { code: target.principalCode },
            ],
          });
        }
      }
      if (!selectors.length) continue;
      for (const principal of await stamps.inventory(service, request.tenant, {
        $or: selectors,
      })) {
        const key = recordKind + ":" + String(principal._id);
        if (seen.has(key)) continue;
        seen.add(key);
        if (typeof principal.loginId !== "string" || !principal.loginId)
          throw new CLASSES.NodicsError("ERR_AUTH_00003");
        const identity = principal.authenticationIdentity;
        const linked =
          identity &&
          !(
            identity.tenantCode === request.tenant &&
            identity.recordKind === recordKind &&
            identity.recordId === String(principal._id)
          );
        if (recordKind === "EMPLOYEE")
          membershipIds.push(String(principal._id));
        if (linked) {
          if (
            recordKind === "CUSTOMER" &&
            principal.customerParticipation?.phase === "COMPLETE" &&
            SERVICE.DefaultCustomerRegistrationService
          ) {
            customerIds.push(String(principal._id));
            continue;
          }
          if (
            recordKind !== "EMPLOYEE" ||
            !SERVICE.DefaultEnterpriseMembershipService?.enabled()
          ) {
            throw new CLASSES.NodicsError(
              "ERR_AUTH_00003",
              "Linked scope invalidation requires a qualified membership owner",
            );
          }
          continue;
        }
        const result = await service.update({
          tenant: request.tenant,
          authData:
            SERVICE.DefaultIdentityGovernanceService.getSystemAuthData(),
          query: { _id: principal._id },
          model: { $set: { authVersion: 1 } },
        });
        if (!isConfirmedGeneratedRevisionUpdate(result)) {
          throw new CLASSES.NodicsError(
            "ERR_AUTH_00003",
            "Scope credential invalidation did not complete",
          );
        }
      }
    }
    if (
      membershipIds.length &&
      SERVICE.DefaultEnterpriseMembershipService?.enabled()
    ) {
      await SERVICE.DefaultEnterpriseMembershipService.invalidatePrincipalMemberships(
        request.tenant,
        membershipIds,
      );
    }
    if (customerIds.length)
      await SERVICE.DefaultCustomerRegistrationService.invalidateParticipations(
        request.tenant,
        customerIds,
      );
    if (groupCodes.length && SERVICE.DefaultCustomerRegistrationService)
      await SERVICE.DefaultCustomerRegistrationService.invalidateGroupParticipations(
        request.tenant,
        groupCodes,
      );
    return true;
  },
  /** Captures the principals whose previously issued runtime credentials must expire after a scope write. */
  captureRuntimeScopePrincipals: function (request, assignments) {
    const codes = (assignments || [])
      .filter((item) => item.scopeType === "RUNTIME_DEPLOYMENT")
      .map((item) => item.principalCode);
    request.runtimeScopePrincipalCodes = [
      ...new Set([...(request.runtimeScopePrincipalCodes || []), ...codes]),
    ];
    return true;
  },
  /** Reads removed assignments before deletion, preserving the existing Profile identity authority. */
  prepareRuntimeScopeRemoval: async function (request) {
    const assignments =
      await SERVICE.DefaultPrincipalSecurityStampGovernanceService.inventory(
        SERVICE.DefaultPrincipalScopeAssignmentService,
        request.tenant,
        request.query || {},
      );
    if (SERVICE.DefaultLocalResetProviderService?.authorizes(request) !== true) {
      if (assignments.some(item => runtimeApprovalScopes.includes(item.scopeType))) {
        throw new CLASSES.NodicsError("ERR_AUTH_00003", "Deactivate runtime caller approvals through Profile");
      }
      request.query = { $and: [request.query || {}, { scopeType: { $nin: runtimeApprovalScopes } }] };
    }
    this.captureRuntimeScopePrincipals(request, assignments);
    return this.prepareScopeInvalidation(request, assignments);
  },
  /** Invalidates service credentials after an acknowledged scope change using existing employee/stamp governance. */
  invalidateRuntimeScopeCredentials: async function (request) {
    for (const principalCode of request.runtimeScopePrincipalCodes || []) {
      // A governed reset may already have removed this principal. Only the
      // provider's private authority permits this path; prove absence and revoke
      // the shared stamp rather than pretending a zero-match update succeeded.
      if (
        SERVICE.DefaultLocalResetProviderService &&
        SERVICE.DefaultLocalResetProviderService.authorizes(request)
      ) {
        const principal = await SERVICE.DefaultEmployeeService.get({
          tenant: request.tenant,
          authData:
            SERVICE.DefaultIdentityGovernanceService.getSystemAuthData(),
          query: { loginId: principalCode },
          options: { recursive: false, skipItemCache: true },
          searchOptions: { pageNumber: 1, pageSize: 2 },
        });
        if (principal?.code !== "SUC_FIND_00000" || !isAcknowledgedGeneratedFind(principal) ||
            !Array.isArray(principal.result) || principal.result.length > 1 ||
            principal.result.some(row => row?.loginId !== principalCode) ||
            [principal.count, principal.total, principal.totalCount].some(total => total !== undefined && total !== principal.result.length)) {
          throw new CLASSES.NodicsError(
            "ERR_AUTH_00003",
            "Runtime reset requires authoritative principal reads",
          );
        }
        if (principal.result.length === 0) {
          const revoked =
            await SERVICE.DefaultPrincipalSecurityStampService.revoke(
              request.tenant,
              principalCode,
            );
          if (!Number.isSafeInteger(revoked) || revoked < 1) {
            throw new CLASSES.NodicsError(
              "ERR_AUTH_00003",
              "Runtime reset credential revocation did not complete",
            );
          }
          continue;
        }
      }
      const result = await SERVICE.DefaultEmployeeService.update({
        tenant: request.tenant,
        authData: SERVICE.DefaultIdentityGovernanceService.getSystemAuthData(),
        query: { loginId: principalCode },
        model: { $set: { authVersion: 1 } },
      });
      if (!isConfirmedGeneratedRevisionUpdate(result))
        throw new CLASSES.NodicsError(
          "ERR_AUTH_00003",
          "Runtime scope credential invalidation did not complete",
        );
    }
    return true;
  },
  /**
   * Executes the get policy contract for this module surface.
   *
   * @param {...*} args Governed Nodics runtime arguments for this operation.
   * @returns {*} Operation result, promise, or delegated service response.
   */
  getPolicy: function () {
    let policy = CONFIG.get("principalAuthorizationScopes") || {};
    if (!policy.enabled)
      throw new CLASSES.NodicsError(
        "ERR_AUTH_00003",
        "Principal authorization scopes are disabled",
      );
    [
      "principalTypes",
      "effects",
      "statuses",
      "scopeTypes",
      "inheritanceModes",
    ].forEach((key) => {
      if (!Array.isArray(policy[key]) || policy[key].length === 0) {
        throw new CLASSES.NodicsError(
          "ERR_AUTH_00003",
          "Principal authorization scope policy is incomplete: " + key,
        );
      }
    });
    return policy;
  },
  /**
   * Executes the normalize models contract for this module surface.
   *
   * @param {...*} args Governed Nodics runtime arguments for this operation.
   * @returns {*} Operation result, promise, or delegated service response.
   */
  normalizeModels: function (model) {
    return Array.isArray(model) ? model : [model || {}];
  },
  /**
   * Executes the apply update contract for this module surface.
   *
   * @param {...*} args Governed Nodics runtime arguments for this operation.
   * @returns {*} Operation result, promise, or delegated service response.
   */
  applyUpdate: function (existing, update) {
    let effective = Object.assign({}, existing || {});
    Object.keys(update || {})
      .filter((key) => !key.startsWith("$"))
      .forEach((key) => {
        effective[key] = update[key];
      });
    Object.assign(effective, (update && update.$set) || {});
    Object.keys((update && update.$unset) || {}).forEach((key) => {
      delete effective[key];
    });
    return effective;
  },
  /**
   * Executes the normalize string contract for this module surface.
   *
   * @param {...*} args Governed Nodics runtime arguments for this operation.
   * @returns {*} Operation result, promise, or delegated service response.
   */
  normalizeString: function (value) {
    return typeof value === "string" ? value.trim() : value;
  },
  /**
   * Executes the normalize assignment contract for this module surface.
   *
   * @param {...*} args Governed Nodics runtime arguments for this operation.
   * @returns {*} Operation result, promise, or delegated service response.
   */
  normalizeAssignment: function (assignment) {
    let normalized = Object.assign({}, assignment || {});
    [
      "principalType",
      "principalCode",
      "groupCode",
      "permissionCode",
      "capabilityCode",
      "scopeType",
      "scopeCode",
      "tenantCode",
      "enterpriseCode",
      "effect",
      "inheritanceMode",
      "status",
      "reasonCode",
    ].forEach((key) => {
      normalized[key] = this.normalizeString(normalized[key]);
    });
    let policy = this.getPolicy();
    normalized.effect = normalized.effect || policy.defaultEffect;
    normalized.status = normalized.status || policy.defaultStatus;
    normalized.inheritanceMode =
      normalized.inheritanceMode || policy.defaultInheritanceMode;
    return normalized;
  },
  /**
   * Executes the is blank contract for this module surface.
   *
   * @param {...*} args Governed Nodics runtime arguments for this operation.
   * @returns {*} Operation result, promise, or delegated service response.
   */
  isBlank: function (value) {
    return value === undefined || value === null || value === "";
  },
  /**
   * Executes the assert listed contract for this module surface.
   *
   * @param {...*} args Governed Nodics runtime arguments for this operation.
   * @returns {*} Operation result, promise, or delegated service response.
   */
  assertListed: function (policy, key, value, label) {
    if (!policy[key].includes(value)) {
      throw new CLASSES.NodicsError(
        "ERR_AUTH_00003",
        "Invalid principal authorization " + label + ": " + value,
      );
    }
  },
  /**
   * Executes the assert date order contract for this module surface.
   *
   * @param {...*} args Governed Nodics runtime arguments for this operation.
   * @returns {*} Operation result, promise, or delegated service response.
   */
  assertDateOrder: function (assignment) {
    const from = this.scopeEffectiveTime(assignment.effectiveFrom);
    const to = this.scopeEffectiveTime(assignment.effectiveTo);
    if (from !== undefined && to !== undefined && from >= to) {
      throw new CLASSES.NodicsError(
        "ERR_AUTH_00003",
        "Principal authorization scope effective dates are invalid",
      );
    }
  },
  /** Validates each optional scope timestamp independently; a missing opposite bound cannot hide invalid data. */
  scopeEffectiveTime: function (value) {
    if (value === undefined || value === null) return undefined;
    const time =
      value instanceof Date
        ? value.getTime()
        : typeof value === "string" && value.trim()
          ? Date.parse(value)
          : NaN;
    if (!Number.isFinite(time)) {
      throw new CLASSES.NodicsError(
        "ERR_AUTH_00003",
        "Principal authorization scope effective dates are invalid",
      );
    }
    return time;
  },
  /**
   * Executes the validate assignment contract for this module surface.
   *
   * @param {...*} args Governed Nodics runtime arguments for this operation.
   * @returns {*} Operation result, promise, or delegated service response.
   */
  validateAssignment: function (assignment) {
    let policy = this.getPolicy();
    let normalized = this.normalizeAssignment(assignment);
    this.assertListed(
      policy,
      "principalTypes",
      normalized.principalType,
      "principal type",
    );
    this.assertListed(policy, "scopeTypes", normalized.scopeType, "scope type");
    this.assertListed(policy, "effects", normalized.effect, "effect");
    this.assertListed(policy, "statuses", normalized.status, "status");
    this.assertListed(
      policy,
      "inheritanceModes",
      normalized.inheritanceMode,
      "inheritance mode",
    );
    if (this.isBlank(normalized.scopeCode))
      throw new CLASSES.NodicsError(
        "ERR_AUTH_00003",
        "Principal authorization scope code is required",
      );
    if (normalized.scopeCode.length > policy.maximumScopeCodeLength) {
      throw new CLASSES.NodicsError(
        "ERR_AUTH_00003",
        "Principal authorization scope code exceeds maximum length",
      );
    }
    if (normalized.principalType === "group") {
      if (this.isBlank(normalized.groupCode))
        throw new CLASSES.NodicsError(
          "ERR_AUTH_00003",
          "Group scope assignments require groupCode",
        );
      if (!this.isBlank(normalized.principalCode))
        throw new CLASSES.NodicsError(
          "ERR_AUTH_00003",
          "Group scope assignments must not carry principalCode",
        );
    } else if (this.isBlank(normalized.principalCode)) {
      throw new CLASSES.NodicsError(
        "ERR_AUTH_00003",
        "Principal scope assignments require principalCode",
      );
    }
    if (
      normalized.scopeType === "TENANT" &&
      this.isBlank(normalized.tenantCode)
    ) {
      throw new CLASSES.NodicsError(
        "ERR_AUTH_00003",
        "Tenant scope assignments require tenantCode",
      );
    }
    if (
      normalized.scopeType === "ENTERPRISE" &&
      this.isBlank(normalized.enterpriseCode)
    ) {
      throw new CLASSES.NodicsError(
        "ERR_AUTH_00003",
        "Enterprise scope assignments require enterpriseCode",
      );
    }
    this.assertDateOrder(normalized);
    if (normalized.scopeType === "RUNTIME_DEPLOYMENT") {
      SERVICE.DefaultRuntimeAuthorizationService.validateAssignment(normalized);
    }
    if (runtimeApprovalScopes.includes(normalized.scopeType)) {
      SERVICE.DefaultRuntimeCallerApprovalService.validateAssignment(normalized);
    }
    return normalized;
  },
  /**
   * Executes the validate save contract for this module surface.
   *
   * @param {...*} args Governed Nodics runtime arguments for this operation.
   * @returns {*} Operation result, promise, or delegated service response.
   */
  validateSave: function (request) {
    const assignments = this.normalizeModels(request.model).map((model) =>
      this.validateAssignment(model),
    );
    this.captureRuntimeScopePrincipals(request, assignments);
    return true;
  },
  /** Captures saved/upserted scope preimages after synchronous assignment validation. */
  prepareScopeSave: async function (request) {
    const assignments = this.normalizeModels(request.model).map((model) =>
      this.validateAssignment(model),
    );
    // First use and ordinary saves cannot supply an independent operator decision.
    if (assignments.some(item => item.scopeType === "RUNTIME_DEPLOYMENT" && item.runtimeScope.independentPermissions))
      SERVICE.DefaultRuntimeAuthorizationService.deny();
    if (
      assignments.some(
        (item) => typeof item.code !== "string" || !item.code.trim(),
      )
    ) {
      throw new CLASSES.NodicsError(
        "ERR_AUTH_00003",
        "Scope save requires stable record codes",
      );
    }
    const selector = request.query && Object.keys(request.query).length ? request.query : undefined;
    const existing =
      await SERVICE.DefaultPrincipalSecurityStampGovernanceService.inventory(
        SERVICE.DefaultPrincipalScopeAssignmentService,
        request.tenant,
        selector || { code: { $in: assignments.map((item) => item.code) } },
      );
    if (existing.concat(assignments).some(item => runtimeApprovalScopes.includes(item.scopeType))) {
      await SERVICE.DefaultRuntimeCallerApprovalService.authorizeSave(request, existing, assignments);
    } else if (selector && request.options?.insertOnly !== true) {
      request.query = { $and: [selector, { scopeType: { $nin: runtimeApprovalScopes } }] };
    }
    this.captureRuntimeScopePrincipals(request, existing);
    this.captureRuntimeScopePrincipals(request, assignments);
    return this.prepareScopeInvalidation(request, existing.concat(assignments));
  },
  /**
   * Executes the validate update contract for this module surface.
   *
   * @param {...*} args Governed Nodics runtime arguments for this operation.
   * @returns {*} Operation result, promise, or delegated service response.
   */
  validateUpdate: function (request) {
    let updates = this.normalizeModels(request.model);
    if (
      !request.query ||
      !SERVICE.DefaultPrincipalScopeAssignmentService ||
      updates.length !== 1 ||
      Object.entries(updates[0] || {}).some(
        ([key, value]) =>
          key.includes(".") ||
          (key.startsWith("$") &&
            (!["$set", "$unset"].includes(key) ||
              !value ||
              typeof value !== "object" ||
              Array.isArray(value) ||
              Object.keys(value).some(
                (field) => field.includes(".") || field.startsWith("$"),
              ))),
      )
    )
      return Promise.reject(
        new CLASSES.NodicsError(
          "ERR_AUTH_00003",
          "Scope update requires one governed model and selector",
        ),
      );
    return SERVICE.DefaultPrincipalSecurityStampGovernanceService.inventory(
      SERVICE.DefaultPrincipalScopeAssignmentService,
      request.tenant,
      request.query,
    ).then(async (existing) => {
      if (existing.length === 0)
        throw new CLASSES.NodicsError(
          "ERR_AUTH_00003",
          "Principal scope assignment update requires an existing record",
        );
      const effective = existing.map((assignment) =>
        this.validateAssignment(this.applyUpdate(assignment, updates[0])),
      );
      for (const [index, next] of effective.entries()) {
        if (next.scopeType !== "RUNTIME_DEPLOYMENT" || !next.runtimeScope.independentPermissions) continue;
        const prior = existing[index];
        const unchanged = ["code", "scopeCode", "scopeType", "tenantCode", "enterpriseCode", "principalCode"]
          .every(key => prior[key] === next[key]) && ["projectCode", "environmentCode", "serverCode", "instanceCode"]
          .every(key => prior.runtimeScope?.[key] === next.runtimeScope[key]);
        if (!unchanged) SERVICE.DefaultRuntimeAuthorizationService.deny();
        const added = next.runtimeScope.independentPermissions.filter(code =>
          !prior.runtimeScope.independentPermissions?.includes(code));
        if (added.length) {
          // Never relabel a retained duty or accept a bulk edit as a new independent grant.
          if (existing.length !== 1 || added.length !== 1 || prior.runtimeScope.permissions.includes(added[0]) ||
            !prior._id || !isDeepStrictEqual(request.query._id, prior._id) ||
            !isDeepStrictEqual(request.query.runtimeScope, prior.runtimeScope) || !next.reasonCode?.trim())
            SERVICE.DefaultRuntimeAuthorizationService.deny();
          await SERVICE.DefaultRuntimeCallerApprovalService.authorizeOperator(request);
        }
      }
      if (existing.concat(effective).some(item => runtimeApprovalScopes.includes(item.scopeType))) {
        await SERVICE.DefaultRuntimeCallerApprovalService.authorizeUpdate(request, existing, effective);
      } else {
        request.query = { $and: [request.query, { scopeType: { $nin: runtimeApprovalScopes } }] };
      }
      this.captureRuntimeScopePrincipals(request, existing.concat(effective));
      return this.prepareScopeInvalidation(request, existing.concat(effective));
    });
  },
  /**
   * Executes the validate contract for this module surface.
   *
   * @param {...*} args Governed Nodics runtime arguments for this operation.
   * @returns {*} Operation result, promise, or delegated service response.
   */
  validate: function (request) {
    return request && request.query
      ? this.validateUpdate(request)
      : this.validateSave(request);
  },
  /**
   * Executes the is effective contract for this module surface.
   *
   * @param {...*} args Governed Nodics runtime arguments for this operation.
   * @returns {*} Operation result, promise, or delegated service response.
   */
  isEffective: function (assignment, now) {
    if (
      !assignment ||
      assignment.status !== "ACTIVE" ||
      assignment.active === false
    )
      return false;
    const time =
      now === undefined
        ? Date.now()
        : now instanceof Date
          ? now.getTime()
          : typeof now === "number"
            ? now
            : Date.parse(now);
    if (!Number.isFinite(time)) return false;
    const from = this.scopeEffectiveTime(assignment.effectiveFrom);
    const to = this.scopeEffectiveTime(assignment.effectiveTo);
    if (from !== undefined && time < from) return false;
    if (to !== undefined && time >= to) return false;
    return true;
  },
  /**
   * Uses the same current memberships for lookup and effect matching. Contradictions must not hide DENY rows.
   * @param {Object} authData Original authenticated principal.
   * @returns {string[]} Active group codes including inherited groups.
   */
  getPrincipalGroupCodes: function (authData) {
    const groups = authData?.userGroups === undefined ? [] : authData.userGroups;
    const retained = authData?.allUserGroupCodes;
    const invalid = () => { throw new CLASSES.NodicsError("ERR_AUTH_00003", "Inconsistent principal memberships"); };
    if (!Array.isArray(groups) || (retained !== undefined && !Array.isArray(retained))) invalid();
    if (!groups.length && !retained?.length) return [];
    const codes = SERVICE.DefaultSecuredRequestPipelineService?.getEffectiveUserGroupCodes?.(groups);
    if (!Array.isArray(codes)) invalid();
    if (retained?.some(code => !codes.includes(code))) invalid();
    return codes;
  },
  /**
   * Executes the build scope key contract for this module surface.
   *
   * @param {...*} args Governed Nodics runtime arguments for this operation.
   * @returns {*} Operation result, promise, or delegated service response.
   */
  buildScopeKey: function (assignment) {
    return [
      assignment.scopeType,
      assignment.scopeCode,
      assignment.permissionCode || "*",
      assignment.capabilityCode || "*",
    ].join("::");
  },
  /**
   * Matches an assignment to its principal or the current group set computed by this owner.
   * @param {Object} assignment Effective assignment.
   * @param {Object} authData Original authenticated identity.
   * @param {Set<string>} [currentGroups] Memberships derived inside this resolution, never from request options.
   * @returns {boolean} Whether the assignment applies.
   */
  appliesToPrincipal: function (assignment, authData, currentGroups) {
    if (!assignment || !authData) return false;
    if (assignment.principalType === "group") {
      return (currentGroups || new Set(this.getPrincipalGroupCodes(authData))).has(assignment.groupCode);
    }
    return (
      assignment.principalType === authData.principalType &&
      (assignment.principalCode === authData.loginId ||
        assignment.principalCode === authData.code ||
        assignment.principalCode === authData.principalCode)
    );
  },
  /**
   * Executes the resolve assignments contract for this module surface.
   *
   * @param {...*} args Governed Nodics runtime arguments for this operation.
   * @returns {*} Operation result, promise, or delegated service response.
   */
  resolveAssignments: function (authData, assignments, options) {
    const currentGroups = new Set(this.getPrincipalGroupCodes(authData));
    let resolved = {};
    let denied = {};
    let now = options && options.now;
    (assignments || [])
      .filter(
        (assignment) =>
          assignment &&
          !runtimeApprovalScopes.includes(assignment.scopeType) &&
          assignment.status === "ACTIVE" &&
          assignment.active !== false,
      )
      .map((assignment) => {
        // Do not drop malformed DENY records and thereby expose a matching ALLOW.
        this.assertDateOrder(assignment);
        if (!["ALLOW", "DENY"].includes(assignment.effect)) {
          throw new CLASSES.NodicsError(
            "ERR_AUTH_00003",
            "Stored principal scope effect is invalid",
          );
        }
        return this.normalizeAssignment(assignment);
      })
      .filter((assignment) => this.isEffective(assignment, now))
      .filter((assignment) => this.appliesToPrincipal(assignment, authData, currentGroups))
      .forEach((assignment) => {
        let key = this.buildScopeKey(assignment);
        if (assignment.effect === "DENY") {
          denied[key] = assignment;
          delete resolved[key];
        } else if (!denied[key]) {
          resolved[key] = assignment;
        }
      });
    return {
      principalCode:
        authData &&
        (authData.loginId || authData.code || authData.principalCode),
      principalType: authData && authData.principalType,
      scopeCount: Object.keys(resolved).length,
      scopes: Object.keys(resolved)
        .sort()
        .map((key) => resolved[key]),
      deniedScopes: Object.keys(denied)
        .sort()
        .map((key) => denied[key]),
    };
  },
  /**
   * Executes the get effective scopes contract for this module surface.
   *
   * @param {...*} args Governed Nodics runtime arguments for this operation.
   * @returns {*} Operation result, promise, or delegated service response.
   */
  getEffectiveScopes: function (request) {
    const { maximumAssignmentsPerPrincipal = assignmentDefaults.maximumAssignmentsPerPrincipal } = this.getPolicy();
    const maximum = typeof maximumAssignmentsPerPrincipal === "string" && maximumAssignmentsPerPrincipal.trim()
      ? Number(maximumAssignmentsPerPrincipal) : maximumAssignmentsPerPrincipal;
    if (!Number.isSafeInteger(maximum) || maximum < 1 || !Number.isSafeInteger(maximum + 1))
      throw new CLASSES.NodicsError("ERR_AUTH_00003", "Principal scope assignment limit is invalid");
    const authData = structuredClone(request.authData || {});
    const tenant = request.tenant;
    if (authData.tenant !== undefined && authData.tenant !== tenant)
      throw new CLASSES.NodicsError("ERR_AUTH_00003", "Principal tenant changed");
    const groupCodes = this.getPrincipalGroupCodes(authData);
    let query = {
      status: "ACTIVE",
      $or: [
        {
          principalType: authData.principalType,
          principalCode:
            authData.loginId || authData.code || authData.principalCode,
        },
        {
          principalType: "group",
          groupCode: { $in: groupCodes },
        },
      ],
    };
    return SERVICE.DefaultPrincipalScopeAssignmentService.get({
      tenant: request.tenant,
      authData: SERVICE.DefaultIdentityGovernanceService.getSystemAuthData(),
      query: query,
      options: { recursive: false, skipItemCache: true },
      searchOptions: { pageSize: maximum + 1, pageNumber: 1 },
    }).then((result) => {
      if (result?.code !== "SUC_FIND_00000" || !isAcknowledgedGeneratedFind(result) ||
          !Array.isArray(result.result) ||
          [result.count, result.total, result.totalCount].some(total => total !== undefined && total !== result.result.length)) {
        throw new CLASSES.NodicsError(
          "ERR_AUTH_00003",
          "Principal scope resolution requires an authoritative owner read",
        );
      }
      if (result.result.length > maximum)
        throw new CLASSES.NodicsError(
          "ERR_AUTH_00003",
          "Principal scope limit exceeded",
        );
      if (request.tenant !== tenant || !isDeepStrictEqual(request.authData || {}, authData) ||
          !isDeepStrictEqual(groupCodes, this.getPrincipalGroupCodes(authData)))
        throw new CLASSES.NodicsError("ERR_AUTH_00003", "Principal scope identity changed");
      return this.resolveAssignments(
        authData,
        result.result,
        request.options,
      );
    });
  },
};
