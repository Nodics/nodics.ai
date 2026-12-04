/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module nTooling/test/projectConfigurationHarness @description Independent project binding and consumer isolation for the shared test harness. @owner nTooling @layer test
 * @override Add project-specific cases in the contributing module’s test suite.
 */
'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const path = require('node:path');
const { createProjectConfigurationTestHarness } = require('./helpers/projectConfiguration');
const probe = require('../src/service/project/defaultProjectConfigurationProbeService');

test('tooling delegates to the single runtime-owned nConfig projection without a parallel loader', () => {
  const owner = require('../../nConfig/src/service/defaultDeploymentConfigurationProjectionService');
  assert.equal(probe, owner);
  assert.equal(probe.coordinates({ projectRoot: '/selected-project', environment: 'quality', server: 'author' }).frameworkRoot,
    path.resolve(__dirname, '../../../..'));
  assert.throws(() => owner.coordinates({ projectRoot: '/selected-project', environment: '../other', server: 'author' }));
});

test('harness creation is inert and requires explicit absolute project coordinates', () => {
  assert.throws(() => createProjectConfigurationTestHarness(), /absolute projectRoot/);
  assert.throws(() => createProjectConfigurationTestHarness({ projectRoot: 'relative' }), /absolute projectRoot/);
  const before = global.CONFIG;
  const helper = createProjectConfigurationTestHarness({ projectRoot: path.resolve('/independent-project') });
  assert.equal(global.CONFIG, before);
  assert.equal(typeof helper.loadRuntime, 'function');
  assert.throws(() => helper.loadRuntime('api', '../unsafe'), /environment/);
});

test('loader delegation preserves selected coordinates and keeps per-project graph evidence separate', () => {
  const original = probe.read;
  const calls = [];
  const first = createProjectConfigurationTestHarness({ projectRoot: path.resolve('/partner-a') });
  const second = createProjectConfigurationTestHarness({ projectRoot: path.resolve('/partner-b') });
  try {
    probe.read = options => {
      calls.push(options);
      return { properties: { fixture: options.projectRoot }, modules: [options.server, 'owner'] };
    };
    const variables = { EXPLICIT_INPUT: 'fixture-only' };
    const a = first.loadRuntime('customApi', 'customPreview', variables);
    const b = second.loadRuntime('otherApi', 'otherPreview');
    assert.deepEqual(first.activeModuleNames(a), ['customApi', 'owner']);
    assert.deepEqual(second.activeModuleNames(b), ['otherApi', 'owner']);
    assert.deepEqual(second.activeModuleNames(a), []);
    assert.equal(calls[0].environment, 'customPreview');
    assert.equal(calls[0].variables, variables);
    assert.equal(calls[1].projectRoot, path.resolve('/partner-b'));
    const failure = new Error('owner rejected configuration');
    probe.read = () => { throw failure; };
    assert.throws(() => first.loadRuntime('customApi', 'customPreview'), error => error === failure);
  } finally { probe.read = original; }
});

test('capability consumers restore test globals after success and synchronous failure', () => {
  const helper = createProjectConfigurationTestHarness({ projectRoot: path.resolve('/independent-project') });
  const router = require('../../nRouter/src/service/defaultHttpHardeningService');
  const original = router.resolveCorsOrigins;
  const beforeConfig = global.CONFIG, beforeLodash = global._;
  const properties = { httpHardening: { cors: { selected: 'fixture' } } };
  try {
    router.resolveCorsOrigins = options => {
      assert.equal(options, properties.httpHardening.cors);
      assert.equal(global.CONFIG.get('httpHardening'), properties.httpHardening);
      return { allowedOrigins: ['https://partner.invalid'] };
    };
    assert.deepEqual(helper.corsOrigins(properties), { allowedOrigins: ['https://partner.invalid'] });
    assert.equal(global.CONFIG, beforeConfig);
    assert.equal(global._, beforeLodash);
    router.resolveCorsOrigins = () => { throw new Error('owner failure'); };
    assert.throws(() => helper.corsOrigins(properties), /owner failure/);
    assert.equal(global.CONFIG, beforeConfig);
    assert.equal(global._, beforeLodash);
  } finally { router.resolveCorsOrigins = original; }
});

test('the tooling CLI waits for the canonical asynchronous projection before emitting its graph', async () => {
  const fs = require('node:fs'), vm = require('node:vm');
  const source = fs.readFileSync(path.join(__dirname, '../src/service/project/defaultProjectConfigurationProbeService.js'), 'utf8');
  let complete;
  const pending = new Promise(resolve => { complete = resolve; });
  const writes = [], exits = [], localModule = { exports: {} }, projectionModule = { exports: {} };
  let flush;
  const localProcess = { argv: ['node', 'probe', JSON.stringify({ projectRoot: '/independent-project', environment: 'quality', server: 'selectedServer' })],
    stdout: { write: (text, callback) => { writes.push(text); flush = callback; } },
    stderr: { write: () => assert.fail('valid projection must not emit an error') }, exit: code => exits.push(code) };
  const projectionFile = path.join(__dirname, '../../nConfig/src/service/defaultDeploymentConfigurationProjectionService.js');
  vm.runInNewContext(fs.readFileSync(projectionFile, 'utf8'), { require, module: projectionModule, process: localProcess, __dirname: path.dirname(projectionFile) });
  const owner = projectionModule.exports;
  owner.resolve = options => { assert.equal(options.server, 'selectedServer'); return pending; };
  const localRequire = () => owner; localRequire.main = localModule;
  vm.runInNewContext(source, { require: localRequire, module: localModule, process: localProcess, console: { error() {} } });
  const before = writes.slice();
  const expected = { properties: { selected: 'fixture' }, modules: ['selectedServer'] };
  complete(expected);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(before, [], 'a pending promise is not a configuration graph');
  assert.equal(writes.length, 1);
  assert.deepEqual(JSON.parse(writes[0]), expected);
  assert.deepEqual(exits, [], 'the CLI must wait until stdout is flushed');
  flush(); assert.deepEqual(exits, [0]);
});

test('the tooling CLI refuses a failed asynchronous projection without emitting a false graph', async () => {
  const fs = require('node:fs'), vm = require('node:vm');
  const source = fs.readFileSync(path.join(__dirname, '../src/service/project/defaultProjectConfigurationProbeService.js'), 'utf8');
  const writes = [], errors = [], exits = [], localModule = { exports: {} }, projectionModule = { exports: {} };
  const failure = new Error('fixture projection refusal');
  const pending = Promise.reject(failure); pending.catch(() => {});
  let flush;
  const localProcess = { argv: ['node', 'probe', '{}'], stdout: { write: text => writes.push(text) },
    stderr: { write: (text, callback) => { errors.push(text); flush = callback; } }, exit: code => exits.push(code) };
  const projectionFile = path.join(__dirname, '../../nConfig/src/service/defaultDeploymentConfigurationProjectionService.js');
  vm.runInNewContext(fs.readFileSync(projectionFile, 'utf8'), { require, module: projectionModule, process: localProcess, __dirname: path.dirname(projectionFile) });
  projectionModule.exports.resolve = () => pending;
  const localRequire = () => projectionModule.exports; localRequire.main = localModule;
  vm.runInNewContext(source, { require: localRequire, module: localModule, process: localProcess, console: { error: error => errors.push(error) } });
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(writes, []);
  assert.deepEqual(errors, ['Configuration projection failed.\n']);
  assert.deepEqual(exits, [], 'the refusal must be flushed before exit');
  flush(); assert.deepEqual(exits, [1]);
});

test('module, cache and failing receiver projections preserve absent and explicitly undefined globals', async () => {
  const keys = ['CONFIG', '_', 'NODICS', 'UTILS', 'SERVICE'];
  const original = keys.map(key => Object.getOwnPropertyDescriptor(global, key));
  const helper = createProjectConfigurationTestHarness({ projectRoot: path.resolve('/independent-project') });
  try {
    for (const key of keys) delete global[key];
    Object.defineProperty(global, 'SERVICE', { configurable: true, writable: true, enumerable: false, value: undefined });
    const expected = keys.map(key => Object.getOwnPropertyDescriptor(global, key));
    const observed = () => keys.map(key => Object.getOwnPropertyDescriptor(global, key));
    helper.moduleConfiguration({ servers: { example: {}, options: {} } }, 'example');
    assert.deepEqual(observed(), expected);
    const promise = helper.cacheConfiguration({ cache: { default: { engines: { sample: { enabled: false } } } } }, 'selected');
    assert.deepEqual(observed(), expected);
    assert.equal((await promise).engines.sample.enabled, false);
    assert.throws(() => helper.moduleConfiguration({}, 'missing'));
    assert.deepEqual(observed(), expected);
  } finally {
    keys.forEach((key, index) => { if (original[index]) Object.defineProperty(global, key, original[index]); else delete global[key]; });
  }
});
