/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics - Copyright (c) 2026. Governed by the root LICENSE. */
"use strict";
/**
 * @module workflow/test/processInspectionPagination
 * @description Protects generated-owner pagination, native query binding and retained human context for
 *   Process inspection.
 * @layer test
 * @owner workflow
 * @override Extend the workflow test fixtures and expectations when this owner contract changes.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const inspection = require("../src/service/operation/defaultProcessOperationsInspectionService");
const definitions = require("../src/service/definition/defaultProcessDefinitionLifecycleService");

test("all Process inspection lists and point reads use generated-service page bounds", async (t) => {
  const previous = { SERVICE: global.SERVICE, CLASSES: global.CLASSES, CONFIG: global.CONFIG };
  t.after(() => Object.assign(global, previous));
  global.CLASSES = { NodicsError: Error };
  global.CONFIG = { get: () => require('../config/properties').process };
  const calls = [];
  const owner = {
    get: async (request) => {
      calls.push(request);
      return { code: 'SUC_FIND_00000', count: 1, result: [{ code: "one", _id: "one", ...request.query }] };
    },
  };
  global.SERVICE = {
    DefaultProcessInstanceService: owner,
    DefaultProcessTaskService: owner,
    DefaultProcessAuditEventService: owner,
    DefaultProcessIncidentService: owner,
    DefaultProcessRuntimeLifecycleService: {
      projectTaskDecisions: async (_request, rows) => rows,
    },
  };
  const authData = { loginId: "employee" };
  for (const method of [
    "listInstances",
    "listIncidents",
    "listAuditEvents",
  ]) {
    for (const [limit, expected] of [
      ["7", 7],
      ["9999", 100],
      ["-1", 50],
      ["no", 50],
    ]) {
      await inspection[method]({
        tenant: "local",
        authData,
        query: {
          limit,
          instanceCode: "instance-one",
          definitionCode: "definition-one",
        },
      });
      const call = calls.at(-1);
      assert.equal(call.searchOptions.pageSize, expected);
      assert.equal(call.searchOptions.pageNumber, 1);
      assert.equal(call.searchOptions.limit, undefined);
      assert.equal(call.tenant, "local");
      assert.equal(call.authData, authData);
      assert.equal(call.query.limit, undefined);
      if (method !== "listInstances")
        assert.equal(call.query.instanceCode, "instance-one");
    }
  }
  for (const [method, key] of [
    ["getInstance", "instanceCode"],
    ["getTask", "taskCode"],
    ["getIncident", "incidentCode"],
  ]) {
    await inspection[method]({ tenant: "local", authData, [key]: "one" });
    assert.deepEqual(calls.at(-1).searchOptions, {
      pageSize: 2,
      pageNumber: 1,
    });
    assert.deepEqual(calls.at(-1).query, { code: "one" });
  }
  const implementation = { ...definitions, versionService: () => owner };
  await implementation.listVersions({
    tenant: "local",
    authData,
    definitionCode: "definition-one",
  });
  assert.deepEqual(calls.at(-1).searchOptions, {
    pageSize: 100,
    pageNumber: 1,
    sort: { version: -1 },
  });
  assert.deepEqual(calls.at(-1).query, { definitionCode: "definition-one" });
});

test('task pages preserve generated-owner scope, filters and exact count beyond 25 records', async (t) => {
  const previous = { SERVICE: global.SERVICE, CLASSES: global.CLASSES, CONFIG: global.CONFIG };
  t.after(() => Object.assign(global, previous));
  global.CLASSES = { NodicsError: Error };
  global.CONFIG = { get: () => require('../config/properties').process };
  const calls = [];
  const rows = Array.from({ length: 61 }, (_, index) => ({ instanceCode: 'instance-one', status: 'OPEN', assignee: 'reviewer', code: `task-${String(index).padStart(3, '0')}` }));
  const authData = { loginId: 'reviewer', entCode: 'enterprise-one' };
  global.SERVICE = {
    DefaultProcessTaskService: { get: async (request) => {
      calls.push(request);
      const { pageNumber, pageSize } = request.searchOptions;
      return { code: 'SUC_FIND_00000', count: rows.length, result: rows.slice((pageNumber - 1) * pageSize, pageNumber * pageSize) };
    } },
    DefaultProcessRuntimeLifecycleService: { projectTaskDecisions: async (request, tasks) => {
      assert.equal(request.authData, authData);
      return tasks.map((task) => ({ ...task, reviewerEligibility: { eligible: false } }));
    } },
  };
  const seen = [];
  for (const page of [1, 2, 3, 4]) {
    const response = await inspection.listTasks({ tenant: 'tenant-one', authData, query: {
      page: String(page), queue: 'actionable', status: 'OPEN', assignee: 'reviewer', instanceCode: 'instance-one', unsafe: { $ne: null },
    } });
    seen.push(...response.data.map((row) => row.code));
    assert.deepEqual(response.pagination, { page, pageSize: 25, total: 61, hasNext: page < 3, hasPrevious: page > 1 });
    assert.ok(response.data.every((row) => row.reviewerEligibility.eligible === false));
    const call = calls.at(-1);
    assert.equal(call.tenant, 'tenant-one');
    assert.equal(call.authData, authData);
    assert.deepEqual(call.query, { $and: [{ instanceCode: 'instance-one', status: 'OPEN', assignee: 'reviewer' }, { status: { $in: ['OPEN', 'CLAIMED', 'ESCALATED'] } }] });
    assert.deepEqual(call.searchOptions, { pageSize: 25, pageNumber: page, sort: { dueAt: 1, code: 1 } });
  }
  assert.equal(new Set(seen).size, 61);
  assert.equal(seen.length, 61);
  for (const query of [{ page: '0' }, { page: '-1' }, { page: '1.5' }, { page: ['2'] }, { page: '1e2' }, { page: '9007199254740991' }, { limit: '101' }, { limit: 'no' }, { queue: 'anything' }]) {
    await assert.rejects(() => inspection.listTasks({ tenant: 'tenant-one', authData, query }));
  }
  assert.equal(calls.length, 4);
  global.CONFIG = { get: () => ({ taskQueue: { defaultPageSize: 7, maximumPageSize: 20 } }) };
  const customized = await inspection.listTasks({ tenant: 'tenant-one', authData, query: { page: '2' } });
  assert.equal(customized.pagination.pageSize, 7);
  assert.equal(customized.data[0].code, 'task-007');
  for (const taskQueue of [undefined, { defaultPageSize: 0, maximumPageSize: 100 }, { defaultPageSize: 25, maximumPageSize: 20 }, { defaultPageSize: 25, maximumPageSize: 101 }]) {
    global.CONFIG = { get: () => ({ taskQueue }) };
    await assert.rejects(() => inspection.listTasks({ tenant: 'tenant-one', authData, query: {} }));
  }
  global.CONFIG = { get: () => require('../config/properties').process };
  global.SERVICE.DefaultProcessTaskService.get = async () => ({ code: 'SUC_FIND_00000', count: 0, result: [] });
  assert.deepEqual((await inspection.listTasks({ tenant: 'tenant-one', authData, query: {} })).pagination,
    { page: 1, pageSize: 25, total: 0, hasNext: false, hasPrevious: false });
  global.SERVICE.DefaultProcessTaskService.get = async () => ({ code: 'SUC_FIND_00000', result: [] });
  await assert.rejects(() => inspection.listTasks({ tenant: 'tenant-one', authData, query: {} }));
  global.SERVICE.DefaultProcessTaskService.get = async () => { throw new Error('Denied'); };
  await assert.rejects(() => inspection.listTasks({ tenant: 'tenant-one', authData, query: {} }), /Denied/);
});

test('trigger relationship reads separate list controls from filters and preserve real empty/error evidence', async (t) => {
  const previous = { SERVICE: global.SERVICE, CLASSES: global.CLASSES, CONFIG: global.CONFIG };
  t.after(() => Object.assign(global, previous));
  global.CLASSES = { NodicsError: class extends Error { constructor(code, message) { super(message); this.code = code; } } };
  const calls = [];
  const row = { code: 'scheduled-review', definitionCode: 'review', status: 'DRAFT', triggerType: 'CRON' };
  let response = { code: 'SUC_FIND_00000', count: 1, result: [row] };
  global.SERVICE = { DefaultProcessTriggerService: { get: async request => { calls.push(request); return response; } } };
  const authData = { loginId: 'reviewer', entCode: 'enterprise-one' };
  const request = { tenant: 'tenant-one', authData, query: { limit: '25', definitionCode: 'review', status: 'DRAFT', unsafe: { $ne: null } } };
  assert.deepEqual((await inspection.listTriggers(request)).data, [row]);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].authData, authData);
  assert.equal(calls[0].tenant, 'tenant-one');
  assert.deepEqual(calls[0].query, { definitionCode: 'review', status: 'DRAFT' });
  assert.deepEqual(calls[0].searchOptions, { pageSize: 25, pageNumber: 1, sort: { code: 1 } });
  assert.equal(request.query.limit, '25');
  response = { code: 'SUC_FIND_00000', count: 0, result: [] };
  assert.deepEqual((await inspection.listTriggers(request)).data, []);
  for (const invalid of [undefined, {result: []}, {code: 'ERR_FIND_00000', result: []},
    {code: 'SUC_FIND_00000', success: false, result: []}, {code: 'SUC_FIND_00000', result: [row, row]},
    {code: 'SUC_FIND_00000', result: [{...row, definitionCode: 'foreign'}]},
    {code: 'SUC_FIND_00000', count: 0, result: [row]}, {code: 'SUC_FIND_00000', result: {code: 'not-an-array'}},
    {code: 'SUC_FIND_00000', result: Array.from({length: 26}, (_, i) => ({...row, code: `trigger-${i}`}))}]) {
    response = invalid;
    await assert.rejects(() => inspection.listTriggers(request), error => error.code === 'ERR_PROCESS_00014');
  }
  delete global.SERVICE.DefaultProcessTriggerService;
  await assert.rejects(() => inspection.listTriggers(request), error => error.code === 'ERR_PROCESS_00014');
});

test('all inspection projections require an acknowledged owner page in the original tenant and selection', async t => {
  const saved = { SERVICE: global.SERVICE, CONFIG: global.CONFIG, CLASSES: global.CLASSES };
  t.after(() => Object.assign(global, saved));
  global.CLASSES = { NodicsError: class extends Error { constructor(code, message) { super(message); this.code = code; } } };
  global.CONFIG = { get: () => require('../config/properties').process };
  let response;
  const calls = [];
  const owner = { get: async input => { calls.push(input); return response; } };
  global.SERVICE = { DefaultProcessInstanceService: owner, DefaultProcessIncidentService: owner,
    DefaultProcessAuditEventService: owner, DefaultProcessTaskService: owner, DefaultProcessTriggerService: owner,
    DefaultProcessRuntimeLifecycleService: { projectTaskDecisions: async (_request, rows) => rows } };
  const request = { authData: { tenant: 'dedicated' }, instanceCode: 'run', incidentCode: 'run', taskCode: 'run' };
  const row = { _id: 'audit-id', code: 'run', tenant: 'dedicated' };
  for (const method of ['listInstances', 'listIncidents', 'listAuditEvents', 'listTasks', 'listTriggers', 'getInstance', 'getIncident', 'getTask']) {
    response = { code: 'SUC_FIND_00000', count: 1, result: [row] };
    await inspection[method](request);
    assert.equal(calls.at(-1).tenant, 'dedicated');
    assert.equal(calls.at(-1).authData, request.authData);
    for (const page of [{ code: 'SUC_UPD_00000' }, { acknowledged: false }, { count: 1, totalCount: 2 },
      { result: [{ ...row, tenant: 'another' }] }, { count: 2, result: [row, row] }]) {
      response = { code: 'SUC_FIND_00000', count: 1, result: [row], ...page };
      await assert.rejects(() => inspection[method](request));
    }
  }
  response = { code: 'SUC_FIND_00000', count: 1, result: [row] };
  await assert.rejects(() => inspection.getInstance({ ...request, instanceCode: 'different' }));
  await assert.rejects(() => inspection.listInstances({ ...request, query: { status: 'RUNNING' } }));
  await assert.rejects(() => inspection.listTasks({ ...request, query: { queue: 'actionable' } }));
  response = { code: 'SUC_FIND_00000', count: 2, result: [row] };
  await assert.rejects(() => inspection.getIncident(request));
  const previousCalls = calls.length;
  await assert.rejects(() => inspection.listAuditEvents({ ...request, tenant: 'different' }));
  assert.equal(calls.length, previousCalls);
});

test('generated reads keep one-row, duplicate detection and published Process timeline limits', async t => {
  const saved = global.CONFIG, services = global.SERVICE;
  t.after(() => { if (saved === undefined) delete global.CONFIG; else global.CONFIG = saved; if (services === undefined) delete global.SERVICE; else global.SERVICE = services; });
  global.SERVICE = { DefaultProcessOperationsInspectionService: require("../src/service/operation/defaultProcessOperationsInspectionService") };
  global.CONFIG = { get: name => ({ defaultPageSize: 10, defaultPageNumber: 3 })[name] };
  const database = require('../../../../nodics.foundation/modules/nDatabase/database/src/service/procs/get/defaultModelsGetInitializerService');
  const runtime = require('../src/service/operation/defaultProcessRuntimeLifecycleService');
  const definitions = require('../src/service/definition/defaultProcessDefinitionLifecycleService');
  const authData = { tenant: 'dedicated', entCode: 'buyer' };
  const request = { tenant: 'dedicated', instanceCode: 'run', authData };
  const encountered = [];
  const stored = Array.from({ length: 120 }, (_, i) => ({ code: String(i), _id: String(i), instanceCode: "run" }));
  const service = { get: async input => {
    assert.equal(input.tenant, request.tenant);
    assert.equal(input.authData, authData);
    assert.equal(input.searchOptions.pageNumber, 1);
    assert.equal(input.searchOptions.limit, undefined);
    database.buildOptions.call({ LOG: { debug() {} } }, input, {}, { nextSuccess() {} });
    assert.equal(input.searchOptions.skip, 0);
    if (input.searchOptions.pageSize === 100) assert.deepEqual(input.searchOptions.sort, { createdAt: 1 });
    encountered.push(input.searchOptions.limit);
    if (input.query.code === 'declaration')
      return { code: 'SUC_FIND_00000', count: 1, result: [{ code: 'declaration' }] };
    if (input.query.code === "run") return { code: "SUC_FIND_00000", count: 1, result: [{ code: "run" }] };
    return { code: "SUC_FIND_00000", count: stored.length, result: stored.slice(0, input.searchOptions.limit) };
  } };
  const api = { ...runtime, instanceService: () => service, taskService: () => service,
    auditService: () => service, projectTaskDecisions: async (_request, tasks) => tasks };
  const detail = await api.getInstanceDetail(request);
  assert.equal(detail.data.tasks.length, 100);
  assert.equal(detail.data.auditEvents.length, 100);
  await definitions.findDefinition.call({ ...definitions, definitionService: () => service }, request, 'declaration');
  assert.deepEqual(encountered, [2, 100, 100, 2]);
});

test('definition list, draft creation and archived-version recovery require the original generated lookup', async t => {
  const previous = global.CLASSES;
  t.after(() => { global.CLASSES = previous; });
  global.CLASSES = { NodicsError: Error };
  const request = { tenant: 'one', authData: { tenant: 'one' } };
  let reply, calls = 0, writes = 0;
  const store = { get: async input => { calls++; assert.equal(input.tenant, 'one'); return reply; },
    save: async () => { writes++; } };
  const api = { ...definitions, definitionService: () => store, versionService: () => store };
  const row = { code: 'review', tenant: 'one' };
  for (const invalid of [{ code: 'SUC_SAVE_00000', result: [] }, { code: 'SUC_FIND_00000', result: [row], count: 3 },
    { code: 'SUC_FIND_00000', result: [{ ...row, tenant: 'two' }] }, { code: 'SUC_FIND_00000', result: [{...row, code:'other'}] }]) {
    reply = invalid;
    await assert.rejects(() => api.findDefinition(request, row.code));
  }
  reply = { code: 'SUC_FIND_00000', result: [row], count: 20 };
  assert.deepEqual((await api.listDefinitions({ ...request, searchOptions: { pageSize: 1 } })).data, [row]);
  assert.equal(writes, 0);
  const seen = calls;
  await assert.rejects(() => api.getDefinition({ ...request, tenant: 'two', definitionCode: 'review' }));
  assert.equal(calls, seen);
  reply = { code: 'SUC_FIND_00000', result: [{...row, definitionCode: 'other', version: 1}] };
  await assert.rejects(() => api.requireLatestVersion(request, { code: 'review', currentVersion: 1 }));
});

test('audit events use their generated database identity without a business code', async t => {
  const saved = { SERVICE: global.SERVICE, CLASSES: global.CLASSES };
  t.after(() => Object.assign(global, saved));
  global.CLASSES = { NodicsError: Error };
  const { ObjectId } = require('mongodb');
  const id = new ObjectId(), request = { tenant: 'one', query: { instanceCode: 'original' } };
  let rows = [{ _id: id, instanceCode: 'original', eventType: 'started' }];
  global.SERVICE = { DefaultProcessAuditEventService: { get: async () => ({ code: 'SUC_FIND_00000', result: rows, count: rows.length }) } };
  assert.deepEqual((await inspection.listAuditEvents(request)).data, rows);
  rows.push({ ...rows[0], _id: new ObjectId(id.toHexString()) });
  await assert.rejects(() => inspection.listAuditEvents(request));
  rows = [{ code: 'not-an-audit-identity', instanceCode: 'original' }];
  await assert.rejects(() => inspection.listAuditEvents(request));
});
