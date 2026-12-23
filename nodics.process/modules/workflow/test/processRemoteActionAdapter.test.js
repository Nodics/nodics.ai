/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module workflow/test/processRemoteActionAdapter
 * @description Exercises the actual Process lifecycle, scoped remote claims and Editorial domain mutation
 *   using isolated stores.
 * @layer test
 * @owner workflow
 * @override Extend the workflow test fixtures and expectations when this owner contract changes.
 */
const assert = require("node:assert/strict");
const test = require("node:test");
const _ = require("lodash");
const registry = require("../src/service/operation/defaultProcessActionAdapterRegistryService");
/** Exposes fixture owner declarations through the same selected-publication reader as nConfig. */
function fixtureGraph(owners) {
  return {
    selectedModuleMetadata: (key, publication) => publication === "STAGED"
      ? Object.keys(owners).map(moduleName => ({ moduleName, value: "capability" })) : [],
    readSelectedModuleProperty: (owner, path) => {
      assert.deepEqual(path, ["process", "actionAdapters", "definitions"]);
      return owners[owner]();
    },
  };
}
test("short configured no-op owner preserves its canonical action identity and replay", async t => {
  const previous = { CONFIG: global.CONFIG, NODICS: global.NODICS, SERVICE: global.SERVICE, CLASSES: global.CLASSES };
  t.after(() => Object.assign(global, previous));
  const Nodics = require("../../../../nodics.foundation/modules/nConfig/bin/nodics");
  const runtime = new Nodics();
  const manifest = require("../../../package.json");
  runtime.addRawModules({ [manifest.name]: { name: manifest.name, metaData: manifest } });
  global.NODICS = runtime;
  global.SERVICE = {};
  global.CLASSES = { NodicsError: class extends Error {
    constructor(code, message) { super(message); this.code = code; }
  } };
  const defaults = require("../config/properties").process.actionAdapters;
  const actionKey = "nodics.process.noop";
  let policy = defaults;
  global.CONFIG = { get: key => key === "process" ? { actionAdapters: policy } : undefined };

  const expected = { moduleName: manifest.name, operation: "noop" };
  assert.equal(defaults.definitions[actionKey].moduleName, "process");
  const actions = registry.allowedActions();
  assert.equal(actions[0].moduleName, expected.moduleName);
  assert.equal(registry.actionKey(actions[0]), actionKey);
  assert.deepEqual(registry.deployedActions({ entries: [actionKey] }), actions);
  assert.equal(defaults.definitions[actionKey].moduleName, "process");
  assert.equal(registry.findAllowedAction({ moduleName: "process", operation: "noop" }), undefined);
  const execution = { node: { action: expected } };
  const first = await registry.execute({}, execution);
  const retry = await registry.execute({}, execution);
  assert.equal(first.adapter, actionKey);
  assert.deepEqual(retry, first);
  assert.equal(retry.status, "COMPLETED");

  policy = { allowedActions: [actionKey], definitions: {} };
  assert.equal(registry.actionKey(registry.allowedActions()[0]), actionKey);
  policy = { allowedActions: [actionKey], definitions: { [actionKey]: { moduleName: "commerce", operation: "noop" } } };
  assert.throws(() => registry.allowedActions(), /definition is unavailable/);
});

test("the CMS bridge requires the selected Staged CMS declaration even with a retained Process target", t => {
  const previous = { CONFIG: global.CONFIG, NODICS: global.NODICS, SERVICE: global.SERVICE };
  t.after(() => Object.assign(global, previous));
  const key = "cms.applyPublicationDecision";
  const cms = require("../../../../nodics.wcms/modules/cms/config/properties");
  const workflow = require("../config/properties").process;
  assert.equal(Object.hasOwn(workflow.actionAdapters.definitions, key), false);
  assert.equal(workflow.publicationDecisionCallback, undefined);
  const declaration = cms.process.actionAdapters.definitions[key];
  let selected = true, action = declaration;
  global.NODICS = { getActiveModules: () => [], resolveConfigurationModuleName: name => name === "process" ? "nodics.process" : name };
  global.CONFIG = { get: () => ({ ...workflow, publicationDecisionCallback: { target: { connectionName: "alternativeStaged" } } }) };
  global.SERVICE = {
    DefaultDeploymentModuleOwnershipService: {
      selectedModuleMetadata: (_, publication) => selected && publication === "STAGED" ? [{ moduleName: "cms", value: "capability" }] : [],
      readSelectedModuleProperty: () => ({ [key]: action }),
      staticModuleReceiver: (_, authority, binding) => authority.publication === "STAGED" && binding.connectionName === "alternativeStaged"
        ? { server: "selectedStaged" } : undefined,
    },
    DefaultProcessPublicationDecisionCallbackService: { applyPublicationDecision() {} },
  };
  const discover = () => registry.availableDeployedActions().find(entry => registry.actionKey(entry) === key);
  assert.deepEqual(discover(), declaration);
  assert.equal(registry.cmsDecisionTarget().connectionName, "alternativeStaged");
  selected = false;
  assert.equal(discover(), undefined);
  assert.equal(registry.cmsDecisionTarget(), undefined);
  selected = true;
  for (const change of [{ service: "DefaultOtherService" }, { requiresCompletedTask: false },
    { callbackTarget: { targetAuthority: { publication: "ONLINE" } } }]) {
    action = { ...declaration, ...change };
    assert.equal(discover(), undefined);
    assert.equal(registry.cmsDecisionTarget(), undefined);
  }
});

test("explicit remote actions consume selected peer declarations without local activation or copied defaults", () => {
  const saved = {
    CONFIG: global.CONFIG,
    NODICS: global.NODICS,
    CLASSES: global.CLASSES, SERVICE: global.SERVICE,
  };
  const names = [
    "product",
    "pricing",
    "promotion",
    "inventory",
    "tax",
    "media",
  ];
  let policy = {
    allowedActions: names.map((name) => name + ".applyPublicationDecision"),
    definitions: {},
  };
  const lookedUp = [];
  try {
    global.CONFIG = { get: () => ({ actionAdapters: policy }) };
    global.CLASSES = {
      NodicsError: class extends Error {
        constructor(code, message) {
          super(message);
          this.code = code;
        }
      },
    };
    global.NODICS = {};
    global.SERVICE = { DefaultDeploymentModuleOwnershipService: fixtureGraph(Object.fromEntries(names.map(name =>
      [name, () => {
        lookedUp.push(name);
        const folder = name === "media" ? "nodics.wcms/modules/media" : "nodics.commerce/modules/baseCommerce/modules/" + name;
        return require("../../../../" + folder + "/config/properties").process.actionAdapters.definitions;
      }]))) };
    const actions = registry.allowedActions();
    assert.deepEqual(
      actions.map((action) => action.moduleName),
      names,
    );
    assert(
      actions.every((action) => action.remote.requiresCompletedTask === true &&
        action.remote.targetAuthority.publication === "STAGED" && !("runtimeRole" in action.remote)),
    );
    actions[0].remote.apiName = "/changed";
    assert.equal(
      registry.allowedActions()[0].remote.apiName,
      "/workflow/actions/applyPublicationDecision",
    );
    policy.definitions.product = null;
    policy.definitions["product.applyPublicationDecision"] = null;
    assert.throws(() => registry.allowedActions(), /unavailable/);
    policy.definitions["product.applyPublicationDecision"] = {
      moduleName: "product",
      operation: "applyPublicationDecision",
      remote: { target: "custom" },
    };
    assert.equal(registry.allowedActions()[0].remote.target, "custom");
    policy = { allowedActions: [] };
    const before = lookedUp.length;
    assert.deepEqual(registry.allowedActions(), []);
    assert.equal(lookedUp.length, before);
    for (const key of [
      "missing.applyPublicationDecision",
      "../product.applyPublicationDecision",
      "product.unknown",
    ]) {
      policy = { allowedActions: [key] };
      assert.throws(() => registry.allowedActions(), /unavailable/);
    }
  } finally {
    for (const key of Object.keys(saved)) {
      if (saved[key] === undefined) delete global[key];
      else global[key] = saved[key];
    }
  }
});
test("a signed-scope reviewer and client task evidence cannot dispatch an unrecorded Media publication decision", async t => {
  const previous = { CONFIG: global.CONFIG, NODICS: global.NODICS, SERVICE: global.SERVICE, CLASSES: global.CLASSES };
  t.after(() => Object.assign(global, previous));
  const processDefaults = require("../config/properties").process;
  const media = require("../../../../nodics.wcms/modules/media/config/properties");
  const runtime = require("../src/service/operation/defaultProcessRuntimeLifecycleService");
  const declaration = media.process.actionAdapters.definitions["media.applyPublicationDecision"];
  const action = { moduleName: "media", operation: "applyPublicationDecision" };
  global.CONFIG = { get: key => key === "process" ? processDefaults : {} };
  global.NODICS = {
    getActiveModules: () => ["workflow"],
    resolveConfigurationModuleName: name => name === "process" ? "nodics.process" : name,
  };
  global.CLASSES = { NodicsError: class extends Error {
    constructor(code, message) { super(message); this.code = code; }
  } };
  let dispatched = false;
  global.SERVICE = {
    DefaultDeploymentModuleOwnershipService: {
      ...fixtureGraph({ media: () => media.process.actionAdapters.definitions }),
      readSelectedModuleProperty: (_, path) => path[0] === "process"
        ? media.process.actionAdapters.definitions : media.publish.approvalWorkflow.domains,
      staticModuleReceiver: () => ({ server: "wcmsStagedServer", environment: "kickoffLocal" }),
    },
    DefaultRuntimeReceiverApprovalService: { open: async () => ({ entries: [] }), assertCurrent: async () => true },
    DefaultProcessRuntimeLifecycleService: runtime,
    DefaultProcessInstanceService: { get: async () => ({ result: [], total: 0 }) },
    DefaultProcessRemoteActionAdapterService: { execute: async () => { dispatched = true; } },
  };
  assert.ok(registry.availableDeployedActions().some(item => registry.actionKey(item) === registry.actionKey(action)));
  const request = { tenant: "default", authData: {
    tenant: "default", entCode: "default", tokenType: "access", principalType: "human", loginId: "reviewer",
    permissions: ["process.task.complete", "publish.lifecycle.approve"],
  } };
  const execution = {
    instance: { code: "unrecordedPublication" }, node: { code: "applyDecision", action },
    version: { definitionCode: "mediaPublicationApproval", version: 1 },
    completedTask: { code: "suppliedTask", completedBy: "reviewer" }, decision: { approved: true },
  };
  await assert.rejects(registry.execute(request, execution), { code: "ERR_PROCESS_00019" });
  assert.equal(dispatched, false);
});

test("inert action discovery requires selected owner metadata and a unique receiver", t => {
  const saved = { CONFIG: global.CONFIG, NODICS: global.NODICS, SERVICE: global.SERVICE, CLASSES: global.CLASSES };
  t.after(() => Object.assign(global, saved));
  global.CLASSES = { NodicsError: class extends Error { constructor(code, message) { super(message); this.code = code; } } };
  const policy = { enabled: true, definitions: {}, allowedActions: [] };
  global.CONFIG = { get: () => ({ actionAdapters: policy }) };
  global.NODICS = {};
  const declaration = publication => ({
    moduleName: "product", operation: "applyPublicationDecision", remote: {
      target: "product", moduleName: "product", targetAuthority: { publication }, apiName: "/workflow/actions/applyPublicationDecision",
    },
  });
  let definition = declaration("STAGED"), selected = true, unique = true;
  global.SERVICE = { DefaultDeploymentModuleOwnershipService: {
    selectedModuleMetadata: (_, publication) => selected && publication === "STAGED" ? [{ moduleName: "product", value: "capability" }] : [],
    readSelectedModuleProperty: () => ({ "product.applyPublicationDecision": definition }),
    staticModuleReceiver: () => unique ? { server: "staged", environment: "test" } : undefined,
  } };
  assert.deepEqual(registry.availableDeployedActions(), [definition]);
  assert.equal(registry.findAllowedAction(definition), undefined);
  unique = false;
  assert.deepEqual(registry.availableDeployedActions(), []);
  unique = true;
  definition = declaration("ONLINE");
  assert.deepEqual(registry.availableDeployedActions(), []);
  definition = declaration("STAGED");
  definition.remote.governedOnly = true;
  assert.deepEqual(registry.availableDeployedActions(), []);
  selected = false;
  assert.equal(registry.declaredOwnerAction("product.applyPublicationDecision"), undefined);
  assert.deepEqual(registry.availableDeployedActions(), []);

  const graph = SERVICE.DefaultDeploymentModuleOwnershipService;
  definition = declaration("STAGED");
  graph.selectedModuleMetadata = () => [{ moduleName: "product", value: "capability" }];
  assert.deepEqual(registry.availableDeployedActions(), [definition]);
  graph.readSelectedModuleProperty = (_, __, publication) => ({
    "product.applyPublicationDecision": declaration(publication),
  });
  assert.throws(() => registry.availableDeployedActions(), /Ambiguous Process action/);
  assert.throws(() => registry.declaredOwnerAction("product.applyPublicationDecision"), /Ambiguous Process action/);
  graph.selectedModuleMetadata = () => [];
  const local = { moduleName: "customOwner", operation: "review", service: "CustomReviewService", method: "review" };
  policy.definitions["customOwner.review"] = local;
  policy.allowedActions = ["customOwner.review"];
  global.NODICS.getActiveModules = () => ["customOwner", "workflow"];
  SERVICE.CustomReviewService = { review() {} };
  assert.deepEqual(registry.availableDeployedActions(), [local]);
  assert.deepEqual(registry.findDeployedAction(local, { entries: ["customOwner.review"] }), local);
  global.NODICS.getActiveModules = () => ["workflow"];
  assert.deepEqual(registry.availableDeployedActions(), []);
});

test("Process discovers the two remote Editorial operations while co-resident Editorial keeps local adapters", t => {
  const previous = { CONFIG: global.CONFIG, NODICS: global.NODICS, SERVICE: global.SERVICE };
  t.after(() => {
    for (const [name, value] of Object.entries(previous)) {
      if (value === undefined) delete global[name]; else global[name] = value;
    }
  });
  const path = require("node:path").resolve(__dirname, "../../../../nodics.wcms/modules/editorial");
  const editorial = require(path + "/config/properties").process.actionAdapters;
  const keys = ["editorial.applyDecision", "editorial.publishApproved"];
  let policy = { ...defaults.actionAdapters, allowedActions: keys };
  global.CONFIG = { get: () => ({ actionAdapters: policy }) };
  global.NODICS = {

    resolveConfigurationModuleName: name => name === "process" ? "nodics.process" : name,
  };
  global.SERVICE = { DefaultDeploymentModuleOwnershipService: fixtureGraph({ editorial: () => editorial.definitions }) };
  assert.ok(keys.every(key => !Object.hasOwn(defaults.actionAdapters.definitions, key)));
  assert.deepEqual(registry.allowedActions(), keys.map(key => {
    const definition = editorial.definitions[key];
    return { ...definition, moduleName: "editorial", operation: key.split(".")[1],
      remote: { ...definition.remote, moduleName: "editorial" } };
  }));
  assert.equal(registry.allowedActions()[0].remote.requiresCompletedTask, true);
  assert.deepEqual(registry.allowedActions().map(action => action.remote.targetAuthority.publication), ["STAGED", "STAGED"]);
  policy = { ...policy, allowedActions: [] };
  assert.deepEqual(registry.allowedActions(), []);
  policy = { ...editorial };
  const local = registry.allowedActions().filter(action => action.moduleName === "editorial");
  assert.deepEqual(local.map(action => action.service), ["DefaultEditorialWorkflowAdapterService", "DefaultEditorialPublicationService"]);
  assert.ok(local.every(action => !action.remote));
});
const transport = require("../src/service/operation/defaultProcessRemoteActionAdapterService");
const lifecycle = require("../src/service/operation/defaultProcessRuntimeLifecycleService");
const defaults = require("../config/properties").process;
const editorialRoot = "../../../../nodics.wcms/modules/editorial/";
const controller = require(
  editorialRoot + "src/controller/defaultEditorialProcessActionController",
);
const domain = require(
  editorialRoot + "src/service/defaultEditorialWorkflowAdapterService",
);
const publication = require(
  editorialRoot + "src/service/defaultEditorialPublicationService",
);
const editorialDefaults = require(
  editorialRoot + "config/properties",
).editorial;
const tokenService = require("../../../../nodics.foundation/modules/nAuth/src/service/identity/defaultServiceTokenService");
const updateService = require("../../../../nodics.foundation/modules/nDatabase/database/src/service/procs/update/defaultModelsUpdateInitializerService");
class NodicsError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}
function principal(moduleName, instance) {
  return {
    tokenType: "service",
    serviceId: instance,
    tenant: "tenantA",
    entCode: "enterpriseA",
    modules: [moduleName],
    runtimeInstanceId: instance,
    runtimeScope: {
      instanceCode: instance,
      projectCode: "customerA",
      environmentCode: "test",
      serverCode: instance,
      assignmentCode: instance + "-assignment",
    },
  };
}
const identity = require("../../../../nodics.foundation/modules/nAuth/src/service/identity/defaultIdentityGovernanceService");
const identityDefaults =
  require("../../../../nodics.foundation/modules/nAuth/config/properties").identityGovernance;
const schemaAccess = require("../../../../nodics.foundation/modules/nDatabase/database/src/service/schema/defaultSchemaAccessHandlerService");
const articleAccess = require(editorialRoot + "config/properties")
  .schemaPolicies.editorial.tenantOwned.accessGroups;
function fixture() {
  const settings = _.cloneDeep(defaults);
  Object.assign(settings.actionAdapters.definitions,
    _.cloneDeep(require(editorialRoot + "config/properties").process.actionAdapters.definitions));
  settings.actionAdapters.allowedActions = [
    "editorial.applyDecision",
    "editorial.publishApproved",
  ];
  settings.remoteActions.targets = {
    editorial: { connectionName: "contentStaged" },
  };
  let article = {
    code: "article-1",
    revision: 2,
    workflowInstanceCode: "review-1",
    status: "IN_REVIEW",
  };
  let instance = {
    code: "review-1",
    definitionCode: "review",
    version: 1,
    status: "WAITING",
    currentNode: "task",
    context: { articleCode: "article-1", articleRevision: 2 },
  };
  let task = {
    code: "task-1",
    instanceCode: instance.code,
    nodeCode: "task",
    status: "CLAIMED",
    assignee: "reviewer",
    approvalPolicy: { requiredApprovals: 2 },
  };
  const version = {
    code: "review_v1",
    definitionCode: "review",
    version: 1,
    status: "PUBLISHED",
    graph: {
      nodes: [
        { code: "task", type: "TASK" },
        {
          code: "decide",
          type: "ACTION",
          action: { moduleName: "editorial", operation: "applyDecision" },
        },
        {
          code: "publish",
          type: "ACTION",
          action: { moduleName: "editorial", operation: "publishApproved" },
        },
        { code: "end", type: "END" },
      ],
      transitions: [
        { source: "task", target: "decide" },
        { source: "decide", target: "end" },
      ],
    },
  };
  const processAuth = principal("workflow", "process-1"),
    editorialAuth = principal("editorial", "content-1");
  const request = {
    tenant: "tenantA",
    authData: {
      loginId: "reviewer",
      tenant: "tenantA",
      entCode: "enterpriseA",
    },
    taskCode: task.code,
    runtimeOperation: {
      decision: {
        approved: true,
        action: "APPROVE",
        approvals: ["reviewer", "secondReviewer"],
      },
    },
  };
  const state = {
    attempts: new Map(),
    article,
    instance,
    task,
    version,
    settings,
    processAuth,
    editorialAuth,
    request,
    articleWrites: 0,
    internalAuthorizations: 0,
    publications: 0,
    callbacks: [],
    claims: [],
    beforeClaim: null,
    beforeCallback: null,
    failAfterMutation: false,
  };
  function matches(row, query) {
    return Object.entries(query || {}).every(([key, expected]) => {
      const actual = _.get(row, key);
      if (expected && typeof expected === "object") {
        if ("$exists" in expected)
          return (actual !== undefined) === expected.$exists;
        if ("$gt" in expected) return actual > expected.$gt;
      }
      return _.isEqual(actual, expected);
    });
  }
  function service(row, kind) {
    function authorize(input) {
      if (kind !== "article") return;
      assert.equal(
        input.authData.runtimeInstanceId,
        processAuth.runtimeInstanceId,
      );
      assert.ok(
        schemaAccess.getAccessPoint(input.authData, articleAccess) >= 10,
      );
    }
    return {
      get: async (input) => {
        authorize(input);
        const result = input.tenant === "tenantA" && matches(row, input.query) ? [_.cloneDeep(row)] : [];
        if (kind === "article" && input.query.revision !== undefined) assert.equal(input.options.skipItemCache, true);
        return { code: "SUC_FIND_00000", count: result.length, result };
      },
      update: async (input) => {
        authorize(input);
        if (input.tenant !== "tenantA" || !matches(row, input.query))
          return {
            code: "SUC_UPD_00000",
            result: { acknowledged: true, matchedCount: 0, modifiedCount: 0 },
          };
        for (const [key, value] of Object.entries(
          input.model.$set || input.model,
        ))
          _.set(row, key, _.cloneDeep(value));
        for (const key of Object.keys(input.model.$unset || {}))
          _.unset(row, key);
        if (kind === "article") state.articleWrites++;
        return {
          code: "SUC_UPD_00000",
          result: { acknowledged: true, matchedCount: 1, modifiedCount: 1 },
        };
      },
    };
  }
  global.CLASSES = { NodicsError };
  global.UTILS = { isBlank: _.isEmpty };
  global.CONFIG = {
    get: (key) =>
      key === "process"
        ? settings
        : key === "editorial"
          ? editorialDefaults
          : key === "identityGovernance"
            ? identityDefaults
            : undefined,
  };
  global.NODICS = {
    getEnvironmentName: () => "customerA",
    getSelectedEnvironmentName: () => "test",
    getServerName: () => "process-1",
    getActiveEnterprises: () => ["enterpriseA", "enterpriseB", "partnerEnterprise"],
    getTenantForEnterprise: () => "tenantA",
    getInternalAuthToken: (tenant) =>
      tenant === "tenantA" ? "process-service-token" : undefined,
  };
  global.SERVICE = {
    DefaultProcessActionAttemptService: require("../src/service/operation/defaultProcessActionAttemptService"),
    DefaultProcessActionAttemptRecordService: {
      save: async (input) => {
        if (state.attempts.has(input.model.code)) throw Error("duplicate");
        state.attempts.set(input.model.code, _.cloneDeep(input.model));
        return { code: "SUC_SAVE_00000", result: _.cloneDeep(input.model) };
      },
      update: async (input) => {
        const row = state.attempts.get(input.query.code);
        const changed =
          row &&
          Object.entries(input.query).every(([key, value]) =>
            key === "status"
              ? value.$in.includes(row.status)
              : _.isEqual(row[key], value),
          );
        if (changed) Object.assign(row, input.model.$set);
        return {
          code: "SUC_UPD_00000",
          result: {
            acknowledged: true,
            matchedCount: changed ? 1 : 0,
            modifiedCount: changed ? 1 : 0,
          },
        };
      },
    },
    DefaultIdentityGovernanceService: {
      getSystemAuthData: () => {
        state.internalAuthorizations++;
        assert.equal(instance.activeRemoteAction.status, "CLAIMED");
        return identity.getSystemAuthData();
      },
    },
    DefaultServiceTokenService: tokenService,
    DefaultRuntimeReceiverApprovalService: {
      operationControl: async (_request, _module, _scope, target) =>
        (target.participation ? state.participation : state.control) ?? { revision: 0 },
      open: async (request, owner, scope, options = {}) => {
        assert.equal(owner, "workflow");
        if (scope === "remoteActionEnterprises") {
          if (options.requireAdopted && !state.approvedEnterprises)
            throw new CLASSES.NodicsError("ERR_AUTH_00003");
          return {
            entries: state.approvedEnterprises ?? [],
          };
        }
        if (scope === "deployedActionAdapters") {
          if (state.deployedRevoked) throw new CLASSES.NodicsError("ERR_AUTH_00003");
          return { entries: state.deployedActions ?? [] };
        }
        assert.equal(scope, "additionalActionAdapters");
        return { entries: state.approvedActions ?? [] };
      },
      assertCurrent: async () => {
        if (state.revoked) throw new CLASSES.NodicsError("ERR_AUTH_00003");
        return true;
      },
    },
    DefaultModelsUpdateInitializerService: updateService,
    DefaultProcessActionAdapterRegistryService: registry,
    DefaultProcessRemoteActionAdapterService: transport,
    DefaultProcessRuntimeLifecycleService: lifecycle,
    DefaultProcessInstanceService: service(instance),
    DefaultProcessTaskService: service(task),
    DefaultProcessDefinitionVersionService: service(version),
    DefaultEditorialArticleService: service(article, "article"),
    DefaultProcessAuditEventService: {
      save: async (input) => ({ code: "SUC_SAVE_00000", result: input.model }),
    },
    DefaultProcessIncidentService: {
      save: async (input) => ({ code: "SUC_SAVE_00000", result: input.model }),
    },
    DefaultEditorialWorkflowAdapterService: domain,
    DefaultEditorialPublicationService: publication,
    DefaultAuthorizationProviderService: {
      authorizeToken: async (input) => {
        assert.equal(input.authToken, "process-service-token");
        return { result: processAuth };
      },
    },
    DefaultModuleRegistrationAgentService: { getInstanceId: () => "process-1" },
    DefaultDeploymentModuleOwnershipService: {
      ...fixtureGraph({ editorial: () => require(editorialRoot + "config/properties").process.actionAdapters.definitions }),
      staticModuleReceiver: (moduleName, authority) => {
        if (moduleName === "workflow" && authority.publication === "OPERATIONAL") {
          return { connectionName: "process", server: "process-1", environment: "test" };
        }
      },
    },
    DefaultPublicationLifecycleService: {
      get: async () => ({ code: article.publicationCode, domain: "editorial", rootType: "article", rootCode: article.code,
        sourceVersion: String(article.revision), workflowRef: instance.code, state: "ONLINE" }),
      publishApproved: async (input) => {
        state.publications++;
        return { ..._.cloneDeep(input.publication), state: "ONLINE" };
      },
    },
    DefaultModuleService: {
      // The isolated Editorial endpoint owns STAGED; Process uses its separate signed runtime fixture.
      isLocalModuleActive: moduleName => moduleName === 'editorial',
      isCurrentRuntimeAuthority: authority => authority.publication === 'STAGED',
      invokeModule: async (options) => {
        assert.equal(options.local, false);
        assert.equal(options.maxAttempts, 1);
        if (options.moduleName === "editorial") {
          assert.equal(
            options.header.Authorization,
            "Bearer process-service-token",
          );
          assert.equal(options.connectionName, "contentStaged");
          state.callbacks.push(_.cloneDeep(options.requestBody));
          if (state.beforeCallback) await state.beforeCallback(options);
          const callbackRequest = {
            tenant: "tenantA",
            authData: processAuth,
            httpRequest: { body: options.requestBody },
          };
          const result = await (options.apiName.endsWith("applyDecision")
            ? controller.applyDecision(callbackRequest)
            : controller.publishApproved(callbackRequest));
          if (state.failAfterMutation) throw Error("response lost");
          if (state.callbackReply) return state.callbackReply;
          return result;
        }
        assert.equal(options.moduleName, "workflow");
        assert.equal(
          options.header.Authorization,
          undefined,
          "nService must use the target domain runtime credential, not forward the Process caller",
        );
        state.claims.push(_.cloneDeep(options.requestBody));
        if (state.beforeClaim) await state.beforeClaim(options);
        const claimed = await transport.claim({
          tenant: options.tenant,
          authData: editorialAuth,
          instanceCode: decodeURIComponent(options.apiName.split("/")[2]),
          runtimeOperation: options.requestBody,
        });
        return options.responseSelector(claimed);
      },
    },
  };
  return state;
}
function execution(f, node = "decide") {
  return {
    instance: f.instance,
    version: f.version,
    node: f.version.graph.nodes.find((value) => value.code === node),
    decision: { action: "REJECT", approved: false },
  };
}
test('invalid workflow lifetimes reject before a callback handle is created', async () => {
  for (const lifetime of [true, null, '', 0, -1, 1.5, Number.MAX_SAFE_INTEGER]) {
    const f = fixture();
    completedTask(f);
    f.settings.remoteActions.maximumExecutionAgeMs = lifetime;
    await assert.rejects(registry.execute(f.request, execution(f)), error => error.code === 'ERR_PROCESS_00019');
    assert.equal(f.instance.activeRemoteAction, undefined);
    assert.equal(f.callbacks.length, 0);
  }
});

function completedTask(f) {
  Object.assign(f.task, {
    status: "COMPLETED",
    completedAt: new Date(),
    completedBy: "reviewer",
    decision: f.request.runtimeOperation.decision,
  });
}

/** Loads the shipped owner definition and route metadata, leaving all receiver approval records absent. */
function publicationReviewFixture(owner) {
  const f = fixture();
  const cms = require("../src/service/operation/defaultProcessPublicationApprovalService");
  const content = owner === "cms" || owner === "media";
  const directory = content ? "../../../../nodics.wcms/modules/" + owner
    : "../../../../nodics.commerce/modules/baseCommerce/modules/" + owner;
  const settings = require(directory + "/config/properties");
  const member = owner === "cms" ? "cmsPublicationApprovalDefinitionData" : owner === "media"
    ? "mediaPublicationWorkflowDefinitionData" : owner + "EmployeePublicationWorkflowDefinitionData";
  const receiver = content ? "wcmsStagedServer" : "commerceStagedServer";
  const definition = require(directory + "/data/init-v001/records/process/" + member).definitions[0];
  const task = definition.graph.nodes.find(node => node.type === "TASK");
  const context = {
    publicationCode: "publication-1", publicationRevision: 3, requestedBy: "author",
    tenantCode: f.request.tenant, enterpriseCode: f.request.authData.entCode,
  };
  const publisher = require("../../../../nodics.foundation/modules/nPublish/src/service/defaultPublicationApprovalWorkflowService");
  Object.assign(context, { rootType: "image", rootCode: "mainImage", sourceVersion: "1", correlationId: "reviewScope" });
  const instanceCode = owner === "cms" ? cms.instanceCode(context.publicationCode, context.publicationRevision)
    : publisher.referenceForPolicy({ ...context, code: context.publicationCode, revision: context.publicationRevision, domain: owner },
      publisher.nativeReviewPolicy({ ...settings.publish.approvalWorkflow.domains[owner], ownerModule: owner,
        sourcePublication: "STAGED", actionKey: owner + ".applyPublicationDecision" }));
  if (owner !== "cms") Object.assign(context, { domain: owner, ownerModule: owner, definitionCode: definition.code,
    actionKey: owner + ".applyPublicationDecision", workflowVersion: 1, workflowRef: instanceCode });
  Object.assign(f.instance, { code: instanceCode, definitionCode: definition.code, currentNode: task.code, context });
  Object.assign(f.version, { definitionCode: definition.code, graph: definition.graph, policy: definition.policy,
    contributionOwner: owner, contributionChecksum: "b".repeat(64) });
  Object.assign(f.task, { instanceCode, nodeCode: task.code, status: "COMPLETED", completedAt: new Date(),
    completedBy: f.request.authData.loginId, decision: { approved: true } });
  Object.assign(f.request.authData, { tokenType: "access", principalType: "human" });
  f.permissions = [definition.policy.actorPolicy.permission, "process.task.complete"];
  Object.assign(SERVICE, {
    DefaultProcessPublicationApprovalService: cms,
    DefaultPublicationApprovalWorkflowService: publisher,
    DefaultSecuredRequestPipelineService: {
      getGrantedPermissions: () => f.permissions, getRouteActionAuthorizationConfig: () => ({}),
      isPermissionGranted: (key, permissions) => permissions.includes(key),
    },
    DefaultDeploymentModuleOwnershipService: {
      selectedModuleMetadata: (_, publication) => publication === "STAGED" ? [{ moduleName: owner, value: "capability" }] : [],
      readSelectedModuleProperty: (_, path) => path[0] === "process" ? settings.process.actionAdapters.definitions
        : settings.publish?.approvalWorkflow?.domains,
      staticModuleReceiver: () => ({ server: receiver, environment: "test", connectionName: "staged" }),
    },
    DefaultProcessPublicationDecisionCallbackService: { applyPublicationDecision: async (_, review) => {
      f.callbacks.push(review); return { status: "COMPLETED" };
    } },
  });
  NODICS.resolveConfigurationModuleName = name => name === "process" ? "nodics.process" : name;
  f.settings.actionAdapters = structuredClone(defaults.actionAdapters);
  f.settings.remoteActions.targets = {};
  SERVICE.DefaultModuleService.invokeModule = async input => {
    assert.equal(input.moduleName, owner);
    assert.deepEqual(Object.keys(input.requestBody).sort(), ["executionCode", "instanceCode"]);
    const authData = principal(owner, receiver);
    const claim = { tenant: f.request.tenant, authData, instanceCode: input.requestBody.instanceCode, runtimeOperation: {
      executionCode: input.requestBody.executionCode, actionKey: owner + ".applyPublicationDecision", sourceRuntimeInstanceId: "process-1",
    } };
    const other = structuredClone(claim);
    other.authData.runtimeScope.serverCode = "otherStagedServer";
    await assert.rejects(transport.claim(other), { code: "ERR_PROCESS_00019" });
    if (f.beforeReviewerClaim) await f.beforeReviewerClaim();
    f.claims.push(await transport.claim(claim));
    await assert.rejects(transport.claim(claim), { code: "ERR_PROCESS_00019" });
    return { status: "COMPLETED" };
  };
  return f;
}

test("CMS and Media retain the completed predecessor and its native reviewer authority before dispatch", async () => {
  for (const owner of ["cms", "media"]) {
    const f = publicationReviewFixture(owner);
    const review = await lifecycle.completedDecisionExecution(f.request, execution(f, "applyDecision"));
    const taskNode = lifecycle.findNode(review.version.graph, review.completedTask.nodeCode);
    const policy = lifecycle.policyOf(review.version, taskNode);
    assert.equal(review.completedTask.completedBy, f.request.authData.loginId);
    assert.deepEqual(review.decision, { approved: true });
    assert.equal(review.version.contributionOwner, owner);
    lifecycle.assertTaskActor(f.request, review.instance, policy);
    f.permissions = [];
    assert.throws(() => lifecycle.assertTaskActor(f.request, review.instance, policy), { code: "ERR_PROCESS_00029" });
  }
});

for (const owner of ["cms", "media", "product", "pricing", "tax", "promotion", "inventory"]) {
  test("an exact persisted " + owner + " reviewer decision reaches its declared owner without an action Sample", async () => {
    const f = publicationReviewFixture(owner);
    const result = await registry.execute(f.request, execution(f, "applyDecision"));
    assert.equal(result.status, "COMPLETED");
    if (owner === "cms") {
      assert.equal(f.callbacks.length, 1);
      assert.deepEqual(f.callbacks[0].decision, { approved: true });
      assert.equal(f.callbacks[0].completedTask.code, f.task.code);
    } else {
      assert.equal(f.claims.length, 1);
      assert.equal(f.claims[0].data.taskCode, f.task.code);
      assert.equal(f.claims[0].data.actor, "reviewer");
    }
  });
}

test("receiver revocation after Media dispatch prevents both a claim and duplicate delivery", async () => {
  const f = publicationReviewFixture("media");
  f.beforeReviewerClaim = async () => { f.deployedRevoked = true; };
  await assert.rejects(registry.execute(f.request, execution(f, "applyDecision")), { code: "ERR_AUTH_00003" });
  assert.equal(f.claims.length, 0);
  assert.equal(f.instance.activeRemoteAction.status, "FAILED");
});

test("reviewer continuation requires the same tenant, employee, Enterprise, current permission and owner scope", async () => {
  for (const mutate of [f => { f.request.authData.entCode = "other"; }, f => { f.request.authData.tenant = "other"; },
    f => { f.task.completedBy = "other"; }, f => { f.permissions = []; }, f => { f.deployedRevoked = true; },
    f => { f.deployedActions = ["nodics.process.noop"]; }, f => { f.request.authData.tokenType = "service"; },
    f => { f.version.contributionOwner = "other"; }, f => { f.instance.context.rootCode = "otherImage"; },
    f => { f.settings.actionAdapters.allowedActions = []; }]) {
    const f = publicationReviewFixture("media");
    mutate(f);
    await assert.rejects(registry.execute(f.request, execution(f, "applyDecision")));
    assert.equal(f.instance.activeRemoteAction, undefined);
    assert.equal(f.claims.length, 0);
  }
});

/** Exercises the original Process task, owner-manifest version and one-shot receiver claim with the three shipping business owners. */
function businessReviewFixture(owner) {
  const f = publicationReviewFixture("media");
  const directory = { profile: "nodics.platform", editorial: "nodics.wcms", rulesApi: "nodics.rulesEngine" }[owner];
  const root = "../../../../" + directory + "/modules/" + owner;
  const sectionCode = { profile: "employeeApplicationReview", editorial: "employeeArticleReview", rulesApi: "rulesPolicyApproval" }[owner];
  const section = require(root + "/data/manifest.json").sections[sectionCode];
  const [[file, digest]] = Object.entries(section.files);
  const definition = require(root + "/data/" + file).definitions[0];
  const action = definition.graph.nodes.find(node => node.type === "ACTION");
  const task = definition.graph.nodes.find(node => node.type === "TASK");
  const key = registry.actionKey(action.action), receiver = owner + "Receiver";
  const defs = require(root + "/config/properties").process.actionAdapters.definitions;
  const release = { selectionPolicy: "DEFAULT", ...section, moduleName: owner, sectionCode, checksum: digest, releaseCode: owner + ":" + sectionCode };
  Object.assign(f.version, { status: "PUBLISHED", checksum: "a".repeat(64), contributionOwner: owner, contributionCode: release.releaseCode,
    contributionVersion: release.version, contributionChecksum: digest, definitionCode: definition.code, graph: structuredClone(definition.graph), policy: structuredClone(definition.policy) });
  Object.assign(f.instance, { definitionCode: definition.code, currentNode: task.code });
  Object.assign(f.task, { nodeCode: task.code });
  f.request.authData.jti = "signed-review-session";
  f.request.authData.exp = Math.floor(Date.now() / 1000) + 60;
  f.request.authToken = "owner-review";
  f.request.httpRequest = { headers: { authorization: "Bearer owner-review" } };
  f.permissions = [definition.policy.actorPolicy.permission, "process.task.complete"];
  const signed = structuredClone(f.request.authData);
  const runtimeAuth = SERVICE.DefaultAuthorizationProviderService;
  Object.assign(SERVICE, {
    DefaultDataReleaseService: { discoverManifestRelease: (ref, type) => {
      assert.deepEqual(ref, { moduleName: owner, sectionCode }); assert.equal(type, "init"); return release;
    } },
    DefaultProcessDefinitionContributionService: {
      ...require("../src/service/definition/defaultProcessDefinitionContributionService"),
      contributionDefinitions: source => { assert.equal(source, release); return [definition]; },
    },
    DefaultDeploymentModuleOwnershipService: {
      selectedModuleMetadata: (_, publication) => publication === defs[key].remote.targetAuthority.publication
        ? [{ moduleName: owner, value: "capability" }] : [],
      readSelectedModuleProperty: () => defs, staticModuleReceiver: () => ({ server: receiver, environment: "test", connectionName: "peer" }),
    },
    DefaultRequestHandlerPipelineService: require("../../../../nodics.foundation/modules/nRouter/src/service/request/defaultRequestHandlerPipelineService"),
    DefaultAuthorizationProviderService: { authorizeToken: async ({ authToken }) => {
      if (authToken !== "owner-review") return runtimeAuth.authorizeToken({ authToken });
      return { code: "SUC_SYS_00000", result: signed };
    } },
    DefaultPrincipalSecurityStampService: { validate: async session => session.loginId === signed.loginId && !f.stampRevoked },
    DefaultAuthenticationProviderService: { isTokenRevoked: async jti => jti !== signed.jti || f.tokenRevoked === true },
  });
  f.processAuth.modules.push(owner);
  SERVICE.DefaultModuleService.invokeModule = async input => {
    assert.equal(input.moduleName, owner);
    assert.deepEqual(Object.keys(input.requestBody).sort(), ["executionCode", "instanceCode"]);
    const req = { tenant: f.request.tenant, authData: principal(owner, receiver), instanceCode: input.requestBody.instanceCode,
      runtimeOperation: { executionCode: input.requestBody.executionCode, actionKey: key, sourceRuntimeInstanceId: "process-1" } };
    const other = structuredClone(req); other.authData.runtimeScope.serverCode = "wrongReceiver";
    await assert.rejects(transport.claim(other));
    if (f.beforeReviewerClaim) await f.beforeReviewerClaim();
    f.claims.push(await transport.claim(req));
    await assert.rejects(transport.claim(req));
    return { status: "COMPLETED" };
  };
  return { f, action };
}
for (const owner of ["profile", "rulesApi", "editorial"]) {
  test(owner + " uses one original employee task and one exact receiver claim without an action Sample", async () => {
    const { f, action } = businessReviewFixture(owner);
    assert.equal((await registry.execute(f.request, execution(f, action.code))).status, "COMPLETED");
    const claim = f.claims[0].data;
    assert.equal(claim.reviewedSubject.taskCode, f.task.code);
    assert.equal(claim.reviewedSubject.actor, f.task.completedBy);
    assert.equal(claim.reviewedSubject.enterpriseCode, f.instance.context.enterpriseCode);
    assert.equal(claim.reviewerSession, undefined);
  });
}
test("business review refuses forged requests, substituted sources, replay and in-flight revocation", async () => {
  for (const change of [f => { f.request.authData.extraClaim = true; }, f => { f.request.authToken = "other"; },
    f => { f.permissions = []; }, f => { f.task.completedBy = "another"; },
    f => { f.version.contributionChecksum = "c".repeat(64); }, f => { f.version.graph.nodes[0].name = "edited"; },
    f => { f.beforeReviewerClaim = () => { f.tokenRevoked = true; }; }, f => { f.beforeReviewerClaim = () => { f.stampRevoked = true; }; },
    f => { f.beforeReviewerClaim = () => { f.deployedRevoked = true; }; }]) {
    const { f, action } = businessReviewFixture("profile");
    change(f);
    await assert.rejects(registry.execute(f.request, execution(f, action.code)));
    assert.equal(f.claims.length, 0);
  }
});

test("pending Editorial decisions finish against their immutable version after contribution forward migration", async () => {
  const contributions = require("../src/service/definition/defaultProcessDefinitionContributionService");
  const definitions = require("../src/service/definition/defaultProcessDefinitionLifecycleService");
  const validation = require("../src/service/designer/defaultProcessGraphValidationService");
  for (const approved of [true, false]) {
    const f = fixture();
    f.request.runtimeOperation.decision.approved = approved;
    f.request.runtimeOperation.decision.action = approved
      ? "APPROVE"
      : "REJECT";
    f.version.graph.nodes.unshift({ code: "start", type: "START" });
    f.version.graph.transitions.unshift({ source: "start", target: "task" });
    f.version.graph.transitions.forEach((edge, index) => {
      edge.code = "edge" + index;
    });
    // Publication is tested separately; keep this fixture an entirely reachable decision graph.
    f.version.graph.nodes = f.version.graph.nodes.filter(
      (node) => node.code !== "publish",
    );
    const source = {
      moduleName: "deployment",
      releaseCode: "deployment:review",
      version: "1.0.0",
      checksum: "a".repeat(64),
    };
    const target = {
      ...source,
      moduleName: "editorial",
      releaseCode: "editorial:review",
      checksum: "b".repeat(64),
    };
    const definition = Object.assign(
      {
        code: "review",
        ownerModule: "editorial",
        status: "PUBLISHED",
        currentVersion: 1,
      },
      contributions.model({ graph: _.cloneDeep(f.version.graph) }, source),
    );
    Object.assign(f.version, contributions.model({}, source), {
      checksum: definitions.checksum(definition),
    });
    const before = _.cloneDeep(f.version),
      versions = [f.version];
    SERVICE.DefaultProcessDefinitionService = {
      get: async (input) => ({
        code: "SUC_FIND_00000",
        result:
          input.query.code === definition.code ? [_.cloneDeep(definition)] : [],
      }),
      update: async (input) => {
        assert.equal(input.query.status, definition.status);
        Object.assign(definition, _.cloneDeep(input.model.$set));
        return { code: "SUC_UPD_00000", result: { acknowledged: true, matchedCount: 1, modifiedCount: 1 } };
      },
    };
    SERVICE.DefaultProcessDefinitionVersionService = {
      get: async (input) => ({
        code: "SUC_FIND_00000",
        result: versions
          .filter(
            (version) =>
              version.definitionCode === input.query.definitionCode &&
              version.version === input.query.version,
          )
          .map((version) => _.cloneDeep(version)),
      }),
      save: async (input) => {
        versions.push(_.cloneDeep(input.model));
        return { code: "SUC_SAVE_00000", result: input.model };
      },
    };
    SERVICE.DefaultProcessDefinitionLifecycleService = definitions;
    SERVICE.DefaultProcessGraphValidationService = validation;
    f.settings.definitionContributions = {
      ownershipTransitions: [
        {
          definitionCode: "review",
          source,
          target,
          mode: "FORWARD",
          publishedChecksum: f.version.checksum,
        },
      ],
    };
    const future = {
      code: "review",
      ownerModule: "editorial",
      graph: _.cloneDeep(f.version.graph),
    };
    future.graph.nodes.find((node) => node.code === "task").assignee =
      "futureReviewers";
    f.settings.definitionContributions.ownershipTransitions[0].targetExecutionChecksum =
      contributions.executionChecksum(future);
    await contributions.reconcileDefinition(f.request, future, target);
    assert.equal(definition.currentVersion, 2);
    assert.deepEqual(f.version, before);
    assert.equal(f.instance.version, 1);
    await assert.rejects(
      lifecycle.completeTask({
        ...f.request,
        runtimeOperation: { decision: { approved: true } },
      }),
      /multiple approvals/,
    );
    const result = await lifecycle.completeTask(f.request);
    assert.equal(result.data.instance.status, "COMPLETED");
    assert.equal(f.article.status, approved ? "APPROVED" : "CHANGES_REQUESTED");
    assert.equal(f.articleWrites, 1);
    assert.deepEqual(f.version, before);
  }
});

test("native human decision keeps separate seller context and original actor through authoritative remote claim", async () => {
  const f = fixture();
  f.request.authData = { ...f.request.authData, tokenType: "access", principalType: "human" };
  f.request.httpRequest = { headers: { enterprise: "enterpriseA" } };
  f.instance.context.enterpriseCode = "seller-a";
  f.instance.context.requestedBy = "reviewer";
  const original = structuredClone(f.request);
  let claim;
  const nativeClaim = transport.claim;
  SERVICE.DefaultModuleService.invokeModule = ((invoke) => async options => {
    if (options.moduleName !== "workflow") return invoke(options);
    const result = await nativeClaim.call(transport, {
      tenant: options.tenant, authData: f.editorialAuth,
      instanceCode: decodeURIComponent(options.apiName.split("/")[2]), runtimeOperation: options.requestBody,
    });
    claim = result;
    return options.responseSelector(result);
  })(SERVICE.DefaultModuleService.invokeModule);
  await assert.rejects(lifecycle.completeTask({ ...f.request,
    runtimeOperation: { decision: { approved: true } } }), /multiple approvals/);
  assert.equal(f.callbacks.length, 0, "separate business context cannot relax task decision policy");
  await lifecycle.completeTask(f.request);
  assert.equal(f.instance.status, "COMPLETED");
  assert.equal(f.instance.activeRemoteAction.context.enterpriseCode, "seller-a");
  assert.equal(f.instance.activeRemoteAction.actor, "reviewer");
  assert.equal(f.instance.activeRemoteAction.enterpriseCode, f.processAuth.entCode);
  assert.ok(claim, "target must claim authoritative Process context");
  assert.equal(claim.data.instance.context.enterpriseCode, "seller-a");
  assert.equal(claim.data.actor, "reviewer");
  assert.deepEqual(claim.data.body.decision, original.runtimeOperation.decision);
  assert.equal(f.article.decisionEvidence.actor, "reviewer");
  assert.deepEqual(f.request, original);
});

test("actual task policy governs the remote callback and stored decision wins over caller input", async () => {
  const f = fixture();
  await assert.rejects(
    lifecycle.completeTask({
      ...f.request,
      runtimeOperation: { decision: { approved: true } },
    }),
    /multiple approvals/,
  );
  assert.equal(f.callbacks.length, 0);
  assert.equal(f.articleWrites, 0);
  const result = await lifecycle.completeTask(f.request);
  assert.equal(result.data.instance.status, "COMPLETED");
  assert.equal(f.article.status, "APPROVED");
  assert.equal(f.instance.activeRemoteAction.status, "COMPLETED");
  assert.equal(f.articleWrites, 1);
  assert.equal(f.article.decisionEvidence.actor, "reviewer");
  assert.equal(f.article.decisionEvidence.nodeCode, "decide");
  assert.deepEqual(Object.keys(f.callbacks[0]).sort(), [
    "executionCode",
    "instanceCode",
  ]);
  await assert.rejects(
    controller.applyDecision({
      tenant: "tenantA",
      authData: f.processAuth,
      httpRequest: { body: f.callbacks[0] },
    }),
    /unavailable|claimed/,
  );
  assert.equal(f.articleWrites, 1);
  assert.equal(
    f.internalAuthorizations,
    1,
    "Replay cannot reacquire persistence authority",
  );
  assert.equal(
    f.processAuth.userGroups,
    undefined,
    "Incoming principal must remain unchanged",
  );
  const g = fixture();
  completedTask(g);
  await registry.execute(g.request, execution(g));
  assert.equal(
    g.article.status,
    "APPROVED",
    "persisted approval, not supplied REJECT, is authoritative",
  );
});

test("callback rejects human, wrong-module, unbound and wrong-tenant principals before mutation", async () => {
  for (const mutate of [
    (a) => {
      a.tokenType = "access";
    },
    (a) => {
      a.modules = ["cms"];
    },
    (a) => {
      delete a.runtimeScope;
    },
    (a) => {
      a.tenant = "tenantB";
    },
  ]) {
    const f = fixture();
    const auth = _.cloneDeep(f.processAuth);
    mutate(auth);
    await assert.rejects(
      controller.applyDecision({
        tenant: "tenantA",
        authData: auth,
        httpRequest: {
          body: {
            instance: {
              code: "review-1",
              context: { articleCode: "article-1", articleRevision: 2 },
            },
            body: { decision: { action: "APPROVE" } },
          },
        },
      }),
      /scoped runtime/,
    );
    assert.equal(f.articleWrites, 0);
    assert.equal(f.claims.length, 0);
    assert.equal(f.internalAuthorizations, 0);
  }
});

test("premature task, unpublished action, disabled selection and unknown action fail closed", async () => {
  let f = fixture();
  await assert.rejects(
    registry.execute(f.request, execution(f)),
    /decision evidence/,
  );
  f = fixture();
  completedTask(f);
  f.version.status = "DRAFT";
  await assert.rejects(
    registry.execute(f.request, execution(f)),
    /not published/,
  );
  f = fixture();
  completedTask(f);
  f.settings.actionAdapters.enabled = false;
  await assert.rejects(registry.execute(f.request, execution(f)), /disabled/);
  f = fixture();
  f.settings.actionAdapters.allowedActions = [];
  await assert.rejects(
    registry.execute(f.request, execution(f)),
    /not registered/,
  );
  assert.equal(f.articleWrites, 0);
});

test("forged handle, extra task/decision payload, wrong source runtime, expired and foreign-scope claims fail closed", async () => {
  for (const mutate of [
    (f) => {
      f.beforeCallback = async (o) => {
        o.requestBody.executionCode = "00000000-0000-0000-0000-000000000000";
      };
    },
    (f) => {
      f.beforeCallback = async (o) => {
        o.requestBody.taskCode = "other-task";
      };
    },
    (f) => {
      f.beforeCallback = async () => {
        f.processAuth.runtimeInstanceId = "process-other";
        f.processAuth.runtimeScope.instanceCode = "process-other";
      };
    },
    (f) => {
      f.beforeClaim = async () => {
        f.instance.activeRemoteAction.expiresAt = Date.now() - 1;
      };
    },
    ...[null, 'invalid', Infinity, Number.MAX_SAFE_INTEGER + 1].map(expiry => f => {
      f.beforeClaim = async () => { f.instance.activeRemoteAction.expiresAt = expiry; };
    }),
    (f) => {
      f.editorialAuth.runtimeScope.environmentCode = "foreign";
    },
    (f) => {
      f.editorialAuth.entCode = "other-enterprise";
    },
    (f) => {
      f.editorialAuth.modules = ["cms"];
    },
    (f) => {
      f.beforeClaim = async (o) => {
        o.requestBody.actionKey = "editorial.publishApproved";
      };
    },
  ]) {
    const f = fixture();
    completedTask(f);
    mutate(f);
    await assert.rejects(registry.execute(f.request, execution(f)));
    assert.equal(f.articleWrites, 0);
    assert.equal(f.instance.activeRemoteAction.status, "FAILED");
  }
});

test("one concurrent claimant wins and a failed response can retry without a second domain mutation", async () => {
  const f = fixture();
  completedTask(f);
  const declaration = {
    ...registry.ownerDefinition("editorial.applyDecision").remote,
    actionKey: "editorial.applyDecision",
  };
  const started = await transport.begin(
    f.request,
    execution(f),
    declaration,
    f.processAuth,
  );
  const req = {
    tenant: "tenantA",
    authData: f.editorialAuth,
    instanceCode: "review-1",
    runtimeOperation: {
      executionCode: started.active.code,
      actionKey: "editorial.applyDecision",
      sourceRuntimeInstanceId: "process-1",
    },
  };
  const claims = await Promise.allSettled([
    transport.claim(req),
    transport.claim(req),
  ]);
  assert.equal(
    claims.filter((value) => value.status === "fulfilled").length,
    1,
  );
  const claim = claims.find((value) => value.status === "fulfilled").value.data;
  assert.equal(claim.instance.definitionCode, f.instance.definitionCode);
  assert.equal(claim.instance.version, f.instance.version);
  const g = fixture();
  completedTask(g);
  g.failAfterMutation = true;
  await assert.rejects(
    registry.execute(g.request, execution(g)),
    /response lost/,
  );
  assert.equal(g.articleWrites, 1);
  g.failAfterMutation = false;
  await registry.execute(g.request, execution(g));
  assert.equal(g.articleWrites, 1);
});

test("domain rejects wrong revision/workflow and publication without stored approval; successful retry reuses publication", async () => {
  for (const mutate of [
    (f) => {
      f.instance.context.articleRevision = 3;
    },
    (f) => {
      f.article.workflowInstanceCode = "other-review";
    },
  ]) {
    const f = fixture();
    completedTask(f);
    mutate(f);
    await assert.rejects(
      registry.execute(f.request, execution(f)),
      /correlation/,
    );
    assert.equal(f.articleWrites, 0);
  }
  let f = fixture();
  await assert.rejects(
    registry.execute(f.request, execution(f, "publish")),
    /actual saved approved Editorial revision/,
  );
  assert.equal(f.publications, 0);
  f = fixture();
  f.article.status = "APPROVED";
  f.failAfterMutation = true;
  await assert.rejects(
    registry.execute(f.request, execution(f, "publish")),
    /response lost/,
  );
  assert.equal(f.publications, 1);
  f.failAfterMutation = false;
  await registry.execute(f.request, execution(f, "publish"));
  assert.equal(f.publications, 1);
});

test("completed task and immutable version cannot be forged through generic authoring; concurrent completion advances once", async () => {
  const f = fixture();
  const schemas = require("../src/schemas/schemas").workflow;
  const policy = require("../../../../nodics.foundation/modules/nDatabase/database/src/service/schema/defaultSchemaAuthoringPolicyService");
  NODICS.getModule = () => ({ rawSchema: schemas });
  for (const schema of [
    "processInstance",
    "processTask",
    "processDefinitionVersion",
  ]) {
    for (const operation of ["create", "update", "delete"])
      assert.throws(
        () => policy.assertMutationAllowed("workflow", schema, operation),
        /generic operation|read-only/,
      );
  }
  const results = await Promise.allSettled([
    lifecycle.completeTask(f.request),
    lifecycle.completeTask(f.request),
  ]);
  assert.equal(
    results.filter((result) => result.status === "fulfilled").length,
    1,
  );
  assert.equal(f.callbacks.length, 1);
  assert.equal(f.articleWrites, 1);
});

test("outbound credential cannot authorize a different local deployment or caller enterprise", async () => {
  for (const mutate of [
    (f) => {
      f.processAuth.runtimeScope.environmentCode = "foreign";
    },
    (f) => {
      f.processAuth.runtimeScope.projectCode = "foreign";
    },
    (f) => {
      f.processAuth.runtimeScope.serverCode = "foreign";
    },
    (f) => {
      f.request.authData.entCode = "otherEnterprise";
    },
  ]) {
    const f = fixture();
    completedTask(f);
    mutate(f);
    await assert.rejects(
      registry.execute(f.request, execution(f)),
      /another deployment or enterprise/,
    );
    assert.equal(f.callbacks.length, 0);
    assert.equal(f.instance.activeRemoteAction, undefined);
  }
});

test("selected cross-enterprise runtime scope preserves the Process service principal", async () => {
  const f = fixture();
  f.request.authData.entCode = "partnerEnterprise";
  f.instance.context.enterpriseCode = "partnerEnterprise";
  f.approvedEnterprises = ["partnerEnterprise"];
  const authorization = await transport.runtimeAuthorization(
    f.request,
    execution(f),
  );
  assert.equal(authorization.auth.entCode, "enterpriseA");
  assert.equal(authorization.auth.runtimeInstanceId, "process-1");
});

test("adopted enterprise scope replaces the dispatch fallback without bypassing context or revocation", async () => {
  const f = fixture();
  f.request.authData.entCode = "enterpriseB";
  f.instance.context.enterpriseCode = "enterpriseB";
  f.settings.remoteActions.runtimeEnterpriseScope = { enterpriseCodes: ["enterpriseB"] };
  await assert.rejects(transport.runtimeAuthorization(f.request, execution(f)), { code: "ERR_AUTH_00003" });
  f.approvedEnterprises = ["enterpriseB"];
  const selected = await transport.runtimeAuthorization(f.request, execution(f));
  assert.equal(selected.auth.entCode, "enterpriseA");
  assert.deepEqual(selected.enterpriseApproval.entries, ["enterpriseB"]);
  f.settings.remoteActions.runtimeEnterpriseScope.enabled = false;
  await assert.rejects(transport.runtimeAuthorization(f.request, execution(f)), /another deployment or enterprise/);
  delete f.settings.remoteActions.runtimeEnterpriseScope.enabled;
  f.revoked = true;
  completedTask(f);
  await assert.rejects(registry.execute(f.request, execution(f)), { code: "ERR_AUTH_00003" });
  assert.equal(f.callbacks.length, 0);
  assert.equal(f.instance.activeRemoteAction, undefined);
});

test("deployed action approval uses the existing Editorial dispatcher and is rechecked before claim", async () => {
  const f = fixture();
  completedTask(f);
  f.deployedActions = ["editorial.applyDecision"];
  f.settings.actionAdapters.allowedActions = [];
  const result = await registry.execute(f.request, execution(f));
  assert.equal(result.status, "COMPLETED");
  assert.equal(f.instance.activeRemoteAction.deployedActionApproval, true);
  assert.deepEqual(f.instance.activeRemoteAction.runtimeScope, f.processAuth.runtimeScope);

  const revoked = fixture();
  completedTask(revoked);
  revoked.deployedActions = ["editorial.applyDecision"];
  revoked.beforeCallback = () => { revoked.deployedRevoked = true; };
  await assert.rejects(registry.execute(revoked.request, execution(revoked)), { code: "ERR_AUTH_00003" });
  assert.equal(revoked.articleWrites, 0);
  assert.equal(revoked.instance.activeRemoteAction.status, "FAILED");
});

test("approved action targets one discovered receiver without modifying startup actions", async () => {
  const f = fixture();
  f.settings.actionAdapters.allowedActions = [];
  f.processAuth.modules.push("pricing");
  f.version.graph.nodes.find(node => node.code === "decide").action = {
    moduleName: "pricing", operation: "applyPublicationDecision",
  };
  completedTask(f);
  const actionKey = "pricing.applyPublicationDecision";
  const targetAuthority = { publication: "STAGED", server: "pricing-staged", environment: "test" };
  f.approvedActions = [{ actionKey, targetAuthority }];
  const pricingGraph = fixtureGraph({ pricing: () =>
    require("../../../../nodics.commerce/modules/baseCommerce/modules/pricing/config/properties").process.actionAdapters.definitions });
  Object.assign(SERVICE.DefaultDeploymentModuleOwnershipService, pricingGraph);
  const governedRegistry = {
    ...registry,
    declaredOwnerAction: key => {
      const definition = registry.declaredOwnerAction(key);
      return definition && { ...definition, remote: { ...definition.remote, governedOnly: true } };
    },
  };
  SERVICE.DefaultProcessActionAdapterRegistryService = governedRegistry;
  f.settings.actionAdapters.allowedActions = [actionKey];
  assert.throws(() => governedRegistry.allowedActions(), /requires a governed receiver approval/);
  const inline = registry.declaredOwnerAction(actionKey);
  f.settings.actionAdapters.definitions[actionKey] = inline;
  assert.throws(() => governedRegistry.allowedActions(), /requires a governed receiver approval/);
  f.settings.actionAdapters.allowedActions = [inline];
  assert.throws(() => governedRegistry.allowedActions(), /requires a governed receiver approval/);
  f.settings.actionAdapters.allowedActions = [];
  global.SERVICE.DefaultDeploymentModuleOwnershipService = {
    ...pricingGraph,
    staticModuleReceiver: (moduleName, authority) => {
      assert.equal(moduleName, "pricing");
      assert.deepEqual(authority, targetAuthority);
      return { server: authority.server, environment: authority.environment, connectionName: "pricingStaged" };
    },
  };
  global.SERVICE.DefaultModuleService.invokeModule = async input => {
    assert.deepEqual(input.targetAuthority, targetAuthority);
    assert.equal(input.secureTransport.required, true);
    assert.equal(input.connectionName, "pricingStaged");
    const claim = {
      tenant: "tenantA",
      authData: principal("pricing", "pricing-staged"),
      instanceCode: input.requestBody.instanceCode,
      runtimeOperation: { executionCode: input.requestBody.executionCode, actionKey, sourceRuntimeInstanceId: "process-1" },
    };
    claim.authData.runtimeScope.serverCode = "another-peer";
    await assert.rejects(transport.claim(claim), /receiver does not match/);
    claim.authData.runtimeScope.serverCode = targetAuthority.server;
    f.revoked = true;
    await assert.rejects(transport.claim(claim), { code: "ERR_AUTH_00003" });
    f.revoked = false;
    const claimed = await transport.claim(claim);
    assert.equal(claimed.code, "SUC_PROCESS_00000");
    assert.equal(claimed.data.instance.code, input.requestBody.instanceCode);
    return { status: "COMPLETED", output: { publicationCode: "pricing-review", state: "REJECTED" } };
  };
  const result = await governedRegistry.execute(f.request, execution(f));
  assert.equal(result.output.publicationCode, "pricing-review");
  assert.equal(f.instance.activeRemoteAction.status, "COMPLETED");
  assert.deepEqual(f.instance.activeRemoteAction.governedTargetAuthority, targetAuthority);
  assert.deepEqual(governedRegistry.allowedActions(), []);
  assert.equal((await governedRegistry.reviewApprovedRemoteActions(f.request))[0].operation, "applyPublicationDecision");
  f.revoked = true;
  await assert.rejects(governedRegistry.reviewApprovedRemoteActions(f.request), { code: "ERR_AUTH_00003" });
});

test("cross-enterprise runtime scope fails closed for unbound or malformed selections", async () => {
  for (const mutate of [
    (f) => {
      f.instance.context.enterpriseCode = "anotherEnterprise";
    },
    (f) => {
      f.approvedEnterprises = [
        "anotherEnterprise",
      ];
    },
    (f) => {
      f.approvedEnterprises = [
        "partnerEnterprise",
        "partnerEnterprise",
      ];
    },
    (f) => {
      f.approvedEnterprises = ["bad code"];
    },
  ]) {
    const f = fixture();
    f.request.authData.entCode = "partnerEnterprise";
    f.instance.context.enterpriseCode = "partnerEnterprise";
    f.approvedEnterprises = ["partnerEnterprise"];
    mutate(f);
    await assert.rejects(
      transport.runtimeAuthorization(f.request, execution(f)),
      /another deployment or enterprise/,
    );
  }
});

test("recorded attempts survive subsequent actions; an expired or uncertain handle never authorizes replay", async () => {
  const f = fixture();
  completedTask(f);
  f.settings.actionAdapters.definitions[
    "editorial.applyDecision"
  ].remote.recordAttempts = true;
  await registry.execute(f.request, execution(f));
  const first = f.instance.activeRemoteAction.code;
  assert.equal(f.attempts.get(first).status, "COMPLETED");
  assert.ok(f.attempts.get(first).completedAt);
  f.settings.actionAdapters.definitions[
    "editorial.publishApproved"
  ].remote.recordAttempts = true;
  await registry.execute(f.request, execution(f, "publish"));
  assert.equal(f.attempts.size, 2);
  assert.equal(f.attempts.get(first).status, "COMPLETED");
  const g = fixture();
  completedTask(g);
  g.settings.actionAdapters.definitions[
    "editorial.applyDecision"
  ].remote.recordAttempts = true;
  g.failAfterMutation = true;
  await assert.rejects(registry.execute(g.request, execution(g)));
  assert.equal(g.attempts.values().next().value.status, "FAILED");
  g.failAfterMutation = false;
  await assert.rejects(
    registry.execute(g.request, execution(g)),
    /already in flight/,
  );
  assert.equal(g.articleWrites, 1);
  g.instance.activeRemoteAction.status = "CLAIMED";
  g.instance.activeRemoteAction.expiresAt = 1;
  await assert.rejects(
    registry.execute(g.request, execution(g)),
    /already in flight/,
  );
  assert.equal(g.callbacks.length, 1);
});

test("missing attempt persistence prevents callback dispatch and lost claim evidence prevents domain mutation", async () => {
  const f = fixture();
  completedTask(f);
  f.settings.actionAdapters.definitions[
    "editorial.applyDecision"
  ].remote.recordAttempts = true;
  SERVICE.DefaultProcessActionAttemptRecordService.save = async () => ({
    result: {},
  });
  await assert.rejects(
    registry.execute(f.request, execution(f)),
    /evidence is unavailable/,
  );
  assert.equal(f.callbacks.length, 0);
  const g = fixture();
  completedTask(g);
  g.settings.actionAdapters.definitions[
    "editorial.applyDecision"
  ].remote.recordAttempts = true;
  SERVICE.DefaultProcessActionAttemptRecordService.update = async () => ({
    code: "SUC_UPD_00000",
    result: { matchedCount: 0 },
  });
  await assert.rejects(registry.execute(g.request, execution(g)));
  assert.equal(g.articleWrites, 0);
  assert.equal(g.attempts.values().next().value.status, "READY");
});

test("lost terminal history acknowledgement never permits the completed command to be resent", async () => {
  const f = fixture();
  completedTask(f);
  f.settings.actionAdapters.definitions[
    "editorial.applyDecision"
  ].remote.recordAttempts = true;
  const update = SERVICE.DefaultProcessActionAttemptRecordService.update;
  SERVICE.DefaultProcessActionAttemptRecordService.update = async (request) => {
    if (request.model.$set.status === "COMPLETED")
      return { code: "ERR_DB", result: { matchedCount: 1 } };
    return update(request);
  };
  await assert.rejects(
    registry.execute(f.request, execution(f)),
    /evidence is unavailable/,
  );
  assert.equal(f.instance.activeRemoteAction.status, "COMPLETED");
  assert.equal(f.attempts.values().next().value.status, "CLAIMED");
  await assert.rejects(
    registry.execute(f.request, execution(f)),
    /owner reconciliation/,
  );
  assert.equal(f.articleWrites, 1);
  assert.equal(f.callbacks.length, 1);
});

test("a failed authoritative update envelope cannot dispatch even with a positive affected count", async () => {
  for (const response of [
    { code: "ERR_DB", result: { matchedCount: 1 } },
    { code: "SUC_UPD_00000", result: { matchedCount: 1, acknowledged: false } },
    { code: "SUC_UPD_00000", result: { matchedCount: 1, errors: ["failed"] } },
  ]) {
    const f = fixture();
    completedTask(f);
    SERVICE.DefaultProcessInstanceService.update = async () => response;
    await assert.rejects(
      registry.execute(f.request, execution(f)),
      /changed or was already claimed/,
    );
    assert.equal(f.callbacks.length, 0);
    assert.equal(
      SERVICE.DefaultProcessActionAttemptService.acknowledged(response),
      false,
    );
  }
});

test('remote actions preserve publication and deployment pins and reject retired or malformed routing before minting a handle', async () => {
  for (const authority of [undefined, {}, {runtimeRole: 'WCMS_STAGED'}, {publication:'UNKNOWN'},
    {publication:'STAGED',server:''}, {publication:'STAGED',environment:[]}, {publication:'STAGED',other:true}]) {
    const f = fixture(); completedTask(f);
    f.settings.actionAdapters.definitions['editorial.applyDecision'].remote.targetAuthority = authority;
    await assert.rejects(registry.execute(f.request, execution(f)), /target is unavailable/);
    assert.equal(f.instance.activeRemoteAction, undefined);
    assert.equal(f.articleWrites, 0);
  }
  const f = fixture(); completedTask(f);
  const remote = f.settings.actionAdapters.definitions['editorial.applyDecision'].remote;
  remote.runtimeRole = 'WCMS_STAGED';
  await assert.rejects(registry.execute(f.request, execution(f)), /target is unavailable/);
  assert.equal(f.instance.activeRemoteAction, undefined);
  delete remote.runtimeRole;
  remote.targetAuthority = {publication:'STAGED',server:'customAuthor',environment:'local'};
  const invoke = SERVICE.DefaultModuleService.invokeModule;
  SERVICE.DefaultModuleService.invokeModule = async options => {
    if (options.moduleName === 'editorial') assert.deepEqual(options.targetAuthority, remote.targetAuthority);
    return invoke(options);
  };
  await registry.execute(f.request, execution(f));
  assert.equal(f.instance.activeRemoteAction.status, 'COMPLETED');
});

test('an execution cannot swap its allowlisted destination publication before handle creation', async () => {
  const f = fixture(); completedTask(f);
  const declaration = {...f.settings.actionAdapters.definitions['editorial.applyDecision'].remote,
    actionKey:'editorial.applyDecision',targetAuthority:{publication:'ONLINE'}};
  await assert.rejects(transport.begin(f.request, execution(f), declaration, f.processAuth), /unavailable/);
  assert.equal(f.instance.activeRemoteAction, undefined);
});

test("Editorial callbacks reject refused generated article evidence before recording a Process action", async () => {
  for (const action of ["decide", "publish"]) {
    const f = fixture();
    if (action === "publish") f.article.status = "APPROVED";
    else completedTask(f);
    const repository = SERVICE.DefaultEditorialArticleService;
    const get = repository.get;
    repository.get = async input => ({ ...await get(input), success: false });
    await assert.rejects(registry.execute(f.request, execution(f, action)), { code: "ERR_EDT_00001" });
    assert.equal(f.articleWrites, 0);
    assert.equal(f.publications, 0);
  }
});


for (const [owner, operation, role] of [
  ['editorial', 'publishApproved', 'STAGED'], ['digitalCore', 'couponExpirySweep', 'OPERATIONAL']
]) test(owner + ' scheduled dispatch rechecks its original approval and exact one-use receiver on claim', async () => {
  for (const revoke of [false, true]) {
    const f = fixture();
    const scheduled = require('../src/service/operation/defaultProcessScheduledActionService');
    const declaration = (owner === 'editorial' ? require(editorialRoot + 'config/properties') :
      require('../../../../nodics.commerce/modules/digitalCommerce/modules/digitalCore/config/properties'))
      .process.actionAdapters.definitions[owner + '.' + operation];
    const receiver = { publication: role, environment: 'test', server: 'action-receiver' };
    const key = owner + '.' + operation;
    const node = f.version.graph.nodes.find(n => n.code === 'publish');
    node.action = { moduleName: owner, operation };
    f.instance.context.enterpriseCode = 'enterpriseA';
    const business = { owner, key, node: node.code, definition: f.instance.definitionCode, version: f.instance.version,
      receiver, schedule: {} };
    f.instance.scheduledFiring = { instanceCode: f.instance.code, triggerCode: 'trigger', cronJobCode: 'job',
      tenant: 'tenantA', enterprise: 'enterpriseA', actor: 'operator', action: business,
      activationDigest: 'a'.repeat(64), activationRevision: 3, context: _.cloneDeep(f.instance.context) };
    let cancelled = false;
    Object.assign(f.settings.actionAdapters, { definitions: { [key]: declaration }, allowedActions: defaults.actionAdapters.allowedActions });
    f.settings.remoteActions.targets = {};
    Object.assign(SERVICE.DefaultDeploymentModuleOwnershipService, {
      selectedModuleMetadata: (_, roleName) => roleName === role ? [{ moduleName: owner, value: 'capability' }] : [],
      readSelectedModuleProperty: () => ({ [key]: declaration }),
      staticModuleReceiver: () => ({ server: receiver.server, environment: receiver.environment, connectionName: 'selectedReceiver' }),
    });
    NODICS.resolveConfigurationModuleName = name => name === 'process' ? 'nodics.process' : name;
    SERVICE.DefaultProcessScheduledActionService = scheduled;
    SERVICE.DefaultProcessRuntimeLifecycleService = { ...lifecycle, inspectScheduleTrigger: async () => ({
      triggerCode: 'trigger', cronJobCode: 'job', scheduledAction: business,
    }) };
    SERVICE.DefaultCronJobScheduleLifecycleService = { currentScheduledAction: async () => {
      if (cancelled) throw new Error('Cancelled activation');
      return { digest: f.instance.scheduledFiring.activationDigest, revision: 3, actor: 'operator' };
    } };
    const reached = [];
    SERVICE.DefaultModuleService.invokeModule = async input => {
      const authData = principal(owner, receiver.server);
      const claim = { tenant: 'tenantA', authData, instanceCode: f.instance.code, runtimeOperation: {
        actionKey: key, executionCode: input.requestBody.executionCode, sourceRuntimeInstanceId: 'process-1',
      } };
      assert.deepEqual(input.targetAuthority, receiver);
      const foreign = _.cloneDeep(claim);
      foreign.authData.runtimeScope.serverCode = 'other';
      await assert.rejects(transport.claim(foreign), { code: 'ERR_PROCESS_00019' });
      cancelled = revoke;
      reached.push((await transport.claim(claim)).data);
      await assert.rejects(transport.claim(claim), { code: 'ERR_PROCESS_00019' });
      return { status: 'COMPLETED' };
    };
    if (revoke) {
      await assert.rejects(registry.execute(f.request, execution(f, 'publish')), /Cancelled activation/);
      assert.equal(reached.length, 0);
      cancelled = false;
      await assert.rejects(registry.execute(f.request, execution(f, 'publish')), /requires owner reconciliation/);
    } else {
      assert.equal((await registry.execute(f.request, execution(f, 'publish'))).status, 'COMPLETED');
      assert.equal(reached.length, 1);
      assert.equal(reached[0].scheduled, true);
      assert.equal(reached[0].actor, 'operator');
    }
  }
});

test("fresh Enterprise delegation verifies Profile placement and refuses withdrawal before dispatch or claim", async () => {
  const f = fixture();
  f.request.authData.entCode = "enterpriseB";
  f.instance.context.enterpriseCode = "enterpriseB";
  let tenant = "tenantA";
  NODICS.getActiveEnterprises = () => ["enterpriseB", "external"];
  NODICS.getTenantForEnterprise = code => code === "enterpriseB" ? tenant : "other";
  const administrator = { tenant, authData: { loginId: "administrator", entCode: "enterpriseB", tenant } };
  SERVICE.DefaultSecuredRequestPipelineService = { hasPlatformFullAccess: () => false };
  Object.assign(SERVICE.DefaultRuntimeReceiverApprovalService, {
    administration(request, category, permission, change) {
      assert.equal(request, administrator);
      assert.equal(category, "processManagement");
      assert.equal(permission, "profile.enterpriseAccess.search");
      assert.equal(change, false);
      return { actor: request.authData, receiver: true };
    },
    visibleEnterprise: (access, code) => access.actor.entCode === code && NODICS.getTenantForEnterprise(code) === access.actor.tenant,
  });
  assert.deepEqual((await lifecycle.workflowDelegationOptions(administrator)).data.enterprises, ["enterpriseB"]);
  await assert.rejects(transport.runtimeAuthorization(f.request, execution(f)));
  f.control = { enabled: true, revision: 1, code: "operation-b" };
  const auth = await transport.runtimeAuthorization(f.request, execution(f));
  tenant = "other";
  await assert.rejects(auth.delegation.verify());
  tenant = "tenantA";
  f.control = { enabled: false, revision: 2, code: "operation-b" };
  await assert.rejects(auth.delegation.verify());
  await assert.rejects(transport.runtimeAuthorization(f.request, execution(f)));
  f.control = { enabled: true, revision: 3, code: "operation-b" };
  f.approvedEnterprises = ["enterpriseC"];
  await assert.rejects(transport.runtimeAuthorization(f.request, execution(f)));
  delete f.approvedEnterprises;
  completedTask(f);
  f.beforeClaim = async () => {
    assert.equal(f.instance.activeRemoteAction.enterpriseDelegation.revision, 3);
    f.control = { enabled: true, revision: 5, code: "operation-b" };
  };
  await assert.rejects(registry.execute(f.request, execution(f)));
  assert.equal(f.claims.length, 1);
  assert.equal(f.control.revision, 5);
  assert.equal(f.articleWrites, 0);
});

test("a local pause and resumption invalidate the pending Workflow claim even with an unchanged service grant", async () => {
  const f = fixture();
  f.request.authData.entCode = "enterpriseB";
  f.instance.context.enterpriseCode = "enterpriseB";
  f.approvedEnterprises = ["enterpriseB"];
  f.participation = { enabled: false, revision: 1 };
  await assert.rejects(transport.runtimeAuthorization(f.request, execution(f)));
  f.participation = { enabled: true, revision: 2 };
  const approved = await transport.runtimeAuthorization(f.request, execution(f));
  NODICS.getTenantForEnterprise = () => "foreign";
  await assert.rejects(approved.delegation.verify());
  NODICS.getTenantForEnterprise = () => "tenantA";
  completedTask(f);
  f.beforeClaim = async () => {
    assert.equal(f.instance.activeRemoteAction.enterpriseDelegation.participationRevision, 2);
    f.participation = { enabled: true, revision: 4 };
  };
  await assert.rejects(registry.execute(f.request, execution(f)), /delegation changed/);
  assert.equal(f.claims.length, 1);
  assert.equal(f.articleWrites, 0);
});

test("a handle cannot advance the recorded attempt for another action", async () => {
  const f = fixture();
  completedTask(f);
  f.settings.actionAdapters.definitions["editorial.applyDecision"].remote.recordAttempts = true;
  await registry.execute(f.request, execution(f));
  const handle = f.instance.activeRemoteAction;
  const saved = f.attempts.get(handle.code);
  saved.status = "READY";
  await assert.rejects(SERVICE.DefaultProcessActionAttemptService.advance(
    f.request, { ...handle, actionKey: "editorial.publishApproved" }, ["READY"], "CLAIMED"));
  assert.equal(saved.status, "READY");
});

test("a claimed callback with a refused or ambiguous reply cannot complete or repeat the owner mutation", async () => {
  const applied = { status: "COMPLETED" };
  for (const callbackReply of [
    { code: "ERR_OWNER", result: applied },
    { data: applied, result: applied },
    { result: { ...applied, acknowledged: false } },
    { result: null },
  ]) {
    const f = fixture();
    completedTask(f);
    f.callbackReply = callbackReply;
    await assert.rejects(registry.execute(f.request, execution(f)), { code: "ERR_PROCESS_00019" });
    assert.equal(f.instance.activeRemoteAction.status, "FAILED");
    assert.equal(f.articleWrites, 1);
    delete f.callbackReply;
    await registry.execute(f.request, execution(f));
    assert.equal(f.articleWrites, 1);
  }
});

test("refused, incomplete or foreign review evidence cannot create a remote execution", async () => {
  for (const change of [
    receipt => { receipt.failed = true; },
    receipt => { receipt.total = 2; },
    receipt => { receipt.result[0].tenant = "foreign"; },
    receipt => { receipt.result[0].instanceCode = "other"; },
  ]) {
    const f = fixture();
    completedTask(f);
    const tasks = SERVICE.DefaultProcessTaskService;
    const read = tasks.get;
    tasks.get = async input => {
      const receipt = await read.call(tasks, input);
      change(receipt);
      return receipt;
    };
    const actionKey = "editorial.applyDecision";
    const declaration = { ...registry.ownerDefinition(actionKey).remote, actionKey };
    await assert.rejects(transport.begin(f.request, execution(f), declaration, f.processAuth),
      { code: "ERR_PROCESS_00028" });
    assert.equal(f.instance.activeRemoteAction, undefined);
    assert.equal(f.callbacks.length, 0);
  }
});

test("remote identity comes from the selected action owner without changing the target", t => {
  const previous = global.CLASSES;
  t.after(() => { global.CLASSES = previous; });
  global.CLASSES = { NodicsError: Error };
  const select = action => registry.selectedAction("copilotApi.refreshKnowledge", "copilotApi", action);
  const action = { remote: { target: "copilotKnowledge", governedOnly: true } };
  const selected = select(action);
  assert.equal(selected.moduleName, "copilotApi");
  assert.equal(selected.operation, "refreshKnowledge");
  assert.equal(selected.remote.moduleName, "copilotApi");
  assert.equal(selected.remote.target, "copilotKnowledge");
  assert.equal(selected.remote.governedOnly, true);
  assert.equal(action.remote.moduleName, undefined);
  assert.throws(() => select({ ...action, operation: "other" }));
  assert.throws(() => select({ remote: { ...action.remote, moduleName: "foreign" } }));
  assert.throws(() => registry.selectedAction("foreign.refreshKnowledge", "copilotApi", action));
});

test("CMS discovery requires the exact first-use release, definition and Staged decision bridge", t => {
  const prior = { CONFIG: global.CONFIG, CLASSES: global.CLASSES, SERVICE: global.SERVICE, NODICS: global.NODICS };
  t.after(() => Object.assign(global, prior));
  const cms = require("../../../../nodics.wcms/modules/cms/config/properties");
  const manifest = require("../../../../nodics.wcms/modules/cms/data/manifest.json");
  const approval = require("../src/service/operation/defaultProcessPublicationApprovalService");
  const installer = require("../src/service/definition/defaultProcessDefinitionContributionService");
  const action = cms.process.actionAdapters.definitions["cms.applyPublicationDecision"];
  const adapter = { ...registry, declaredOwnerAction: () => action };
  const section = manifest.sections.cmsPublicationApproval;
  assert.equal(cms.data.dataReleases.contributionDefaults.cms.processDefinitions, undefined);
  global.CONFIG = { get: () => undefined };
  global.CLASSES = { NodicsError: Error };
  global.NODICS = { getRawModule: name => name === "cms" && {
    path: require("node:path").dirname(require.resolve("../../../../nodics.wcms/modules/cms/package.json")),
  } };
  global.SERVICE = {
    DefaultProcessActionAdapterRegistryService: adapter,
    DefaultProcessPublicationApprovalService: approval,
    DefaultProcessGraphValidationService: { assertValidGraph: () => true },
  };
  const source = { ...section, moduleName: "cms", sectionCode: "cmsPublicationApproval",
    releaseCode: "cms:cmsPublicationApproval", declaredFiles: Object.keys(section.files), checksum: "a".repeat(64) };
  const select = sources => installer.reviewSections([action], () => sources);
  assert.deepEqual(select([source]), ["cmsPublicationApproval"]);
  assert.deepEqual(select([{ ...source, version: "2.3.4" }]), ["cmsPublicationApproval"]);
  assert.throws(() => select([]));
  assert.throws(() => select([source, source]));
  assert.throws(() => select([{ ...source, sectionCode: "other", releaseCode: "cms:other" }]));
  assert.throws(() => select([{ ...source, sectionCode: "other" }]));
  const payload = installer.loadPayload(source);
  const altered = { ...installer, loadPayload: () => payload };
  payload.definitions[0].graph.nodes.find(node => node.type === "ACTION").action.operation = "other";
  assert.throws(() => altered.reviewSections([action], () => [source]));
  adapter.declaredOwnerAction = () => undefined;
  assert.deepEqual(installer.reviewSections([action], () => assert.fail("no selected CMS owner")), []);
});

test("review discovery requires one matching decision per owner definition and excludes unselected actions", t => {
  const prior = { CONFIG: global.CONFIG, CLASSES: global.CLASSES, SERVICE: global.SERVICE };
  t.after(() => Object.assign(global, prior));
  const action = { moduleName: "accounts", operation: "applyEmployeeApplicationDecision",
    remote: { requiresCompletedTask: true, reviewedOwnerRecord: true, targetAuthority: { publication: "OPERATIONAL" } } };
  const adapter = { ...registry, declaredOwnerAction: () => action };
  global.CONFIG = { get: key => key === "profileModuleName" ? "accounts" : undefined };
  global.CLASSES = { NodicsError: Error };
  global.SERVICE = {
    DefaultDeploymentModuleOwnershipService: { readSelectedModuleProperty: (owner, parts, role) => {
      assert.deepEqual([owner, parts, role], ["accounts", ["enterpriseManagement", "applications", "review", "definitionCode"], "OPERATIONAL"]);
      return "employeeReview";
    } },
    DefaultProcessActionAdapterRegistryService: adapter,
    DefaultProcessGraphValidationService: { assertValidGraph: () => true },
  };
  const installer = { ...require("../src/service/definition/defaultProcessDefinitionContributionService"),
    loadPayload: source => ({ definitions: source.definitions }) };
  const definition = { ownerModule: "accounts", code: "employeeReview",
    graph: { nodes: [{ type: "ACTION", action: { moduleName: "accounts", operation: action.operation } }] } };
  const release = { sectionCode: "review", releaseCode: "accounts:review", moduleName: "accounts",
    dataType: "init", destinationRole: "PROCESS", installer: "PROCESS_DEFINITION", owningDomain: "accounts",
    version: "0.0.0", checksum: "e".repeat(64), definitions: [definition] };
  const select = rows => installer.reviewSections([action], () => rows);
  assert.deepEqual(select([release]), ["review"]);
  assert.deepEqual(installer.reviewSections([], () => assert.fail("no owner selected")), []);
  assert.deepEqual(adapter.reviewDefinitionCodes({ ...action, remote: { ...action.remote, governedOnly: true } }), []);
  assert.throws(() => select([]));
  assert.throws(() => select([release, { ...release, sectionCode: "other" }]));
  assert.throws(() => select([{ ...release, definitions: [definition, { ...definition, code: "unselected" }] }]));
  assert.throws(() => select([{ ...release, definitions: [{ ...definition, ownerModule: "another" }] }]));
  definition.graph.nodes[0].action.operation = "different";
  assert.throws(() => select([release]));
});

test("user-routed Workflow releases require every callback and inactive matched companions", t => {
  const old = global.SERVICE;
  t.after(() => { global.SERVICE = old; });
  global.SERVICE = { DefaultProcessActionAdapterRegistryService: registry };
  const workflow = Object.create(require("../src/service/definition/defaultProcessDefinitionContributionService"));
  const action = { moduleName: "source", operation: "apply", remote: {} };
  const callback = { type: "ACTION", action };
  const definition = { code: "review", graph: { nodes: [callback] } };
  workflow.loadPayload = () => [definition];
  workflow.validateContribution = (release, definitions) => definitions;
  const release = { moduleName: "source", sectionCode: "definitions", capability: { code: "reminders" } };
  const trigger = { code: "start", cronJobCode: "job", definitionCode: "review", ownerModule: "source",
    triggerType: "CRON", status: "DRAFT", active: false };
  const job = { code: "job", active: false, runOnInit: false, jobDetail: { processTrigger: { triggerCode: "start" } } };
  const packages = [{ release },
    { release: { ...release, sectionCode: "trigger" }, draft: { owner: workflow, rows: [trigger] } },
    { release: { ...release, sectionCode: "schedule" }, draft: { schemaName: "cronJob", rows: [job] } }];
  const select = () => workflow.routedDefinitionSections([action], packages);
  assert.deepEqual(select(), ["definitions", "trigger", "schedule"]);
  assert.deepEqual(workflow.routedDefinitionSections([], packages), []);
  assert.deepEqual(workflow.routedDefinitionSections([action], packages.slice(0, 2)), ["definitions"]);
  job.runOnInit = true;
  assert.deepEqual(select(), ["definitions"]);
  job.runOnInit = false;
  trigger.cronJobCode = "other";
  assert.deepEqual(select(), ["definitions"]);
  workflow.loadPayload = () => [definition, { code: "other", graph: { nodes: [
    { type: "ACTION", action: { ...action, operation: "deny" } }] } }];
  assert.deepEqual(select(), []);
});

test('an existing Profile review can consume its exact claim without enrolling a Process destination', () => {
    const registry = require('../src/service/operation/defaultProcessActionAdapterRegistryService');
    const route = require('../../../../nodics.platform/modules/profile/src/router/routers')
        .profile.loadDefaults.applyEmployeeApplicationDecision;
    const key = 'profile.' + route.operation;
    const definitions = require('../../../../nodics.platform/modules/profile/config/properties')
        .process.actionAdapters.definitions;
    const placement = { moduleName: 'profile', publication: 'OPERATIONAL' };
    const peer = value => ({ read: () => ({ [key]: value }) });
    const claim = (original, selected = original) => registry.consumesReviewClaim(
        () => ({ [key]: original }), placement, [peer(original), peer(selected)], route.operation, route);
    const action = definitions[key];
    assert.equal(claim(action), true);
    assert.equal(claim(action, { ...action, enabled: false }), false);
    for (const change of [{ requiresCompletedTask: false }, { reviewedOwnerRecord: false },
        { target: 'other' }, { apiName: '/another' }, { governedOnly: true },
        { targetAuthority: { publication: 'STAGED' } }]) {
        assert.equal(claim({ ...action, remote: { ...action.remote, ...change } }), false);
    }
    assert.deepEqual(registry.reviewedRemoteTargets(() => definitions, [placement]), []);
});
