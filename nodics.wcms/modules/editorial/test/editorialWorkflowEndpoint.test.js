/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
"use strict";
/**
 * @module editorial/test/editorialWorkflowEndpoint
 * @description Verifies explicit Process connection selection and legacy URL overrides without network
 *   calls.
 * @layer test
 * @owner editorial
 * @override Extend the editorial test fixtures and expectations when this owner contract changes.
 */
const assert = require("node:assert/strict");
const test = require("node:test");
const adapter = require("../src/service/defaultEditorialWorkflowAdapterService");

test("Editorial resolves the selected internal endpoint and preserves explicit URL overrides", () => {
  const previous = { CONFIG: global.CONFIG, SERVICE: global.SERVICE };
  let settings = { processConnectionName: "workflowPeer" };
  let host = "workflow.internal", port = 8123;
  try {
    global.CONFIG = { get: () => ({ workflow: settings }) };
    global.SERVICE = { DefaultRouterService: {
      getModulesPool: () => ({ isAvailableModuleConfig: name => name === "workflowPeer" }),
      prepareUrl: route => {
        assert.deepEqual(route, { moduleName: 'workflow', connectionName: 'workflowPeer', secured: true });
        return `https://${host}:${port}/nodics/process`;
      },
    } };
    assert.equal(adapter.processBaseUrl(), "https://workflow.internal:8123/nodics/process");
    host = "changed.internal";
    port = 9234;
    assert.equal(adapter.processBaseUrl(), "https://changed.internal:9234/nodics/process");
    settings.processBaseUrl = "https://explicit.example/process///";
    assert.equal(adapter.processBaseUrl(), "https://explicit.example/process");
    settings = { processConnectionName: "unselected" };
    assert.equal(adapter.processBaseUrl(), "", "Missing peers must not fall back to the local listener");
    settings = {};
    assert.equal(adapter.processBaseUrl(), "");
  } finally {
    global.CONFIG = previous.CONFIG;
    global.SERVICE = previous.SERVICE;
  }
});

test("Editorial derives the installed Workflow HTTPS endpoint and keeps the human review query", async t => {
  const previous = { CONFIG: global.CONFIG, SERVICE: global.SERVICE, CLASSES: global.CLASSES, NODICS: global.NODICS, fetch: global.fetch };
  t.after(() => Object.assign(global, previous));
  require("./helpers/editorialWorkflowPlacement")(false);
  let peer = { connectionName: 'renamedProcess' };
  let workflow = {};
  let calls = 0;
  global.CONFIG = { get: () => ({ workflow }) };
  global.CLASSES = { NodicsError: Error };
  global.SERVICE = {
    DefaultDeploymentModuleOwnershipService: { staticModuleReceiver: (moduleName, authority) => {
      assert.equal(moduleName, 'workflow');
      assert.deepEqual(authority, { publication: 'OPERATIONAL' });
      return peer;
    } },
    DefaultRouterService: {
      getModulesPool: () => ({ isAvailableModuleConfig: alias => alias === 'renamedProcess' }),
      prepareUrl: (route, owner) => {
        assert.equal(owner, peer);
        assert.deepEqual(route, { moduleName: 'workflow', connectionName: 'renamedProcess', secured: true });
        return 'https://renamed.example:9443/custom/process';
      },
    },
  };
  const request = { tenant: 'tenant', authData: { tenant: 'tenant', entCode: 'enterprise', principalType: 'human', tokenType: 'access' }, httpRequest: { headers: { authorization: 'Bearer original-human' } } };
  global.fetch = async (url, options) => {
    calls++;
    assert.equal(url, 'https://renamed.example:9443/custom/process/v0/tasks?instanceCode=review%2F1&limit=20');
    assert.equal(options.method, 'GET');
    assert.equal(options.redirect, 'error');
    assert.equal(options.headers.authorization, 'Bearer original-human');
    assert.equal(options.headers.tenant, 'tenant');
    return { ok: true, text: async () => JSON.stringify({ result: ['review'] }) };
  };
  assert.deepEqual(await adapter.listReviewTasks(request, 'review/1'), ['review']);
  peer = undefined;
  await assert.rejects(adapter.listReviewTasks(request, 'review/1'), /ERR_EDT_00010/);
  workflow = { processBaseUrl: 'http://legacy.example' };
  await assert.rejects(adapter.listReviewTasks(request, 'review/1'), /ERR_EDT_00010/);
  assert.equal(calls, 1);
});
