/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nTooling/service/project/defaultProjectRuntimeLaunchService
 * @description Shares a selected backend launch and readiness contract without reading topology or opening listeners at import.
 * @layer tooling
 * @owner nTooling
 * @override Select server package runtimeTooling overrides in the project deployment.
 */

import path from 'node:path';
import { resolveTemplate } from './defaultProjectContainerConfigurationService.mjs';
import runtimeStart from './defaultProjectRuntimeStartService.js';
import localRuntimeCredentials from './defaultProjectLocalRuntimeCredentialService.js';

/** Normalize a selected backend once for both supervisor and managed acceptance startup. */
export function runtimeLaunch(projectRoot, runtime) {
  const command = runtime.command || (runtime.script && 'npm');
  const args = runtime.args ?? (runtime.script && ['run', runtime.script]);
  if (typeof command !== 'string' || !command.trim() || !Array.isArray(args) ||
      (runtime.script && (typeof runtime.script !== 'string' || !runtime.script.trim()))) {
    throw new Error('Select a declared runtime startup command for ' + runtime.code);
  }
  return {
    ...runtime,
    command,
    args: args.map(value => String(value).replaceAll('{port}', String(runtime.port))),
    cwd: runtime.cwd ? path.resolve(resolveTemplate(projectRoot, runtime.cwd)) : projectRoot,
    readyPath: runtime.readyPath || '/nodics/system/v0/health/ready',
    dependsOn: normalizeRuntimeDependencies(runtime.dependsOn),
    readinessChecks: normalizeReadinessChecks(projectRoot, runtime.readinessChecks),
    readinessTimeoutMs: normalizeReadinessTimeout(runtime.readinessTimeoutMs),
    env: normalizeRuntimeEnvironment(projectRoot, runtime.env)
  };
}

function normalizeReadinessTimeout(value = 90000) {
  if (!Number.isSafeInteger(value) || value <= 0) throw new Error('Runtime readiness timeout must be a positive safe integer');
  return value;
}

function normalizeRuntimeEnvironment(projectRoot, environment) {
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

function normalizeReadinessChecks(projectRoot, checks) {
  return Object.freeze([].concat(checks || [])
    .filter(check => check && typeof check === 'object' && !Array.isArray(check))
    .map(check => Object.freeze({
      label: String(check.label || check.path || check.url || 'readiness check'),
      method: String(check.method || 'GET').toUpperCase(),
      path: check.path ? String(check.path) : undefined,
      url: check.url ? resolveTemplate(projectRoot, String(check.url)) : undefined,
      headers: normalizeRuntimeEnvironment(projectRoot, check.headers),
      expectedStatuses: Object.freeze([].concat(check.expectedStatuses || [])
        .map(status => Number(status))
        .filter(status => Number.isInteger(status) && status >= 100 && status <= 599))
    })));
}

/** Resolve credentials only at the selected server's launch, keeping explicit environment values. */
export function runtimeLaunchEnvironment(projectRoot, environmentCode, runtime, environment = process.env) {
  return localRuntimeCredentials.mergeEnvironment(projectRoot, environmentCode, { ...environment, ...runtime.env });
}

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
