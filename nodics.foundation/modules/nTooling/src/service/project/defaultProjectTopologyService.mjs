#!/usr/bin/env node
/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nTooling/service/project/defaultProjectTopologyService
 * @description Supervises environment-declared project local topology from framework tooling.
 * @layer tooling
 * @owner nTooling
 * @override Define the customer topology in the deployment metadata consumed by this command.
 */

import { spawn, spawnSync, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { probeAcceptancePort } from './defaultProjectAcceptanceService.mjs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import {
  readProjectEnvironmentConfiguration,
} from './defaultProjectEnvironmentConfigurationService.mjs';
import tooling from '../defaultToolingCommandService.js';
import { resolveTemplate } from './defaultProjectContainerConfigurationService.mjs';

const require = createRequire(import.meta.url);
const localRuntimeCredentials = require('./defaultProjectLocalRuntimeCredentialService');
const artifacts = require('../../../../nConfig/src/utils/utils');
const runtimeStart = require('./defaultProjectRuntimeStartService');

const invokedAsCli = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
const commandArgs = invokedAsCli ? tooling.normalizeArguments(process.argv.slice(3)) : [];
if (invokedAsCli) {
  const selectedEnvironment = tooling.readOption(commandArgs, '--environment');
  if (selectedEnvironment) process.env.ENV = selectedEnvironment;
}

export const projectRoot = process.cwd();
export const workspaceRoot = path.resolve(projectRoot, '..');

function readTopology() {
  const profile = readProjectEnvironmentConfiguration(projectRoot, process.env.ENV || '');
  const topology = profile.topology || {};
  const { environment, stateDirectory } = profile;
  const backendRuntimes = Object.freeze([].concat((topology.groups || {}).backends || []).map(normalizeRuntime));
  return { manifest: profile, topology, environment, stateDirectory, statePath: path.join(stateDirectory, 'processes.json'), backendRuntimes };
}

function normalizeRuntime(runtime) {
  return {
    ...runtime,
    args: runtime.args?.map(value => String(value).replaceAll('{port}', String(runtime.port))),
    cwd: runtime.cwd ? path.resolve(resolveTemplate(projectRoot, runtime.cwd)) : projectRoot,
    readyPath: runtime.readyPath || '/nodics/system/v0/health/ready',
    dependsOn: normalizeRuntimeDependencies(runtime.dependsOn),
    readinessChecks: normalizeReadinessChecks(runtime.readinessChecks),
    readinessTimeoutMs: normalizeReadinessTimeout(runtime.readinessTimeoutMs),
    env: normalizeRuntimeEnvironment(runtime.env)
  };
}

function normalizeReadinessTimeout(value = 90000) {
  if (!Number.isSafeInteger(value) || value <= 0) throw new Error('Runtime readiness timeout must be a positive safe integer');
  return value;
}

function normalizeRuntimeEnvironment(environment) {
  if (!environment || typeof environment !== 'object' || Array.isArray(environment)) return {};
  return Object.fromEntries(Object.entries(environment)
    .filter(([, value]) => value !== undefined && value !== null)
    .map(([key, value]) => [key, resolveTemplate(projectRoot, value)]));
}

function normalizeRuntimeDependencies(dependencies) {
  return Object.freeze([].concat(dependencies || [])
    .filter(value => typeof value === 'string' && value.trim())
    .map(value => value.trim()));
}

function normalizeReadinessChecks(checks) {
  return Object.freeze([].concat(checks || [])
    .filter(check => check && typeof check === 'object' && !Array.isArray(check))
    .map(check => Object.freeze({
      label: String(check.label || check.path || check.url || 'readiness check'),
      method: String(check.method || 'GET').toUpperCase(),
      path: check.path ? String(check.path) : undefined,
      url: check.url ? resolveTemplate(projectRoot, String(check.url)) : undefined,
      headers: normalizeRuntimeEnvironment(check.headers),
      expectedStatuses: Object.freeze([].concat(check.expectedStatuses || [])
        .map(status => Number(status))
        .filter(status => Number.isInteger(status) && status >= 100 && status <= 599))
    })));
}

function runtimeEnvironment(runtime) {
  return localRuntimeCredentials.mergeEnvironment(projectRoot, readTopology().environment, Object.assign({}, process.env, runtime.env || {}));
}

export const backendRuntimes = Object.freeze(readTopology().backendRuntimes);

const sleep = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));
const healthUrl = runtime => `http://127.0.0.1:${String(runtime.port)}${runtime.readyPath || '/nodics/system/v0/health/ready'}`;
const readinessCheckUrl = (runtime, check) => check.url || `http://127.0.0.1:${String(runtime.port)}${check.path || runtime.readyPath || '/nodics/system/v0/health/ready'}`;

/** Returns dependency-order violations for an environment-owned topology. */
export function runtimeDependencyViolations(runtimes) {
  const order = new Map(runtimes.map((runtime, index) => [runtime.code, index]));
  return runtimes.flatMap((runtime, index) => (runtime.dependsOn || []).map(dependency => {
    if (!order.has(dependency)) return `${runtime.code} depends on unknown runtime ${dependency}`;
    if (order.get(dependency) >= index) return `${runtime.code} must be declared after dependency ${dependency}`;
    return undefined;
  }).filter(Boolean));
}

function signalRuntimeProcess(pid, signal) {
  if (!Number.isInteger(pid)) return false;
  try {
    process.kill(-pid, signal);
    return true;
  } catch {}
  try {
    process.kill(pid, signal);
    return true;
  } catch { return false; }
}

async function findListeningPorts(ports) {
  const listening = [];
  for (const port of ports) if (await portListening(port)) listening.push(port);
  return listening;
}

async function childrenStillActive(children) {
  if (children.some(entry => entry.child.exitCode === null && entry.child.signalCode === null)) return true;
  const ports = children.map(entry => entry.runtime.port).filter(port => Number.isInteger(port));
  return (await findListeningPorts(ports)).length > 0;
}

/** Returns whether a local TCP port currently accepts connections. */
export function portListening(port) {
  return probeAcceptancePort(port);
}

/** Verifies a local maintenance outage without signalling processes or claiming a distributed write fence. */
export async function verifyMaintenanceOutage(options = {}) {
  const runtimes = options.runtimes || selectRuntimes();
  if (!runtimes.length || runtimes.some(runtime => !Number.isInteger(runtime.port))) {
    throw new Error('Maintenance requires a complete explicit backend topology');
  }
  const probe = options.probePort || (port => probeAcceptancePort(port, { strict: true }));
  for (const runtime of runtimes) {
    const listening = await probe(runtime.port);
    if (listening === true) throw new Error('Maintenance blocked by listening runtime: ' + runtime.code);
    if (listening !== false) throw new Error('Maintenance port inspection inconclusive: ' + runtime.code);
  }
  const processTable = options.readProcesses ? options.readProcesses() :
    execFileSync('ps', ['-axo', 'pid=,command='], { encoding: 'utf8' });
  if (typeof processTable !== 'string' || !processTable.trim()) throw new Error('Maintenance process inventory unavailable');
  const active = processTable.split('\n').filter(line => {
    const match = line.trim().match(/^(\d+)\s+(.*)$/);
    if (!match || Number(match[1]) === process.pid) return false;
    const command = match[2];
    return /(?:nodics|nodemon|defaultProjectTopologyService\.mjs)/i.test(command) &&
      /(?:\s|^)(?:start(?=\s|$)|--server(?:=|\s))/.test(command);
  });
  if (active.length) throw new Error('Maintenance blocked by active runtime or supervisor processes');
  return { verifiedAt: new Date().toISOString(), runtimeCodes: runtimes.map(runtime => runtime.code),
    ports: runtimes.map(runtime => runtime.port), processInventoryChecked: true };
}

/** Loads supervisor state. Missing or invalid generated state is treated as absent. */
export function readState() {
  const topology = readTopology();
  try { return JSON.parse(fs.readFileSync(topology.statePath, 'utf8')); } catch { return null; }
}

/** Proves that a PID still belongs to this checkout's topology supervisor. */
export function isOwnedSupervisor(state, readCommand = pid => execFileSync('ps', ['-p', String(pid), '-o', 'command='], { encoding: 'utf8' })) {
  if (!state || !Number.isInteger(state.supervisorPid) || state.projectRoot !== projectRoot) return false;
  try {
    const command = readCommand(state.supervisorPid);
    return command.includes('defaultProjectTopologyService.mjs') && command.includes('start');
  } catch { return false; }
}

/** Returns the selected topology without allowing arbitrary command injection. */
export function selectRuntimes() {
  const topology = readTopology();
  return [...topology.backendRuntimes];
}

function selectedServerBuild(runtime, topology) {
  if (runtime.buildBeforeStart === false || !runtime.server) return undefined;
  if (runtime.command && !['nodics', 'npm'].includes(runtime.command)) return undefined;
  return {
    command: runtime.buildCommand || 'nodics',
    args: runtime.buildArgs || ['build', '--environment=' + topology.environment, '--server=' + runtime.server],
    cwd: runtime.cwd || projectRoot
  };
}

/** Read the selected server's generated input identity without asserting runtime validation. */
function manifestDigest(runtime, topology) {
  const file = path.join(projectRoot, 'envs', topology.environment, runtime.server,
    ...artifacts.getGeneratedArtifactLocations().buildManifest);
  try {
    if (!artifacts.isUnlinkedOwnedPath(projectRoot, file) || fs.existsSync(file + '.lock')) return null;
    const manifest = JSON.parse(fs.readFileSync(file, 'utf8'));
    return manifest.contractVersion === 1 && /^[a-f0-9]{64}$/.test(manifest.inputDigest) ? manifest.inputDigest : null;
  } catch { return null; }
}

/** Retain the last two attempts by target, with log offsets instead of private command output. */
function recordBuild(runtime, topology, attempt) {
  const file = path.join(topology.stateDirectory, runtime.code + '.build.json');
  const previous = selectedBuildStatus(runtime, topology).history.filter(row => row.id !== attempt.id);
  const temporary = file + '.' + process.pid + '.tmp';
  fs.writeFileSync(temporary, JSON.stringify({ project: topology.manifest.projectCode, environment: topology.environment,
    server: runtime.server, runtime: runtime.code, history: [attempt, ...previous.slice(0, 1)] }), { mode: 0o600, flag: 'wx' });
  fs.renameSync(temporary, file);
}

/** Project only known fields from the same target. A process probe cannot attest an earlier build. */
export function selectedBuildStatus(runtime, topology, child) {
  if (!selectedServerBuild(runtime, topology)) return { state: 'SKIPPED', history: [] };
  const log = runtime.code + '.build.log';
  const file = path.join(topology.stateDirectory, runtime.code + '.build.json');
  try {
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (data.project !== topology.manifest.projectCode || data.environment !== topology.environment ||
        data.server !== runtime.server || data.runtime !== runtime.code || !Array.isArray(data.history) ||
        !data.history.length || data.history.length > 2) throw new Error('Build scope unavailable');
    const history = data.history.map(({ id, startedAt, endedAt, state, inputDigest, from, to }) => {
      if (!/^[a-f0-9-]{36}$/.test(id) || !['STARTED', 'FAILED', 'BUILT'].includes(state) ||
          !Number.isFinite(Date.parse(startedAt)) || !Number.isSafeInteger(from) || from < 0 ||
          (state !== 'STARTED' && (!Number.isSafeInteger(to) || to < from || !Number.isFinite(Date.parse(endedAt)))) ||
          (inputDigest !== null && !/^[a-f0-9]{64}$/.test(inputDigest))) throw new Error('Invalid build receipt');
      return { id, startedAt: new Date(startedAt).toISOString(), state, inputDigest, from,
        ...(state === 'STARTED' ? {} : { endedAt: new Date(endedAt).toISOString(), to }) };
    });
    const latest = history[0];
    const state = latest.state === 'BUILT' && (!latest.inputDigest || manifestDigest(runtime, topology) !== latest.inputDigest ||
      (child && child.buildId !== latest.id)) ? 'STALE' : latest.state;
    const logAvailable = fs.statSync(path.join(topology.stateDirectory, log), { throwIfNoEntry: false })?.size >= (latest.to ?? latest.from);
    return { state, log, logAvailable, history, nextAction: state === 'BUILT' ? 'Check runtime readiness.' :
      state === 'STALE' ? 'Verify the selected server build and running revision.' : 'Inspect the selected build log before retrying.' };
  } catch {
    return { state: 'UNKNOWN', log, history: [], nextAction: 'Inspect the selected server build evidence.' };
  }
}

/** Persist start before dispatch so an interrupted attempt cannot inherit an earlier success. */
export function buildSelectedRuntime(runtime, topology, run = spawnSync, environment = runtimeEnvironment) {
  const build = selectedServerBuild(runtime, topology);
  if (!build) return;
  const logPath = path.join(topology.stateDirectory, runtime.code + '.build.log');
  fs.mkdirSync(topology.stateDirectory, { recursive: true });
  const log = fs.openSync(logPath, 'a', 0o600);
  const attempt = { id: crypto.randomUUID(), startedAt: new Date().toISOString(),
    state: 'STARTED', inputDigest: null, from: fs.fstatSync(log).size };
  try {
    recordBuild(runtime, topology, attempt);
    fs.writeSync(log, '\n[topology] BUILD ' + runtime.label + ' ' + attempt.startedAt + '\n');
    const result = run(build.command, build.args, {
      cwd: build.cwd, env: environment(runtime), stdio: ['ignore', log, log], encoding: 'utf8',
    });
    if (result.status !== 0 || result.error || result.signal) throw new Error(runtime.label + ' selected-server build failed; log: ' + logPath);
    attempt.state = 'BUILT';
    attempt.inputDigest = manifestDigest(runtime, topology);
  } finally {
    if (attempt.state === 'STARTED') attempt.state = 'FAILED';
    attempt.to = fs.fstatSync(log).size;
    fs.closeSync(log);
    recordBuild(runtime, topology, { ...attempt, endedAt: new Date().toISOString() });
  }
  process.stdout.write(`[topology] BUILT ${runtime.label}\n`);
  return attempt.id;
}

/** Performs non-mutating Local topology checks without opening database connections directly. */
export async function preflight() {
  const topology = readTopology();
  const runtimes = selectRuntimes();
  const checks = [];
  const dependencyViolations = runtimeDependencyViolations(runtimes);
  checks.push({ id: 'runtime-dependencies', state: dependencyViolations.length ? 'FAILED' : 'PASSED', dependencies: dependencyViolations });
  for (const runtime of runtimes) {
    const cwd = runtime.cwd || projectRoot;
    checks.push({ id: `project:${runtime.code}`, state: fs.existsSync(path.join(cwd, 'package.json')) ? 'PASSED' : 'FAILED', path: cwd });
    checks.push({ id: `port:${runtime.code}`, state: await portListening(runtime.port) ? 'BUSY' : 'AVAILABLE', port: runtime.port });
  }
  const framework = runtimeStart.inspectFrameworkRoot(projectRoot, process.env);
  checks.push({ id: 'framework-root', state: framework.available && fs.existsSync(path.join(framework.path, 'AGENTS.md'))
    ? 'PASSED' : 'FAILED', path: framework.path });
  checks.push({ id: 'database-authority', state: 'DEFERRED_TO_RUNTIME_READINESS', detail: 'Database connectivity and credentials are validated by Nodics runtime services; preflight never performs direct database access.' });
  return { environment: topology.environment, checkedAt: new Date().toISOString(), checks,
    ready: checks.every(check => !['FAILED', 'BUSY'].includes(check.state)) };
}

/** Checks nSystem readiness and declared supplemental probes without process operations. */
export async function checkRuntimeReadiness(runtime, { fetchResponse = fetch } = {}) {
  const response = await fetchResponse(healthUrl(runtime), { redirect: 'error', signal: AbortSignal.timeout(5000) });
  const body = await runtimeStart.assertSystemReadinessResponse(response, runtime.label || runtime.code);
  for (const check of runtime.readinessChecks || []) {
    const result = await fetchResponse(readinessCheckUrl(runtime, check), {
      method: check.method || 'GET', headers: check.headers || {}, redirect: 'error', signal: AbortSignal.timeout(5000),
    });
    const expected = check.expectedStatuses?.length ? check.expectedStatuses.includes(result.status) : result.ok;
    if (!expected) throw new Error(`${check.label} HTTP ${result.status}`);
  }
  return body;
}

/** Read-only smoke for explicit selections already owned by this topology supervisor.
 * Rejects unknown selections, omitted dependencies and external/exited processes before probing.
 * Injectable dependencies permit offline tests; defaults use canonical topology operations.
 */
export async function assertTopologyReadiness(codes, {
  runtimes = selectRuntimes(), state = readState(), owned = isOwnedSupervisor,
  probe = checkRuntimeReadiness,
} = {}) {
  if (!Array.isArray(codes) || codes.length === 0 || new Set(codes).size !== codes.length)
    throw new Error('Readiness requires distinct explicit runtime codes');
  const selected = codes.map(code => {
    const runtime = runtimes.find(item => item.code === code);
    if (!runtime) throw new Error(`Unknown topology runtime: ${code}`);
    return runtime;
  });
  const violations = runtimeDependencyViolations(selected);
  if (violations.length) throw new Error(violations.join('; '));
  if (!owned(state)) throw new Error('Readiness requires this project topology supervisor; start it explicitly through topology tooling');
  for (const runtime of selected) {
    const child = state.children?.find(item => item.code === runtime.code);
    if (!child || child.exited || !Number.isInteger(child.pid) || child.pid <= 0)
      throw new Error(`${runtime.code} is not an active child of this topology supervisor`);
  }
  const results = [];
  for (const runtime of selected) results.push({ code: runtime.code, readiness: await probe(runtime) });
  return results;
}

/** Runs only read-only readiness for the chosen composition on an already supervised project. */
export async function smokeSelectedTopology(mode, selectors, {
  topology = readTopology(), assertReady = assertTopologyReadiness,
} = {}) {
  const reviewed = topology.manifest.runtimeTopology;
  const entries = selectors ?? (mode === 'consolidated' && reviewed?.monoServer
    ? [reviewed.monoServer] : mode === 'modular' ? reviewed?.modularServers : undefined);
  if (!Array.isArray(entries) || (mode === 'consolidated' ? entries.length !== 1 : mode !== 'modular' || entries.length < 2))
    throw new Error('Select one consolidated server or at least two modular servers through --server or test.runtimeTopology');
  const runtimes = entries.map(selector => {
    const candidates = topology.backendRuntimes.filter(runtime => runtime.code === selector || runtime.server === selector);
    if (candidates.length !== 1) throw new Error('Unknown or ambiguous topology server: ' + selector);
    return candidates[0];
  });
  if (runtimes.some(runtime => (runtime.readinessChecks || []).some(check => !['GET', 'HEAD'].includes(check.method || 'GET'))))
    throw new Error('Topology smoke supports read-only GET and HEAD probes');
  const codes = runtimes.map(runtime => runtime.code);
  await assertReady(codes, { runtimes: topology.backendRuntimes });
  return { environment: topology.environment, mode, scope: 'SUPERVISED_RUNTIME_READINESS', runtimeCodes: codes };
}

/** Waits through transient readiness failures; only the exact required registration repair outcome is terminal. */
export async function waitUntilReady(runtime, timeoutMs = normalizeReadinessTimeout(runtime.readinessTimeoutMs), child, { probe = checkRuntimeReadiness, pause = sleep } = {}) {
  const startedAt = Date.now();
  let lastError = 'not reachable';
  while (Date.now() - startedAt < timeoutMs) {
    if (child && (child.exitCode !== null || child.signalCode !== null)) {
      throw new Error(`${runtime.label} exited before readiness`);
    }
    try {
      await probe(runtime);
      return;
    } catch (error) {
      if (error.code === 'BACKOFFICE_REGISTRATION_REPAIR_REQUIRED') throw error;
      lastError = error.message;
    }
    await pause(1000);
  }
  throw new Error(`${runtime.label} readiness timed out: ${lastError}`);
}

async function inspect(runtimes) {
  const topology = readTopology();
  const state = readState();
  const owned = isOwnedSupervisor(state);
  const entries = [];
  for (const runtime of runtimes) {
    const listening = await portListening(runtime.port);
    let ready = false;
    if (listening) {
      try { await checkRuntimeReadiness(runtime); ready = true; } catch { ready = false; }
    }
    const recorded = state?.children?.find(child => child.code === runtime.code);
    entries.push({ code: runtime.code, label: runtime.label, port: runtime.port, listening, ready,
      build: selectedBuildStatus(runtime, topology, owned && recorded && !recorded.exited ? recorded : undefined),
      exited: Boolean(recorded && recorded.exited),
      ownership: owned && recorded && !recorded.exited ? 'THIS_SUPERVISOR' : listening ? 'EXTERNAL_OR_UNKNOWN' : 'NONE' });
  }
  return { environment: topology.environment, supervisor: owned ? 'RUNNING' : 'NOT_RUNNING', supervisorPid: owned ? state.supervisorPid : null, runtimes: entries };
}

async function start() {
  const topology = readTopology();
  const runtimes = selectRuntimes();
  const dependencyViolations = runtimeDependencyViolations(runtimes);
  if (dependencyViolations.length) throw new Error(`Invalid runtime dependency order: ${dependencyViolations.join('; ')}`);
  const existing = readState();
  if (isOwnedSupervisor(existing)) throw new Error(`${topology.environment} topology is already supervised by PID ${String(existing.supervisorPid)}`);
  const busy = [];
  for (const runtime of runtimes) if (await portListening(runtime.port)) busy.push(`${runtime.label}:${String(runtime.port)}`);
  if (busy.length) throw new Error(`Refusing to start because required ports are busy: ${busy.join(', ')}. Run topology:status and stop the owning process explicitly.`);

  fs.mkdirSync(topology.stateDirectory, { recursive: true });
  const builds = new Map(runtimes.map(runtime => [runtime.code, buildSelectedRuntime(runtime, topology)]));
  const children = [];
  let shutdown;
  let started = false;
  const persist = () => fs.writeFileSync(topology.statePath, JSON.stringify({ contractVersion: 0, environment: topology.environment, projectRoot,
    supervisorPid: process.pid, startedAt: new Date().toISOString(), children: children.map(entry => ({ code: entry.runtime.code,
      pid: entry.child.pid, buildId: builds.get(entry.runtime.code), port: entry.runtime.port, exited: entry.child.exitCode !== null || entry.child.signalCode !== null })) }, null, 2) + '\n');

  const stopChildren = async signal => {
    process.stdout.write(`[topology] stopping ${topology.environment} after ${signal}\n`);
    const terminating = children.filter(entry => entry.child.exitCode === null && entry.child.signalCode === null);
    for (const entry of [...terminating].reverse()) signalRuntimeProcess(entry.child.pid, 'SIGTERM');
    const deadline = Date.now() + 15000;
    while (await childrenStillActive(children) && Date.now() < deadline) await sleep(250);
    for (const entry of terminating) signalRuntimeProcess(entry.child.pid, 'SIGKILL');
    const killDeadline = Date.now() + 5000;
    while (await childrenStillActive(children) && Date.now() < killDeadline) await sleep(250);
    const busyPorts = await findListeningPorts(children.map(entry => entry.runtime.port).filter(port => Number.isInteger(port)));
    if (busyPorts.length || children.some(({ child }) => child.exitCode === null && child.signalCode === null)) {
      throw new Error(`Incomplete shutdown for ${topology.environment}; remaining runtime ports: ${busyPorts.join(', ')}`);
    }
    try { fs.unlinkSync(topology.statePath); } catch {}
  };
  const stop = signal => {
    if (!shutdown) shutdown = stopChildren(signal);
    return shutdown;
  };
  const stopAndExit = (signal, code) => stop(signal).then(() => process.exit(code), error => {
    process.stderr.write(`[topology] ${error.message}\n`);
    process.exit(1);
  });
  process.on('SIGINT', () => stopAndExit('SIGINT', 0));
  process.on('SIGTERM', () => stopAndExit('SIGTERM', 0));

  try {
    for (const runtime of runtimes) {
      if (shutdown) return shutdown;
      const cwd = runtime.cwd || projectRoot;
      if (!fs.existsSync(path.join(cwd, 'package.json'))) throw new Error(`${runtime.label} project is unavailable at ${cwd}`);
      const command = runtime.command || 'npm';
      const args = runtime.args || ['run', runtime.script];
      const logPath = path.join(topology.stateDirectory, `${runtime.code}.log`);
      const log = fs.openSync(logPath, 'a');
      const child = spawn(command, args, { cwd, env: runtimeEnvironment(runtime), stdio: ['ignore', log, log], detached: true });
      fs.closeSync(log);
      children.push({ runtime, child });
      persist();
      child.once('exit', code => {
        if (!shutdown) {
          if (!started) {
            process.stderr.write(`[topology] ${runtime.label} exited during startup; log: ${logPath}\n`);
            stopAndExit(`${runtime.label} startup exit`, code || 1);
            return;
          }
          signalRuntimeProcess(child.pid, 'SIGTERM');
          persist();
          process.stderr.write(`[topology] ${runtime.label} exited with code ${String(code)}; other runtimes remain running; log: ${logPath}\n`);
        }
      });
      await waitUntilReady(runtime, undefined, child);
      process.stdout.write(`[topology] READY ${runtime.label} http://127.0.0.1:${String(runtime.port)}\n`);
    }
    started = true;
    persist();
    process.stdout.write(`[topology] ${topology.environment} is running under supervisor PID ${String(process.pid)}. Use npm run topology:stop or Ctrl+C.\n`);
    await new Promise(() => {});
  } catch (error) {
    await stop('startup failure');
    throw error;
  }
}

async function stop() {
  const topology = readTopology();
  const state = readState();
  if (!state) { process.stdout.write('[topology] no generated supervisor state exists\n'); return; }
  if (!isOwnedSupervisor(state)) {
    const recordedPorts = new Set(
      [...(state.children || []).map(child => child.port), ...selectRuntimes(true).map(runtime => runtime.port)]
        .filter(port => Number.isInteger(port))
    );
    const busyPorts = [];
    for (const port of recordedPorts) if (await portListening(port)) busyPorts.push(port);
    if (busyPorts.length > 0) {
      throw new Error(`Generated state is stale or does not identify this checkout supervisor; refusing to signal any PID. Listening ports require explicit resolution: ${busyPorts.join(', ')}`);
    }
    try { fs.unlinkSync(topology.statePath); } catch {}
    process.stdout.write(`[topology] removed stale ${topology.environment} supervisor state; no declared runtime ports are listening\n`);
    return;
  }
  process.kill(state.supervisorPid, 'SIGTERM');
  const deadline = Date.now() + 45000;
  const recordedPorts = (state.children || []).map(child => child.port).filter(port => Number.isInteger(port));
  while ((isOwnedSupervisor(state) || (await findListeningPorts(recordedPorts)).length > 0) && Date.now() < deadline) await sleep(250);
  if (isOwnedSupervisor(state)) throw new Error(`Supervisor PID ${String(state.supervisorPid)} did not stop within 45 seconds`);
  const busyPorts = await findListeningPorts(recordedPorts);
  if (busyPorts.length > 0) throw new Error(`Supervisor exited but runtime ports are still listening: ${busyPorts.join(', ')}`);
  try { fs.unlinkSync(topology.statePath); } catch {}
  process.stdout.write(`[topology] ${topology.environment} supervisor stopped\n`);
}

async function main() {
  const command = process.argv[2] || 'status';
  if (command === 'smoke-consolidated' || command === 'smoke-modular') {
    const mode = command.slice('smoke-'.length);
    const selection = tooling.readOption(commandArgs, '--server');
    const result = await smokeSelectedTopology(mode, selection ? selection.split(',') : undefined);
    console.log(JSON.stringify(result, null, 2));
    return;
  }
  if (process.argv.includes('--include-frontends')) throw new Error('Frontend lifecycle belongs to the frontend application');
  if (command === 'start') return start();
  if (command === 'stop') return stop();
  if (command === 'preflight') { const result = await preflight(); console.log(JSON.stringify(result, null, 2)); if (!result.ready) process.exitCode = 1; return; }
  if (command === 'status') { console.log(JSON.stringify(await inspect(selectRuntimes()), null, 2)); return; }
  throw new Error(`Unknown topology command: ${command}`);
}

if (invokedAsCli) {
  main().catch(error => { console.error(`[topology] FAIL ${error.message}`); process.exitCode = 1; });
}
