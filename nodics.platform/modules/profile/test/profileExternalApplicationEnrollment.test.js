/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module profile/test/profileExternalApplicationEnrollment.test
 * @description Checks discovery of the installed application owner and Enterprise-specific external identity
 *   enrollment.
 * @layer test
 * @owner profile
 * @override Extend the profile test fixtures and expectations when this owner contract changes.
 */

const assert = require("node:assert/strict");
const { beforeEach, test } = require("node:test");
const owner = require("../src/service/identity/defaultExternalApplicationEnrollmentService");

const partner = { code: "partner", active: true, tenant: { code: "tenantA", active: true } };
const another = { code: "another", active: true, tenant: { code: "tenantA", active: true } };
const foreign = { code: "foreign", active: true, tenant: { code: "tenantB", active: true } };
const config = { waste: { application: {
  projectModuleName: "sample.app", requiredScenarioModules: ["waste", "locality"],
} } };
const actor = { loginId: "admin" };
const request = payload => ({ authData: actor, payload });
const target = { applicationCode: "sample.app", enterpriseCode: "partner" };
const create = {
  ...target, active: true, expectedRevision: null, credentialReference: "telegram.bot.sample",
};
const contribution = {
  authData: actor,
  contribution: { moduleName: "sample.app", dataType: "sample", selectionPolicy: "EXPLICIT" },
};

let rows;
let inspections;
let descriptorReads;
let activeModules;
beforeEach(() => {
  global.UTILS = require("../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils");
  rows = new Map();
  inspections = [];
  descriptorReads = [];
  activeModules = ["sample.app", "other.app"];
  global.CLASSES = { NodicsError: class extends Error {
    constructor(code) {
      super(code);
      this.code = code;
    }
  } };
  global.CONFIG = {
    get: key => key === "runtimeRole" ? { publication: "OPERATIONAL" } : undefined,
    getProperties: () => config,
  };
  global.NODICS = {
    getActiveModules: () => activeModules,
    getRawModule: name => ({ metaData: { nodics: { kind: name === "sample.app" ? "content-pack" : "application" } } }),
    getCustomHome: () => "/project",
    getNodicsHome: () => "/framework/nodics.foundation",
  };
  global.SERVICE = {
    DefaultSecuredRequestPipelineService: { hasPlatformFullAccess: command => command.authData === actor },
    DefaultModuleService: { isLocalModuleActive: name => name === "profile" },
    DefaultIdentityCatalogueGovernanceService: {
      authorize: async (command, options) => {
        assert.deepEqual(options, { fullAccess: true });
        if (command.authData !== actor) throw new Error("Native Platform administrator required");
      },
    },
    DefaultFrameworkInitializerService: {
      createModulePropertyReader: ({ roots }) => {
        assert.deepEqual(roots, { project: "/project", framework: "/framework" });
        return (module, path) => {
          descriptorReads.push([module, path]);
          if (module === "waste" || module === "other.app") return { provider: "TELEGRAM", requireBrowserHandoff: true };
        };
      },
    },
    DefaultEnterpriseService: {
      retrieveEnterprise: async code => [partner, another, foreign].find(record => record.code === code),
    },
    DefaultIdentityGovernanceService: { getSystemAuthData: () => ({ isSystem: true }) },
    DefaultDataReleaseService: {
      readContributionPayload: async (release, installer, file) => {
        assert.equal(release, contribution.contribution);
        assert.equal(installer, "EXTERNAL_APPLICATION_ENROLLMENT");
        assert.equal(file, "externalApplicationEnrollment.json");
        return { enterpriseCode: "partner", credentialReference: "telegram.bot.sample" };
      },
    },
    DefaultExternalIdentityApplicationService: {
      get: async command => {
        assert.equal(owner.guardRead(command), true);
        assert.equal(command.options.skipItemCache, true);
        inspections.push(command);
        const result = [...rows.values()].filter(({ tenant, model }) =>
          tenant === command.tenant && Object.entries(command.query).every(([key, value]) => value === model[key]));
        return { code: "SUC_FIND_00000", result: result.map(row => row.model).slice(0, command.searchOptions.pageSize) };
      },
      save: async command => {
        assert.equal(owner.guardWrite(command), true);
        assert.equal(command.model.revision, 0);
        assert.equal(command.options.insertOnly, undefined);
        assert.equal(rows.has(command.model.code), false);
        rows.set(command.model.code, { tenant: command.tenant, model: { ...command.model, revision: 1 } });
        return { code: "SUC_SAVE_00000", result: rows.get(command.model.code).model };
      },
      update: async command => {
        assert.equal(owner.guardWrite(command), true);
        const entry = rows.get(command.query.code);
        assert.equal(entry.tenant, command.tenant);
        assert.equal(entry.model.revision, command.query.revision);
        entry.model = { ...entry.model, ...command.model, revision: command.query.revision + 1 };
        return { code: "SUC_UPD_00000", result: { matchedCount: 1, modifiedCount: 1 } };
      },
    },
  };
});

test("derives the installed owner and isolates enrollment by exact Enterprise and its tenant", async () => {
  const inspect = () => owner.inspect(request({ ...target, includeChoices: true }));
  assert.equal((await inspect()).data.current, null);
  const created = await owner.configure(request(create));
  assert.deepEqual((await inspect()).data, { ...target, current: created.data, available: true });
  assert.equal(created.data.revision, 1);
  assert.equal([...rows.values()][0].tenant, "tenantA");
  assert.deepEqual(await owner.resolve("sample.app", partner), {
    code: "sample.app", provider: "TELEGRAM", requireBrowserHandoff: true,
    enterpriseCode: "partner", active: true, enabled: true, credentialReference: "telegram.bot.sample",
  });
  assert.equal(await owner.resolve("sample.app", another), undefined);
  assert.equal(await owner.resolve("sample.app", foreign), undefined);
  assert.ok(descriptorReads.some(([module, path]) => module === "waste" && path[2] === "telegramIdentity"));
  assert.ok(descriptorReads.every(([module]) => module !== "sample.app"));
  assert.equal(inspections.at(-1).tenant, "tenantB");
  assert.throws(() => owner.guardRead({ isSystem: true }));
  assert.throws(() => owner.guardWrite({ isSystem: true }));
  assert.throws(() => owner.guardRemove());
  await assert.rejects(owner.configure({ ...request(create), authData: {} }), /Native Platform administrator/);
  await assert.rejects(owner.configure(request({ ...create, tenant: "tenantB" })), /ERR_PROFILE_EXTERNAL_UNAVAILABLE/);
  await assert.rejects(owner.configure(request({ ...create, credentialReference: "telegram.constructor.bot",
    enterpriseCode: "another" })), /ERR_PROFILE_EXTERNAL_UNAVAILABLE/);
});

test("enrollment stops if the initiating grant or Enterprise placement changes before persistence", async () => {
  const governance = SERVICE.DefaultIdentityCatalogueGovernanceService;
  const authorize = governance.authorize;
  let calls = 0;
  governance.authorize = async (...args) => {
    await authorize(...args);
    if (++calls === 2) throw new Error("Revoked");
  };
  await assert.rejects(owner.configure(request(create)), /Revoked/);
  assert.equal(rows.size, 0);
  governance.authorize = authorize;
  await owner.configure(request(create));
  let reads = 0;
  SERVICE.DefaultEnterpriseService.retrieveEnterprise = async () => ++reads === 1 ?
    partner : { ...partner, tenant: { code: "another", active: true } };
  await assert.rejects(owner.configure(request({ ...target, expectedRevision: 1, active: false })), /ERR_PROFILE_EXTERNAL_UNAVAILABLE/);
  assert.equal([...rows.values()][0].model.active, true);
});

test("retains a disabled record, fails stale or changed identity edits, and does not replay Sample", async () => {
  assert.deepEqual(await owner.preflightContribution(contribution), { ready: true, retained: false });
  assert.deepEqual((await owner.installContribution(contribution)).data, { added: 1, retained: 0 });
  const disabled = await owner.configure(request({ ...target, expectedRevision: 1, active: false }));
  assert.equal(disabled.data.revision, 2);
  assert.equal((await owner.resolve("sample.app", partner)).enabled, false);
  assert.equal(await owner.resolveTelegramCredentialReference("tenantA", { activeOnly: true }), undefined);
  assert.equal(await owner.resolveTelegramCredentialReference("tenantA"), "telegram.bot.sample");
  assert.equal(await owner.resolveTelegramCredentialReference("tenantB"), undefined);
  assert.deepEqual((await owner.installContribution(contribution)).data, { added: 0, retained: 1 });
  assert.equal((await owner.resolve("sample.app", partner)).enabled, false);
  await assert.rejects(owner.configure(request({ ...target, expectedRevision: 1, active: true })), /ERR_PROFILE_EXTERNAL_CONFLICT/);
  await assert.rejects(owner.configure(request({ ...create, expectedRevision: 2, credentialReference: "telegram.bot.foreign" })), /ERR_PROFILE_EXTERNAL_CONFLICT/);
});

test("rejects ambiguous authoring selection and reloads only a known stored slot", async () => {
  await owner.configure(request(create));
  await owner.configure(request({ ...create, applicationCode: "other.app", credentialReference: "telegram.bot.other" }));
  await assert.rejects(owner.resolveTelegramCredentialReference("tenantA"), /ERR_SYS_00002/);
  assert.equal(await owner.resolveTelegramCredentialReference("tenantA", { activeOnly: true }), undefined);
  const known = { selectedReference: "telegram.bot.other" };
  assert.equal(await owner.resolveTelegramCredentialReference("tenantA", known), "telegram.bot.other");
  assert.equal(await owner.resolveTelegramCredentialReference("tenantB", known), undefined);
  activeModules = ["sample.app"];
  assert.equal((await owner.resolve("other.app", partner)).enabled, false);
  assert.equal(await owner.resolveTelegramCredentialReference("tenantA", { activeOnly: true }), "telegram.bot.sample");
});

test("Sample preflight requires a complete owner read before treating an admission as absent", async () => {
  const service = SERVICE.DefaultExternalIdentityApplicationService;
  for (const response of [
    { result: [] },
    { code: "ERR_FIND_00000", result: [] },
    { code: "SUC_FIND_00000", result: [], errors: ["unavailable"] },
    { code: "SUC_FIND_00000", result: [], acknowledged: false },
    { code: "SUC_FIND_00000", result: [], count: 1 },
    { code: "SUC_FIND_00000", result: [null] },
  ]) {
    service.get = async () => response;
    await assert.rejects(owner.preflightContribution(contribution), { code: "ERR_PROFILE_EXTERNAL_UNAVAILABLE" });
  }
});

test("an ambiguous save cannot acknowledge an application enrollment even after the data was written", async () => {
  const port = SERVICE.DefaultExternalIdentityApplicationService;
  const save = port.save;
  port.save = async command => ({ ...(await save(command)), acknowledged: false });
  await assert.rejects(owner.configure(request(create)));
});

test("Profile resolves only an active pack's exact application binding and honors an explicit empty selection", () => {
  const binding = { sourceModule: "waste", applicationCodePath: "waste.application.code" };
  NODICS.getRawModule = () => ({ metaData: { nodics: { kind: "content-pack", salesChannelApplication: binding } } });
  const application = { projectModuleName: "sample.app", code: "SAMPLE" };
  CONFIG.getProperties = () => ({ waste: { application } });
  assert.equal(owner.descriptor("sample.app").provider, "TELEGRAM");
  binding.sourceModule = "other.app";
  assert.equal(owner.descriptor("sample.app"), undefined);
  binding.sourceModule = "waste";
  application.requiredScenarioModules = [];
  assert.equal(owner.descriptor("sample.app"), undefined);
  delete application.requiredScenarioModules;
  activeModules = [];
  assert.equal(owner.descriptor("sample.app"), undefined);
});

test("Enterprise status uses current access, omits enrollment details and never grants configuration", async () => {
  const created = await owner.configure(request(create));
  const entry = { tenant: "tenantA", authData: { entCode: "partner", tenant: "tenantA" },
    payload: { ...target, includeChoices: true } };
  let checks = 0;
  SERVICE.DefaultEnterpriseMembershipService = {
    async verifyEnterpriseOperator(input, enterprise, permission) {
      assert.equal(input, entry);
      assert.equal(enterprise, "partner");
      assert.equal(permission, "profile.enterpriseAccess.search");
      checks++;
    },
  };
  assert.deepEqual((await owner.inspect(entry)).data, { ...target, readOnly: true, active: true });
  assert.equal(checks, 2);
  await assert.rejects(owner.configure(entry));
  for (const invalid of [{ enterpriseCode: "another" }, { enterpriseCode: "foreign" }, { credentialReference: "private" }])
    await assert.rejects(owner.inspect({ ...entry, payload: { ...entry.payload, ...invalid } }), { code: "ERR_PROFILE_EXTERNAL_UNAVAILABLE" });
  await owner.configure(request({ ...target, active: false, expectedRevision: created.data.revision }));
  assert.deepEqual((await owner.inspect(entry)).data, { ...target, readOnly: true, active: false });
  entry.tenant = entry.authData.tenant = "tenantB";
  await assert.rejects(owner.inspect(entry), { code: "ERR_PROFILE_EXTERNAL_UNAVAILABLE" });
  entry.tenant = entry.authData.tenant = "tenantA";
  SERVICE.DefaultEnterpriseMembershipService.verifyEnterpriseOperator = async () => {
    if (++checks % 2 === 1) throw Error("revoked");
  };
  await assert.rejects(owner.inspect(entry), /revoked/);
});
