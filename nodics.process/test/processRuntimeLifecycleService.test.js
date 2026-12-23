/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";

/**
 * @module nodics.process/test/processRuntimeLifecycleService
 * @description Validates backend-owned process instance start, task lifecycle, audit, and trigger metadata behavior without a live database.
 * @layer test
 * @owner workflow
 * @override Customer process overlays may customize assignment or execution policy while preserving published-version runtime ownership and transition validation.
 */
const assert = require("assert");
const Nodics = require("../../nodics.foundation/modules/nConfig/bin/nodics");
const processModule = require("../package.json");

global.NODICS = new Nodics();
NODICS.addRawModules({ [processModule.name]: { name: processModule.name, metaData: processModule } });

global.CONFIG = {
  get: function (key) {
    if (key === "defaultTenant") return "default";
    return undefined;
  },
};

global.CLASSES = {
  NodicsError: class NodicsError extends Error {
    constructor(code, message) {
      super(message || code);
      this.code = code;
    }
  },
};

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function matches(model, query) {
  return Object.keys(query || {}).every((key) => {
    const expected = query[key];
    if (expected && typeof expected === "object" && !Array.isArray(expected)) {
      if (Object.prototype.hasOwnProperty.call(expected, "$exists")) {
        const parts = key.split(".");
        const property = parts.pop();
        const record = parts.reduce((value, part) => value?.[part], model);
        return Boolean(record && Object.prototype.hasOwnProperty.call(record, property)) === expected.$exists;
      }
      if (Object.prototype.hasOwnProperty.call(expected, "$eq")) {
        return JSON.stringify(model[key]) === JSON.stringify(expected.$eq);
      }
    }
    return key.split(".").reduce((value, part) => value?.[part], model) === expected;
  });
}

function createGeneratedService(store, databaseIdentity = false) {
  return {
    get: async function (request) {
      return {
        code: "SUC_FIND_00000",
        result: store.filter((item) => matches(item, request.query)).map(clone),
      };
    },
    save: async function (request) {
      const row = clone(request.model);
      if (request.options?.insertOnly && store.some(item => item.code === row.code)) throw new Error("duplicate");
      if (databaseIdentity) row._id = "audit-" + String(store.length + 1);
      store.push(row);
      return { code: "SUC_SAVE_00000", result: clone(row) };
    },
    update: async function (request) {
      let update = (request.model && request.model.$set) || request.model || {};
      let count = 0;
      store.forEach((item) => {
        if (matches(item, request.query)) {
          Object.assign(item, clone(update));
          for (const key of Object.keys(request.model.$unset || {})) delete item[key];
          count += 1;
        }
      });
      return {
        code: "SUC_UPD_00000",
        acknowledged: true,
        result: { acknowledged: true, matchedCount: count, modifiedCount: count },
      };
    },
  };
}

const graph = {
  nodes: [
    { code: "start", type: "START", name: "Start" },
    {
      code: "review",
      type: "TASK",
      name: "Business Review",
      assignee: "reviewQueue",
      policy: {
        assignmentPolicy: "QUEUE",
        escalationPolicy: {
          level1Assignee: "seniorReviewQueue",
          escalateAfterHours: 24,
        },
        slaHours: 24,
        requiredApprovals: 1,
        emergencyOverridePermission: "process.task.emergencyOverride",
        requireReasonOnReject: true,
      },
    },
    { code: "approvalDecision", type: "DECISION", name: "Approval Decision" },
    {
      code: "notify",
      type: "ACTION",
      name: "Notify Domain",
      action: { moduleName: "nodics.process", operation: "noop" },
    },
    {
      code: "waitForAudit",
      type: "TIMER",
      name: "Wait for audit window",
      timer: { delayMs: 0, autoContinue: true },
    },
    {
      code: "childGovernance",
      type: "SUB_PROCESS",
      name: "Child Governance",
      subProcessDefinitionCode: "childApproval",
    },
    { code: "end", type: "END", name: "End" },
  ],
  transitions: [
    { code: "start_to_review", source: "start", target: "review" },
    {
      code: "review_to_decision",
      source: "review",
      target: "approvalDecision",
    },
    {
      code: "decision_to_notify",
      source: "approvalDecision",
      target: "notify",
      condition: { field: "approved", equals: true },
    },
    {
      code: "decision_to_end",
      source: "approvalDecision",
      target: "end",
      default: true,
    },
    { code: "notify_to_wait", source: "notify", target: "waitForAudit" },
    {
      code: "wait_to_child",
      source: "waitForAudit",
      target: "childGovernance",
    },
    { code: "child_to_end", source: "childGovernance", target: "end" },
  ],
};
const definitions = [
  {
    code: "contentApproval",
    name: "Content Approval",
    status: "PUBLISHED",
    currentVersion: 1,
  },
];
const versions = [
  {
    code: "contentApproval_v1",
    definitionCode: "contentApproval",
    version: 1,
    name: "Content Approval",
    status: "PUBLISHED",
    graph: clone(graph),
  },
];
const employee = { loginId: "operator", principalType: "human", tokenType: "access", tenant: "default", entCode: "first" };
definitions.push({ code: "childApproval", status: "PUBLISHED", currentVersion: 1 });
versions.push({ code: "childApproval_v1", definitionCode: "childApproval", status: "PUBLISHED", version: 1, graph: {
  nodes: [{code: "start", type: "START"}, {code: "end", type: "END"}],
  transitions: [{source: "start", target: "end", code: "done"}],
} });
const instances = [];
const tasks = [];
const auditEvents = [];
const incidents = [];
const triggers = [
  {
    code: "dailyContentApproval",
    definitionCode: "contentApproval",
    triggerType: "CRON",
    cronJobCode: "dailyContentApprovalJob",
    status: "ACTIVE",
  },
];

global.SERVICE = {
  DefaultSecuredRequestPipelineService: require("../../nodics.foundation/modules/nRouter/src/service/request/defaultSecuredRequestPipelineService"),
  DefaultModelsUpdateInitializerService: require("../../nodics.foundation/modules/nDatabase/database/src/service/procs/update/defaultModelsUpdateInitializerService"),
  DefaultModuleRegistrationAgentService: {
    assertModuleOperational: async (moduleName, tenant) => {
      assert.strictEqual(moduleName, "workflow");
      assert(tenant);
    },
  },
  DefaultProcessDefinitionService: createGeneratedService(definitions),
  DefaultProcessDefinitionVersionService: createGeneratedService(versions),
  DefaultProcessInstanceService: createGeneratedService(instances),
  DefaultProcessTaskService: createGeneratedService(tasks),
  DefaultProcessAuditEventService: createGeneratedService(auditEvents, true),
  DefaultProcessIncidentService: createGeneratedService(incidents),
  DefaultProcessTriggerService: createGeneratedService(triggers),
  DefaultProcessOperationsInspectionService: require("../modules/workflow/src/service/operation/defaultProcessOperationsInspectionService"),
  DefaultProcessActionAdapterRegistryService: require("../modules/workflow/src/service/operation/defaultProcessActionAdapterRegistryService"),
};

const runtimeService = require("../modules/workflow/src/service/operation/defaultProcessRuntimeLifecycleService");

(async function run() {
  let started = await runtimeService.startInstance({
    tenant: "default",
    authData: employee,
    runtimeOperation: {
      definitionCode: "contentApproval",
      instanceCode: "contentApproval-001",
      context: { businessKey: "page-123", requestedBy: "operator" },
    },
  });
  assert.strictEqual(started.code, "SUC_PROCESS_00007");
  assert.strictEqual(instances.length, 1);
  assert.strictEqual(instances[0].status, "WAITING");
  assert.strictEqual(instances[0].currentNode, "review");
  assert.strictEqual(tasks.length, 1);
  assert.strictEqual(tasks[0].status, "OPEN");
  assert.strictEqual(tasks[0].assignee, "reviewQueue");
  assert.strictEqual(tasks[0].assignmentPolicy, "QUEUE");
  assert.strictEqual(
    tasks[0].escalationPolicy.level1Assignee,
    "seniorReviewQueue",
  );
  assert.strictEqual(
    tasks[0].approvalPolicy.emergencyOverridePermission,
    "process.task.emergencyOverride",
  );
  assert(tasks[0].dueAt, "task SLA due date must be visible on the task");
  assert.strictEqual(auditEvents[0].eventType, "process.instance.started");
  assert.strictEqual(
    auditEvents.some(
      (event) =>
        event.eventType === "process.node.entered" &&
        event.metadata.nodeCode === "review",
    ),
    true,
  );
  assert.strictEqual(
    auditEvents.some((event) => event.eventType === "process.task.created"),
    true,
  );

  let claimed = await runtimeService.claimTask({
    tenant: "default",
    authData: { loginId: "reviewer" },
    taskCode: tasks[0].code,
  });
  assert.strictEqual(claimed.code, "SUC_PROCESS_00008");
  assert.strictEqual(tasks[0].status, "CLAIMED");
  assert.strictEqual(tasks[0].assignee, "reviewer");

  let completed = await runtimeService.completeTask({
    tenant: "default",
    authData: { loginId: "reviewer" },
    taskCode: tasks[0].code,
    runtimeOperation: { decision: { approved: true } },
  });
  assert.strictEqual(completed.code, "SUC_PROCESS_00008");
  assert.strictEqual(tasks[0].status, "COMPLETED");
  assert.strictEqual(instances[0].status, "WAITING");
  const parent = instances[0], firstWait = parent.runtimeWait;
  assert.strictEqual(firstWait.definitionCode, "childApproval");
  const wake = (instance, wait, authData = employee) => ({
    tenant: "default", authData, instanceCode: instance.code, runtimeOperation: { waitCode: wait.code },
  });
  await assert.rejects(runtimeService.retryInstance(wake(parent, firstWait)), { code: "ERR_PROCESS_00029" });
  assert.strictEqual(instances.length, 1);
  SERVICE.DefaultProcessCommandCapabilityService = {
    routeAuthorization: async (_, operation) => operation === "startInstance" ? "AUTHORIZED" : "DENIED",
  };
  await runtimeService.retryInstance(wake(parent, firstWait));
  const joined = instances.find(item => item.code === firstWait.childCode);
  assert.strictEqual(joined.parentWaitCode, firstWait.code);
  assert.strictEqual(joined.status, "COMPLETED");
  assert.strictEqual(instances[0].status, "COMPLETED");
  await assert.rejects(runtimeService.retryInstance(wake(parent, firstWait)), { code: "ERR_PROCESS_00023" });
  assert.strictEqual(instances[0].currentNode, "end");
  assert.strictEqual(
    auditEvents.some((event) => event.eventType === "process.task.completed"),
    true,
  );
  assert.strictEqual(
    auditEvents.some(
      (event) => event.eventType === "process.decision.evaluated",
    ),
    true,
  );
  assert.strictEqual(
    auditEvents.some((event) => event.eventType === "process.action.executed"),
    true,
  );
  assert.strictEqual(
    auditEvents.some((event) => event.eventType === "process.timer.observed"),
    true,
  );
  assert.strictEqual(
    auditEvents.some(
      (event) => event.eventType === "process.subProcess.referenced",
    ),
    true,
  );
  assert.strictEqual(
    auditEvents.some(
      (event) => event.eventType === "process.instance.completed",
    ),
    true,
  );

  // Start a future timer, reconstruct the service, and race two authorized continuations.
  definitions.push({code: "delayReview", status: "PUBLISHED", currentVersion: 1});
  const timerGraph = {
    nodes: [{code: "start", type: "START"}, {code: "wait", type: "TIMER", timer: { delayMs: 60000 }},
      {code: "review", type: "TASK"}, {code: "end", type: "END"}],
    transitions: [{source: "start", target: "wait"}, {source: "wait", target: "review"}, {source: "review", target: "end"}],
  };
  versions.push({code: "delayReview_v1", definitionCode: "delayReview", version: 1, status: "PUBLISHED", graph: timerGraph});
  const initial = {tenant: "default", authData: employee, runtimeOperation: {
    definitionCode: "delayReview", instanceCode: "delay-review-1" }};
  const delayed = (await runtimeService.startInstance(initial)).data.instance;
  assert.strictEqual(delayed.status, "WAITING");
  assert.strictEqual(tasks.length, 1);
  const previousOwners = { ...SERVICE };
  SERVICE.DefaultProcessCommandCapabilityService = { routeAuthorization: async () => "AUTHORIZED" };
  SERVICE.DefaultProcessInstanceCommandReceiptService = { authorize: async () => true };
  SERVICE.DefaultModelCommandReceiptService = { enabled: () => true };
  assert.deepEqual(await runtimeService.continuation(initial, delayed), {
    type:"TIMER", code:delayed.runtimeWait.code, dueAt:delayed.runtimeWait.dueAt, ready:false });
  assert.equal(await runtimeService.continuation({ ...initial, authData:{ ...employee, entCode:"other" } }, delayed), undefined);
  SERVICE.DefaultProcessCommandCapabilityService.routeAuthorization = async () => "DENIED";
  assert.equal(await runtimeService.continuation(initial, delayed), undefined);
  for (const key of ["DefaultProcessCommandCapabilityService","DefaultProcessInstanceCommandReceiptService","DefaultModelCommandReceiptService"])
    SERVICE[key] = previousOwners[key];
  const timer = delayed.runtimeWait;
  await assert.rejects(runtimeService.retryInstance(wake(delayed, timer)), {code: "ERR_PROCESS_00023"});
  await assert.rejects(runtimeService.retryInstance(wake(delayed, timer, {...employee, entCode:"other"})), {code: "ERR_PROCESS_00029"});
  await assert.rejects(runtimeService.retryInstance({...wake(delayed, timer), runtimeOperation: {waitCode:timer.code,decision:{approved:true}}}),
    {code:"ERR_PROCESS_00023"});
  const originalNow = Date.now;
  try {
    Date.now = () => Date.parse(timer.dueAt);
    const owner = require.resolve("../modules/workflow/src/service/operation/defaultProcessRuntimeLifecycleService");
    delete require.cache[owner];
    const restarted = require(owner);
    const results = await Promise.allSettled([runtimeService, restarted].map(service => service.retryInstance(wake(delayed,timer))));
    assert.strictEqual(results.filter(item => item.status === "fulfilled").length,1);
    assert.strictEqual(tasks.filter(item => item.instanceCode === delayed.code).length,1);
    assert.strictEqual(auditEvents.filter(item => item.eventType === "process.timer.elapsed").length,1);
    await assert.rejects(restarted.retryInstance(wake(delayed,timer)), {code:"ERR_PROCESS_00023"});
  } finally {
    Date.now = originalNow;
  }

  let permissionApproved = await runtimeService.startInstance({
    tenant: "default",
    authData: employee,
    runtimeOperation: {
      definitionCode: "contentApproval",
      instanceCode: "contentApproval-002",
      context: { businessKey: "page-456", requestedBy: "operator" },
    },
  });
  let selfApproved = await runtimeService.completeTask({
    tenant: "default",
    authData: { loginId: "operator", permissions: ["process.task.complete"] },
    taskCode: permissionApproved.data.task.code,
    runtimeOperation: { decision: { approved: true } },
  });
  assert.strictEqual(selfApproved.code, "SUC_PROCESS_00008");

  let multi = await runtimeService.startInstance({
    tenant: "default",
    authData: employee,
    runtimeOperation: {
      definitionCode: "contentApproval",
      instanceCode: "contentApproval-003",
      context: { businessKey: "page-789", requestedBy: "author" },
    },
  });
  let multiTask = tasks.find((task) => task.code === multi.data.task.code);
  multiTask.approvalPolicy.requiredApprovals = 2;
  await assert.rejects(
    () =>
      runtimeService.completeTask({
        tenant: "default",
        authData: { loginId: "reviewer-one" },
        taskCode: multi.data.task.code,
        runtimeOperation: {
          decision: { approved: true, approvals: [{ actor: "reviewer-one" }] },
        },
      }),
    (error) => error.code === "ERR_PROCESS_00012",
  );
  let multiCompleted = await runtimeService.completeTask({
    tenant: "default",
    authData: { loginId: "reviewer-two" },
    taskCode: multi.data.task.code,
    runtimeOperation: {
      decision: {
        approved: true,
        approvals: [{ actor: "reviewer-one" }, { actor: "reviewer-two" }],
      },
    },
  });
  assert.strictEqual(multiCompleted.code, "SUC_PROCESS_00008");

  let emergency = await runtimeService.startInstance({
    tenant: "default",
    authData: employee,
    runtimeOperation: {
      definitionCode: "contentApproval",
      instanceCode: "contentApproval-004",
      context: { businessKey: "page-override", requestedBy: "operator" },
    },
  });
  await assert.rejects(
    () =>
      runtimeService.completeTask({
        tenant: "default",
        authData: { ...employee, permissions: [] },
        taskCode: emergency.data.task.code,
        runtimeOperation: {
          decision: { approved: true, emergencyOverride: true },
        },
      }),
    (error) => error.code === "ERR_PROCESS_00012",
  );
  let emergencyCompleted = await runtimeService.completeTask({
    tenant: "default",
    authData: {
      ...employee,
      permissions: ["process.task.emergencyOverride"],
    },
    taskCode: emergency.data.task.code,
    runtimeOperation: {
      decision: {
        approved: true,
        emergencyOverride: true,
        reason: "Production recovery",
      },
    },
  });
  assert.strictEqual(emergencyCompleted.code, "SUC_PROCESS_00008");

  let detail = await runtimeService.getInstanceDetail({
    tenant: "default",
    instanceCode: "contentApproval-001",
  });
  assert.strictEqual(detail.data.instance.code, "contentApproval-001");
  assert.strictEqual(detail.data.tasks.length, 1);
  assert(detail.data.auditEvents.length >= 4);

  let listedTriggers = await runtimeService.listTriggers({
    tenant: "default",
    query: { definitionCode: "contentApproval" },
  });
  assert.strictEqual(listedTriggers.code, "SUC_PROCESS_00010");
  assert.strictEqual(
    listedTriggers.data[0].cronJobCode,
    "dailyContentApprovalJob",
  );

  let createdTrigger = await runtimeService.createTrigger({
    tenant: "default",
    authData: { loginId: "scheduler-admin" },
    runtimeOperation: {
      code: "weeklyContentApproval",
      definitionCode: "contentApproval",
      triggerType: "CRON",
      cronJobCode: "weeklyContentApprovalJob",
      status: "ACTIVE",
      schedule: { expression: "0 0 * * 1" },
    },
  });
  assert.strictEqual(createdTrigger.code, "SUC_PROCESS_00010");
  assert.strictEqual(triggers.length, 2);
  assert.strictEqual(triggers[1].code, "weeklyContentApproval");
  assert.strictEqual(
    auditEvents.some((event) => event.eventType === "process.trigger.created"),
    true,
  );

  let updatedTrigger = await runtimeService.updateTrigger({
    tenant: "default",
    triggerCode: "weeklyContentApproval",
    runtimeOperation: {
      status: "PAUSED",
      cronJobCode: "weeklyContentApprovalJob",
    },
  });
  assert.strictEqual(updatedTrigger.data.status, "PAUSED");
  assert.strictEqual(triggers[1].status, "PAUSED");

  let executedTrigger = await runtimeService.executeTrigger({
    tenant: "default",
    authData: { ...employee, loginId: "scheduler-runtime" },
    triggerCode: "dailyContentApproval",
    runtimeOperation: {
      correlationId: "cron-fire-001",
      instanceCode: "contentApproval-triggered-001",
    },
  });
  assert.strictEqual(executedTrigger.code, "SUC_PROCESS_00011");
  assert.strictEqual(executedTrigger.data.correlationId, "cron-fire-001");
  assert.strictEqual(
    instances.some(
      (instance) => instance.code === "contentApproval-triggered-001",
    ),
    true,
  );
  assert.strictEqual(
    auditEvents.some(
      (event) => event.eventType === "process.trigger.execution.requested",
    ),
    true,
  );
  assert.strictEqual(
    auditEvents.some(
      (event) => event.eventType === "process.trigger.execution.completed",
    ),
    true,
  );

  let archivedTrigger = await runtimeService.archiveTrigger({
    tenant: "default",
    triggerCode: "weeklyContentApproval",
  });
  assert.strictEqual(archivedTrigger.data.status, "ARCHIVED");
  assert.strictEqual(triggers[1].active, false);

  await assert.rejects(
    () =>
      runtimeService.createTrigger({
        tenant: "default",
        runtimeOperation: {
          code: "badTriggerStatus",
          definitionCode: "contentApproval",
          triggerType: "CRON",
          status: "RUNNING",
        },
      }),
    (error) => error.code === "ERR_PROCESS_00015",
  );

  await assert.rejects(
    () =>
      runtimeService.createTrigger({
        tenant: "default",
        runtimeOperation: {
          code: "missingDefinitionTrigger",
          definitionCode: "missingDefinition",
          triggerType: "CRON",
        },
      }),
    (error) => error.code === "ERR_PROCESS_00002",
  );

  await assert.rejects(
    () =>
      runtimeService.archiveTrigger({
        tenant: "default",
        triggerCode: "unknownTrigger",
      }),
    (error) => error.code === "ERR_PROCESS_00016",
  );

  await assert.rejects(
    () =>
      runtimeService.executeTrigger({
        tenant: "default",
        triggerCode: "weeklyContentApproval",
      }),
    (error) => error.code === "ERR_PROCESS_00020",
  );

  await assert.rejects(
    () =>
      runtimeService.updateTrigger({
        tenant: "default",
        triggerCode: "weeklyContentApproval",
        runtimeOperation: { status: "ACTIVE" },
      }),
    (error) => error.code === "ERR_PROCESS_00017",
  );

  versions.push({
    code: "unsafeActionProcess_v1",
    definitionCode: "unsafeActionProcess",
    version: 1,
    name: "Unsafe Action Process",
    status: "PUBLISHED",
    graph: {
      nodes: [
        { code: "start", type: "START" },
        {
          code: "unsafe",
          type: "ACTION",
          action: { moduleName: "commerce", operation: "chargeCustomer" },
          retry: { maximumAttempts: 3 },
          compensation: { moduleName: "nodics.process", operation: "noop" },
        },
        { code: "end", type: "END" },
      ],
      transitions: [
        { code: "start_to_unsafe", source: "start", target: "unsafe" },
        { code: "unsafe_to_end", source: "unsafe", target: "end" },
      ],
    },
  });
  definitions.push({
    code: "unsafeActionProcess",
    name: "Unsafe Action Process",
    status: "PUBLISHED",
    currentVersion: 1,
  });
  await assert.rejects(
    () =>
      runtimeService.startInstance({
        tenant: "default",
        runtimeOperation: { definitionCode: "unsafeActionProcess" },
      }),
    (error) => error.code === "ERR_PROCESS_00019",
  );
  let failedInstance = instances.find(
    (instance) => instance.definitionCode === "unsafeActionProcess",
  );
  assert.strictEqual(failedInstance.status, "FAILED");
  assert.strictEqual(incidents.length, 1);
  assert.strictEqual(incidents[0].status, "OPEN");
  assert.strictEqual(incidents[0].attempt, 1);
  assert.strictEqual(failedInstance.incidentCode, incidents[0].code);
  assert.strictEqual(
    auditEvents.some((event) => event.eventType === "process.incident.opened"),
    true,
  );

  let compensation = await runtimeService.compensateInstance({
    tenant: "default",
    authData: { loginId: "recovery-operator" },
    instanceCode: failedInstance.code,
    runtimeOperation: { payload: { reasonCode: "BUSINESS_ROLLBACK" } },
  });
  assert.strictEqual(compensation.code, "SUC_PROCESS_00013");
  assert.strictEqual(incidents[0].status, "COMPENSATED");
  assert.strictEqual(failedInstance.compensationStatus, "COMPLETED");

  incidents[0].status = "OPEN";
  failedInstance.compensationStatus = "PENDING";
  versions
    .find((version) => version.definitionCode === "unsafeActionProcess")
    .graph.nodes.find((node) => node.code === "unsafe").action = {
    moduleName: "nodics.process",
    operation: "noop",
  };
  let retried = await runtimeService.retryInstance({
    tenant: "default",
    authData: { loginId: "recovery-operator" },
    instanceCode: failedInstance.code,
    runtimeOperation: { expectedAttempt: 1 },
  });
  assert.strictEqual(retried.code, "SUC_PROCESS_00012");
  assert.strictEqual(incidents[0].status, "RESOLVED");
  assert.strictEqual(incidents[0].attempt, 2);
  assert.strictEqual(failedInstance.status, "COMPLETED");
  assert.strictEqual(
    auditEvents.some(
      (event) => event.eventType === "process.incident.resolved",
    ),
    true,
  );

  // Child failure stays on the original incident. Only its own successful retry can join.
  const definition = (code, middle) => {
    definitions.push({code, status: "PUBLISHED", currentVersion: 1});
    versions.push({code: code + "_v1", definitionCode: code, version: 1, status: "PUBLISHED", graph: {
      nodes: [{code:"start",type:"START"}, middle, {code:"end",type:"END"}],
      transitions: [{source:"start",target:middle.code}, {source:middle.code,target:"end"}],
    }});
  };
  const noop = { moduleName: "nodics.process", operation: "noop" };
  definition("dependent", {code:"work",type:"ACTION",action:noop,compensation:noop,
    retry:{ maximumAttempts:3, delayMs:60000 }});
  definition("supervisor", {code:"child",type:"SUB_PROCESS",subProcessDefinitionCode:"dependent"});
  const failedOwner = { ...runtimeService, executeActionNode:async () => { throw new Error("offline"); } };
  for (const path of ["retry", "compensate"]) {
    const pending = (await runtimeService.startInstance({tenant:"default",authData:employee,
      runtimeOperation:{definitionCode:"supervisor",instanceCode:"supervisor-" + path}})).data.instance;
    const command = wake(pending, pending.runtimeWait);
    await assert.rejects(failedOwner.retryInstance(command), /offline/);
    const child = instances.find(row => row.code === pending.runtimeWait.childCode);
    assert.strictEqual(child.status, "FAILED");
    await assert.rejects(runtimeService.retryInstance(command), {code: "ERR_PROCESS_00023"});
    const recover = {tenant:"default",authData:employee,instanceCode:child.code, runtimeOperation:{expectedAttempt:1}};
    await assert.rejects(runtimeService.retryInstance(recover), {code:"ERR_PROCESS_00023"});
    if (path === "retry") {
      try {
        Date.now = () => Date.parse(incidents.find(row=>row.code===child.incidentCode).nextRetryAt);
        const race = await Promise.allSettled([runtimeService.retryInstance(recover),runtimeService.retryInstance(recover)]);
        assert.strictEqual(race.filter(item=>item.status === "fulfilled").length,1);
      } finally { Date.now = originalNow; }
      assert.strictEqual((await runtimeService.retryInstance(command)).data.instance.status, "COMPLETED");
    } else {
      const race = await Promise.allSettled([runtimeService.compensateInstance(recover),runtimeService.compensateInstance(recover)]);
      assert.strictEqual(race.filter(item=>item.status === "fulfilled").length,1);
      assert.strictEqual(child.compensationStatus, "COMPLETED");
      await assert.rejects(runtimeService.retryInstance(command),{code:"ERR_PROCESS_00023"});
      assert.strictEqual((await runtimeService.requireInstance(command,pending.code)).status,"WAITING");
    }
    assert.strictEqual(instances.filter(row=>row.parentWaitCode===pending.runtimeWait.code).length,1);
  }

  await assert.rejects(
    () =>
      runtimeService.claimTask({ tenant: "default", taskCode: tasks[0].code }),
    (error) => error.code === "ERR_PROCESS_00012",
  );

  await assert.rejects(
    () =>
      runtimeService.startInstance({
        tenant: "default",
        runtimeOperation: { definitionCode: "missingDefinition" },
      }),
    (error) => error.code === "ERR_PROCESS_00002",
  );

  console.log("Process runtime lifecycle service contract passed");
})().catch((error) => {
  console.error(error);
  process.exit(1);
});

require("node:test")(
  "process start denies inactive or missing runtime authority before loading or writing records",
  async () => {
    const source = require("../modules/workflow/src/service/operation/defaultProcessRuntimeLifecycleService");
    const instance = {
      ...source,
      resolveStartVersion: async () =>
        assert.fail("denied start must not load a definition"),
    };
    const previous = SERVICE.DefaultModuleRegistrationAgentService;
    try {
      delete SERVICE.DefaultModuleRegistrationAgentService;
      await assert.rejects(
        instance.startInstance({ tenant: "other" }),
        /operational authority is unavailable/,
      );
      const failure = new Error("capability inactive");
      SERVICE.DefaultModuleRegistrationAgentService = {
        assertModuleOperational: async (moduleName, tenant) => {
          assert.strictEqual(moduleName, "workflow");
          assert.strictEqual(tenant, "other");
          throw failure;
        },
      };
      await assert.rejects(
        instance.startInstance({ tenant: "other" }),
        (error) => error === failure,
      );
    } finally {
      SERVICE.DefaultModuleRegistrationAgentService = previous;
    }
  },
);

{
  const graph = require("../modules/workflow/src/service/designer/defaultProcessGraphValidationService");
  const now = Date.parse("2026-12-18T15:01:00Z");
  const timer = { delayMs: 0, weekdays: [1, 2, 3, 4], closedDates: ["2026-12-21"] };
  assert.equal(graph.timerDeadline(timer, now).toISOString(), "2026-12-22T15:01:00.000Z");
  for (const invalid of [{weekdays: []}, {weekdays: [7]}, {closedDates: ["2026-02-30"]}, {autoContinue: false}])
    assert.equal(graph.timerDeadline({...timer, ...invalid}, now), null);
}
