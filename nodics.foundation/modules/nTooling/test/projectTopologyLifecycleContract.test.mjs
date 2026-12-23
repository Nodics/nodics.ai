/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import writeEnvironment from './helpers/environmentFixture.cjs';

/**
 * @description Tests topology selection, readiness and ownership with isolated fixtures.
 * Terminal-exit cases inject nSystem contributor diagnostics. Default Local public
 * /health/ready has no data.checks, so these cases do not qualify live early exit
 * in that composition; registration can stop retrying while readiness times out.
 * @module nTooling/test/projectTopologyLifecycleContract.test
 * @layer test
 * @owner nTooling
 * @override Add project-specific cases in the contributing module’s test suite.
 */
test('independent topology selection, dependency failures and supervisor ownership', async () => {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'topology-contract-')));
  const previous = { cwd: process.cwd(), env: process.env.ENV, framework: process.env.NODICS_FRAMEWORK_ROOT };
  try {
    fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ name: 'independent.topology' }));
    writeEnvironment(path.join(root, 'envs', 'qa'), { topology: { groups: { backends: [
      { code: 'authority', port: 5810 }, { code: 'worker', port: 5811, dependsOn: ['authority'], readinessTimeoutMs: 180000 },
    ] } } });
    writeEnvironment(path.join(root, 'envs', 'empty'), {});
    process.chdir(root);
    process.env.ENV = 'qa';
    process.env.NODICS_FRAMEWORK_ROOT = fileURLToPath(new URL('../../../../', import.meta.url));
    const topology = await import('../src/service/project/defaultProjectTopologyService.mjs');
    const target = { environment: 'qa', stateDirectory: path.join(root, 'state'), manifest: { projectCode: 'independent.topology' } };
    const selectedRuntime = { server: 'authority', code: 'authority', label: 'Authority' };
    const consoleTarget = { ...target, statePath: path.join(target.stateDirectory, 'processes.json') };
    const consoleRuntime = { ...selectedRuntime, consoleLimits: { bytes: 4, files: 1 } };
    fs.mkdirSync(target.stateDirectory);
    const consolePath = path.join(target.stateDirectory, 'authority.log');
    const reopen = () => fs.closeSync(topology.openRuntimeConsole(consoleRuntime, consoleTarget));
    const rotations = () => fs.readdirSync(target.stateDirectory).filter(name => name.startsWith('authority.console-'));
    fs.writeFileSync(consolePath, 'first');
    fs.writeFileSync(consoleTarget.statePath, '{}');
    reopen();
    assert.deepEqual(rotations(), []);
    fs.unlinkSync(consoleTarget.statePath);
    reopen();
    assert.equal(fs.readFileSync(path.join(target.stateDirectory, rotations()[0]), 'utf8'), 'first');
    fs.writeFileSync(consolePath, 'second');
    fs.writeFileSync(path.join(target.stateDirectory, 'authority.build.log'), 'receipt');
    reopen();
    assert.equal(rotations().length, 1);
    assert.equal(fs.readFileSync(path.join(target.stateDirectory, rotations()[0]), 'utf8'), 'second');
    assert.equal(fs.readFileSync(path.join(target.stateDirectory, 'authority.build.log'), 'utf8'), 'receipt');
    assert.equal(fs.statSync(consolePath).mode & 0o777, 0o600);
    fs.symlinkSync(consolePath, path.join(target.stateDirectory, 'link.log'));
    assert.throws(() => topology.openRuntimeConsole({ ...consoleRuntime, code: 'link' }, consoleTarget), /destination/);
    const manifest = path.join(root, 'envs/qa/authority/generated/build.json');
    fs.mkdirSync(path.dirname(manifest), { recursive: true });
    fs.writeFileSync(manifest, JSON.stringify({ contractVersion: 1, inputDigest: 'a'.repeat(64) }));
    const status = child => topology.selectedBuildStatus(selectedRuntime, target, child);
    assert.equal(status().state, 'UNKNOWN');
    const run = code => topology.buildSelectedRuntime(selectedRuntime, target, (_command, _args, options) => {
      assert.equal(status().state, 'STARTED');
      fs.writeSync(options.stdio[1], 'private build output');
      return { status: code };
    }, () => ({}));
    const buildId = run(0);
    assert.equal(status({ buildId }).state, 'BUILT');
    assert.equal(status({ buildId: 'other' }).state, 'STALE');
    assert.equal(topology.selectedBuildStatus(selectedRuntime, { ...target, environment: 'other' }).state, 'UNKNOWN');
    fs.writeFileSync(manifest, '{}');
    assert.equal(status().state, 'STALE');
    assert.throws(() => run(1), /selected-server build failed/);
    assert.deepEqual(status().history.map(row => row.state), ['FAILED', 'BUILT']);
    assert.equal(status().logAvailable, true);
    assert.doesNotMatch(JSON.stringify(status()), /private build output/);
    const frameworkRoot = fs.realpathSync(fileURLToPath(new URL('../../../../', import.meta.url)));
    for (const [script, selectedServers] of [
      ['test:topology', 'authority'], ['test:topology:consolidated', 'authority'],
      ['test:topology:modular', 'authority,worker'],
    ]) {
      const child = spawnSync('npm', ['run', script, '--', '--project=' + root, '--environment=qa', '--server=' + selectedServers], {
        cwd: frameworkRoot, env: { ...process.env, ENV: 'empty' }, encoding: 'utf8', timeout: 20000,
      });
      assert.ifError(child.error);
      assert.notEqual(child.status, 0);
      assert.match(child.stderr, /Readiness requires this project topology supervisor/);
    }
    const selected = topology.selectRuntimes();
    assert.deepEqual(selected.map(runtime => runtime.code), ['authority', 'worker']);
    assert.equal(selected[0].readyPath, '/nodics/system/v0/health/ready');
    assert.equal(selected[0].readinessTimeoutMs, 90000);
    assert.equal(selected[1].readinessTimeoutMs, 180000);
    assert.deepEqual(topology.selectRuntimes(true), selected);
    const outage = { runtimes: selected, probePort: async () => false, readProcesses: () => '1 /sbin/launchd' };
    assert.deepEqual((await topology.verifyMaintenanceOutage(outage)).runtimeCodes, ['authority', 'worker']);
    await assert.rejects(topology.verifyMaintenanceOutage({ ...outage, runtimes: [] }), /complete explicit/);
    await assert.rejects(topology.verifyMaintenanceOutage({ ...outage, probePort: async () => true }), /listening runtime/);
    await assert.rejects(topology.verifyMaintenanceOutage({ ...outage, probePort: async () => undefined }), /inconclusive/);
    await assert.rejects(topology.verifyMaintenanceOutage({ ...outage, probePort: async () => { throw new Error('probe timeout'); } }), /probe timeout/);
    await assert.rejects(topology.verifyMaintenanceOutage({ ...outage, readProcesses: () => '' }), /inventory unavailable/);
    await assert.rejects(topology.verifyMaintenanceOutage({ ...outage, readProcesses: () => '999999 node defaultProjectTopologyService.mjs start' }), /active runtime/);
    await assert.rejects(topology.verifyMaintenanceOutage({ ...outage, readProcesses: () => '999999 node nodics start --server=worker' }), /active runtime/);
    await assert.rejects(topology.verifyMaintenanceOutage({ ...outage, readProcesses: () => { throw new Error('inspection denied'); } }), /inspection denied/);
    assert.deepEqual(topology.runtimeDependencyViolations(selected), []);
    for (const [runtimes, message] of [
      [[{ code: 'worker', dependsOn: ['missing'] }], /unknown runtime missing/],
      [[...selected].reverse(), /must be declared after dependency/],
      [[{ code: 'worker', dependsOn: ['worker'] }], /must be declared after dependency/],
    ]) assert.match(topology.runtimeDependencyViolations(runtimes).join('\n'), message);
    const state = { supervisorPid: 123, projectRoot: root };
    assert.equal(topology.isOwnedSupervisor(state, () => 'node defaultProjectTopologyService.mjs start'), true);
    for (const invalid of [null, { ...state, supervisorPid: '123' }, { ...state, projectRoot: '/other' }])
      assert.equal(topology.isOwnedSupervisor(invalid, () => assert.fail('must not inspect unrelated PID')), false);
    assert.equal(topology.isOwnedSupervisor(state, () => 'node unrelated.js'), false);
    assert.equal(topology.isOwnedSupervisor(state, () => { throw new Error('PID gone'); }), false);
    const ownedState = { ...state, children: [{ code: 'authority', pid: 201 }, { code: 'worker', pid: 202 }] };
    const topologyProfile = { environment: 'qa',
      manifest: { runtimeTopology: { monoServer: 'authority', modularServers: ['authority', 'worker'] } },
      backendRuntimes: selected.map(runtime => ({ ...runtime, server: runtime.code + 'Server' })) };
    const checks = [];
    const smoke = (mode, selection, profile = topologyProfile) => topology.smokeSelectedTopology(mode, selection, {
      topology: profile, assertReady: (codes, input) => topology.assertTopologyReadiness(codes, {
        ...input, state: ownedState, owned: () => true,
        probe: async runtime => { checks.push(runtime.code); return { data: { status: 'UP' } }; },
      }),
    });
    assert.deepEqual((await smoke('consolidated')).runtimeCodes, ['authority']);
    assert.deepEqual((await smoke('modular', ['authorityServer', 'worker'])).runtimeCodes, ['authority', 'worker']);
    assert.equal((await smoke('modular')).scope, 'SUPERVISED_RUNTIME_READINESS');
    assert.deepEqual(checks, ['authority', 'authority', 'worker', 'authority', 'worker']);
    await assert.rejects(smoke('consolidated', ['absent']), /Unknown or ambiguous/);
    await assert.rejects(smoke('modular', ['worker']), /at least two/);
    await assert.rejects(smoke('modular', ['worker', 'authority']), /declared after/);
    await assert.rejects(smoke('modular', ['authority', 'authorityServer']), /distinct explicit/);
    await assert.rejects(smoke('consolidated', undefined, { ...topologyProfile, manifest: {} }), /Select one/);
    await assert.rejects(smoke('consolidated', ['authority'], { ...topologyProfile,
      backendRuntimes: [{ code: 'authority', readinessChecks: [{ method: 'POST' }] }] }), /read-only/);
    await assert.rejects(topology.smokeSelectedTopology('consolidated', ['authority'], {
      topology: topologyProfile, assertReady: () => Promise.reject(new Error('supervisor unavailable')),
    }), /supervisor unavailable/);
    const calls = [];
    const dependencies = { runtimes: selected, state: ownedState, owned: () => true,
      probe: async runtime => { calls.push(runtime.code); return { data: { status: 'UP' } }; } };
    assert.deepEqual((await topology.assertTopologyReadiness(['authority', 'worker'], dependencies)).map(item => item.code), ['authority', 'worker']);
    assert.deepEqual(calls, ['authority', 'worker']);
    for (const [codes, changes, message] of [
      [[], {}, /explicit runtime codes/],
      [['authority', 'authority'], {}, /distinct/],
      [['unknown'], {}, /Unknown topology runtime/],
      [['worker'], {}, /unknown runtime authority/],
      [['authority'], { owned: () => false }, /topology supervisor/],
      [['worker', 'authority'], {}, /must be declared after dependency/],
      [['authority', 'worker'], { state: { ...ownedState, children: [{ code: 'authority', pid: 201 }] } }, /not an active child/],
      [['authority'], { state: { ...ownedState, children: [{ code: 'authority', pid: 201, exited: true }] } }, /not an active child/],
    ]) await assert.rejects(topology.assertTopologyReadiness(codes, { ...dependencies, ...changes,
      probe: () => assert.fail('invalid ownership/selection must fail before HTTP') }), message);
    await assert.rejects(topology.assertTopologyReadiness(['authority'], { ...dependencies,
      probe: async () => { throw new Error('transport unavailable'); } }), /transport unavailable/);

    const response = (body, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => body });
    const requested = [];
    const withCheck = { ...selected[0], readinessChecks: [{ label: 'protected capability', path: '/protected', expectedStatuses: [403] }] };
    await topology.checkRuntimeReadiness(withCheck, { fetchResponse: async (url, options) => {
      requested.push(url);
      assert.equal(options.redirect, 'error');
      assert(options.signal instanceof AbortSignal);
      return url.endsWith('/protected') ? response({}, 403) : response({ data: { status: 'UP' } });
    } });
    assert.deepEqual(requested, ['http://127.0.0.1:5810/nodics/system/v0/health/ready', 'http://127.0.0.1:5810/protected']);
    for (const body of [{ success: true }, { ready: true }, { status: 'UP' }, { data: { status: 'DOWN' } }])
      await assert.rejects(topology.checkRuntimeReadiness(selected[0], { fetchResponse: async () => response(body) }), /not UP/);
    await assert.rejects(topology.checkRuntimeReadiness(selected[0], { fetchResponse: async () => response({ data: { status: 'UP' } }, 503) }), /HTTP 503/);
    await assert.rejects(topology.checkRuntimeReadiness(selected[0], { fetchResponse: async () => ({ ok: true, json: async () => { throw new Error('invalid JSON'); } }) }), /invalid JSON/);
    await assert.rejects(topology.checkRuntimeReadiness(withCheck, { fetchResponse: async () => response({ data: { status: 'UP' } }) }), /protected capability HTTP 200/);
    const terminal = { name: 'backofficeRegistration', required: true, status: 'DOWN',
      reasonCode: 'BACKOFFICE_REGISTRATION_REPAIR_REQUIRED', suggestedAction: 'private-sentinel' };
    for (const status of [200, 503]) {
      let probes = 0;
      await assert.rejects(topology.waitUntilReady(selected[0], 90000, undefined, {
        probe: runtime => { probes++; return topology.checkRuntimeReadiness(runtime, {
          fetchResponse: async () => response({ data: { status: 'DOWN', checks: [terminal] } }, status) }); },
        pause: () => assert.fail('terminal registration must fail before polling delay'),
      }), error => error.code === 'BACKOFFICE_REGISTRATION_REPAIR_REQUIRED' && !error.message.includes('private-sentinel'));
      assert.equal(probes, 1);
    }
    for (const check of [{ ...terminal, required: false }, { ...terminal, name: 'other' },
      { ...terminal, status: 'UP' }, { ...terminal, reasonCode: 'BACKOFFICE_OPERATIONAL_STATE_MISSING' }]) {
      await assert.rejects(topology.checkRuntimeReadiness(selected[0], { fetchResponse: async () =>
        response({ data: { status: 'DOWN', checks: [check] } }) }), error => error.code === undefined && /not UP/.test(error.message));
    }
    let recoverProbes = 0, pauses = 0;
    await topology.waitUntilReady(selected[0], 90000, undefined, {
      probe: async runtime => {
        recoverProbes++;
        if (recoverProbes === 1) throw Object.assign(new Error('connection unavailable'), { code: 'ECONNREFUSED' });
        return topology.checkRuntimeReadiness(runtime, { fetchResponse: async () =>
          response({ data: { status: recoverProbes === 2 ? 'DOWN' : 'UP' } }, recoverProbes === 2 ? 503 : 200) });
      }, pause: async () => { pauses++; },
    });
    assert.equal(recoverProbes, 3);
    assert.equal(pauses, 2);
    // A deployment budget admits slow healthy startup; the default remains bounded.
    const realNow = Date.now;
    let clock = 0, slowProbes = 0;
    Date.now = () => clock;
    try {
      const slow = { probe: async () => { if (++slowProbes < 3) throw new Error('preparing'); },
        pause: async () => { clock += 60000; } };
      await topology.waitUntilReady(selected[1], undefined, undefined, slow);
      assert.equal(slowProbes, 3);
      clock = 0; slowProbes = 0;
      await assert.rejects(topology.waitUntilReady(selected[0], undefined, undefined, slow), /readiness timed out/);
      assert.equal(slowProbes, 2);
    } finally { Date.now = realNow; }
    for (const value of [null, 0, -1, 1.5, '180000', Number.MAX_SAFE_INTEGER + 1]) {
      writeEnvironment(path.join(root, 'envs', 'invalid'), { topology: { groups: { backends: [
        { code: 'invalid', port: 5812, readinessTimeoutMs: value },
      ] } } });
      process.env.ENV = 'invalid';
      assert.throws(() => topology.selectRuntimes(), /readiness timeout/);
    }
    process.env.ENV = 'qa';
    // An empty declaration exercises preflight without touching any live port.
    process.env.ENV = 'empty';
    const result = await topology.preflight();
    for (const [id, status] of [['runtime-dependencies', 'PASSED'], ['framework-root', 'PASSED'], ['database-authority', 'DEFERRED_TO_RUNTIME_READINESS']])
      assert.equal(result.checks.find(check => check.id === id)?.state, status);
    delete process.env.NODICS_FRAMEWORK_ROOT;
    const installed = (await topology.preflight()).checks.find(check => check.id === 'framework-root');
    assert.equal(installed.state, 'PASSED');
    assert.equal(fs.realpathSync(installed.path), frameworkRoot);
    process.env.NODICS_FRAMEWORK_ROOT = path.relative(root, frameworkRoot);
    const relative = (await topology.preflight()).checks.find(check => check.id === 'framework-root');
    assert.equal(relative.state, 'PASSED');
    assert.equal(fs.realpathSync(relative.path), frameworkRoot);
    process.env.NODICS_FRAMEWORK_ROOT = path.join(root, 'missing-framework');
    assert.equal((await topology.preflight()).ready, false);
    const source = fs.readFileSync(new URL('../src/service/project/defaultProjectTopologyService.mjs', import.meta.url), 'utf8');
    assert.match(source, /other runtimes remain running/);
    assert.match(source, /Refusing to start because required ports are busy/);
  } finally {
    process.chdir(previous.cwd);
    for (const [key, value] of [['ENV', previous.env], ['NODICS_FRAMEWORK_ROOT', previous.framework]]) {
      if (value === undefined) delete process.env[key]; else process.env[key] = value;
    }
    fs.rmSync(root, { recursive: true, force: true });
  }
});
