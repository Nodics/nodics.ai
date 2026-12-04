/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics. Copyright (c) 2026. Governed by the root LICENSE. */
/**
 * @module profile/test/customerRegistrationPlacementContract
 * @description Isolated registration placement regressions for import-shaped requests and independent
 *   Customer subjects; no runtime records or credentials are created.
 * @layer test
 * @owner profile
 * @override Extend the profile test fixtures and expectations when this owner contract changes.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const profileRegistrationDefaults = require("../config/properties").identityGovernance.customerRegistration;
assert.equal(profileRegistrationDefaults.group, "customerUserGroup");
assert.equal(profileRegistrationDefaults.principalType, "customer");
assert.equal(profileRegistrationDefaults.active, true);
const registration = require("../src/service/customer/defaultCustomerRegistrationService");
const customer = require("../src/service/customer/defaultCustomerService");

/** Builds isolated existing-owner doubles without enabling any deployment policy. */
function fixture() {
  const calls = { placement: 0, decision: 0, save: 0 };
  let decision = { eligible: true, decisionId: "fixture-decision" };
  global.CLASSES = {
    NodicsError: class extends Error {
      constructor(error, message, fallback) {
        super(message || (error instanceof Error ? error.message : error));
        this.code = error instanceof Error ? error.code || fallback : error;
      }
    },
  };
  global.CONFIG = {
    get: (key) =>
      key === "identityGovernance"
        ? {
            customerRegistration: {
              importPlacement: {
                metadataOwnerService: "DefaultModelImportProcessService",
              },
            },
          }
        : key === "profileCustomerEligibility"
          ? { enabled: true }
          : { eligibilityService: "DefaultFixtureDecisionService" },
  };
  const admissions = new WeakMap();
  let active = true;
  global.SERVICE = {
    DefaultCustomerRegistrationService: registration,
    DefaultModelImportProcessService: {
      readAdmittedOperationMetadata: (request) => admissions.get(request),
    },
    DefaultEnterpriseManagementService: {
      retrieveEnterpriseForAccess: async (code) => {
        calls.placement++;
        assert.equal(code, "business");
        return {
          tenantCode: "t",
          enterprise: { code, active, tenant: { code: "t", active } },
        };
      },
    },
    DefaultFixtureDecisionService: {
      assertOnboardingReady: async (context) => {
        assert.deepEqual(context, { tenant: "t", enterpriseCode: "business" });
        return true;
      },
      enforce: async (request, action, subject) => {
        calls.decision++;
        assert.equal(action, "ONBOARDING");
        assert.deepEqual(subject, {
          subjectType: "CUSTOMER",
          subjectCode: "target@example.invalid",
          enterpriseCode: "business",
        });
        assert.equal(request.model, undefined);
        assert.equal(request.body, undefined);
        return decision;
      },
    },
    DefaultIdentityGovernanceService: {
      getSystemAuthData: () => ({ isSystem: true }),
    },
    DefaultCustomerEligibilityDecisionGovernanceService: {
      withRegistrationDecision: async (request, approval, operation) => {
        assert.equal(approval.eligible, true);
        assert.equal(request.model.authenticationIdentity, undefined);
        assert.equal(request.model.customerParticipation, undefined);
        return operation(request);
      },
    },
  };
  const owner = {
    ...customer,
    get: async () => ({ code: "SUC_FIND_00000", result: [] }),
    save: async request => {
      calls.save++;
      assert.equal(request.options.insertOnly, true);
      return { code: "SUC_SAVE_00000", result: { _id: "target-id", code: "target", loginId: request.model.loginId } };
    },
  };
  SERVICE.DefaultPipelineService = {
    start: async (name, request) => {
      assert.equal(name, "customerRegistrationHandlerPipeline");
      // Exercise the actual placement/eligibility step; other pipeline nodes are outside this fixture.
      return new Promise((resolve, reject) =>
        registration.createCustomer(
          request,
          {},
          {
            nextSuccess: (input, response) => resolve(response.success),
            error: (input, response, error) => reject(error),
          },
        ),
      );
    },
  };
  return {
    owner,
    calls,
    admissions,
    deactivate: () => (active = false),
    deny: () => (decision = { eligible: false, decisionId: "denied" }),
  };
}

test("import-shaped customer batch fails before writes when enterprise placement is absent", async () => {
  const f = fixture();
  await assert.rejects(
    f.owner.signUpAll({
      tenant: "t",
      authData: { userGroups: ["adminGroup"] },
      models: [
        {
          code: "target",
          loginId: "target@example.invalid",
          entCode: "business",
          import: true,
        },
      ],
    }),
    { code: "ERR_PROFILE_MEMBERSHIP_FORBIDDEN" },
  );
  assert.deepEqual(f.calls, { placement: 0, decision: 0, save: 0 });
});

test("placed registration evaluates the target Customer, not the administrative actor", async () => {
  const f = fixture();
  await f.owner.signUpAll({
    tenant: "t",
    enterprise: { code: "business" },
    authData: {
      loginId: "staff@example.invalid",
      principalType: "human",
      type: "Employee",
      entCode: "business",
    },
    models: [{ code: "target", loginId: "target@example.invalid" }],
  });
  assert.deepEqual(f.calls, { placement: 7, decision: 1, save: 1 });
});

test("placed registration still rejects cross-tenant placement before decision or writes", async () => {
  const f = fixture();
  await assert.rejects(
    f.owner.signUpAll({
      tenant: "other",
      enterprise: { code: "business" },
      models: [{ loginId: "target@example.invalid" }],
    }),
    { code: "ERR_PROFILE_MEMBERSHIP_FORBIDDEN" },
  );
  assert.deepEqual(f.calls, { placement: 1, decision: 0, save: 0 });
});

test("placed registration cannot bypass an explicit eligibility denial", async () => {
  const f = fixture();
  f.deny();
  await assert.rejects(
    f.owner.signUpAll({
      tenant: "t",
      enterprise: { code: "business" },
      models: [{ loginId: "target@example.invalid" }],
    }),
    { code: "ERR_PROFILE_MEMBERSHIP_FORBIDDEN" },
  );
  assert.deepEqual(f.calls, { placement: 6, decision: 1, save: 0 });
});

/** Returns a frozen nImport-owned metadata fixture, never a runtime approval. */
function metadata(overrides = {}) {
  return Object.freeze({
    moduleName: "profile",
    schemaName: "customer",
    operation: "signUpAll",
    tenant: "t",
    enterpriseCode: "business",
    ...overrides,
  });
}

test("preflight requires explicit active enterprise and active tenant for Customer signup only", async () => {
  const f = fixture();
  assert.equal(await registration.validateImportTarget(metadata()), true);
  for (const enterpriseCode of [undefined, "", "bad/code", "x".repeat(129)]) {
    await assert.rejects(
      registration.validateImportTarget(metadata({ enterpriseCode })),
      { code: "ERR_PROFILE_MEMBERSHIP_FORBIDDEN" },
    );
  }
  await assert.rejects(
    registration.validateImportTarget(metadata({ tenant: "other" })),
    { code: "ERR_PROFILE_MEMBERSHIP_FORBIDDEN" },
  );
  f.deactivate();
  await assert.rejects(registration.validateImportTarget(metadata()), {
    code: "ERR_PROFILE_MEMBERSHIP_FORBIDDEN",
  });
  const reads = f.calls.placement;
  for (const selection of [
    { schemaName: "address", operation: "saveAll" },
    { schemaName: "customer", operation: "updateAll" },
  ])
    assert.equal(
      await registration.validateImportTarget(metadata(selection)),
      true,
    );
  assert.equal(f.calls.placement, reads);
});

test("private admitted batch uses header placement without copying the administrative identity", async () => {
  const f = fixture();
  const request = {
    tenant: "t",
    authData: {
      loginId: "staff@example.invalid",
      entCode: "source",
      principalType: "human",
    },
    models: [{ code: "target", loginId: "target@example.invalid" }],
  };
  f.admissions.set(request, metadata());
  await f.owner.signUpAll(request);
  assert.equal(f.calls.save, 1);
  assert.equal(f.calls.decision, 1);
  assert.equal(request.enterprise, undefined);
  assert.equal(request.authData.entCode, "source");
  assert.ok(f.calls.placement >= 4);
});

test("copied request and body/header metadata cannot acquire private import placement", async () => {
  const f = fixture();
  const request = {
    tenant: "t",
    models: [{ loginId: "target@example.invalid" }],
  };
  f.admissions.set(request, metadata());
  let lookedUp = false;
  f.owner.get = async () => {
    lookedUp = true;
    return { result: [] };
  };
  await assert.rejects(
    f.owner.signUpAll({
      ...request,
      body: { enterpriseCode: "business", IMPORT: true },
      header: { options: metadata() },
    }),
    { code: "ERR_PROFILE_MEMBERSHIP_FORBIDDEN" },
  );
  assert.equal(lookedUp, false);
  assert.equal(f.calls.save, 0);
});

test("malformed admitted metadata fails before inventory or claims", async () => {
  const f = fixture();
  const request = {
    tenant: "t",
    models: [{ loginId: "target@example.invalid" }],
  };
  for (const value of [
    { ...metadata() },
    metadata({ schemaName: "employee" }),
    metadata({ operation: "saveAll" }),
    metadata({ tenant: "other" }),
    metadata({ IMPORT: true }),
  ]) {
    f.admissions.set(request, value);
    await assert.rejects(f.owner.signUpAll(request), {
      code: "ERR_PROFILE_MEMBERSHIP_FORBIDDEN",
    });
  }
  assert.equal(f.calls.save, 0);
  assert.equal(f.calls.decision, 0);
});

test("batch admission loss cannot fall back to signed actor enterprise", async () => {
  const f = fixture();
  const parent = { tenant: "t", authData: { entCode: "business" } };
  const child = { ...parent, model: { loginId: "target@example.invalid" } };
  f.admissions.set(parent, metadata());
  await registration.withRegistrationBatchPlacement(parent, async () => {
    await registration.withRegistrationPlacement(parent, child, async () => {
      f.admissions.delete(parent);
      await assert.rejects(registration.resolveRegistrationPlacement(child), {
        code: "ERR_PROFILE_MEMBERSHIP_FORBIDDEN",
      });
      await assert.rejects(registration.resolveRegistrationPlacement(parent), {
        code: "ERR_PROFILE_MEMBERSHIP_FORBIDDEN",
      });
    });
  });
  // Public mapped placement remains unchanged after the private callback lifetime.
  assert.deepEqual(await registration.resolveRegistrationPlacement(parent), {
    tenant: "t",
    enterpriseCode: "business",
  });
});

test("child cleanup occurs after callback failure and cloned children remain unadmitted", async () => {
  const f = fixture();
  const parent = { tenant: "t" },
    child = { tenant: "t" };
  f.admissions.set(parent, metadata());
  await assert.rejects(
    registration.withRegistrationPlacement(parent, child, async () => {
      assert.equal(
        (await registration.resolveRegistrationPlacement(child)).enterpriseCode,
        "business",
      );
      await assert.rejects(
        registration.resolveRegistrationPlacement({ ...child }),
        { code: "ERR_PROFILE_MEMBERSHIP_FORBIDDEN" },
      );
      throw new Error("fixture callback failure");
    }),
    /fixture callback failure/,
  );
  await assert.rejects(registration.resolveRegistrationPlacement(child), {
    code: "ERR_PROFILE_MEMBERSHIP_FORBIDDEN",
  });
});

test("fresh inactive tenant rejects even when the enterprise remains active", async () => {
  fixture();
  SERVICE.DefaultEnterpriseManagementService.retrieveEnterpriseForAccess =
    async () => ({
      tenantCode: "t",
      enterprise: {
        code: "business",
        active: true,
        tenant: { code: "t", active: false },
      },
    });
  await assert.rejects(registration.validateImportTarget(metadata()), {
    code: "ERR_PROFILE_MEMBERSHIP_FORBIDDEN",
  });
});

test("admitted import retains eligibility denial without a Customer write", async () => {
  const f = fixture();
  const request = {
    tenant: "t",
    models: [{ loginId: "target@example.invalid" }],
  };
  f.admissions.set(request, metadata());
  f.deny();
  await assert.rejects(f.owner.signUpAll(request), {
    code: "ERR_PROFILE_MEMBERSHIP_FORBIDDEN",
  });
  assert.equal(f.calls.save, 0);
  assert.equal(f.calls.decision, 1);
});

test("late placement loss during eligibility rejects before persistence", async () => {
  const f = fixture();
  const request = {
    tenant: "t",
    models: [{ loginId: "target@example.invalid" }],
  };
  f.admissions.set(request, metadata());
  SERVICE.DefaultFixtureDecisionService.enforce = async () => {
    f.deactivate();
    return { eligible: true, decisionId: "fixture-decision" };
  };
  await assert.rejects(f.owner.signUpAll(request), {
    code: "ERR_PROFILE_MEMBERSHIP_FORBIDDEN",
  });
  assert.equal(f.calls.save, 0);
});

test("changed live import metadata cannot retarget a pinned batch", async () => {
  const f = fixture();
  const parent = { tenant: "t", authData: { entCode: "business" } };
  f.admissions.set(parent, metadata());
  await registration.withRegistrationBatchPlacement(parent, async () => {
    f.admissions.set(parent, metadata({ enterpriseCode: "different" }));
    await assert.rejects(registration.resolveRegistrationPlacement(parent), {
      code: "ERR_PROFILE_MEMBERSHIP_FORBIDDEN",
    });
  });
  assert.equal(f.calls.save, 0);
});

test("selected metadata-owner override is supported without activating qualification flags", async () => {
  const f = fixture();
  const request = { tenant: "t" };
  f.admissions.set(request, metadata());
  const original = CONFIG.get;
  CONFIG.get = (key) =>
    key === "identityGovernance"
      ? {
          customerRegistration: {
            importPlacement: {
              metadataOwnerService: "DefaultCustomImportOwnerService",
            },
          },
        }
      : original(key);
  SERVICE.DefaultCustomImportOwnerService =
    SERVICE.DefaultModelImportProcessService;
  assert.deepEqual(await registration.resolveRegistrationPlacement(request), {
    tenant: "t",
    enterpriseCode: "business",
  });
  const defaults = require("../config/properties");
  assert.equal(
    defaults.data.dataReleases.targetValidators.profile,
    "DefaultCustomerRegistrationService",
  );
  assert.equal(defaults.profileCustomerParticipation.enabled, false);
  assert.equal(defaults.profileCustomerEligibility.enforcementQualified, false);
  assert.equal(
    defaults.enterpriseManagement.administrationConsent.enabled,
    false,
  );
});

test("preflight uses only configured eligibility readiness and requires literal true", async () => {
  const f = fixture();
  const owner = SERVICE.DefaultFixtureDecisionService;
  for (const result of [false, undefined, { ready: true }, "true"]) {
    owner.assertOnboardingReady = async () => result;
    await assert.rejects(registration.validateImportTarget(metadata()), {
      code: "ERR_PROFILE_ELIGIBILITY_OWNER",
    });
  }
  delete owner.assertOnboardingReady;
  await assert.rejects(registration.validateImportTarget(metadata()), {
    code: "ERR_PROFILE_ELIGIBILITY_OWNER",
  });
  assert.equal(f.calls.decision, 0);
  assert.equal(f.calls.save, 0);
});

test("preflight readiness errors contain only reviewed status codes, never provider details", async () => {
  fixture();
  SERVICE.DefaultFixtureDecisionService.assertOnboardingReady = async () => {
    const error = new Error("private provider configuration");
    error.code = "ERR_PROFILE_ELIGIBILITY_POLICY";
    throw error;
  };
  await assert.rejects(
    registration.validateImportTarget(metadata()),
    (error) => {
      assert.equal(error.code, "ERR_PROFILE_ELIGIBILITY_POLICY");
      assert.equal(error.message.includes("private"), false);
      return true;
    },
  );
  SERVICE.DefaultFixtureDecisionService.assertOnboardingReady = async () => {
    throw new Error("private unknown error");
  };
  await assert.rejects(registration.validateImportTarget(metadata()), {
    code: "ERR_PROFILE_ELIGIBILITY_OWNER",
  });
});

test("ordinary import preflight validates placement without optional eligibility collaborators", async () => {
  const f = fixture();
  const original = CONFIG.get;
  CONFIG.get = (key) =>
    key === "profileCustomerEligibility" ? { enabled: false } : original(key);
  delete SERVICE.DefaultFixtureDecisionService;
  assert.equal(await registration.validateImportTarget(metadata()), true);
  assert.equal(f.calls.placement, 1);
  assert.equal(f.calls.decision, 0);
  f.deactivate();
  await assert.rejects(registration.validateImportTarget(metadata()), {
    code: "ERR_PROFILE_MEMBERSHIP_FORBIDDEN",
  });
});

test("ordinary admitted import registers its target without eligibility or administrative identity copying", async () => {
  const f = fixture();
  const original = CONFIG.get;
  CONFIG.get = (key) =>
    key === "profileCustomerEligibility" ? { enabled: false } : original(key);
  delete SERVICE.DefaultFixtureDecisionService;
  delete SERVICE.DefaultCustomerEligibilityDecisionGovernanceService;
  const request = {
    tenant: "t",
    authData: { entCode: "source", principalType: "human" },
    models: [{ code: "target", loginId: "target@example.invalid" }],
  };
  f.admissions.set(request, metadata());
  await f.owner.signUpAll(request);
  assert.equal(f.calls.save, 1);
  assert.equal(f.calls.decision, 0);
  assert.equal(request.authData.entCode, "source");
});


test("the real registration pipeline runs only implemented steps and preserves a later verified extension", async t => {
  const old = new Map(["CONFIG","CLASSES","UTILS","SERVICE","PIPELINE","_"].map(key => [key,Object.getOwnPropertyDescriptor(global,key)]));
  const methods = ["toUpperCaseFirstChar","toLowerCaseFirstChar","toUpperCaseEachWord","toLowerCaseEachWord"];
  const strings = new Map(methods.map(key => [key,Object.getOwnPropertyDescriptor(String.prototype,key)]));
  t.after(() => {
    for (const [target, map] of [[global, old], [String.prototype, strings]])
      for (const [key, descriptor] of map) if (descriptor) Object.defineProperty(target,key,descriptor); else delete target[key];
  });
  const f = fixture();
  const base = "../../../../nodics.foundation/modules/";
  const pipeline = require(base + "nPipeline/src/service/pipeline/defaultPipelineService");
  const profile = require("../src/pipelines/pipelines").customerRegistrationHandlerPipeline;
  const defaultPipeline = require(base + "nPipeline/src/pipelines/pipelines").defaultPipeline;
  require(base + "nConfig/config/prescripts").addStringCamelCaseFunction();
  const log = {debug() {}, warn() {}, error() {}};
  global._ = require("lodash");
  global.UTILS = { generateUniqueCode: () => "test", isObject: _.isPlainObject };
  CLASSES.NodicsError.enrich = error => error;
  CLASSES.PipelineHead = require(base + "nPipeline/src/lib/pipelineHead");
  CLASSES.PipelineNode = require(base + "nPipeline/src/lib/pipelineNode");
  SERVICE.DefaultLoggerService = { createLogger: () => log, inheritRequestPrivacy() {}, isSensitiveRequest: () => true };
  SERVICE.DefaultPipelineService = {...pipeline, LOG: log};
  SERVICE.DefaultCustomerRegistrationService = {...registration, LOG: log};
  const baseGet = CONFIG.get;
  CONFIG.get = key => key === "identityGovernance" ? {
    ...baseGet(key), customerRegistration: { ...baseGet(key).customerRegistration, group: "customer", principalType: "customer", active: true },
  } : baseGet(key);
  const steps = ["validateRequest","validateIfCustomerExist","validateConfirmPassword","createCustomer"];
  assert.deepEqual(Object.keys(profile.nodes), steps);
  for (const [index, step] of steps.entries()) {
    assert.equal(profile.nodes[step].handler, "DefaultCustomerRegistrationService." + step);
    assert.equal(typeof SERVICE.DefaultCustomerRegistrationService[step], "function");
    assert.equal(profile.nodes[step].success, steps[index+1] || "successEnd");
  }
  global.PIPELINE = {defaultPipeline, customerRegistrationHandlerPipeline: structuredClone(profile)};
  const make = () => ({tenant:"t",enterprise:{code:"business"},authData:{principalType:"human",type:"Employee",entCode:"business"},
    model:{loginId:"target@example.invalid", password:{password:"synthetic",confirmPassword:"synthetic"}}});
  const first = await f.owner.signUp(make());
  assert.equal(first.result.code,"target");
  assert.equal(f.calls.save,1);
  const invalid = make(); invalid.model.password.confirmPassword = "mismatch";
  await assert.rejects(f.owner.signUp(invalid), {code:"ERR_PRFL_00003"});
  assert.equal(f.calls.save,1);
  // A later module still supplies its own complete node and implementation.
  const selected = PIPELINE.customerRegistrationHandlerPipeline.nodes;
  selected.createCustomer.success = "additionalApprovalEvidence";
  selected.additionalApprovalEvidence = {type:"function",handler:"DefaultRegistrationExtension.evidence",success:"successEnd"};
  let calls = 0;
  SERVICE.DefaultRegistrationExtension = {evidence: (request,response,process) => {
    calls++; assert.equal(request.tenant,"t"); assert.equal(response.success.result.code,"target");
    process.nextSuccess(request,response);
  }};
  await f.owner.signUp(make());
  assert.equal(calls,1);
  f.deny();
  await assert.rejects(f.owner.signUp(make()), {code:"ERR_PROFILE_MEMBERSHIP_FORBIDDEN"});
  assert.equal(f.calls.save,2); assert.equal(calls,1);
});

test('customer login-format validation uses the routed tenant and keeps rejected identities out of errors', async t => {
  const prior = { CONFIG: global.CONFIG, SERVICE: global.SERVICE };
  t.after(() => Object.assign(global, prior));
  const intercept = require('../src/service/interceptors/defaultCustomerLoginIdInterceptorService');
  const validator = require('../src/service/validators/defaultLoginIdAsEmailValidatorService');
  const defaults = require('../config/properties').profile;
  const scopes = [];
  global.CONFIG = { get(key, tenant) {
    assert.equal(key, 'profile');
    scopes.push(tenant);
    return tenant === 'strict' ? { ...defaults, loginIdFormat: 'email' } : defaults;
  } };
  global.SERVICE = { DefaultLoginIdAsEmailValidatorService: validator };
  const input = loginId => ({ tenant: 'strict', model: { tenant: 'default', loginId } });
  assert.equal(await intercept.validateLoginId(input('guest')), true);
  assert.equal(await intercept.validateLoginId(input('fixture@example.invalid')), true);
  await assert.rejects(intercept.validateLoginId(input('rejected-example')), error =>
    error instanceof Error && !error.message.includes('rejected-example'));
  assert.equal(await intercept.validateLoginId({ tenant: 'default', model: { loginId: 'arbitrary' } }), true);
  assert.deepEqual(scopes, ['strict', 'strict', 'strict', 'default']);
});

test("batch signup rejects uncertain absence and a conflicting insert receipt", async () => {
  const f = fixture();
  const request = { tenant: "t", authData: { entCode: "source", principalType: "human" },
    models: [{ code: "target", loginId: "target@example.invalid" }] };
  f.admissions.set(request, metadata());
  const get = f.owner.get;
  f.owner.get = async () => ({ code: "SUC_FIND_00000", acknowledged: false, result: [] });
  await assert.rejects(f.owner.signUpAll(request), { code: "ERR_PRFL_00003" });
  assert.equal(f.calls.save, 0);
  f.owner.get = get;
  const save = f.owner.save;
  f.owner.save = async input => {
    const receipt = await save(input);
    return { ...receipt, result: { ...receipt.result, loginId: "other@example.invalid" } };
  };
  await assert.rejects(f.owner.signUpAll(request), { code: "ERR_PRFL_00003" });
  assert.equal(f.calls.save, 1);
});
