/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics - Copyright (c) 2026. Governed by the root LICENSE. */
/**
 * @module installer/test/readOnlyAcceptance
 * @description Verifies composed routes, canonical grants, read-only plans, containment, bounded redaction,
 *   observed ports and deployment overrides.
 * @layer test
 * @owner installer
 * @override Extend the installer test fixtures and expectations when this owner contract changes.
 */
const { test, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const net = require("node:net");
const owner = require("../src/service/defaultInstallerApplicationBuilderService");
const controller = require("../src/controller/defaultInstallerApplicationBuilderController");
const security = require("../../../../nodics.foundation/modules/nRouter/src/service/request/defaultSecuredRequestPipelineService");
const permission = require("../src/service/defaultInstallerPermissionService");
const config = require("../src/service/defaultInstallerConfigurationService");
const routes = require("../src/router/routers");
const router = require("../../../../nodics.foundation/modules/nRouter/src/service/router/defaultRouterService");
const root = fs.mkdtempSync(path.join(os.tmpdir(), "builder-read-only-"));
const workspace = path.join(root, "customer");
const outside = path.join(root, "outside");
fs.mkdirSync(workspace);
fs.mkdirSync(outside);
let selection = { workspace: { allowedRoots: [workspace] } };
let deployment = { code: "teamReview", class: "QA" };
global.NODICS = {
  getEnvironmentName: () => "partner.project",
  getRawModules: () => ({
    project: { metaData: { name: "partner.project", nodics: { applicationBuilder: {
      presets: { apparel: { selected: ["storefront"], composition: "demo", storefront: "web" } },
      compositions: [{ code: "demo", frontend: "web", domains: ["apparel"] }],
    } } } },
    group: { metaData: { name: "storefront", nodics: { kind: "group",
      applicationBuilder: { presets: { apparel: { domains: ["APPAREL"] } } } } } },
  }),
};
global._ = require("lodash");
global.CONFIG = {
  get: (k) =>
    ({
      installer: { applicationBuilder: selection },
      environment: deployment,
      servers: { options: { contextRoot: "nodics" } },
      identityGovernance: {
        principalPolicy: { serviceGroup: "internalServiceUserGroup" },
      },
      defaultTenant: "default",
      defaultEnterprise: "default",
      routeActionAuthorization: {},
    })[k],
};
global.SERVICE = { DefaultSecuredRequestPipelineService: security };
after(() => fs.rmSync(root, { recursive: true, force: true }));
const request = (body = {}, permissions = ["installer.workspace.plan"]) => ({
  tenant: "default",
  authData: {
    principalType: "human",
    tokenType: "access",
    authenticationMethod: "PASSWORD",
    tenant: "default",
    entCode: "default",
    loginId: "fixture",
    permissions,
  },
  payload: {
    workspaceRoot: workspace,
    applicationName: "example.app",
    accelerator: "apparel",
    ...body,
  },
});
test("actual nRouter composition matches the advertised read-only catalog exactly once", () => {
  const actual = [];
  global.NODICS = { ...global.NODICS, addRouter: () => {} };
  global.SERVICE.DefaultRouterOperationService = {
    get: (_, d) => actual.push(d.url),
    post: (_, d) => actual.push(d.url),
  };
  for (const [groupName, group] of Object.entries(routes.installer))
    for (const [routerName, routerDef] of Object.entries(group))
      router.prepareRouter({
        groupName,
        routerName,
        routerDef,
        urlPrefix: "installer",
        moduleName: "installer",
        moduleRouter: {},
      });
  const expected =
    require("../src/service/defaultInstallerOperationCatalogService")
      .listOperations()
      .filter((x) => !x.mutating)
      .map((x) => x.route);
  assert.deepEqual(actual.sort(), [...expected, "/nodics/installer/v0/builds/:command"].sort());
  assert(actual.every((x) => !x.includes("/v0/nodics/")));
});
test("canonical Platform full access works; a forged wildcard, request-body permission and service identity do not", async () => {
  let r = request({}, ["*"]);
  r.authData.userGroups = [{ code: "platformAdministratorUserGroup" }];
  assert.equal((await owner.setupPlan(r)).data.valid, true);
  assert.throws(() =>
    permission.assertPermission(request({}, ["*"]), "installer.workspace.plan"),
  );
  r = request({}, []);
  r.payload.permissions = ["*"];
  assert.throws(() =>
    permission.assertPermission(r, "installer.workspace.plan"),
  );
  r = request();
  r.authData.principalType = "service";
  assert.throws(() =>
    permission.assertPermission(r, "installer.workspace.plan"),
  );
});
test("controller failures are non-success HTTP outcomes and never disclose raw filesystem errors", async () => {
  let r = await controller.setupPlan(request({}, []));
  assert.equal(r.status, "FAILED");
  assert.equal(String(r.responseCode), "403");
  assert(r.code.startsWith("ERR_"));
  const e = new Error("ENOENT /private/secret/password");
  const safe =
    require("../src/service/defaultInstallerResponseService").failure(
      {},
      "setup.plan",
      e,
    );
  assert(!JSON.stringify(safe).includes("/private/"));
  assert.equal(String(safe.responseCode), "503");
});
test("unconfigured allowlists refuse caller-supplied self-authorization; disabled operations remain unavailable", async () => {
  selection = {};
  let r = await controller.setupPlan(
    request({ allowedWorkspaceRoots: [workspace] }),
  );
  assert.equal(r.status, "FAILED");
  selection = { enabled: false };
  r = await controller.info(request({}, ["installer.workspace.view"]));
  assert.equal(String(r.responseCode), "503");
  selection = { workspace: { allowedRoots: [workspace] } };
});
test("Local planning uses the selected project root and honours an explicitly closed workspace", async (t) => {
  const prior = { selection, deployment, nodics: global.NODICS };
  t.after(() => {
    selection = prior.selection;
    deployment = prior.deployment;
    global.NODICS = prior.nodics;
  });
  global.NODICS = { ...global.NODICS, getCustomHome: () => workspace };
  selection = {};
  assert.equal(config.getApplicationBuilderConfig().workspace.allowedRoots.length, 0);
  deployment = { code: "operatorWorkspace", class: "LOCAL" };
  assert.deepEqual(config.getApplicationBuilderConfig().workspace.allowedRoots, [workspace]);
  assert.equal(config.getApplicationBuilderConfig().buildExecution.enabled, false);
  assert.equal((await owner.setupPlan(request())).data.valid, true);
  assert.equal(String((await controller.setupPlan(request({ workspaceRoot: outside }))).responseCode), "403");

  for (const allowedRoots of [[], null]) {
    selection = { workspace: { allowedRoots } };
    assert.equal((await controller.setupPlan(request())).status, "FAILED");
    assert.deepEqual(config.getApplicationBuilderConfig().workspace.allowedRoots, []);
  }
  selection = { workspace: { allowedRoots: [outside] } };
  assert.deepEqual(config.getApplicationBuilderConfig().workspace.allowedRoots, [outside]);
  assert.equal(String((await controller.setupPlan(request())).responseCode), "403");
});

test("workspace and evidence symlinks cannot escape the approved root", async () => {
  fs.symlinkSync(outside, path.join(workspace, "escape"));
  let r = await controller.setupPlan(
    request({ workspaceRoot: path.join(workspace, "escape") }),
  );
  assert.equal(String(r.responseCode), "403");
  fs.writeFileSync(path.join(outside, "private.txt"), "must never be returned");
  fs.symlinkSync(
    path.join(outside, "private.txt"),
    path.join(workspace, ".nodics-workspace.json"),
  );
  r = await controller.evidenceRead(
    request({ evidenceFile: ".nodics-workspace.json" }, [
      "installer.workspace.evidence.read",
    ]),
  );
  assert.equal(String(r.responseCode), "403");
  fs.unlinkSync(path.join(workspace, ".nodics-workspace.json"));
});
test("evidence is bounded before reading and unterminated private keys are redacted", async () => {
  selection = {
    workspace: { allowedRoots: [workspace], maxEvidenceBytes: 96 },
  };
  fs.mkdirSync(path.join(workspace, ".nodics-installer"));
  fs.writeFileSync(
    path.join(workspace, ".nodics-installer", "setup.log"),
    "-----BEGIN PRIVATE KEY-----\n" + "secret".repeat(300),
  );
  const r = await owner.evidenceRead(
    request({ evidenceFile: "setup.log" }, [
      "installer.workspace.evidence.read",
    ]),
  );
  assert.equal(r.data.evidence[0].truncated, true);
  assert(!JSON.stringify(r.data).includes("secret"));
  assert(r.redactions.includes("private-key"));
  selection = { workspace: { allowedRoots: [workspace] } };
});
test("evidence uses the installed owner redactor and keeps baseline protections", async t => {
  const baseline = require("../src/service/defaultInstallerRedactionService");
  const loaded = {
    ...baseline,
    secretPatterns: [...baseline.secretPatterns, {
      code: "project-reference",
      pattern: /private-fixture-label/g,
      replacement: baseline.REDACTED,
    }],
  };
  const previous = global.SERVICE.DefaultInstallerRedactionService;
  global.SERVICE.DefaultInstallerRedactionService = loaded;
  t.after(() => {
    if (previous) global.SERVICE.DefaultInstallerRedactionService = previous;
    else delete global.SERVICE.DefaultInstallerRedactionService;
  });
  const dir = path.join(workspace, ".nodics-installer");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "setup.log"), "private-fixture-label password=fixture");
  const result = await owner.evidenceRead(request({ evidenceFile: "setup.log" }, [
    "installer.workspace.evidence.read",
  ]));
  assert(result.redactions.includes("project-reference"));
  assert(result.redactions.includes("password-assignment"));
  assert(!result.data.evidence[0].content.includes("fixture"));
});
test("preflight observes a genuinely occupied loopback port and keeps invalid evidence unknown", async () => {
  const server = net.createServer();
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  try {
    const result = await owner.workspacePreflight(
      request({ ports: [server.address().port, "bad"] }, [
        "installer.workspace.view",
      ]),
    );
    assert.deepEqual(
      result.data.ports.map((x) => [x.bound, x.observation]),
      [
        [true, "IN_USE"],
        [null, "INVALID"],
      ],
    );
  } finally {
    await new Promise((r) => server.close(r));
  }
});
test("installed owner templates offer a single domain without declaring a project preset or enabling a build", t => {
  const prior = { NODICS: global.NODICS, SERVICE: global.SERVICE };
  t.after(() => Object.assign(global, prior));
  const framework = path.resolve(__dirname, "../../../..");
  const group = relative => {
    const directory = path.join(framework, relative);
    return { path: directory, metaData: require(path.join(directory, "package.json")) };
  };
  const metadata = { name: "new.customer", nodics: { kind: "application" } };
  const modules = {
    project: { metaData: metadata },
    base: group("nodics.commerce"),
    accelerator: group("nodics.accelerators/modules/agora"),
  };
  global.NODICS = {
    getEnvironmentName: () => metadata.name,
    getNodicsHome: () => path.join(framework, "nodics.foundation"),
    getRawModules: () => modules,
    resolveConfigurationModuleName: name => name === "commerce" ? "nodics.commerce" : name,
  };
  global.SERVICE = {
    DefaultFrameworkInitializerService: require("../../../../nodics.foundation/modules/nConfig/src/service/DefaultFrameworkInitializerService"),
  };
  const defaults = config.getApplicationBuilderConfig();
  assert.deepEqual(defaults.planning.supportedAccelerators, ["apparel"]);
  assert.equal(defaults.planning.defaultAccelerator, "apparel");
  assert.equal(defaults.buildExecution.enabled, false);
  assert.deepEqual(defaults.buildExecution.allowedPresets, []);
  assert.deepEqual(config.planningChoices({ supportedAccelerators: [] }).supportedAccelerators, []);
  metadata.nodics.applicationBuilder = { presets: {}, compositions: [] };
  assert.deepEqual(config.planningChoices({}).supportedAccelerators, []);
  const builder = metadata.nodics.applicationBuilder;
  builder.presets.apparel = { storefront: "partner" };
  builder.compositions.push({ code: "apparel", frontend: "partner" });
  assert.deepEqual(config.planningChoices({}).supportedAccelerators, ["apparel"]);
  builder.presets.apparel.domains = ["UNRELATED"];
  assert.deepEqual(config.planningChoices({}).supportedAccelerators, []);
  delete builder.presets.apparel.domains;
  builder.compositions[0].domains = ["unrelated"];
  assert.deepEqual(config.planningChoices({}).supportedAccelerators, []);
  delete metadata.nodics.applicationBuilder;
  delete modules.accelerator;
  assert.deepEqual(config.planningChoices({}).supportedAccelerators, []);
});

test("partial configuration overrides inherit defaults; valid plans create no files and invalid vendor selections produce no plan", async t => {
  const prior = global.NODICS;
  t.after(() => { global.NODICS = prior; });
  const project = { presets: {}, compositions: [] };
  const group = { presets: {} };
  const add = code => {
    project.presets[code] = { selected: ["partner"], composition: code, storefront: "shop" };
    project.compositions.push({ code, frontend: "shop", domains: [code] });
    group.presets[code] = { domains: [code.toUpperCase()] };
  };
  global.NODICS = { getEnvironmentName: () => "customer", getRawModules: () => ({
    customer: { metaData: { name: "customer", nodics: { applicationBuilder: project } } },
    "suite.partner": { metaData: { name: "suite.partner", nodics: { kind: "group", applicationBuilder: group } } },
  }), resolveConfigurationModuleName: name => name === "partner" ? "suite.partner" : name };
  assert.deepEqual(config.getApplicationBuilderConfig().planning.supportedAccelerators, []);
  add("apparel");
  group.presets.apparel.domains.push("APPAREL");
  assert.deepEqual(config.getApplicationBuilderConfig().planning.supportedAccelerators, []);
  group.presets.apparel.domains.pop();
  assert.equal(config.getApplicationBuilderConfig().planning.defaultAccelerator, "apparel");
  selection = {
    workspace: { allowedRoots: [workspace] },
    presentation: { plan: "Inspect intent" },
  };
  assert(
    config
      .getApplicationBuilderConfig()
      .planning.supportedAccelerators.includes("apparel"),
  );
  const before = fs.readdirSync(workspace).sort();
  let r = await owner.setupPlan(request());
  assert.equal(r.data.plan.firstEnvironment, "teamReview");
  const schema = routes.installer.setup.plan.requestBody.content["application/json"].schema;
  add("partner-preset");
  assert.equal(config.getApplicationBuilderConfig().planning.defaultAccelerator, undefined);
  selection.planning = { supportedAccelerators: ["partner-preset", "absent"] };
  assert.deepEqual(config.getApplicationBuilderConfig().planning.supportedAccelerators, ["partner-preset"]);
  for (const field of ["accelerator", "applicationType", "siteType"]) {
    assert.deepEqual(schema.properties[field], { type: "string", minLength: 1 });
    const partner = await owner.setupPlan(request({ accelerator: undefined, [field]: "partner-preset" }));
    assert.equal(partner.data.valid, true);
    assert.equal(partner.data.requested.accelerator, "partner-preset");
  }
  const unavailable = await owner.setupPlan(request({ accelerator: "unselected" }));
  assert.equal(unavailable.data.valid, false);
  assert.equal(unavailable.data.plan, null);
  delete selection.planning;
  const alternate = await owner.setupPlan(request({ environment: "Partner_UAT" }));
  assert.equal(alternate.data.plan.firstEnvironment, "Partner_UAT");
  assert.equal(r.data.plan.dryRunOnly, true);
  assert.equal(
    config.getApplicationBuilderConfig().presentation.plan,
    "Inspect intent",
  );
  r = await owner.setupPlan(request({ applicationName: "nodics.ai" }));
  assert.equal(r.data.valid, false);
  assert.equal(r.data.plan, null);
  r = await owner.setupPlan(request({ environment: "../unsafe" }));
  assert.equal(r.data.valid, false);
  assert.deepEqual(fs.readdirSync(workspace).sort(), before);
  selection = { workspace: { allowedRoots: [workspace] } };
});
test('native navigation keeps its read intent vocabulary separate from the planning operation catalog',()=>{const cap=require('../src/service/defaultInstallerBackofficeCapabilityService').getCapability();assert(cap.navigation[0].lifecycleActions.every(x=>['READ','VERIFY'].includes(x.intent)));assert.equal(require('../src/service/defaultInstallerOperationCatalogService').listOperations().find(x=>x.code==='setup.plan').intent,'PLAN');});
