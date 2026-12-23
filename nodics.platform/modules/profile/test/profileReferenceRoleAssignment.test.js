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
 * @module profile/test/profileReferenceRoleAssignment
 * @description Verifies signed selection and exact tenant admission for reviewed Employee assignments.
 * @layer test
 * @owner profile
 * @override Extend the profile test fixtures and expectations when this owner contract changes.
 */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const owner = require("../src/service/identity/defaultProfileReferenceRoleAssignmentService");

const installer = "PROFILE_REFERENCE_ROLE_ASSIGNMENTS";
const roleCode = "REFERENCE_REVIEW_OPERATOR";
const groupCode = "referenceReviewOperatorUserGroup";
const denied = { code: "ERR_PROFILE_CREDENTIAL_OWNERSHIP" };
const permissions = ["commerce.dispute.review", "commerce.refund.execute", "import.sample.run"];
const operator = { code: "demo-admin", loginId: "admin@example.test", enterpriseCode: "DEMO",
  roleCodes: [roleCode], groupCodes: [groupCode] };

function fixture(t) {
  const previous = Object.fromEntries(["CLASSES", "CONFIG", "NODICS", "SERVICE"].map(key => [key, global[key]]));
  t.after(() => Object.assign(global, previous));
  const authorityTenant = "default";
  const tenant = "demo-tenant";
  const contribution = { installer, dataType: "init", owningDomain: "profile", selectionPolicy: "EXPLICIT",
    lifecycle: "REFERENCE", destinationRole: "PLATFORM", releaseCode: "reference:reviewAssignments", version: "0.0.1" };
  const authData = { tenant: authorityTenant, entCode: "default", loginId: "platform-admin@example.test",
    principalType: "human", tokenType: "access", authenticationMethod: "PASSWORD", authVersion: 3,
    userGroups: ["platformAdministratorUserGroup", "adminGroup", "userGroup"], permissions: ["*"] };
  const request = { tenant: authorityTenant, entCode: "default", authData, contribution,
    releaseRequest: { releaseCodes: [contribution.releaseCode], expectedReleases: { [contribution.releaseCode]: contribution.version } } };
  const payload = { contractVersion: 1, permissions: [...permissions],
    assignments: [{ tenantCode: tenant, ...structuredClone(operator) }] };
  const group = { code: groupCode, active: true, permissions: [...permissions], parentGroups: [] };
  const state = { claim: request, platform: true, ready: true, payload,
    enterprise: { code: operator.enterpriseCode, active: true, tenant: { code: tenant, active: true } },
    groups: { [authorityTenant]: structuredClone(group), [tenant]: structuredClone(group) },
    role: { code: roleCode, active: true, scopeType: "ENTERPRISE", delegable: true,
      groupCodes: [groupCode], assignmentPermissions: ["identity.migration.apply"] },
    reads: [], reviews: [], writes: [], audit: [] };
  global.CLASSES = { NodicsError: class extends Error { constructor(code) { super(code); this.code = code; } } };
  global.CONFIG = { get: key => ({ defaultTenant: authorityTenant, defaultEnterprise: "default",
    runtimeRole: { code: "PLATFORM", publication: "OPERATIONAL" } })[key] };
  global.NODICS = { getActiveModules: () => ["profile"] };
  global.SERVICE = {
    DefaultDataReleaseService: {
      readContributionPayload: async (selected, id, filename) => {
        assert.strictEqual(selected, request.contribution);
        assert.equal(id, installer);
        assert.equal(filename, "profileReferenceRoleAssignments.json");
        return structuredClone(state.payload);
      },
      isContributionExecution: (selected, id) => selected === state.claim && id === installer,
    },
    DefaultIdentityCatalogueGovernanceService: { authorize: async selected => {
      assert.strictEqual(selected.authData, authData);
      assert.equal(selected.tenant, authorityTenant);
      assert.equal(selected.authData.tenant, authorityTenant);
      if (!state.platform) throw new Error("Platform actor required");
      return true;
    } },
    DefaultSecuredRequestPipelineService: {
      getAuthorizationView: require("../../../../nodics.foundation/modules/nRouter/src/service/request/defaultSecuredRequestPipelineService").getAuthorizationView,
      getEffectiveUserGroupCodes: groups => groups,
      hasPlatformFullAccess: selected =>
        state.platform && selected.tenant === authorityTenant && selected.authData === authData,
      getGrantedPermissions: selected => selected.authData.permissions,
      isPermissionGranted: (permission, grants) => grants.includes("*") || grants.includes(permission),
    },
    DefaultIdentityCatalogueService: {
      tenant: () => authorityTenant,
      role: async code => code === roleCode ? structuredClone(state.role) : null,
      requirePermissions: async codes => {
        assert(codes.every(code => permissions.includes(code) || code === "identity.migration.apply"));
        return codes;
      },
    },
    DefaultEnterpriseManagementService: { retrieveEnterpriseForAccess: async code => {
      assert.equal(code, operator.enterpriseCode);
      return { enterprise: structuredClone(state.enterprise), tenantCode: state.enterprise.tenant.code };
    } },
    DefaultEnterpriseHandlerService: { isEnterpriseRuntimeReady: () => state.ready },
    DefaultAuthAuditService: { record: async event => {
      state.audit.push(event);
      return !state.failAudit;
    } },
    DefaultUserGroupService: { get: async read => {
      state.reads.push(read);
      assert.strictEqual(read.authData, authData);
      assert.equal(read.options.skipItemCache, true);
      const group = state.groups[read.tenant];
      const result = group ? [structuredClone(group)] : [];
      return { code: "SUC_SYS_00000", result, count: result.length };
    } },
    DefaultEmployeeService: {
      reviewReferenceGroups: async review => {
        assert.ok(owner.scopedAssignment(review));
        assert.ok(!owner.scopedAssignment({ ...review }));
        state.reviews.push(review);
        if (state.failReview === review.models[0].code) throw new Error("Employee review refused");
        if (state.revokeAfterReview) state.platform = false;
        return review.models.map(instruction => ({ instruction, next: instruction.groupCodes }));
      },
      addReferenceGroupsAll: async assignment => {
        assert.ok(owner.scopedAssignment(assignment));
        assert.ok(!owner.scopedAssignment({ ...assignment }));
        state.writes.push(assignment);
        if (state.failWrite) throw new Error("Employee update refused");
        return { result: assignment.models.map(({ code }) => ({ code })) };
      },
    },
  };
  return { request, state, tenant, authorityTenant };
}

test("preflight validates both group definitions without assigning the Employee", async t => {
  const { request, state, tenant, authorityTenant } = fixture(t);
  state.claim = undefined;
  assert.deepEqual(await owner.preflightContribution(request), { ready: true, result: { reviewed: 1 } });
  assert.deepEqual(new Set(state.reads.map(read => read.tenant)), new Set([authorityTenant, tenant]));
  assert.equal(state.reviews.length, 1);
  const [review] = state.reviews;
  assert.strictEqual(review.authData, request.authData);
  assert.equal(review.tenant, tenant);
  assert.deepEqual(review.models, [operator]);
  assert.ok(!owner.scopedAssignment(review));
  assert.deepEqual(state.writes, []);
  assert.deepEqual(state.audit, []);
});

test("claimed exact release retains the original signer and expires the scoped assignment", async t => {
  const { request, state, tenant } = fixture(t);
  assert.deepEqual(await owner.installContribution(request), { result: { reviewed: 1 } });
  assert.equal(state.writes.length, 1);
  const [assignment] = state.writes;
  assert.strictEqual(assignment.authData, request.authData);
  assert.equal(assignment.authData.tenant, "default");
  assert.equal(assignment.tenant, tenant);
  assert.deepEqual(assignment.models, [operator]);
  assert.ok(!assignment.httpRequest);
  assert.ok(!owner.scopedAssignment(assignment));
  assert.deepEqual(state.audit, ["REQUESTED", "SUCCESS"].map(outcome => ({
    eventType: "identity.reference_role.adoption", tenant: request.tenant, entCode: request.authData.entCode,
    principalId: request.authData.loginId, outcome, reasonCode: "REVIEWED_REFERENCE_RELEASE",
    source: { releaseCode: request.contribution.releaseCode, version: request.contribution.version,
      tenantCode: tenant, enterpriseCode: operator.enterpriseCode, code: operator.code },
  })));
});

test("refuses a later invalid Employee before assigning an earlier Employee", async t => {
  const { request, state, tenant } = fixture(t);
  const later = { tenantCode: tenant, ...operator, code: "other-admin", loginId: "other@example.test" };
  state.payload.assignments.push(later);
  state.failReview = later.code;
  await assert.rejects(owner.installContribution(request), /Employee review refused/);
  assert.deepEqual(state.reviews.map(review => review.models[0].code), [operator.code, later.code]);
  assert.deepEqual(state.writes, []);
});

test("fresh authorization is required after the complete Employee preflight", async t => {
  const { request, state } = fixture(t);
  state.revokeAfterReview = true;
  await assert.rejects(owner.installContribution(request), denied);
  assert.equal(state.reviews.length, 1);
  assert.deepEqual(state.writes, []);
});

test("expires the scoped assignment on an Employee owner refusal", async t => {
  const { request, state } = fixture(t);
  state.failWrite = true;
  await assert.rejects(owner.installContribution(request), /Employee update refused/);
  assert.equal(state.writes.length, 1);
  assert.ok(!owner.scopedAssignment(state.writes[0]));
  assert.deepEqual(state.audit.map(event => event.outcome), ["REQUESTED"]);
});

test("refuses the assignment when the required audit cannot be written", async t => {
  const { request, state } = fixture(t);
  state.failAudit = true;
  await assert.rejects(owner.installContribution(request), denied);
  assert.deepEqual(state.audit.map(event => event.outcome), ["REQUESTED"]);
  assert.deepEqual(state.writes, []);
});

const refusals = {
  "a copied or unclaimed release invocation": ({ request, state }) => {
    state.claim = { ...request };
    request.options = { contributionExecution: true };
  },
  "another caller tenant": ({ request, tenant }) => { request.tenant = tenant; },
  "the loss of Platform authority": ({ state }) => { state.platform = false; },
  "a changed selected release version": ({ request }) => {
    request.releaseRequest.expectedReleases[request.contribution.releaseCode] = "9.0.0";
  },
  "a stale target tenant": ({ state }) => { state.enterprise.tenant.code = "different-tenant"; },
  "a target that is not runtime-ready": ({ state }) => { state.ready = false; },
  "permissions added to the dedicated group": ({ state, tenant }) => {
    state.groups[tenant].permissions.push("commerce.payment.manage");
  },
  "inheritance added to the dedicated group": ({ state, tenant }) => {
    state.groups[tenant].parentGroups.push("adminGroup");
  },
  "permissions removed from the authority group": ({ state, authorityTenant }) => {
    state.groups[authorityTenant].permissions.pop();
  },
  "assignment to an administrative role": ({ state }) => { state.role.administrationClass = "ENTERPRISE_ADMIN"; },
  "an unreviewed group in the assignment": ({ state }) => { state.payload.assignments[0].groupCodes = ["adminGroup"]; },
};

for (const [reason, change] of Object.entries(refusals)) {
  test(`assignment refuses ${reason} before writing`, async t => {
    const values = fixture(t);
    change(values);
    await assert.rejects(owner.installContribution(values.request), denied);
    assert.deepEqual(values.state.writes, []);
  });
}
