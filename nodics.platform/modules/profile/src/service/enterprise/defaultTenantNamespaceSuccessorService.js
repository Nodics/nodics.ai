/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/*
    Nodics - Enterprise Micro-Services Management Framework
    Copyright (c) 2026 Nodics. Governed by the root LICENSE.
 */
/**
 * @module profile/service/enterprise/DefaultTenantNamespaceSuccessorService
 * @description Reviews a package owner's declared succession against the original Tenant, exact hardware-independent database identity and current deployment approvals.
 * @owner profile
 * @layer service
 * @override Preserve signed human review, immutable predecessor history and fresh runtime grant admission.
 */
const { createHash } = require("node:crypto");
const { isDeepStrictEqual } = require("node:util");
const codePattern = /^[A-Za-z][A-Za-z0-9_.-]{0,127}$/;
const hashPattern = /^[a-f0-9]{64}$/;
const admittedRequests = new WeakSet();
module.exports = {
  /** Hashes the canonical owner decision without changing field order within arrays. */
  digest: function (value) {
    return createHash("sha256").update(JSON.stringify(value, (_, item) =>
      item && Object.getPrototypeOf(item) === Object.prototype ?
        Object.fromEntries(Object.keys(item).sort().map(key => [key, item[key]])) : item)).digest("hex");
  },
  /** Refuses an unqualified owner transition. */
  fail: function () { throw new CLASSES.NodicsError("ERR_PROFILE_TENANT_PROVISIONING_HELD"); },
  /** Checks bounded and unique module codes. */
  codes: function (list) {
    if (!Array.isArray(list) || list.length > 512 || list.some(name => !codePattern.test(name)) ||
        new Set(list).size !== list.length) this.fail();
    return list;
  },
  /** Resolves the effective receipt solely from the protected owner's immutable pin and append-only history. */
  effective: function (tenant, scopeKey) {
    const history = tenant.properties.enterpriseProvisioning.namespaceSuccessors?.[scopeKey];
    const original = tenant.properties.enterpriseProvisioning.deploymentScopes?.[scopeKey];
    const first = tenant.properties.database?.tenantNamespaceBindings?.[scopeKey];
    if (!first || !original) this.fail();
    let binding = first, modules = original.modules;
    if (history !== undefined && (!Array.isArray(history) || history.length === 0 || history.length > 16)) this.fail();
    for (const record of history || []) {
      const { decision } = record;
      if (!decision || decision.version !== 1 || record.digest !== this.digest(decision) ||
          decision.tenantCode !== tenant.code || decision.enterpriseCode !== tenant.properties.enterpriseProvisioning.enterpriseCode ||
          decision.scopeKey !== scopeKey || decision.before !== this.digest({binding, modules}) ||
          !isDeepStrictEqual(decision.candidate.binding.scope, original.scope) ||
          decision.candidate.scopeKey !== scopeKey || !hashPattern.test(record.digest) ||
          !record.actor || !record.adoptedAt || !Array.isArray(decision.modules)) this.fail();
      SERVICE.DefaultDatabaseConfigurationService.validateTenantNamespaceBindingSuccessor(
        {scopeKey, binding}, decision.candidate, {tenantCode: tenant.code, ...original.scope}, decision.changes);
      binding = decision.candidate.binding;
      modules = this.codes(decision.modules);
    }
    return {binding, modules, history: history || []};
  },
  /** Reconstructs the migration from the discovered owning group and its physically declared active children. */
  lineage: function (groupName, serverCode) {
    const topology = SERVICE.DefaultDeploymentModuleOwnershipService.runtimeTopology();
    const peers = topology.filter(p => p.projectCode === NODICS.getEnvironmentName() &&
      p.environmentCode === NODICS.getSelectedEnvironmentName() && p.serverCode === serverCode);
    if (peers.length !== 1) this.fail();
    const peer = peers[0], local = new Set(peer.modules.filter(n => !peer.remoteModules.includes(n)));
    const group = SERVICE.DefaultDeploymentModuleOwnershipService.runtimeGroupDeclaration(peer, groupName, "namespaceOwnerSuccession");
    const definition = group?.value;
    if (!local.has(groupName) || definition?.version !== 1 ||
        !codePattern.test(definition.previousGroup) || local.has(definition.previousGroup)) this.fail();
    const children = this.codes(group.members);
    const {renames, retirements} = definition;
    if (!Array.isArray(renames) || !renames.length || renames.length > children.length ||
        renames.some(pair => !codePattern.test(pair.from) || !children.includes(pair.to) || local.has(pair.from)) ||
        this.codes(retirements).some(name => local.has(name))) this.fail();
    const previous = this.codes([definition.previousGroup, ...renames.map(pair => pair.from)]);
    const next = this.codes([groupName, ...children]);
    if (next.some(name => previous.includes(name))) this.fail();
    return {peer, previous, next, changes: {renames, retirements}};
  },
  /** Checks both grants through their canonical owner; these scoped subjects identify owner records and confer no credentials. */
  approvals: async function (tenant, enterpriseCode, scope, modules) {
    const defaultTenant = CONFIG.get("defaultTenant"), defaultAuth = CONFIG.get("defaultAuthDetail", defaultTenant);
    const authorization = SERVICE.DefaultRuntimeAuthorizationService;
    const permission = CONFIG.get("profile")?.tenantProvisioning?.permission;
    if (!permission || !defaultAuth?.entCode || tenant === defaultTenant) this.fail();
    const subjects = [[defaultTenant, defaultAuth.entCode], [tenant, enterpriseCode]];
    const proofs = [];
    for (const [tenantCode, entCode] of subjects) {
      const result = await authorization.approvedDeploymentRecord({tenant: tenantCode, entCode, serviceId: "apiAdmin"},
        scope, modules, permission);
      if (!result?._id || !result.code) this.fail();
      proofs.push({tenantCode, enterpriseCode: entCode, assignmentCode: result.code, evidence: this.digest({
        record: String(result._id), code: result.code, scopeType: result.scopeType, scopeCode: result.scopeCode,
        tenant: result.tenantCode, enterprise: result.enterpriseCode, principal: result.principalCode, type: result.principalType,
        active: result.active, status: result.status, effect: result.effect, runtimeScope: result.runtimeScope,
        effectiveFrom: result.effectiveFrom, effectiveTo: result.effectiveTo, updated: result.updated, modified: result.modified,
        revision: result.revision
      })});
    }
    return proofs;
  },
  /** Reloads a password-authenticated platform administrator and the original, exact active Enterprise relation. */
  admitted: async function (request, tenantCode) {
    const auth = request.authData || {}, tenant = CONFIG.get("defaultTenant"), owner = SERVICE.DefaultEnterpriseTenantProvisioningService;
    if (!admittedRequests.has(request) || !auth.loginId || auth.tenant !== tenant || request.tenant !== tenant || tenantCode === tenant ||
        auth.principalType !== "human" || auth.authenticationMethod !== "PASSWORD" || auth.isSystem ||
        auth.sessionContext !== undefined || auth.runtimeScope !== undefined || auth.externalIdentityLinkCode !== undefined ||
        !Number.isSafeInteger(auth.authVersion) || auth.authVersion < 1 ||
        auth.entCode !== CONFIG.get("defaultEnterprise") || !SERVICE.DefaultEnterpriseManagementService.isPlatformAdministrator(auth) ||
        CONFIG.get("profile")?.tenantProvisioning?.enabled !== true) this.fail();
    const membership = SERVICE.DefaultEnterpriseMembershipService;
    membership.permission(request, "identity.migration.apply");
    const tenants = await owner.rows("DefaultTenantService", {code: tenantCode});
    const target = tenants[0], provenance = target?.properties?.enterpriseProvisioning;
    if (tenants.length !== 1 || !target._id || target.code !== tenantCode || target.active !== true || provenance?.version !== 1 ||
        ![provenance.setupRequestKey, provenance.setupRequestHash].every(v => hashPattern.test(v))) this.fail();
    const enterprises = await owner.rows("DefaultEnterpriseService", {code: provenance.enterpriseCode});
    const enterprise = enterprises[0];
    if (enterprises.length !== 1 || enterprise.code !== provenance.enterpriseCode || enterprise.active !== true || (enterprise.tenant?.code || enterprise.tenant) !== tenantCode ||
        enterprise.setupRequestKey !== provenance.setupRequestKey || enterprise.setupRequestHash !== provenance.setupRequestHash) this.fail();
    const actor = await this.verifiedOperator(request, enterprise.code);
    return {target, enterprise, actor};
  },
  /** Recheck the current employee and existing migration duty after remote grant reads. */
  verifiedOperator: async function (request, enterpriseCode) {
    if (!admittedRequests.has(request)) this.fail();
    const auth = request.authData;
    const actor = await SERVICE.DefaultEnterpriseMembershipService.verifyEnterpriseOperator(request, enterpriseCode, "identity.migration.apply");
    if (actor.person?.active !== true || actor.person.disabled === true || actor.person.registrationSuspended === true ||
        actor.person.loginId !== auth.loginId || actor.person.principalType !== "human" || actor.person.authenticationIdentity) this.fail();
    if (!SERVICE.DefaultEnterpriseManagementService.isPlatformAdministrator(auth)) this.fail();
    return {loginId: auth.loginId, tenantCode: auth.tenant, enterpriseCode: auth.entCode};
  },
  /** Prepares a complete owner-derived target. A reviewed digest is bound to the exact grant versions, owner and both physical descriptors. */
  prepare: async function (request, adopt) {
    const body = request.body || {}, tenantCode = request.params?.tenantCode;
    const keys = (adopt ? ["expectedReview", "serverCode", "successorGroup"] : ["serverCode", "successorGroup"]);
    if (!isDeepStrictEqual(Object.keys(body).sort(), keys) || !codePattern.test(body.serverCode) ||
        !codePattern.test(body.successorGroup) || typeof tenantCode !== "string" || tenantCode.length > 256 ||
        (adopt && !hashPattern.test(body.expectedReview))) this.fail();
    const {target, enterprise, actor} = await this.admitted(request, tenantCode);
    const {peer, previous, next, changes} = this.lineage(body.successorGroup, body.serverCode);
    const scope = {projectCode: peer.projectCode, environmentCode: peer.environmentCode, serverCode: peer.serverCode};
    const scopeKey = "deployment_" + createHash("sha256").update(JSON.stringify([scope.projectCode, scope.environmentCode, scope.serverCode])).digest("hex");
    const original = target.properties.enterpriseProvisioning.deploymentScopes?.[scopeKey];
    if (!original || !isDeepStrictEqual(original.scope, scope) || !codePattern.test(peer.instanceCode)) this.fail();
    const database = SERVICE.DefaultDatabaseConfigurationService;
    const candidate = await database.projectTenantNamespaceBinding({
      projectRoot: SERVICE.DefaultMandatoryIdentityBootstrapService.getProjectRoot(), environmentCode: scope.environmentCode,
      serverCode: scope.serverCode, tenantCode, tenantDatabase: target.properties.database
    });
    if (candidate.scopeKey !== scopeKey) this.fail();
    const effective = this.effective(target, scopeKey);
    const latest = effective.history.at(-1);
    const grantScope = {...scope, instanceCode: peer.instanceCode};
    const originalCeiling = effective.modules;
    const proofNames = [...new Set([CONFIG.get("profileModuleName") || "profile", ...next, ...Object.keys(candidate.binding.modules).filter(name => name !== "default")])];
    const grants = await this.approvals(tenantCode, enterprise.code, grantScope, proofNames);
    if (!isDeepStrictEqual(actor, await this.verifiedOperator(request, enterprise.code))) this.fail();
    if (latest && latest.decision.group === body.successorGroup && isDeepStrictEqual(latest.decision.candidate,candidate)) {
      if (!isDeepStrictEqual(latest.decision.grants, grants) || !isDeepStrictEqual(latest.decision.changes, changes) ||
          !isDeepStrictEqual(latest.decision.replaced, previous) || !isDeepStrictEqual(latest.decision.replacements, next) ||
          latest.decision.instanceCode !== peer.instanceCode) this.fail();
      return {target, actor, effective, digest: latest.digest, decision: latest.decision, current: true};
    }
    if (effective.history.length >= 16 || previous.some(name => !originalCeiling.includes(name)) ||
        next.some(name => originalCeiling.includes(name))) this.fail();
    const modules = this.codes([...originalCeiling.filter(name => !previous.includes(name)), ...next].sort());
    if (proofNames.some(name => !modules.includes(name))) this.fail();
    database.validateTenantNamespaceBindingSuccessor({scopeKey, binding: effective.binding}, candidate, {tenantCode, ...scope}, changes);
    const decision = {version: 1, tenantCode, enterpriseCode: enterprise.code, scopeKey, instanceCode: peer.instanceCode,
      before: this.digest({binding: effective.binding, modules: originalCeiling}), candidate, changes, group: body.successorGroup,
      replaced: previous, replacements: next, modules, grants};
    return {target, actor, effective, digest: this.digest(decision), decision, current: false};
  },
  /** Returns bounded evidence for signed operator confirmation. No database credentials or raw namespace properties leave Profile. */
  summary: function (review) {
    const {decision} = review;
    return {tenantCode: decision.tenantCode, enterpriseCode: decision.enterpriseCode, scope: decision.candidate.binding.scope,
      instanceCode: decision.instanceCode, group: decision.group, predecessor: decision.before, candidate: this.digest(decision.candidate),
      changes: decision.changes, replaced: decision.replaced, replacements: decision.replacements, grants: decision.grants,
      review: review.digest, adopted: review.current};
  },
  /** Reviews or conditionally appends the confirmed receipt and acknowledges only fresh identical protected readback. */
  execute: async function (transportRequest, adopt) {
    SERVICE.DefaultLoggerService.assertSensitiveRequest(transportRequest);
    const transport = transportRequest.httpRequest || transportRequest;
    const authorization = transport.headers?.authorization || transport.headers?.Authorization;
    if (typeof authorization !== "string" || !/^Bearer [^\s]+$/.test(authorization) || typeof adopt !== "boolean") this.fail();
    const verified = await SERVICE.DefaultAuthorizationProviderService.authorizeToken({authToken: authorization.slice(7)});
    if (!/^SUC_/.test(verified?.code || "") || verified.result?.tokenType !== "access" ||
        verified.result.tenant !== transportRequest.tenant) this.fail();
    const request = {tenant: transportRequest.tenant, authData: verified.result,
      body: structuredClone(transport.body || {}), params: structuredClone(transport.params || {})};
    admittedRequests.add(request);
    try { return await this.executeAdmitted(request, adopt); } finally { admittedRequests.delete(request); }
  },
  /** Performs a single conditional append inside the signed request lifetime. */
  executeAdmitted: async function (request, adopt) {
    if (!admittedRequests.has(request)) this.fail();
    const review = await this.prepare(request, adopt);
    if (!adopt) return this.summary(review);
    if (review.digest !== request.body.expectedReview) this.fail();
    if (review.current) return this.summary(review);
    const {target, decision} = review;
    const properties = structuredClone(target.properties);
    const provenance = properties.enterpriseProvisioning;
    provenance.namespaceSuccessors ||= {};
    provenance.namespaceSuccessors[decision.scopeKey] = [...review.effective.history,
      {decision, digest: review.digest, actor: review.actor, adoptedAt: new Date().toISOString()}];
    try {
      await SERVICE.DefaultTenantProvisioningGuardService.invoke("update", {tenant: CONFIG.get("defaultTenant"),
        authData: SERVICE.DefaultIdentityGovernanceService.getSystemAuthData(),
        query: {_id: target._id, code: target.code, active: true, properties: target.properties},
        model: {properties}, options: {recursive: false, skipItemCache: true, upsert: false}});
    } catch { /* Only identical protected readback can acknowledge an uncertain response. */ }
    const observed = await this.prepare(request, adopt);
    if (!observed.current || observed.digest !== review.digest) this.fail();
    return this.summary(observed);
  }
};
