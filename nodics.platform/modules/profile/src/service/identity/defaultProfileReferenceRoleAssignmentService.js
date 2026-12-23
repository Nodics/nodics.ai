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
const installer = "PROFILE_REFERENCE_ROLE_ASSIGNMENTS";
const assignmentPermission = "identity.migration.apply";
const scopedAssignments = new WeakMap();

/**
 * @module profile/service/DefaultProfileReferenceRoleAssignmentService
 * @description Reviews and applies sealed Init role extensions to existing dedicated-tenant Employees.
 * @layer service
 * @owner profile
 * @override Keep tenant placement, the original Platform actor and Employee security stamp ownership intact.
 */
const { NativeHumanAdministratorGroup } = require("../../../../../../nodics.foundation/modules/nAuth/src/utils/enums");

module.exports = {
  /** Fails closed without returning internal principal records. */
  fail: function () { throw new CLASSES.NodicsError("ERR_PROFILE_CREDENTIAL_OWNERSHIP"); },

  /** Recognizes only the exact in-flight Employee owner command. */
  scopedAssignment: function (request) {
    const scope = scopedAssignments.get(request);
    return scope && scope.authData === request.authData &&
      scope.tenantCode === request.tenant && isDeepStrictEqual(scope.models, request.models) ? scope.enterprise : undefined;
  },

  /** Admits the original current native Platform principal for one exact Init selection. */
  authorize: async function (request) {
    const source = request?.contribution;
    const selection = request?.releaseRequest;
    const auth = request?.authData;
    const roles = CONFIG.get("runtimeRole");
    const security = SERVICE.DefaultSecuredRequestPipelineService;
    if (roles?.code !== "PLATFORM" || roles.publication !== "OPERATIONAL" ||
        source?.installer !== installer || source.owningDomain !== "profile" ||
        source.dataType !== "init" || source.destinationRole !== roles.code ||
        source.lifecycle !== "REFERENCE" || source.selectionPolicy !== "EXPLICIT" ||
        !source.releaseCode || !source.version ||
        !isDeepStrictEqual(selection?.releaseCodes, [source.releaseCode]) ||
        !isDeepStrictEqual(selection.expectedReleases, { [source.releaseCode]: source.version }) ||
        selection.forceCurrent === true || selection.modules ||
        !Array.isArray(auth?.userGroups) || !security.getEffectiveUserGroupCodes(auth.userGroups).includes(NativeHumanAdministratorGroup.definition[0])) this.fail();
    const { platform, permissions } = security.getAuthorizationView(request);
    if (!platform || !security.isPermissionGranted(assignmentPermission, permissions, {})) this.fail();
    await SERVICE.DefaultIdentityCatalogueGovernanceService.authorize(request);
  },

  /** Reads and validates only exact reviewed role and permission selections. */
  preparation: async function (request) {
    await this.authorize(request);
    const payload = await SERVICE.DefaultDataReleaseService.readContributionPayload(
      request.contribution, installer, "profileReferenceRoleAssignments.json",
    );
    const catalogue = SERVICE.DefaultIdentityCatalogueService;
    const keys = value => value && Object.getPrototypeOf(value) === Object.prototype ? Object.keys(value).sort().join(",") : "";
    const identifier = value => typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(value);
    const login = value => typeof value === "string" && value.length > 0 && value.length <= 192 && value.trim() === value;
    if (keys(payload) !== "assignments,contractVersion,permissions" || payload.contractVersion !== 1 ||
        !Array.isArray(payload.assignments) || !payload.assignments.length || payload.assignments.length > 100 ||
        !Array.isArray(payload.permissions) || !payload.permissions.length || payload.permissions.length > 100 ||
        new Set(payload.permissions).size !== payload.permissions.length ||
        payload.permissions.some(permission => !identifier(permission))) this.fail();
    await catalogue.requirePermissions(payload.permissions);
    const seen = new Set();
    for (const model of payload.assignments) {
      if (keys(model) !== "code,enterpriseCode,groupCodes,loginId,roleCodes,tenantCode" ||
          !identifier(model.tenantCode) || !identifier(model.enterpriseCode) || !login(model.code) || !login(model.loginId) ||
          !Array.isArray(model.groupCodes) || model.groupCodes.length !== 1 || !identifier(model.groupCodes[0]) ||
          !Array.isArray(model.roleCodes) || model.roleCodes.length !== 1 || !identifier(model.roleCodes[0])) this.fail();
      for (const key of [["code", model.tenantCode, model.code], ["loginId", model.tenantCode, model.loginId]]) {
        const identity = JSON.stringify(key);
        if (seen.has(identity)) this.fail();
        seen.add(identity);
      }
    }
    return payload;
  },

  /** Resolves an active ready tenant through Profile and verifies its current role definitions. */
  target: async function (request, instruction, permissions) {
    const { tenantCode, enterprise } = await SERVICE.DefaultEnterpriseManagementService.retrieveEnterpriseForAccess(instruction.enterpriseCode);
    if (tenantCode === request.tenant || tenantCode !== instruction.tenantCode || enterprise?.code !== instruction.enterpriseCode ||
        enterprise.active !== true || enterprise.tenant?.code !== tenantCode || enterprise.tenant.active !== true ||
        !SERVICE.DefaultEnterpriseHandlerService.isEnterpriseRuntimeReady(enterprise)) this.fail();
    const catalogue = SERVICE.DefaultIdentityCatalogueService;
    const role = await catalogue.role(instruction.roleCodes[0]);
    if (role?.code !== instruction.roleCodes[0] || role.active !== true ||
        role.scopeType !== "ENTERPRISE" || role.delegable !== true || role.administrationClass || role.businessArea ||
        !isDeepStrictEqual(role.assignmentPermissions, [assignmentPermission]) ||
        !isDeepStrictEqual(role.groupCodes, instruction.groupCodes)) this.fail();
    const [groupCode] = instruction.groupCodes;
    if ([...NativeHumanAdministratorGroup.definition, "platformAdministratorUserGroup", "runtimeConfigAdminUserGroup", "serviceAccountUserGroup"].includes(groupCode)) this.fail();
    for (const tenant of [request.tenant, tenantCode]) {
      const response = await SERVICE.DefaultUserGroupService.get({
        tenant, authData: request.authData, query: { code: groupCode },
        options: { recursive: false, skipItemCache: true },
        searchOptions: { pageNumber: 1, pageSize: 2 },
      });
      const group = response?.result?.[0];
      if (!/^SUC_/.test(response?.code || "") || response.success === false || response.error || response.errors?.length ||
          response.count !== 1 || response.result?.length !== 1 || group?.code !== groupCode || group.active !== true ||
          (group.parentGroups !== undefined && !isDeepStrictEqual(group.parentGroups, [])) ||
          !Array.isArray(group.permissions) || !isDeepStrictEqual([...group.permissions].sort(), [...permissions].sort())) this.fail();
    }
    return enterprise;
  },

  /** Passes one exact target into the existing Employee owner with the original signed actor. */
  employee: async function (request, instruction, permissions, apply) {
    const enterprise = await this.target(request, instruction, permissions);
    const { tenantCode, ...model } = instruction;
    const command = { tenant: tenantCode, authData: request.authData, models: [model] };
    scopedAssignments.set(command, { tenantCode, authData: request.authData, models: structuredClone(command.models), enterprise });
    try {
      const owner = SERVICE.DefaultEmployeeService;
      return apply ? await owner.addReferenceGroupsAll(command) : await owner.reviewReferenceGroups(command);
    } finally {
      scopedAssignments.delete(command);
    }
  },

  /** Records the original operator and exact requested target without exposing Employee data. */
  audit: async function (request, instruction, outcome) {
    if (!await SERVICE.DefaultAuthAuditService?.record({
      eventType: "identity.reference_role.adoption",
      tenant: request.tenant,
      entCode: request.authData.entCode,
      principalId: request.authData.loginId,
      outcome,
      reasonCode: "REVIEWED_REFERENCE_RELEASE",
      source: { releaseCode: request.contribution.releaseCode, version: request.contribution.version,
        tenantCode: instruction.tenantCode, enterpriseCode: instruction.enterpriseCode, code: instruction.code },
    })) this.fail();
  },

  /** Reads every target before any writes and returns only the count reviewed. */
  preflightContribution: async function (request) {
    const payload = await this.preparation(request);
    for (const instruction of payload.assignments) await this.employee(request, instruction, payload.permissions, false);
    return { ready: true, result: { reviewed: payload.assignments.length } };
  },

  /** Applies a claimed exact release through Profile's existing additive Employee operation. */
  installContribution: async function (request) {
    if (!SERVICE.DefaultDataReleaseService.isContributionExecution(request, installer)) this.fail();
    const auth = structuredClone(request.authData);
    const payload = await this.preparation(request);
    for (const instruction of payload.assignments) await this.employee(request, instruction, payload.permissions, false);
    for (const instruction of payload.assignments) {
      await this.authorize(request);
      if (!isDeepStrictEqual(auth, request.authData) ||
          !SERVICE.DefaultDataReleaseService.isContributionExecution(request, installer)) this.fail();
      await this.audit(request, instruction, "REQUESTED");
      await this.employee(request, instruction, payload.permissions, true);
      await this.target(request, instruction, payload.permissions);
      await this.audit(request, instruction, "SUCCESS");
    }
    return { result: { reviewed: payload.assignments.length } };
  },
};
