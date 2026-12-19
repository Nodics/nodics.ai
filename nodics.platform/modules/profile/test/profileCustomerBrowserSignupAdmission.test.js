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
    DefaultDeploymentModuleOwnershipService: { selectedModuleMetadata: key => state.metadata?.[key] ?? [] },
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
  const inspect = () => owner.inspect({ ...admin, payload: { enterpriseCode, applicationCode, includeChoices: true } });
  const empty = (await inspect()).data;
  assert.equal(empty.current, null);
  assert(empty.sites.some(site => site.code === 'circa' && site.origin === local));
  const saved = await configure(true, null);
  assert.deepEqual((await inspect()).data.current, saved.data);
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

test("site choices follow deployment ownership and availability requires a live decision", async () => {
  state.metadata = {
    extends: [{ moduleName: applicationCode, value: ["web"] }],
    storefrontCors: [
      { moduleName: "web", value: { frontend: { packageName: "owned", endpoints: { browser: "circa", telegram: "circaTelegram" } } } },
      { moduleName: "another", value: { endpointCodes: ["unrelated"] } },
    ],
  };
  const inspect = () => owner.inspect({ ...admin, payload: { enterpriseCode, applicationCode, includeChoices: true } });
  const check = () => registration.registrationAvailability(browserRequest(local));
  assert.deepEqual((await inspect()).data.sites.map(site => site.code).sort(), setup.endpointCodes);
  assert.deepEqual(await check(), { available: false });
  await assert.rejects(owner.configure({ ...admin, payload: { ...setup, endpointCodes: ["unrelated"], active: true, expectedRevision: null } }), denied);
  await configure(true, null);
  assert.deepEqual(await check(), { available: true, minimumPasswordCharacters: config.minimumPasswordCharacters,
    maximumPasswordCharacters: config.maximumPasswordCharacters });
  state.metadata.extends = [];
  assert.deepEqual(await check(), { available: false });
  await assert.rejects(registration.registerBrowserForm(browserRequest(local)), denied);
  state.metadata.salesChannelApplication = [{ moduleName: applicationCode, value: { sourceModule: "web" } }];
  assert.equal((await check()).available, true);
  await configure(false, 1);
  assert.deepEqual(await check(), { available: false });
  assert.equal(signup.length, 0);
});

test("a changed site selection during placement cannot become a signup grant", async () => {
  const payload = { ...setup, endpointCodes: [...setup.endpointCodes], active: true, expectedRevision: null };
  const service = SERVICE.DefaultEnterpriseManagementService;
  const read = service.retrieveEnterpriseForAccess;
  service.retrieveEnterpriseForAccess = async code => {
    payload.endpointCodes.pop();
    return read(code);
  };
  await assert.rejects(owner.configure({ ...admin, payload }), denied);
  assert.equal(rows.size, 0);
});

test("guest needs explicit site admission and receives a unique restricted credential, never the shared guest",async()=>{
 const auth=require("../src/service/authentication/defaultAuthenticationProviderService");
 const gate=require("../../../../nodics.foundation/modules/nRouter/src/service/request/defaultSecuredRequestPipelineService");
 const jwt=require("../../../../nodics.foundation/modules/nAuth/src/service/security/defaultAuthSecurityService");
 SERVICE.DefaultLoggerService={assertSensitiveRequest(){}};
 const req=browserRequest(local);
 req.httpRequest.secure=true;
 req.httpRequest.body={storeCode:"shop",consent:true};
 const open=()=>registration.processBrowserForm(req,false,true);
 await assert.rejects(open());
 await configure(true,null);
 const a=await open(), b=await open();
 assert.notEqual(a.guestProof,b.guestProof);
 const [loginId,password]=a.guestProof.split(":");
 const {model}=signup[0];
 assert.equal(model.loginId,loginId);
 assert.equal(model.password.password,password);
 await require("../src/service/validators/defaultLoginIdAsEmailValidatorService").validateLoginId({model});
 const session={tenant,entCode:enterpriseCode,principalType:"customer",type:"Customer",authenticationMethod:"PASSWORD",
   loginId,permissions:["*","commerce.cart.own","commerce.checkout.place","commerce.order.own.read","forbidden"]};
 auth.restrictPurchase(session);
 const claims=jwt.buildPayload.call({...jwt,getAuthorizationPolicyVersion:()=>undefined},session);
 assert.deepEqual(claims.permissions,["commerce.cart.own","commerce.checkout.place","commerce.order.own.read"]);
 assert.equal(claims.accessRestriction.purpose,"PHYSICAL_PURCHASE");
 const pipeline={...gate,hasAcceptedTokenType:()=>true,hasAccessGroup:()=>true,hasRoutePermission:()=>true};
 const check=router=>new Promise(resolve=>pipeline.checkAccess({authData:claims,router},null,
    {error:()=>resolve(false),nextSuccess:()=>resolve(true)}));
 assert.equal(await check({permission:"commerce.cart.own"}),false);
 assert.equal(await check({restrictedPurpose:"PHYSICAL_PURCHASE"}),true);
 pipeline.hasRoutePermission=()=>false;
 assert.equal(await check({restrictedPurpose:"PHYSICAL_PURCHASE"}),false);
 await assert.rejects(registration.registerBrowserForm({...req,httpRequest:{...req.httpRequest,
   body:{name:"Other",email:loginId,password}}}));
});
