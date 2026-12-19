/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";

/**
 * @module profile/test/enterpriseAccessAssignmentSafety
 * @description Exercises assignment identity and registered-state guards through the real Profile service
 *   with isolated generated-service fixtures. These are not live persistence, concurrent provisioning or
 *   complete registration tests.
 * @layer test
 * @owner profile
 * @override Extend the profile test fixtures and expectations when this owner contract changes.
 */
const assert = require("node:assert/strict");
const test = require("node:test");
const service = require("../src/service/enterprise/defaultEnterpriseManagementService");
const enterprise = require("../src/service/enterprise/defaultEnterpriseService");
const consent = require("../src/service/enterprise/defaultEnterpriseAdministrationConsentService");
const registration = require("../src/service/enterprise/defaultEnterpriseRegistrationService");

let rows;
let reads;
let writes;
let readFailure;
let malformedRead;
const future = "2099-01-01T00:00:00.000Z";
const past = "2000-01-01T00:00:00.000Z";

/** Builds an authorised fixture without enrolling an actual employee. */
function request(
  email = "alex.smith@example.test",
  enterpriseCode = "EXAMPLE_A",
) {
  return {
    authData: {
      tokenType: "access",
      principalType: "human",
      loginId: "test-admin",
      entCode: enterpriseCode,
      userGroups: ["adminGroup"],
    },
    params: { enterpriseCode },
    body: {
      email,
      roleCode: "OPERATOR",
      idempotencyKey: "assignment-fixture-001",
    },
  };
}

/** Supplies one stored association with an intentionally legacy identifier. */
function assignment(overrides = {}) {
  return {
    code: "enterpriseAccess_EXAMPLE_A_alex_smith_example_test",
    email: "alex.smith@example.test",
    normalizedEmail: "alex.smith@example.test",
    enterpriseCode: "EXAMPLE_A",
    tenantCode: "test-tenant",
    roleCode: "OPERATOR",
    groupCodes: ["axisViewerUserGroup"],
    scopeType: "ENTERPRISE",
    scopeCode: "EXAMPLE_A",
    status: "PENDING",
    expiresAt: future,
    active: true,
    ...overrides,
  };
}

/** Implements exact filters before bounded paging, as required of owner reads. */
function matching(requestValue) {
  return rows
    .filter((row) =>
      Object.entries(requestValue.query).every(
        ([key, value]) => row[key] === value,
      ),
    )
    .slice((requestValue.searchOptions.pageNumber - 1) * requestValue.searchOptions.pageSize,
      requestValue.searchOptions.pageNumber * requestValue.searchOptions.pageSize);
}

test.beforeEach(() => {
  rows = [];
  reads = [];
  writes = [];
  readFailure = false;
  malformedRead = false;
  global.CONFIG = {
    get: (key) => {
      if (key === "defaultTenant") return "profile-authority";
      if (key === "defaultEnterprise") return "platform-owner";
      if (key === "enterpriseManagement")
        return {
          accessAssignments: {
            defaultExpiryDays: 14,
            activeStatuses: ["PENDING", "ACTIVE"],
            roles: {
              OPERATOR: {
                groupCodes: ["axisViewerUserGroup"],
                scopeType: "ENTERPRISE",
              },
            },
          },
        };
      return undefined;
    },
  };
  global.CLASSES = {
    NodicsError: class extends Error {
      constructor(code, message) {
        super(message);
        this.code = code;
      }
    },
  };
  global.SERVICE = {
    DefaultIdentityCatalogueService: require("./helpers/identityCatalogueFixture").catalogue(() => CONFIG.get("enterpriseManagement")?.accessAssignments?.roles),
    DefaultEnterpriseManagementService: { ...service },
    DefaultEnterpriseAdministrationConsentService: { ...consent },
    DefaultEnterpriseRegistrationService: { ...registration },
    DefaultIdentityGovernanceService: {
      getSystemAuthData: () => ({ isSystem: true }),
    },
    DefaultEnterpriseService: {
      ...enterprise,
      get: async (input) => ({
        code: "SUC_FIND_00000",
        result: [
          { code: input.query.code, active: true, tenant: "test-tenant" },
        ],
      }),
    },
    DefaultTenantService: {
      get: async (input) => ({
        code: "SUC_FIND_00000",
        result:
          input.query.code === "test-tenant"
            ? [{ code: "test-tenant", active: true }]
            : [],
      }),
    },
    DefaultEnterpriseAccessAssignmentService: {
      get: async (input) => {
        reads.push(structuredClone(input));
        if (readFailure) throw new Error("fixture owner unavailable");
        if (malformedRead) return { result: null };
        return {
          code: "SUC_FIND_00000",
          result: matching(input).map((row) => structuredClone(row)),
        };
      },
      save: async (input) => {
        writes.push(structuredClone(input));
        const index = rows.findIndex((row) => row.code === input.model.code);
        if (index === -1) rows.push(structuredClone(input.model));
        else rows[index] = structuredClone(input.model);
        return { code: "SUC_SAVE_00000", result: structuredClone(input.model) };
      },
    },
  };
});

test("assignment key retains punctuation-distinct mailbox identities", () => {
  const emails = [
    "alex.smith@example.test",
    "alex-smith@example.test",
    "alex+smith@example.test",
    "alex_smith@example.test",
  ];
  assert.equal(
    new Set(emails.map((email) => service.assignmentCode("EXAMPLE_A", email)))
      .size,
    emails.length,
  );
});

test("assignment key binds the enterprise without ambiguous underscore boundaries", () => {
  assert.notEqual(
    service.assignmentCode("EXAMPLE_A", "b_c@example.test"),
    service.assignmentCode("EXAMPLE_A_b", "c@example.test"),
  );
  assert.notEqual(
    service.assignmentCode("EXAMPLE_A", "a@example.test"),
    service.assignmentCode("EXAMPLE_B", "a@example.test"),
  );
});

test("key is deterministic and existing email normalization is preserved", () => {
  const email = service.normalizeEmail("  Alex.Smith@Example.Test  ");
  assert.equal(email, "alex.smith@example.test");
  assert.equal(
    service.assignmentCode("EXAMPLE_A", email),
    service.assignmentCode("EXAMPLE_A", "alex.smith@example.test"),
  );
});

test("new key uses the existing canonical digest with bounded length", () => {
  const email =
    "a".repeat(64) + "@" + "b".repeat(63) + "." + "c".repeat(63) + ".test";
  const code = service.assignmentCode("E".repeat(128), email);
  assert.match(code, /^enterpriseAccess_[a-f0-9]{64}$/);
  assert.equal(
    code,
    "enterpriseAccess_" +
      service.commandDigest(["enterpriseAccess", "E".repeat(128), email]),
  );
});

test("later-layer digest customization is resolved through the effective service", () => {
  const owner = {
    ...service,
    commandDigest: (value) => {
      assert.deepEqual(value, [
        "enterpriseAccess",
        "EXAMPLE_A",
        "a@example.test",
      ]);
      return "configured-digest";
    },
  };
  assert.equal(
    owner.assignmentCode("EXAMPLE_A", "a@example.test"),
    "enterpriseAccess_configured-digest",
  );
});

test("new assignments with previously colliding emails persist as distinct fixtures", async () => {
  await service.preAssignAccess(request("alex.smith@example.test"));
  await service.preAssignAccess(request("alex-smith@example.test"));
  assert.equal(rows.length, 2);
  assert.equal(new Set(rows.map((row) => row.code)).size, 2);
  assert.deepEqual(
    new Set(rows.map((row) => row.normalizedEmail)),
    new Set(["alex.smith@example.test", "alex-smith@example.test"]),
  );
});

test("an existing pending legacy code is retained on an authorised refresh", async () => {
  rows.push(assignment());
  const before = rows[0].code;
  const result = await service.preAssignAccess(
    request("  ALEX.SMITH@example.test  "),
  );
  assert.equal(rows.length, 1);
  assert.equal(result.code, before);
  assert.equal(result.status, "PENDING");
});

test("an identical registered responsibility is retained read-only, never downgraded to pending", async () => {
  rows.push(
    assignment({
      status: "REGISTERED",
      registeredLoginId: "alex.smith@example.test",
    }),
  );
  const before = structuredClone(rows);
  assert.equal((await service.preAssignAccess(request())).status, "REGISTERED");
  assert.equal(writes.length, 0);
  assert.deepEqual(rows, before);
});

test("expired invitation time does not erase completed-registration protection", async () => {
  rows.push(assignment({ status: "REGISTERED", expiresAt: past }));
  assert.equal((await service.preAssignAccess(request())).status, "REGISTERED");
  assert.equal(writes.length, 0);
});

test("registered-state query is exact and cannot be hidden by a first page of pending rows", async () => {
  rows.push(
    ...Array.from({ length: 30 }, (_, index) =>
      assignment({ code: "pending-" + index }),
    ),
  );
  rows.push(
    assignment({
      code: "completed-legacy",
      status: "REGISTERED",
      expiresAt: past,
    }),
  );
  assert.equal((await service.preAssignAccess(request())).status, "REGISTERED");
  const guard = reads.find((read) => read.query.status === "REGISTERED");
  assert.ok(guard);
  assert.equal(guard.tenant, "profile-authority");
  assert.equal(guard.query.enterpriseCode, "EXAMPLE_A");
  assert.equal(guard.query.normalizedEmail, "alex.smith@example.test");
  assert.equal(guard.options.recursive, false);
  assert.equal(guard.options.skipItemCache, true);
  assert.equal(guard.searchOptions.pageSize, 1);
  assert.equal(writes.length, 0);
});

test("an active invitation beyond the first expired page is refreshed under its original code", async () => {
  for (let index = 0; index < 26; index++) rows.push(assignment({ code: "expired-" + index, expiresAt: past }));
  rows.push(assignment({ code: "retained-invitation", expiresAt: future }));
  assert.equal((await service.preAssignAccess(request())).code, "retained-invitation");
  assert.ok(reads.some(read => read.searchOptions.pageNumber === 2));
});

test("an unsuccessful saved invitation cannot solicit a notification or count as an admission", async () => {
  const original = SERVICE.DefaultEnterpriseAccessAssignmentService.save;
  SERVICE.DefaultEnterpriseAccessAssignmentService.save = async command => ({ ...(await original(command)), failed: true });
  await assert.rejects(service.preAssignAccess(request()), /invitation could not be confirmed/);
});

test("completed assignment remains excluded from public pending-registration resolution", async () => {
  rows.push(assignment({ status: "REGISTERED" }));
  const result = await service.resolvePreAssignedAccess({
    query: { email: "alex.smith@example.test", enterpriseCode: "EXAMPLE_A" },
  });
  assert.deepEqual(result, { verificationRequired: true });
  assert.equal(
    reads.length,
    0,
    "legacy public resolution must not inspect the employee registry before proof",
  );
  assert.equal(writes.length, 0);
});

test("a registered assignment in another enterprise is not overwritten or reused", async () => {
  rows.push(
    assignment({
      status: "REGISTERED",
      enterpriseCode: "EXAMPLE_B",
      code: "other-completed",
    }),
  );
  const other = structuredClone(rows[0]);
  const result = await service.preAssignAccess(request());
  assert.equal(result.enterpriseCode, "EXAMPLE_A");
  assert.equal(result.status, "PENDING");
  assert.deepEqual(rows[0], other);
  assert.equal(rows.length, 2);
});

test("registry read failure propagates before any assignment save", async () => {
  readFailure = true;
  await assert.rejects(service.preAssignAccess(request()), /owner unavailable/);
  assert.equal(writes.length, 0);
});

test("malformed registered-state read fails closed instead of fabricating absence", async () => {
  malformedRead = true;
  await assert.rejects(
    service.preAssignAccess(request()),
    /registration state is unavailable/,
  );
  assert.equal(writes.length, 0);
});

test("another-enterprise actor is rejected before registry reads or writes", async () => {
  const input = request();
  input.authData.entCode = "EXAMPLE_B";
  await assert.rejects(service.preAssignAccess(input), {
    code: "ERR_PROFILE_CONSENT_UNAVAILABLE",
  });
  assert.equal(reads.length, 0);
  assert.equal(writes.length, 0);
});

test("existing assignment-key override remains the creation seam", async () => {
  const owner = { ...service, assignmentCode: () => "CUSTOM_ASSIGNMENT_ID" };
  const result = await owner.preAssignAccess(request());
  assert.equal(result.code, "CUSTOM_ASSIGNMENT_ID");
  assert.equal(rows.length, 1);
});

test("changed registered responsibility requires the governed team owner and never overwrites the association", async () => {
  rows.push(assignment({ status: "REGISTERED", roleCode: "OTHER_ROLE" }));
  const before = structuredClone(rows);
  await assert.rejects(
    service.preAssignAccess(request()),
    /governed team lifecycle/,
  );
  assert.equal(writes.length, 0);
  assert.deepEqual(rows, before);
});

test("non-human invitation claims fail before assignment reads or writes", async () => {
  for (const claims of [
    { principalType: "customer" },
    { tokenType: "service" },
    { isSystem: true },
    { userGroups: ["serviceAccountUserGroup"] },
  ]) {
    const input = request();
    Object.assign(input.authData, claims);
    await assert.rejects(service.preAssignAccess(input), {
      code: "ERR_PRFL_00003",
    });
    assert.equal(reads.length, 0);
    assert.equal(writes.length, 0);
  }
});

test("route and body cannot select different invitation Enterprises", async () => {
  const input = request();
  input.body.enterpriseCode = "EXAMPLE_B";
  await assert.rejects(service.preAssignAccess(input), /target is inconsistent/);
  assert.equal(writes.length, 0);
});
test("an invitation cannot refresh a claimed, withdrawn or relocated assignment", async () => {
  for (const patch of [{ identityClaimed: true }, { invitationWithdrawal: {} }, { tenantCode: "elsewhere" }, { active: false }]) {
    rows.splice(0, rows.length, assignment(patch));
    await assert.rejects(service.preAssignAccess(request()), /no longer available/);
    assert.equal(writes.length, 0);
  }
});
test("a changed saved invitation cannot acknowledge the original administrator command", async () => {
  for (const patch of [{ expiresAt: past }, { invitedBy: "someone-else" }, { invitationWithdrawal: {} },
    { invitationAuthority: { version: 1 } }, { identityClaimed: true }, { email: "other@example.test" }]) {
    SERVICE.DefaultEnterpriseAccessAssignmentService.save = async ({ model }) => ({
      code: "SUC_SAVE_00000", result: Object.assign(model, patch),
    });
    await assert.rejects(service.preAssignAccess(request()), /invitation could not be confirmed/);
  }
});

test("an Enterprise switch during role lookup cannot issue an invitation", async () => {
  const input = request();
  const owner = {
    ...service,
    rolePolicy: async code => {
      const role = await service.rolePolicy(code);
      input.authData.entCode = "EXAMPLE_B";
      return role;
    },
  };
  await assert.rejects(owner.preAssignAccess(input), /changed during authorization/);
  assert.equal(writes.length, 0);
});
