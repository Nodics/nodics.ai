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

test("explicit remote actions consume inactive owner declarations without activation or copied defaults", () => {
  const saved = {
    CONFIG: global.CONFIG,
    NODICS: global.NODICS,
    CLASSES: global.CLASSES,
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
    global.NODICS = {
      getRawModule: (name) => {
        lookedUp.push(name);
        return names.includes(name)
          ? {
              path: require("node:path").resolve(
                __dirname,
                "../../../../",
                name === "media"
                  ? "nodics.wcms/modules/media"
                  : "nodics.commerce/modules/baseCommerce/modules/" + name,
              ),
            }
          : undefined;
      },
    };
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
test("Process discovers the two remote Editorial operations while co-resident Editorial keeps local adapters", t => {
  const previous = { CONFIG: global.CONFIG, NODICS: global.NODICS };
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
    getRawModule: name => name === "editorial" ? { path } : undefined,
    resolveConfigurationModuleName: name => name === "process" ? "nodics.process" : name,
  };
  assert.ok(keys.every(key => !Object.hasOwn(defaults.actionAdapters.definitions, key)));
  assert.deepEqual(registry.allowedActions(), keys.map(key => editorial.definitions[key]));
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
      open: async (request, owner, scope, options) => {
        assert.equal(owner, "workflow");
        if (scope === "remoteActionEnterprises") {
          if (options.requireAdopted && !state.approvedEnterprises)
            throw new CLASSES.NodicsError("ERR_AUTH_00003");
          return {
            entries: state.approvedEnterprises ?? settings.remoteActions.runtimeEnterpriseScope.enterpriseCodes,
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
    ...f.settings.actionAdapters.definitions["editorial.applyDecision"].remote,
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
  f.settings.remoteActions.runtimeEnterpriseScope = {
    enabled: true,
    enterpriseCodes: ["partnerEnterprise"],
  };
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
  global.NODICS.getRawModule = name => name === "pricing" ? {
    path: require("node:path").resolve(__dirname, "../../../../nodics.commerce/modules/baseCommerce/modules/pricing"),
  } : undefined;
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
    return transport.claim(claim);
  };
  const result = await governedRegistry.execute(f.request, execution(f));
  assert.equal(result.code, "SUC_PROCESS_00000");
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
      f.settings.remoteActions.runtimeEnterpriseScope.enterpriseCodes = [
        "anotherEnterprise",
      ];
    },
    (f) => {
      f.settings.remoteActions.runtimeEnterpriseScope.enterpriseCodes = [
        "partnerEnterprise",
        "partnerEnterprise",
      ];
    },
    (f) => {
      f.settings.remoteActions.runtimeEnterpriseScope.enterpriseCodes = ["bad code"];
    },
  ]) {
    const f = fixture();
    f.request.authData.entCode = "partnerEnterprise";
    f.instance.context.enterpriseCode = "partnerEnterprise";
    f.settings.remoteActions.runtimeEnterpriseScope = {
      enabled: true,
      enterpriseCodes: ["partnerEnterprise"],
    };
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
