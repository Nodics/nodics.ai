/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics. Copyright (c) 2026. Governed by the root LICENSE. */
/**
 * @module profile/test/enterpriseNotificationContract
 * @description Injected lifecycle notification fixtures; not provider delivery or runtime qualification.
 * @layer test
 * @owner profile
 * @override Extend the profile test fixtures and expectations when this owner contract changes.
 */
const { intentCode: communicationIntentCode } = require("../../../../nodics.communication/modules/commsCore/src/service/defaultCommunicationCoreService");
const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const source = require("../src/service/enterprise/defaultEnterpriseNotificationService");
/** Supplies an isolated assignment owner and one uncertain Communication response. */
function fixture() {
  const privateEntries = new WeakSet();
  global.CLASSES = { NodicsError: class extends Error {} };
  const item = {
    code: "assignment",
    enterpriseCode: "business",
    tenantCode: "businessTenant",
    revision: 3,
    active: true,
    status: "PENDING",
    normalizedEmail: "invited@example.test",
    roleCode: "VIEWER",
  };
  const calls = [];
  const digest = (value) =>
    crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex");
  global.ENUMS = {
    ProfileEmployeeNotificationStatus: Object.fromEntries(
      ["NOT_REQUESTED", "PENDING", "UNCONFIRMED"].map((key) => [key, { key }]),
    ),
  };
  global.CONFIG = {
    get: (key) =>
      key === "enterpriseManagement"
        ? {
            notifications: {
              enabled: true,
              qualified: true,
              timeoutMilliseconds: 1000,
              INVITATION: {
                templateCode: "profile.employee.invitation",
                purpose: "EMPLOYEE_INVITATION",
                locale: "en",
                nextStep: "Review access.",
              },
            },
          }
        : "default",
  };
  global.SERVICE = {
    DefaultIdentityCatalogueService: require("./helpers/identityCatalogueFixture").catalogue(() => CONFIG.get("enterpriseManagement")?.accessAssignments?.roles),
    DefaultEnterpriseManagementService: require("../src/service/enterprise/defaultEnterpriseManagementService"),
    DefaultLoggerService: {
      runSensitiveOperation: async (request, operation) => {
        privateEntries.add(request);
        return operation();
      },
      assertSensitiveRequest: (request) => assert(privateEntries.has(request)),
    },
    DefaultEnterpriseMembershipService: {
      base: () => ({ input: value => value }),
      verifyEnterpriseOperator: async (_, code, permission) => {
        assert.equal(code, "business");
        assert.equal(permission, "communication.delivery.retry");
      },
      policy: () => true,
      digest,
      authority: () => "authority",
      fail: (key) => {
        throw Error(key);
      },
      assignment: async () => ({
        item,
        enterprise: { code: "business", name: "Business" },
      }),
      write: async (_, patch) => {
        Object.assign(item, patch);
        item.revision++;
        return item;
      },
    },
    DefaultEnterpriseApplicationReviewService: { result: (value) => value },
    DefaultModuleService: {
      invokeModule: async (request) => {
        calls.push(request);
        if (calls.length === 1) throw Error("unknown delivery");
        return { intentCode: communicationIntentCode(request.tenant, request.requestBody.idempotencyKey), status: "QUEUED" };
      },
    },
  };
  return { owner: { ...source }, item, calls };
}
test("uncertain intent creation retries the frozen recipient/message/key and reconciles one intent", async () => {
  const f = fixture();
  assert.equal(
    (await f.owner.request("assignment", "INVITATION")).status,
    "UNCONFIRMED",
  );
  const frozen = JSON.stringify(
    f.item.lifecycleNotifications.INVITATION.message,
  );
  assert.equal(
    (await f.owner.retry({ body: { assignmentCode: f.item.code, revision: f.item.revision, kind: "INVITATION" } })).status,
    "QUEUED",
  );
  assert.equal(f.calls[0].moduleName, "commsApi");
  assert.equal(f.calls[0].connectionName, f.calls[0].moduleName);
  assert.deepEqual(f.calls[0].requestBody, f.calls[1].requestBody);
  assert.equal(
    JSON.stringify(f.item.lifecycleNotifications.INVITATION.message),
    frozen,
  );
  assert.equal(
    (await f.owner.request("assignment", "INVITATION")).intentCode,
    communicationIntentCode(f.calls[0].tenant, f.calls[0].requestBody.idempotencyKey),
  );
  assert.equal(f.calls.length, 2);
});
test("a positive Communication receipt for another frozen command cannot be stored", async () => {
  const f = fixture();
  SERVICE.DefaultModuleService.invokeModule = async command => ({
    intentCode: communicationIntentCode(command.tenant, "different-original-command"), status: "QUEUED"
  });
  assert.equal((await f.owner.request("assignment", "INVITATION")).status, "UNCONFIRMED");
  assert.equal(f.item.lifecycleNotifications.INVITATION.intentCode, undefined);
});
test("withdrawn, claimed or expired invitations and incomplete ready events cannot request delivery", async () => {
  for (const patch of [
    { invitationWithdrawal: {} },
    { identityClaimed: true },
    { expiresAt: "2000-01-01" },
    { membership: { phase: "PENDING" } },
  ]) {
    const f = fixture();
    Object.assign(f.item, patch);
    assert.equal(
      (await f.owner.request("assignment", "INVITATION")).status,
      "UNCONFIRMED",
    );
    assert.equal(f.calls.length, 0);
  }
  const f = fixture();
  assert.equal(
    (await f.owner.request("assignment", "ACCOUNT_READY")).status,
    "UNCONFIRMED",
  );
  assert.equal(f.calls.length, 0);
});

test("administrator retry stays on the authorized assignment and revision", async () => {
  for (const patch of [{ revision: 4 }, { enterpriseCode: "other" }, { tenantCode: "other" },
    { normalizedEmail: "other@example.test" }, { roleCode: "ADMIN" }]) {
    const f = fixture();
    const m = SERVICE.DefaultEnterpriseMembershipService;
    const original = m.assignment;
    let reads = 0;
    m.assignment = async () => {
      if (++reads === 2) Object.assign(f.item, patch);
      return original();
    };
    const result = await f.owner.retry({ body: { assignmentCode: "assignment", revision: 3, kind: "INVITATION" } });
    assert.equal(result.status, "UNCONFIRMED");
    assert.equal(f.item.lifecycleNotifications, undefined);
    assert.equal(f.calls.length, 0);
  }
});
test("a withdrawn invitation at freeze cannot send or confirm delivery", async () => {
  const f = fixture();
  const m = SERVICE.DefaultEnterpriseMembershipService;
  const write = m.write;
  m.write = async (...args) => Object.assign(await write(...args), { invitationWithdrawal: {} });
  assert.equal((await f.owner.request("assignment", "INVITATION")).status, "UNCONFIRMED");
  assert.equal(f.calls.length, 0);
});
test("a reply cannot attach to a changed recipient", async () => {
  const f = fixture();
  SERVICE.DefaultModuleService.invokeModule = async command => {
    f.item.normalizedEmail = "other@example.test";
    return { intentCode: communicationIntentCode(command.tenant, command.requestBody.idempotencyKey), status: "QUEUED" };
  };
  assert.equal((await f.owner.request("assignment", "INVITATION")).status, "UNCONFIRMED");
  assert.equal(f.item.lifecycleNotifications.INVITATION.intentCode, undefined);
});
