/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module profile/test/profileCustomerBrowserSignupAdmission
 * @description Verifies stored browser signup admission, migration and registration enforcement.
 * @layer test
 * @owner profile
 * @override Extend the profile test fixtures and expectations when this owner contract changes.
 */
const { test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const owner = require("../src/service/customer/defaultCustomerBrowserSignupAdmissionService");
const registration = require("../src/service/customer/defaultCustomerRegistrationService");
const sessions = require("../src/service/authentication/defaultBrowserSessionService");
const hardening = require("../../../../nodics.foundation/modules/nRouter/src/service/defaultHttpHardeningService");

const enterpriseCode = "default";
const tenant = "customer-tenant";
const applicationCode = "circa.ewaste";
const setup = { applicationCode, enterpriseCode, endpointCodes: ["circa", "circaTelegram"] };
const local = "https://localhost:3600";
const tunnel = "https://telegram-circa.example.com";
const unrelated = "https://customer.example.net";
const denied = { code: "ERR_PROFILE_REGISTRATION_POLICY" };
const admin = { admin: true, tenant };
const config = require("../config/properties").profileCustomerRegistrationForm;

let rows, rates, state, signup, ops;
beforeEach(() => {
  global.UTILS = require("../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils");
  rows = new Map();
  rates = [];
  signup = [];
  ops = [];
  state = {
    browser: structuredClone(config.browser),
    origins: { circa: local, circaTelegram: tunnel, unrelated },
    activeModules: [applicationCode],
  };
  global.CLASSES = { NodicsError: class extends Error {
    constructor(code) { super(code); this.code = code; }
  } };
  global.CONFIG = { get: key => ({
    defaultTenant: tenant,
    defaultEnterprise: enterpriseCode,
    profileCustomerRegistrationForm: { ...config, browser: state.browser },
    runtimeRole: { publication: "OPERATIONAL" },
    httpHardening: { cors: {
      enabled: true, allowCredentials: true,
      originEndpoints: state.origins,
    } },
  })[key] };
  global.NODICS = { getActiveModules: () => state.activeModules };
  global.SERVICE = {
    DefaultBrowserSessionService: { ...sessions, config: () => ({ secure: true }) },
    DefaultHttpHardeningService: hardening,
    DefaultModuleService: { isLocalModuleActive: () => true },
    DefaultIdentityCatalogueGovernanceService: {
      authorize: async request => {
        if (request.admin !== true) owner.deny();
      },
    },
    DefaultEnterpriseMembershipService: {
      permission: (request, permission) => assert.equal(permission, "profile.customer.register"),
    },
    DefaultIdentityGovernanceService: { getSystemAuthData: () => ({ system: true }) },
    DefaultRateLimitService: { enforce: async input => {
      assert.equal(input.requireDistributed, true);
      rates.push(input.operation);
    } },
    DefaultEnterpriseManagementService: { retrieveEnterpriseForAccess: async code => ({
      enterprise: { code, active: true, tenant: { code: tenant, active: true } },
      tenantCode: tenant,
    }) },
    DefaultCustomerRegistrationService: registration,
    DefaultCustomerBrowserSignupAdmissionService: owner,
    DefaultBrowserSignupAdmissionService: {
      get: async request => {
        owner.guardRead(request);
        assert.equal(request.tenant, tenant);
        assert.equal(request.options.skipItemCache, true);
        assert.equal(request.searchOptions.pageSize, 2);
        const query = request.query;
        const selected = [...rows.values()].filter(row => query.code ? row.code === query.code
          : row.enterpriseCode === query.enterpriseCode &&
            row.endpointCodes.some(code => query.endpointCodes.$in.includes(code)));
        return { code: "SUC_FIND_00000", result: structuredClone(selected.slice(0, 2)) };
      },
      save: async request => {
        owner.guardWrite(request);
        if (rows.has(request.model.code)) throw new Error("duplicate");
        rows.set(request.model.code, { ...request.model, revision: 1 });
        ops.push("create");
        return { code: "SUC_SAVE_00000", result: rows.get(request.model.code) };
      },
      update: async request => {
        owner.guardWrite(request);
        const previous = rows.get(request.query.code);
        assert.equal(request.query.revision, previous.revision);
        rows.set(previous.code, { ...previous, ...request.model, revision: previous.revision + 1 });
        ops.push("update");
        return { code: "SUC_UPD_00000", result: { matchedCount: 1, modifiedCount: 1 } };
      },
    },
    DefaultDataReleaseService: { readContributionPayload: async (release, installer, file) => {
      assert.equal(installer, "CUSTOMER_BROWSER_SIGNUP_ADMISSION");
      assert.equal(file, "customerBrowserSignupAdmission.json");
      return { enterpriseCode, endpointCodes: setup.endpointCodes };
    } },
  };
  global.FACADE = { DefaultCustomerFacade: { signUp: async request => { signup.push(request); } } };
});

const browserRequest = origin => ({
  tenant, entCode: enterpriseCode,
  httpRequest: { ip: "127.0.0.1", headers: { origin }, body: {
    name: "Test Customer", email: "customer@example.net", password: "sample-test-password",
    applicationCode: "untrusted", userGroups: ["adminGroup"],
  } },
});
const configure = (active, expectedRevision) => owner.configure({
  ...admin, payload: { ...setup, active, expectedRevision }
});

test("signup is scoped to admitted aliases and canonical placement", async () => {
  await assert.rejects(registration.registerBrowserForm(browserRequest(local)), denied);
  await configure(true, null);
  for (const origin of [local, tunnel]) {
    assert.deepEqual(await registration.registerBrowserForm(browserRequest(origin)), { registered: true });
  }
  await assert.rejects(registration.registerBrowserForm(browserRequest(unrelated)), denied);
  await assert.rejects(registration.registerBrowserForm({ ...browserRequest(local), entCode: "other" }), { code: "ERR_AUTH_00003" });
  assert.equal(signup.length, 2);
  assert.deepEqual(signup.map(request => request.tenant), [tenant, tenant]);
  assert.deepEqual(signup[0].enterprise, { code: enterpriseCode });
  assert.equal(signup[0].model.applicationCode, undefined);
  assert.equal(signup[0].model.userGroups, undefined);
  assert.equal(rates.filter(op => op === "identity").length, 2);

  const moved = "https://localhost:3601";
  state.origins.circa = moved;
  await assert.rejects(registration.registerBrowserForm(browserRequest(local)), { code: "ERR_AUTH_00001" });
  assert.deepEqual(await registration.registerBrowserForm(browserRequest(moved)), { registered: true });
  state.activeModules = [];
  await assert.rejects(registration.registerBrowserForm(browserRequest(moved)), denied);
});

test("a persisted disablement masks deliberate legacy policy and revocation during registration blocks writes", async () => {
  state.browser.enabled = true;
  await registration.registerBrowserForm(browserRequest(local));
  await configure(true, null);
  let revoked = false;
  SERVICE.DefaultRateLimitService.enforce = async request => {
    if (request.operation === "identity" && !revoked) {
      revoked = true;
      await configure(false, 1);
    }
  };
  await assert.rejects(registration.registerBrowserForm(browserRequest(local)), denied);
  await assert.rejects(registration.registerBrowserForm(browserRequest(local)), denied);
  assert.equal(signup.length, 1);
});

test("Sample replay retains an administrator revision and owner guards reject unprivileged access", async () => {
  const payload = { ...setup, active: true, expectedRevision: null };
  await assert.rejects(owner.configure({ tenant, payload }), denied);
  assert.throws(() => owner.guardRead({}), denied);
  assert.throws(() => owner.guardWrite({}), denied);
  assert.throws(() => owner.guardRemove(), denied);

  const request = { ...admin, contribution: { moduleName: applicationCode, dataType: "sample", selectionPolicy: "EXPLICIT" } };
  assert.deepEqual(await owner.preflightContribution(request), { ready: true, retained: false });
  assert.deepEqual(await owner.installContribution(request), { data: { added: 1, retained: 0 } });
  await configure(false, 1);
  await assert.rejects(configure(true, 1), denied);
  assert.deepEqual(await owner.installContribution(request), { data: { added: 0, retained: 1 } });
  const { data } = await owner.inspect({ ...admin, payload });
  assert.equal(data.active, false);
  assert.equal(data.revision, 2);
  assert.deepEqual(ops, ["create", "update"]);
});

test("a shared origin with ambiguous approved decisions is denied", async () => {
  await configure(true, null);
  const other = "second.app";
  state.activeModules.push(other);
  await owner.configure({ ...admin, payload: { ...setup, applicationCode: other, active: true, expectedRevision: null } });
  await assert.rejects(registration.registerBrowserForm(browserRequest(local)), denied);
  assert.equal(signup.length, 0);
});

test("Sample preflight requires a complete owner read before treating an admission as absent", async () => {
  const service = SERVICE.DefaultBrowserSignupAdmissionService;
  for (const response of [
    { result: [] },
    { code: "ERR_FIND_00000", result: [] },
    { code: "SUC_FIND_00000", result: [], errors: ["unavailable"] },
    { code: "SUC_FIND_00000", result: [], acknowledged: false },
    { code: "SUC_FIND_00000", result: [], count: 1 },
    { code: "SUC_FIND_00000", result: [null] },
  ]) {
    service.get = async () => response;
    await assert.rejects(owner.preflightContribution({ ...admin, contribution: { moduleName: applicationCode, dataType: "sample", selectionPolicy: "EXPLICIT" } }), { code: "ERR_PROFILE_REGISTRATION_POLICY" });
  }
});

test("a wrong-operation acknowledgement cannot adopt a newly persisted browser signup admission", async () => {
  const port = SERVICE.DefaultBrowserSignupAdmissionService;
  const save = port.save;
  port.save = async command => ({ ...(await save(command)), code: "SUC_UPD_00000" });
  await assert.rejects(configure(true, null));
});
