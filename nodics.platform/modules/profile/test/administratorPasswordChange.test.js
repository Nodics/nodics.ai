/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module profile/test/administratorPasswordChange.test
 * @description Checks administrator password change against the current proof, lockout and credential write
 *   boundaries.
 * @layer test
 * @owner profile
 * @override Extend the profile test fixtures and expectations when this owner contract changes.
 */
const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const test = require("node:test");
const authentication = require("../../../../nodics.foundation/modules/nAuth/src/service/security/defaultAuthSecurityService");
const controller = require("../src/controller/identity/defaultIdentityGovernanceController");
const membership = require("../src/service/enterprise/defaultEnterpriseMembershipService");
const principal = require("../src/service/identity/defaultPrincipalGovernanceService");
const passwordOwner = require("../src/service/interceptors/defaultPasswordSaveInterceptorService");
const owner = require("../src/service/identity/defaultAdministratorPasswordChangeService");
const routes = require("../src/router/routers").profile;
const permission = "identity.credential.rotate";
const reservedGroup = "platformAdministratorUserGroup";

class NodicsError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

function fixture(t, { managed = true } = {}) {
  const currentPassword = "fixture-current-password";
  // Intentionally hash-shaped. A new value that looks like a hash still must be hashed as plaintext.
  const newPassword = "$2b$12$ThisIsTheFixtureNewPassword";
  const hash = value => "$2b$12$" + createHash("sha256").update(value).digest("hex");
  const state = { locked: false, attempts: 0 };
  const employee = { _id: "employee-admin", code: "admin", loginId: "admin", password: "password-admin",
    principalType: "human", authVersion: 7, active: true, userGroups: [reservedGroup] };
  const credential = { _id: "password-admin", loginId: "admin", active: true,
    password: hash(currentPassword), ...(managed ? { code: "original-password", revision: 4 } : {}) };
  const values = { defaultTenant: "authority", defaultEnterprise: "PLATFORM", runtimeRole: { publication: "OPERATIONAL" },
    authSecurity: { bootstrapIdentity: { minimumPasswordLength: 16 }, compatibility: { allowLocalBootstrapIdentity: true } },
    passwordLengthLimit: 128 };
  const f = { writes: [], events: [], encrypted: [], validatedVersions: [], protectedWrites: new WeakSet(), protected: true,
    activeModule: true, groupActive: true, headers: {}, ack: true, bumpStamp: true };
  const stamp = auth => {
    f.validatedVersions.push(auth.authVersion);
    if (auth.tenant !== "authority" || auth.loginId !== "admin" || auth.authVersion !== employee.authVersion)
      throw Error("internal stamp diagnostic");
  };

  const previous = { CONFIG: global.CONFIG, CLASSES: global.CLASSES, SERVICE: global.SERVICE, UTILS: global.UTILS };
  global.CONFIG = { get: name => values[name] };
  global.CLASSES = { NodicsError };
  global.UTILS = {
    compareHash: async (value, stored) => hash(value) === stored,
    encryptPassword: async value => {
      f.encrypted.push(value);
      return hash(value);
    },
  };
  global.SERVICE = {
    DefaultAdministratorPasswordChangeService: owner,
    DefaultAuthSecurityService: authentication,
    DefaultPrincipalSecurityStampService: { validate: async auth => stamp(auth) },
    DefaultPrincipalGovernanceService: principal,
    DefaultModuleService: { isLocalModuleActive: name => name === "profile" && f.activeModule },
    DefaultLoggerService: {
      assertSensitiveRequest: () => {
        if (!f.protected) throw Error("private admission diagnostic");
      },
      inheritRequestPrivacy: (write, source) => {
        assert.equal(source, request);
        f.protectedWrites.add(write);
      },
    },
    DefaultEnterpriseMembershipService: {
      ...membership,
      read: async (service, tenant, selector) => {
        assert.equal(tenant, "authority");
        assert.equal(service, "DefaultEmployeeService");
        return Object.entries(selector).every(([key, value]) => employee[key] === value) ? structuredClone(employee) : undefined;
      },
    },
    DefaultIdentityCatalogueService: {
      tenant: () => "authority",
      rows: async (service, selector) => {
        assert.equal(service, "DefaultUserGroupService");
        assert.deepEqual(selector, { code: reservedGroup, active: true });
        return f.groupActive ? [{ code: reservedGroup, permissions: ["*"], active: true }] : [];
      },
      requirePermissions: async codes => {
        assert.deepEqual(codes, ["*", permission]);
        return codes.map(code => ({ code, ownerModule: "profile" }));
      },
    },
    DefaultPasswordSaveInterceptorService: {
      ...passwordOwner,
      managedPolicy: tenant => {
        assert.equal(tenant, "authority");
        return managed;
      },
      ownershipRows: async (name, tenant, query) => {
        assert.equal(tenant, "authority");
        if (name === "DefaultPasswordService" && query._id === credential._id) return [structuredClone(credential)];
        if (name === "DefaultEmployeeService" && query.password === employee.password) return [structuredClone(employee)];
        return [];
      },
    },
    DefaultUserStateService: {
      findUserState: async coordinates => {
        assert.deepEqual(coordinates, { tenant: "authority", loginId: "admin", _id: employee._id });
        return structuredClone(state);
      },
    },
    DefaultAuthenticationProviderService: {
      recordAuthEvent: async event => f.events.push(event),
      updateFailedAuthData: async attempt => {
        assert.equal(attempt.tenant, "authority");
        assert.equal(attempt.state.attempts, state.attempts);
        state.attempts++;
        if (state.attempts >= 5) state.locked = true;
      },
    },
    DefaultPasswordService: { update: async request => {
      assert.ok(f.protectedWrites.has(request));
      f.writes.push(structuredClone(request));
      if (f.writeError) throw Error(f.writeError);
      if (request.query.password !== undefined && request.query.password !== credential.password ||
          request.query.revision !== undefined && request.query.revision !== credential.revision)
        return { code: "SUC_TEST", result: { acknowledged: true, matchedCount: 0 } };
      credential.password = request.model.password;
      if (managed) credential.revision++;
      if (f.bumpStamp) employee.authVersion++;
      return { code: "SUC_TEST",
        result: { ...(!managed || f.ack === false ? { acknowledged: f.ack } : {}), matchedCount: 1, modifiedCount: 1 } };
    } },
  };
  t.after(() => Object.assign(global, previous));
  const request = {
    tenant: "authority", entCode: "PLATFORM",
    auth: { type: "bearer", source: "Authorization", legacyHeaders: [] },
    authData: { tenant: "authority", entCode: "PLATFORM", loginId: "admin", principalType: "human",
      authenticationMethod: "PASSWORD", tokenType: "access", authVersion: 7 },
    httpRequest: { secure: true, query: {}, body: { currentPassword, newPassword } },
    httpResponse: { setHeader: (name, value) => { f.headers[name] = value; } },
  };
  return Object.assign(f, { currentPassword, newPassword, state, employee, credential, values, request, hash,
    run: () => controller.changeAdministratorPassword(request) });
}

for (const managed of [false, true]) {
  test(`secure administrator update uses the exact ${managed ? "managed revision" : "legacy hash on the original code-less Password"} and invalidates old versions`, async t => {
    const f = fixture(t, { managed });
    const route = routes.identityMigration.changeAdministratorPassword;
    assert.equal(route.key, "/identity/credential/change-password");
    assert.equal(route.method, "POST");
    assert.equal(route.secured, true);
    assert.deepEqual(route.authTokenTypes, ["access"]);
    assert.deepEqual(route.accessGroups, ["runtimeConfigAdminUserGroup"]);
    assert.equal(route.permission, permission);
    assert.equal(route.requestPrivacy.sensitive, true);
    assert.equal(route.cache.enabled, false);
    const properties = route.requestBody.content["application/json"].schema.properties;
    assert.equal(properties.currentPassword.writeOnly, true);
    assert.equal(properties.newPassword.writeOnly, true);
    assert.deepEqual(await f.run(), { metadata: { rawResponse: true },
      data: { code: "SUC_SYS_00000", result: { passwordChanged: true, signInRequired: true } } });
    assert.equal(f.headers["Cache-Control"], "no-store");
    assert.deepEqual(f.encrypted, [f.newPassword]);
    assert.deepEqual(f.writes, [{
      tenant: "authority", authData: f.request.authData,
      query: { _id: f.credential._id, loginId: "admin",
        active: true, identityLinkRetirement: { $exists: false },
        ...(managed ? { code: f.credential.code, revision: 4 } : { password: f.hash(f.currentPassword) }) },
      model: { loginId: "admin", password: f.hash(f.newPassword) },
      options: { recursive: false, upsert: false },
    }]);
    assert.deepEqual(f.validatedVersions, [7, 7, 8]);
    assert.equal(f.credential.password, f.hash(f.newPassword));
    assert.deepEqual(f.events.map(event => event.outcome), ["ATTEMPTED", "SUCCESS"]);
    for (const event of f.events) {
      assert.equal(event.eventType, "ADMINISTRATOR_PASSWORD_CHANGE");
      assert.equal(event.principalId, f.employee._id);
      assert.doesNotMatch(JSON.stringify(event), /fixture-current-password|FixtureNewPassword/);
    }
    await assert.rejects(f.run(), { code: "ERR_AUTH_00003" });
    assert.equal(f.writes.length, 1);
  });
}

test("wrong proof counts toward the existing lockout without revealing or writing credentials", async t => {
  const f = fixture(t);
  f.state.attempts = 4;
  f.request.httpRequest.body.currentPassword = "wrong-password";
  await assert.rejects(f.run(), { code: "ERR_AUTH_00002" });
  assert.equal(f.state.attempts, 5);
  assert.equal(f.state.locked, true);
  assert.deepEqual(f.events.map(event => event.outcome), ["DENIED"]);
  f.request.httpRequest.body.currentPassword = f.currentPassword;
  await assert.rejects(f.run(), { code: "ERR_AUTH_00003" });
  assert.deepEqual(f.writes, []);
});

const invalidRequests = {
  "unqualified private capture": f => { f.protected = false; },
  "untrusted HTTP": f => { f.request.httpRequest.secure = false; },
  "cookie-only access": f => { delete f.request.auth; },
  "legacy authorization": f => { f.request.auth.source = "authToken"; },
  "uninstalled Profile": f => { f.activeModule = false; },
  "non-operational runtime": f => { f.values.runtimeRole.publication = "ONLINE"; },
  "cross-tenant caller": f => { f.request.authData.tenant = "other"; },
  "foreign or switched Enterprise": f => { f.request.authData.entCode = "OTHER"; },
  "linked session": f => { f.request.authData.sessionContext = {}; },
  "service authentication": f => { f.request.authData.principalType = "service"; },
  "wrong native actor": f => { f.request.authData.loginId = "operator"; },
  "different immutable Employee code": f => { f.employee.code = "operator"; },
  "disabled Employee": f => { f.employee.disabled = true; },
  "missing persisted reserved group": f => { f.groupActive = false; },
  "missing fresh stamp": f => { f.request.authData.authVersion = 6; },
  "retired original Password": f => { f.credential.identityLinkRetirement = {}; },
};
for (const [name, change] of Object.entries(invalidRequests)) {
  test(`refuses ${name} before reading submitted password proof`, async t => {
    const f = fixture(t);
    change(f);
    Object.defineProperty(f.request.httpRequest, "body", { get() {
      assert.fail("inadmissible request must not read its submitted credentials");
    } });
    await assert.rejects(f.run(), { code: "ERR_AUTH_00003" });
    assert.deepEqual(f.writes, []);
    assert.deepEqual(f.events, []);
  });
}

test("body selectors, weak, unchanged, and bcrypt-truncated new values never reach the password write", async t => {
  const f = fixture(t);
  const valid = f.request.httpRequest.body;
  const candidates = [
    { ...valid, loginId: "another" }, { ...valid, newPassword: "change-me-fixture-value" },
    { ...valid, newPassword: "short" }, { ...valid, newPassword: f.currentPassword },
    { ...valid, newPassword: "🙂".repeat(19) },
  ];
  for (const body of candidates) {
    f.request.httpRequest.body = body;
    await assert.rejects(f.run(), { code: "ERR_SYS_00001" });
  }
  assert.deepEqual(f.writes, []);
  assert.deepEqual(f.encrypted, []);
});

for (const failure of ["no acknowledgement", "missing stamp", "storage downstream error"]) {
  test(`redacts and never retries an uncertain write with ${failure}`, async t => {
    const f = fixture(t);
    if (failure === "no acknowledgement") f.ack = false;
    if (failure === "missing stamp") f.bumpStamp = false;
    if (failure === "storage downstream error") f.writeError = "private downstream failure";
    await assert.rejects(f.run(), { code: "ERR_SYS_00000", message: "ERR_SYS_00000" });
    assert.equal(f.writes.length, 1);
    assert.deepEqual(f.events.map(event => event.outcome), ["ATTEMPTED"]);
  });
}
