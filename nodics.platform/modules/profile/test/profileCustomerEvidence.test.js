/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics. Copyright (c) 2026. Governed by the root LICENSE. */
"use strict";
/**
 * @module profile/test/profileCustomerEvidence
 * @description Isolated exact runtime/customer/placement/private-read admission, not JWT issuance or native
 *   acceptance.
 * @layer test
 * @owner profile
 * @override Extend the profile test fixtures and expectations when this owner contract changes.
 */
const test = require("node:test"), assert = require("node:assert/strict");
const service = require("../src/service/identity/defaultProfileCustomerEvidenceService");
const approvals = require("../src/service/identity/defaultRuntimeCallerApprovalService");
const scopes = require("../src/service/identity/defaultPrincipalScopeGovernanceService");
const controller = require("../src/controller/identity/defaultProfileCustomerEvidenceController");
const runtime = require("../../../../nodics.foundation/modules/nAuth/src/service/identity/defaultServiceTokenService");
const route = require("../src/router/routers").profile.references.customerEvidence;
function fixture(t) {
  const previous = Object.fromEntries(["SERVICE", "CONFIG", "NODICS", "CLASSES"].map(k => [k, global[k]]));
  t.after(() => { for (const [k, v] of Object.entries(previous)) if (v === undefined) delete global[k]; else global[k] = v; });
  const placement = { projectCode: "project", environmentCode: "local", serverCode: "waste", instanceCode: "instance" };
  const grant = { code: "customer-evidence-approved", scopeType: "RUNTIME_CUSTOMER_EVIDENCE",
    scopeCode: "business", permissionCode: "profile.customer.reference.read",
    tenantCode: "t", enterpriseCode: "default", principalType: "service", principalCode: "runtime",
    inheritanceMode: "DIRECT", status: "ACTIVE", active: true, effect: "ALLOW", runtimeScope: structuredClone(placement), revision: 1 };
  const config = {
    profileCustomerEvidence: { ...require("../config/properties").profileCustomerEvidence },
    runtimeRole: { code: "COHOST", publication: "OPERATIONAL" }, defaultTenant: "default",
  };
  const authData = { tokenType: "service", principalType: "service", serviceId: "runtime", tenant: "t", entCode: "default", groups: [], userGroups: [],
    permissions: ["profile.customer.reference.read"], modules: ["profile"], runtimeInstanceId: "instance",
    runtimeScope: { ...placement, assignmentCode: runtime.runtimeDeploymentGrantCode(placement.environmentCode, placement.serverCode) } };
  const rows = { DefaultPrincipalScopeAssignmentService: [grant], DefaultEnterpriseService: [{ _id: "enterprise-row", code: "business", tenant: "t", active: true, revision: 1 }],
    DefaultTenantService: [{ _id: "tenant-row", code: "t", active: true, revision: 1 }],
    DefaultCustomerService: [{ code: "customer", loginId: "login", active: true, password: "private", metadata: { private: true } }] };
  const state = { reads: 0, names: [], private: true, drift: false, badCount: false };
  global.CONFIG = { get: k => config[k] }; global.NODICS = { isModuleActive: name => name === "profile", getSelectedEnvironmentName: () => "local" };
  global.CLASSES = { NodicsError: class extends Error {} };
  global.SERVICE = { DefaultModuleService: require("../../../../nodics.foundation/modules/nService/src/service/module/defaultModuleService.js"), DefaultServiceTokenService: runtime, DefaultProfileCustomerEvidenceService: service,
    DefaultLoggerService: { hasPrivateCaptureProtection: () => state.private, runSensitiveOperation: (_, run) => run() }, DefaultIdentityGovernanceService: { getSystemAuthData: () => ({ owner: true }) },
    DefaultRuntimeCallerApprovalService: approvals, DefaultPrincipalScopeGovernanceService: scopes,
    DefaultEnterpriseManagementService: require("../src/service/enterprise/defaultEnterpriseManagementService"),
    DefaultEnterpriseRegistrationService: require("../src/service/enterprise/defaultEnterpriseRegistrationService"),
    DefaultEnterpriseMembershipService: require("../src/service/enterprise/defaultEnterpriseMembershipService"),
    DefaultEnterpriseTeamAdministrationService: require("../src/service/enterprise/defaultEnterpriseTeamAdministrationService"),
    DefaultTenantProvisioningGuardService: require("../src/service/enterprise/defaultTenantProvisioningGuardService"),
    DefaultEnterpriseTenantProvisioningService: require("../src/service/enterprise/defaultEnterpriseTenantProvisioningService") };
  for (const name of Object.keys(rows)) SERVICE[name] = { get: async r => {
    state.reads++; state.names.push(name);
    assert.deepEqual(r.authData, { owner: true }); assert.equal(r.options.skipItemCache, true);
    assert.equal(r.searchOptions.pageSize, 2); assert.equal(r.tenant, name === "DefaultCustomerService" ? "t" : "default");
    if (name === "DefaultPrincipalScopeAssignmentService") {
      const matches = rows[name].filter(row => Object.entries(r.query).every(([key, value]) =>
        key.split(".").reduce((entry, part) => entry?.[part], row) === value));
      return { code: "SUC_FIND_00000", result: structuredClone(matches), count: matches.length };
    }
    if (state.drift && name === "DefaultCustomerService") config.profileCustomerEvidence.enabled = false;
    return { code: "SUC_FIND_00000", result: structuredClone(rows[name]), ...(state.badCount ? { count: 9 } : {}) };
  }, save: () => assert.fail("Read evidence cannot write") };
  const request = { tenant: "t", authData, payload: { contractVersion: 1, enterpriseCode: "business", identifier: "login" } };
  return { config, authData, grant, rows, state, request };
}
test("exact approved groupless default-enterprise deployment receives only canonical customer code/login and unchanged claims", async t => {
  const f = fixture(t), original = structuredClone(f.authData), customer = structuredClone(f.rows.DefaultCustomerService[0]);
  assert.equal(Object.hasOwn(customer, "tenant"), false);
  Object.assign(f.request, { enterpriseCode: "default", entCode: "default", httpRequest: { headers: { "x-enterprise-code": "default" } } });
  assert.deepEqual(await service.read(f.request), { contractVersion: 1, tenant: "t", enterpriseCode: "business", customer: { code: "customer", loginId: "login", active: true } });
  assert.deepEqual(f.authData, original); f.request.payload.identifier = "customer";
  assert.equal((await service.read(f.request)).customer.code, "customer");
  assert.deepEqual(f.rows.DefaultCustomerService[0], customer);
});
test("an explicit matching customer tenant is compatible but contradictory tenant values refuse", async t => {
  const f = fixture(t);
  f.rows.DefaultCustomerService[0].tenant = "t";
  assert.equal((await service.read(f.request)).tenant, "t");
  for (const tenant of ["foreign", null, "", { code: "t" }]) {
    f.rows.DefaultCustomerService[0].tenant = tenant;
    await assert.rejects(service.read(f.request), { message: "Exact authorized Profile customer evidence is unavailable" });
  }
});
test("each original generated read partition is pinned across its await", async t => {
  for (const stage of [1, 2, 3, 4, 5, 6, 7]) await t.test(`read ${stage}`, async t => {
    const f = fixture(t);
    // Keep legacy matching tenant so partition drift cannot be masked by the absence regression.
    f.rows.DefaultCustomerService[0].tenant = "t";
    for (const name of Object.keys(f.rows)) {
      const get = SERVICE[name].get;
      SERVICE[name].get = async r => {
        const value = await get(r);
        if (f.state.reads === stage) r.tenant = "foreign";
        return value;
      };
    }
    await assert.rejects(service.read(f.request), { message: "Exact authorized Profile customer evidence is unavailable" });
    assert.equal(f.state.reads, stage);
  });
});
test("original partition, claims, selectors, placement and capture drift across a customer await refuse", async t => {
  const mutations = {
    partition: f => { f.request.tenant = "foreign"; },
    claims: f => { f.authData.tenant = "foreign"; },
    selector: f => { f.request.payload.identifier = "other"; },
    placement: f => { f.rows.DefaultEnterpriseService[0].revision++; },
    enterpriseReplaced: f => { f.rows.DefaultEnterpriseService[0]._id = "other"; },
    tenantReplaced: f => { f.rows.DefaultTenantService[0]._id = "other"; },
    tenantRevision: f => { f.rows.DefaultTenantService[0].revision++; },
    capture: f => { f.state.private = false; },
    tenantAlias: f => { f.request.tenantCode = "foreign"; },
    query: f => { f.request.query = { code: "foreign" }; },
    approvalRevoked: f => { f.grant.status = "INACTIVE"; },
    approvalReplaced: f => { f.grant.revision++; },
  };
  for (const [name, mutate] of Object.entries(mutations)) await t.test(name, async t => {
    const f = fixture(t), get = SERVICE.DefaultCustomerService.get;
    f.rows.DefaultCustomerService[0].tenant = "t";
    SERVICE.DefaultCustomerService.get = async r => { const value = await get(r); mutate(f); return value; };
    await assert.rejects(service.read(f.request), { message: "Exact authorized Profile customer evidence is unavailable" });
  });
});
test("transport aliases must match the original principal, never the separately allowlisted business body selector", async t => {
  const f = fixture(t);
  for (const alias of [{ enterpriseCode: "business" }, { entCode: "business" },
    { httpRequest: { headers: { "x-enterprise-code": "business" } } },
    { httpRequest: { headers: { "x-enterprise-code": "other" } } }]) {
    await assert.rejects(service.read({ ...f.request, ...alias })); assert.equal(f.state.reads, 0);
  }
  const get = SERVICE.DefaultCustomerService.get;
  SERVICE.DefaultCustomerService.get = async r => { const value = await get(r); f.request.enterpriseCode = "business"; return value; };
  await assert.rejects(service.read(f.request));
});
test("permission and private capture guard all reads, and exact data approval guards business reads", async t => {
  const changes = {
    disabled: f => { f.config.profileCustomerEvidence.enabled = false; },
    capture: f => { f.state.private = false; },
    permission: f => { f.authData.permissions = []; },
    missing: f => { f.rows.DefaultPrincipalScopeAssignmentService = []; },
    duplicate: f => { f.rows.DefaultPrincipalScopeAssignmentService.push(structuredClone(f.grant)); },
    denied: f => { f.grant.effect = "DENY"; },
    expired: f => { f.grant.effectiveTo = "2000-01-01T00:00:00Z"; },
    wrongTenant: f => { f.grant.tenantCode = "other"; },
    wrongPrincipalEnterprise: f => { f.grant.enterpriseCode = "other"; },
    wrongBusiness: f => { f.grant.scopeCode = "other"; },
    otherRuntime: f => { f.grant.runtimeScope.serverCode = "other"; },
    otherInstance: f => { f.grant.runtimeScope.instanceCode = "other"; },
    wrongAssignment: f => { f.authData.runtimeScope.assignmentCode = "other"; },
    legacy: f => { f.config.profileCustomerEvidence.callers = [f.grant]; f.rows.DefaultPrincipalScopeAssignmentService = []; },
  };
  for (const [name, mutate] of Object.entries(changes)) await t.test(name, async t => {
    const f = fixture(t); mutate(f);
    await assert.rejects(service.read(f.request), { message: "Exact authorized Profile customer evidence is unavailable" });
    assert(f.state.names.every(name => name === "DefaultPrincipalScopeAssignmentService"));
    if (["disabled", "capture", "permission", "wrongAssignment"].includes(name)) assert.equal(f.state.reads, 0);
  });
});
test("query operators, unknown fields and conflicting scope cannot select identities or tenant persistence", async t => {
  const f = fixture(t);
  for (const extra of [{ identifier: { $ne: null } }, { query: {} }, { tenant: "foreign" }, { enterpriseCode: "other" }])
    await assert.rejects(service.read({ ...f.request, payload: { ...f.request.payload, ...extra } }));
  await assert.rejects(service.read({ ...f.request, tenant: "foreign" }));
  assert(f.state.names.every(name => name === "DefaultPrincipalScopeAssignmentService"));
});
test("placement requires stable owner identities and the signed tenant before any Customer read", async t => {
  const f = fixture(t);
  for (const name of ["DefaultEnterpriseService", "DefaultTenantService"]) {
    const row = f.rows[name][0], id = row._id;
    delete row._id;
    await assert.rejects(service.read(f.request));
    row._id = id;
  }
  f.rows.DefaultEnterpriseService[0].tenant = "other";
  f.rows.DefaultTenantService[0].code = "other";
  await assert.rejects(service.read(f.request));
  assert(!f.state.names.includes("DefaultCustomerService"));
});
test("foreign placement, inactive/ambiguous customer and read truncation never disclose a customer", async t => {
  const f = fixture(t);
  const cases = [["DefaultEnterpriseService", { tenant: "foreign" }], ["DefaultTenantService", { active: false }],
    ["DefaultCustomerService", { tenant: "foreign" }], ["DefaultCustomerService", { active: false }], ["DefaultCustomerService", { code: "other", loginId: "other" }]];
  for (const [name, patch] of cases) { const original = structuredClone(f.rows[name]); Object.assign(f.rows[name][0], patch);
    await assert.rejects(service.read(f.request)); f.rows[name] = original; }
  f.rows.DefaultCustomerService.push(structuredClone(f.rows.DefaultCustomerService[0])); await assert.rejects(service.read(f.request));
  f.rows.DefaultCustomerService.pop(); f.state.badCount = true; await assert.rejects(service.read(f.request));
});
test("mid-read policy revocation and provider failures refuse without private diagnostics", async t => {
  const f = fixture(t);
  f.state.drift = true; await assert.rejects(service.read(f.request));
  f.state.drift = false; f.config.profileCustomerEvidence.enabled = true;
  SERVICE.DefaultCustomerService.get = async () => { throw Error("Bearer private credential"); };
  await assert.rejects(service.read(f.request), error => !/Bearer|credential/.test(error.message));
});
test("actual route/controller preserve private original request and noncacheable service-only contract", async t => {
  const f = fixture(t), headers = [];
  assert.equal(route.key, "/internal/customer-evidence"); assert.deepEqual(route.authTokenTypes, ["service"]);
  assert.equal(route.permission, "profile.customer.reference.read"); assert.equal(route.requestPrivacy.sensitive, true);
  const result = await controller.read({ ...f.request, httpRequest: { body: f.request.payload }, httpResponse: { setHeader: (...v) => headers.push(v) } });
  assert.equal(result.data.customer.code, "customer"); assert.deepEqual(headers, [["Cache-Control", "no-store"]]);
});


test("local ownership and explicit publication override physical role labels without bypassing admission", async t => {
  const f = fixture(t);
  SERVICE.DefaultRouterService = { getModuleServerConfig: () => ({ getOptions: () => ({ remoteOnly: true }) }) };
  await assert.rejects(service.read(f.request));
  assert.equal(f.state.reads, 0);
  SERVICE.DefaultRouterService = { getModuleServerConfig: () => ({ getOptions: () => ({ remoteOnly: false }) }) };
  for (const publication of [undefined, "STAGED", "ONLINE"]) {
    f.config.runtimeRole.publication = publication;
    await assert.rejects(service.read(f.request));
  }
  f.config.runtimeRole = { code: "UNRELATED_PHYSICAL_NAME", publication: "OPERATIONAL" };
  await service.read(f.request);
});


test("Profile customer evidence refuses ownership loss while a generated read is outstanding", async t => {
  const f = fixture(t), read = SERVICE.DefaultCustomerService.get;
  let remoteOnly = false;
  SERVICE.DefaultRouterService = { getModuleServerConfig: () => ({ getOptions: () => ({ remoteOnly }) }) };
  SERVICE.DefaultCustomerService.get = async input => { const result = await read(input); remoteOnly = true; return result; };
  await assert.rejects(service.read(f.request));
});

test("placement approval cannot authorize private evidence, and a new private approval still requires capture", async t => {
  const f = fixture(t);
  const placement = { ...f.grant, scopeType: "RUNTIME_ENTERPRISE_RESOLUTION", permissionCode: "profile.enterprise.search", code: "enterprise-lookup-approved" };
  f.authData.permissions.push("profile.enterprise.search");
  f.rows.DefaultPrincipalScopeAssignmentService = [placement];
  const config = structuredClone(f.config);
  await assert.rejects(service.read(f.request));
  assert.deepEqual(f.state.names, ["DefaultPrincipalScopeAssignmentService"]);

  f.rows.DefaultPrincipalScopeAssignmentService.push(f.grant);
  f.state.private = false;
  await assert.rejects(service.read(f.request));
  assert.equal(f.state.reads, 1);

  f.state.private = true;
  assert.equal((await service.read(f.request)).customer.code, "customer");
  f.grant.status = "INACTIVE";
  await assert.rejects(service.read(f.request));
  assert.deepEqual(f.config, config);
});

test("truncated or changed approval reads refuse before private business reads", async t => {
  for (const kind of ["count", "partition", "capture"]) await t.test(kind, async t => {
    const f = fixture(t), owner = SERVICE.DefaultPrincipalScopeAssignmentService;
    const get = owner.get;
    owner.get = async request => {
      const result = await get(request);
      if (kind === "count") result.count = 2;
      if (kind === "partition") request.tenant = "other";
      if (kind === "capture") f.state.private = false;
      return result;
    };
    await assert.rejects(service.read(f.request), { message: "Exact authorized Profile customer evidence is unavailable" });
    assert.deepEqual(f.state.names, ["DefaultPrincipalScopeAssignmentService"]);
  });
});

test("customer evidence pins the configured authority partition and requires acknowledged scoped reads", async t => {
  await t.test("missing authority", async t => {
    const f = fixture(t); delete f.config.defaultTenant;
    await assert.rejects(service.read(f.request), /Exact authorized Profile customer evidence/);
    assert.equal(f.state.reads, 0);
  });
  await t.test("authority changes during customer read", async t => {
    const f = fixture(t), get = SERVICE.DefaultCustomerService.get;
    SERVICE.DefaultCustomerService.get = async request => {
      const result = await get(request); f.config.defaultTenant = "another"; return result;
    };
    await assert.rejects(service.read(f.request), /Exact authorized Profile customer evidence/);
  });
  for (const name of ["DefaultPrincipalScopeAssignmentService", "DefaultEnterpriseService", "DefaultTenantService", "DefaultCustomerService"]) {
    await t.test(name + " explicitly declines its returned row", async t => {
      const f = fixture(t), get = SERVICE[name].get;
      SERVICE[name].get = async request => ({ ...await get(request), acknowledged: false });
      await assert.rejects(service.read(f.request), /Exact authorized Profile customer evidence/);
    });
  }
});
