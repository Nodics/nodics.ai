/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const crypto = require("node:crypto");
const teamReadLimits = { pageSize: 100, maximumInventoryPages: 1 };
const employeeWrites = new WeakMap();

/**
 * @module profile/service/enterprise/DefaultEnterpriseBusinessAccessService
 * @description Edits explicit business-area assignments through existing Employee and membership owners; no parallel permission store.
 * @layer service
 * @owner profile
 * @override Contribute area definitions through governed module data. Preserve exact enterprise placement, review, CAS, audit and session invalidation.
 */
const { isConfirmedGeneratedRevisionUpdate } = require('../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils');

module.exports = {
  /** Rejects without reflecting identity or credential material. */
  fail: function () { throw new CLASSES.NodicsError("ERR_PROFILE_TEAM_CONFLICT"); },
  /** Uses the existing Profile digest for exact review and private-write bindings. */
  digest: function (value) { return crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex"); },
  /** Admits only fresh human administrators in their authenticated enterprise; never accepts a target partition from input. */
  context: async function (request, inspecting = false) {
    const auth = request.authData || {}, m = SERVICE.DefaultEnterpriseMembershipService;
    if (auth.principalType !== "human" || auth.authenticationMethod !== "PASSWORD" || auth.isSystem || auth.runtimeScope || !auth.entCode) this.fail();
    if (inspecting) await m.verifyEnterpriseOperator(request, auth.entCode, "profile.enterpriseAccess.search");
    else {
      await m.verifyAuthenticatedActor(request);
      m.permission(request, "profile.enterpriseAccess.assign");
    }
    const target = await SERVICE.DefaultEnterpriseTeamAdministrationService.enterpriseForAccess(auth.entCode);
    if (target.enterprise.code !== auth.entCode || target.enterprise.active !== true || target.tenantCode !== auth.tenant) this.fail();
    const catalogue = SERVICE.DefaultIdentityCatalogueService;
    const roles = await catalogue.roles(), definitions = catalogue.businessAreas(roles);
    // A group shared between areas would make area-specific removal ambiguous.
    const groupAreas = new Map();
    for (const area of definitions) for (const level of area.levels) for (const group of roles[level.roleCode].groupCodes) {
      if (groupAreas.has(group) && groupAreas.get(group) !== area.code) this.fail();
      groupAreas.set(group, area.code);
    }
    const groups = groupAreas.size ? await m.groups(target.tenantCode, [...groupAreas.keys()], true) : [];
    if (groups.length) {
      const secured = SERVICE.DefaultSecuredRequestPipelineService;
      const inherited = secured.getEffectiveUserGroupCodes(groups);
      if (inherited.some(code => ["platformAdministratorUserGroup", "adminGroup", "runtimeConfigAdminUserGroup", "serviceAccountUserGroup"].includes(code)) ||
          secured.getHydratedGroupPermissions(groups).some(permission => permission.includes("*"))) this.fail();
    }
    const available = new Set(groups.map(group => group.code));
    const areas = definitions.map(area => ({
      ...area,
      levels: area.levels.filter(level => roles[level.roleCode].groupCodes.every(group => available.has(group))),
    })).filter(area => area.levels.length);
    return { ...target, roles, areas, groupAreas };
  },
  /** Reads every page through Profile's inventory pager, retaining the admitted actor and tenant. */
  rows: function (serviceName, request, tenant, query, limits = teamReadLimits) {
    const owner = SERVICE.DefaultEnterpriseMembershipService.base();
    const prepared = owner.prepareReadQuery(serviceName, tenant, query);
    return owner.readInventoryPages(async (pageNumber, pageSize) => {
      const page = { tenant, authData: request.authData, query: prepared,
        options: { recursive: false, skipItemCache: true },
        searchOptions: { pageNumber, pageSize, sort: { code: 1 } } };
      const result = await SERVICE[serviceName].get(page);
      if (page.tenant !== tenant || !Number.isSafeInteger(result?.count)) this.fail();
      return result;
    }, limits).catch(() => this.fail());
  },
  /** Resolves the Enterprise Employee roster. Internal bulk consumers may request the complete Profile roster. */
  inventory: async function (request, context, options = {}) {
    const m = SERVICE.DefaultEnterpriseMembershipService, code = context.enterprise.code;
    const complete = options.completeRoster === true;
    const limits = complete ? CONFIG.get("enterpriseManagement")?.memberships || {} : teamReadLimits;
    const assignments = await this.rows("DefaultEnterpriseAccessAssignmentService", request, m.authority(),
      { enterpriseCode: code, tenantCode: context.tenantCode, status: "REGISTERED", active: true }, limits);
    const assignmentCodes = new Set(), projections = new Map();
    for (const item of assignments) {
      if (item.enterpriseCode !== code || item.tenantCode !== context.tenantCode ||
          item.status !== "REGISTERED" || item.active !== true) this.fail();
      assignmentCodes.add(item.code);
      if (item.membership?.phase === "COMPLETE") {
        const id = m.recordId(item.membership.projectionId);
        if (projections.has(id)) this.fail();
        projections.set(id, item);
      }
    }
    const allowNative = complete && code === CONFIG.get("defaultEnterprise");
    const bindings = [
      { "metadata.enterpriseCode": code }, { enterpriseCode: code },
      { registrationAssignmentCode: { $in: [...assignmentCodes] } },
      { _id: { $in: [...projections.keys()] } },
    ];
    if (allowNative) bindings.push({ "metadata.enterpriseCode": { $exists: false },
      enterpriseCode: { $exists: false }, registrationAssignmentCode: null, authenticationIdentity: null });
    const people = await this.rows("DefaultEmployeeService", request, context.tenantCode, {
      principalType: "human", active: true, $or: bindings,
    }, limits);
    return people.filter(person => !person.disabled && !person.registrationSuspended).map(person => {
      if (!person._id || person.active !== true || person.principalType !== "human") this.fail();
      const assignment = projections.get(String(person._id));
      if (person.authenticationIdentity && !assignment) this.fail();
      if (assignment) m.policy();
      const declared = person.metadata?.enterpriseCode || person.enterpriseCode;
      if (declared && declared !== code || person.metadata?.enterpriseCode && person.enterpriseCode &&
          person.metadata.enterpriseCode !== person.enterpriseCode) this.fail();
      const native = allowNative && person.enterpriseCode === undefined && person.metadata?.enterpriseCode === undefined &&
        !person.authenticationIdentity && !person.registrationAssignmentCode;
      if (!assignment && !declared && !assignmentCodes.has(person.registrationAssignmentCode) && !native) this.fail();
      const groupCodes = assignment ? this.membershipGroups(assignment) : person.userGroups;
      if (!Array.isArray(groupCodes) || groupCodes.some(group => typeof group !== "string") || new Set(groupCodes).size !== groupCodes.length) this.fail();
      return { person, assignment, groupCodes };
    });
  },
  /** Returns current membership groups while retaining immutable original invitation and registration fields. */
  membershipGroups: function (item) {
    const access = item.membership?.businessAccess;
    if (!access) return item.groupCodes;
    if (access.version !== 1 || !Array.isArray(access.groupCodes) || !access.groupCodes.length ||
        access.groupCodes.length > 100 || access.groupCodes.some(code => typeof code !== "string" || !code) ||
        new Set(access.groupCodes).size !== access.groupCodes.length ||
        !/^[A-Za-z0-9_-]{16,128}$/.test(access.operationId || "")) this.fail();
    return access.groupCodes;
  },
  /** Projects exact area assignments, distinguishing retained advanced groups from ordinary level choices. */
  projection: function (target, context) {
    const selections = context.areas.map(area => {
      const matching = area.levels.filter(level => context.roles[level.roleCode].groupCodes.every(group => target.groupCodes.includes(group)));
      if (matching.length > 1) this.fail();
      return { businessArea: area.code, accessLevel: matching[0]?.value || "noAccess" };
    });
    return { employeeCode: target.person.code, loginId: target.person.loginId,
      name: typeof target.person.name === "string" ? target.person.name :
        [target.person.name?.firstName, target.person.name?.lastName].filter(Boolean).join(" ") || target.person.loginId,
      ...(target.assignment ? { assignmentCode: target.assignment.code } : {}), selections,
      otherGroupCodes: target.groupCodes.filter(code => !context.groupAreas.has(code)),
      reviewFingerprint: this.digest({ person: target.person, assignment: target.assignment,
        groups: target.groupCodes, roles: context.roles, areas: context.areas, enterprise: context.enterprise, tenant: context.tenantCode }) };
  },
  /** Returns the bounded employee editor with inert persisted role choices; query selectors are not authority. */
  workspace: async function (request) {
    if (Object.keys(request.query || {}).length) this.fail();
    const context = await this.context(request, true), targets = await this.inventory(request, context);
    const editable = SERVICE.DefaultEnterpriseMembershipService.mayAssignAccess(request);
    const visibleLevels = new Set();
    const employees = targets.map(target => {
      const row = this.projection(target, context);
      if (editable) return row;
      const { employeeCode, loginId, name } = row;
      const selections = row.selections.filter(item => item.accessLevel !== "noAccess");
      for (const item of selections) visibleLevels.add(item.businessArea + "/" + item.accessLevel);
      return { employeeCode, loginId, name, selections, otherGroupCodes: [] };
    });
    // Readers need labels for current assignments only. Do not send the full role catalogue.
    const businessAreas = editable ? context.areas : context.areas.map(area => ({
      ...area,
      levels: area.levels.filter(level => visibleLevels.has(area.code + "/" + level.value)),
    })).filter(area => area.levels.length);
    return { contractVersion: 1, enterpriseCode: context.enterprise.code, employees,
      businessAccess: { contractVersion: 1, businessAreas,
        presentation: CONFIG.get("enterpriseManagement").businessAccessPresentation } };
  },
  /** Validates an exact, bounded area-change command before persistence or an operation fence. */
  input: function (body) {
    if (!body || Object.getPrototypeOf(body) !== Object.prototype ||
        Object.keys(body).sort().join(",") !== "changes,employeeCode,operationId,reviewFingerprint" ||
        typeof body.employeeCode !== "string" || !body.employeeCode || body.employeeCode.length > 192 ||
        !/^[a-f0-9]{64}$/.test(body.reviewFingerprint || "") || !/^[A-Za-z0-9_-]{16,128}$/.test(body.operationId || "") ||
        !Array.isArray(body.changes) || !body.changes.length || body.changes.length > 100) this.fail();
    const seen = new Set();
    for (const change of body.changes) {
      if (!change || Object.getPrototypeOf(change) !== Object.prototype ||
          Object.keys(change).sort().join(",") !== "accessLevel,businessArea" ||
          typeof change.businessArea !== "string" || seen.has(change.businessArea) ||
          !["noAccess", "view", "edit", "fullControl"].includes(change.accessLevel)) this.fail();
      seen.add(change.businessArea);
    }
    return body;
  },
  /** Computes only explicitly selected level changes, preserving other areas and all advanced responsibilities. */
  nextGroups: function (target, context, changes) {
    let next = [...target.groupCodes];
    for (const change of changes) {
      const area = context.areas.find(item => item.code === change.businessArea);
      const level = area?.levels.find(item => item.value === change.accessLevel);
      if (!area || change.accessLevel !== "noAccess" && !level) this.fail();
      next = next.filter(group => context.groupAreas.get(group) !== area.code);
      if (level) next.push(...context.roles[level.roleCode].groupCodes);
    }
    return [...new Set(next.length ? next : ["employeeUserGroup"])];
  },
  /** Binds one native Employee group-only write; this never admits credentials, activation, enterprise or scope changes. */
  ownsEmployeeWrite: function (request) {
    const proof = employeeWrites.get(request);
    return Boolean(proof && request.model && Object.keys(request.model).every(key => ["userGroups", "authVersion"].includes(key)) &&
      proof === this.digest([request.tenant, request.authData, request.query, request.options, request.model.userGroups]));
  },
  /** Writes a security audit through nAuth and refuses an unavailable audit owner. */
  audit: async function (request, input, outcome) {
    if (typeof SERVICE.DefaultAuthAuditService?.record !== "function" || !await SERVICE.DefaultAuthAuditService.record({
      eventType: "identity.business_access.change", tenant: request.tenant, entCode: request.authData.entCode,
      requestId: input.operationId, outcome, reasonCode: "BUSINESS_ACCESS_CHANGE",
      source: { owner: "DefaultEnterpriseBusinessAccessService", actorLoginId: request.authData.loginId,
        employeeCode: input.employeeCode, areas: input.changes.map(change => change.businessArea) },
    })) this.fail();
  },
  /** Applies one reviewed multi-area change using existing owner CAS and stamp hooks; uncertain results are never replayed automatically. */
  change: async function (request) {
    const input = this.input(request.body), context = await this.context(request);
    const previous = context.enterprise.teamOperation;
    if (previous?.id === input.operationId) {
      const team = SERVICE.DefaultEnterpriseTeamAdministrationService;
      if (previous.operation !== "BUSINESS_ACCESS" || !team.reviewedRecoveryOperation(context.enterprise) ||
          Object.keys(input).some(key => this.digest(input[key]) !== this.digest(previous.input[key]))) this.fail();
      const lease = await team.begin(request, "BUSINESS_ACCESS", previous.input, context.enterprise.code);
      if (lease.teamOperation.phase === "COMPLETE") {
        if (lease.teamOperation.outcome?.errorCode) this.fail();
        return team.outcome(lease.teamOperation.outcome);
      }
      const current = await team.assignment(previous.input.assignmentCode);
      if (!team.committedRecoveryMatches(lease, current.item, lease.teamOperation)) this.fail();
      const verified = await team.repairCommittedAssignment(request, lease, current.item);
      await this.audit(request, input, "SUCCESS");
      return team.finish(lease, { employeeCode: input.employeeCode, changed: true, revision: verified.item.revision });
    }
    const targets = await this.inventory(request, context), target = targets.find(item => item.person.code === input.employeeCode);
    if (!target || this.projection(target, context).reviewFingerprint !== input.reviewFingerprint) this.fail();
    const next = this.nextGroups(target, context, input.changes);
    await SERVICE.DefaultEnterpriseMembershipService.groups(context.tenantCode, next);
    if (this.digest(next) === this.digest(target.groupCodes)) return { employeeCode: target.person.code, changed: false };
    const fresh = await this.context(request);
    if (this.digest(fresh.roles) !== this.digest(context.roles) || this.digest(fresh.areas) !== this.digest(context.areas) ||
        this.digest(fresh.enterprise) !== this.digest(context.enterprise)) this.fail();
    await this.audit(request, input, "REQUESTED");
    if (target.assignment) {
      const team = SERVICE.DefaultEnterpriseTeamAdministrationService, m = SERVICE.DefaultEnterpriseMembershipService;
      const lease = await team.begin(request, "BUSINESS_ACCESS", { ...input, assignmentCode: target.assignment.code,
        revision: target.assignment.revision, nextGroupCodes: next }, context.enterprise.code);
      let current;
      try {
        current = await team.assignment(target.assignment.code);
        if (current.item.revision !== target.assignment.revision ||
            this.digest(current.item) !== this.digest(target.assignment)) this.fail();
        await m.administrator(request, context.enterprise.code);
      } catch (error) {
        await team.finish(lease, { errorCode: "ERR_PROFILE_TEAM_CONFLICT" });
        throw error;
      }
      const saved = await m.write(current.item, { membership: { ...current.item.membership,
        businessAccess: { version: 1, groupCodes: next, operationId: input.operationId }, lastTeamOperation: input.operationId } });
      await this.audit(request, input, "SUCCESS");
      return team.finish(lease, { employeeCode: target.person.code, changed: true, revision: saved.revision });
    }
    const person = target.person, retained = value => value === undefined ? { $exists: false } : value;
    await SERVICE.DefaultEnterpriseMembershipService.verifyAuthenticatedActor(request);
    SERVICE.DefaultEnterpriseMembershipService.permission(request, "profile.enterpriseAccess.assign");
    const command = { tenant: context.tenantCode, authData: request.authData,
      query: { _id: person._id, code: person.code, loginId: person.loginId, principalType: "human", active: true,
        password: person.password, userGroups: person.userGroups, authVersion: retained(person.authVersion),
        metadata: retained(person.metadata), enterpriseCode: retained(person.enterpriseCode),
        authenticationIdentity: retained(person.authenticationIdentity), registrationAssignmentCode: retained(person.registrationAssignmentCode),
        disabled: retained(person.disabled), registrationSuspended: retained(person.registrationSuspended) },
      model: { userGroups: next }, options: { returnModified: true, explain: false, snapshot: false } };
    // A last/default administrator's privileged groups remain byte-for-byte present.
    if (target.groupCodes.some(group => !context.groupAreas.has(group) && !next.includes(group))) this.fail();
    employeeWrites.set(command, this.digest([command.tenant, command.authData, command.query, command.options, command.model.userGroups]));
    let result;
    try { result = await SERVICE.DefaultEmployeeService.update(command); }
    finally { employeeWrites.delete(command); }
    if (!isConfirmedGeneratedRevisionUpdate(result) || result.result.acknowledged !== true ||
        [result.success, result.acknowledged].some(value => value !== undefined && value !== true)) this.fail();
    const checked = await this.rows("DefaultEmployeeService", request, context.tenantCode, { code: person.code, loginId: person.loginId });
    if (checked.length !== 1 || ["_id", "code", "loginId", "principalType", "active", "metadata", "enterpriseCode", "authenticationIdentity", "registrationAssignmentCode", "disabled", "registrationSuspended"].some(key =>
        this.digest(checked[0][key] ?? null) !== this.digest(person[key] ?? null)) || this.digest(checked[0].userGroups) !== this.digest(next) ||
        this.digest(checked[0].password ?? null) !== this.digest(person.password ?? null) || !Number.isSafeInteger(checked[0].authVersion) ||
        checked[0].authVersion <= Number(person.authVersion || 1)) this.fail();
    await this.audit(request, input, "SUCCESS");
    return { employeeCode: person.code, changed: true };
  },
};
